'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {makeFactory}=require('./indexeddb-double.cjs');const factory=makeFactory();
const I=require('../docs/shared/campaign-indexeddb.js');
const source=['traveller-utils.js','campaign-storage.js','campaign-schema.js','campaign-core.js','campaign-database-core.js'].map(f=>fs.readFileSync(path.join(__dirname,'../docs/shared',f),'utf8')).join('\n');
const r={version:1,settings:{name:'Synthetic',session:'S1',tl:10},accounts:[],transactions:[],equipment:[],catalogue:[]};
const c={schema:'traveller-character-command',version:1,session:'S1',characters:[],history:[]};
const entry=data=>({data,savedAt:'2026-01-01T00:00:00.000Z'});
const storage=new Map();const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
function client(db,rows){const events=[],status=[],ctx={CampaignIndexedDB:I,localStorage,URLSearchParams,location:{search:''},structuredClone,Event:class{},dispatchEvent(){}};vm.createContext(ctx);vm.runInContext(source,ctx);return {core:ctx.CampaignDatabaseCore.create(db,rows,{notify:s=>status.push(s),changed:(ids,reset)=>events.push({ids,reset})}),events,status};}
(async()=>{
 const db=await I.open(factory),db2=await I.open(factory);assert.equal(I.meta(await I.read(db)),null);
 // Failed migration must not publish metadata or any partial domain.
 factory.failNextPut('characterCommand');await assert.rejects(I.initialize(db,{resourceCommand:entry(r),characterCommand:entry(c)}),/Injected/);assert.equal((await I.read(db)).size,0);
 const init=await I.initialize(db,{resourceCommand:entry(r),characterCommand:entry(c)});await assert.rejects(I.initialize(db2,{}),/Another tab/);
 const a=client(db,init),b=client(db2,await I.read(db2)),A=a.core,B=b.core,rk=A.registry.resourceCommand.key,ck=A.registry.characterCommand.key;
 storage.set(rk,JSON.stringify(r));const oldLegacy=storage.get(rk);
 const x=A.loadData(rk),y=B.loadData(rk);x.settings.name='A';y.settings.name='B';
 const result=await Promise.allSettled([A.saveData(rk,x),B.saveData(rk,y)]);assert.equal(result.filter(z=>z.status==='fulfilled').length,1);assert.match(result.find(z=>z.status==='rejected').reason.message,/Another tab/);assert.equal(storage.get(rk),oldLegacy);
 await A.refresh();assert.equal(A.read('resourceCommand').settings.name,'A');assert.equal(A.read('characterCommand').session,'S1');
 const detached=A.read('resourceCommand');detached.settings.name='Unsaved';assert.equal(A.read('resourceCommand').settings.name,'A');
 // Independent domains commit without losing either update.
 const fresh=client(db2,await I.read(db2)).core;const x2=A.loadData(rk),c2=fresh.loadData(ck);x2.settings.session='S2';c2.session='S3';await Promise.all([A.saveData(rk,x2),fresh.saveData(ck,c2)]);await A.refresh();assert.equal(A.read('resourceCommand').settings.session,'S2');assert.equal(A.read('characterCommand').session,'S3');
 // Queued autosaves capture data at invocation, then commit in order.
 const q=A.loadData(rk);q.settings.name='First';const p1=A.saveData(rk,q);q.settings.name='Second';const p2=A.saveData(rk,q);q.settings.name='Unsaved';assert(A.hasPending());await Promise.all([p1,p2]);assert.equal(A.read('resourceCommand').settings.name,'Second');assert(!A.hasPending());
 // Restore all selected domains atomically; unrelated records stay unchanged.
 const before=await A.freshSnapshot(),candidate=structuredClone(before);candidate.applications.resourceCommand.settings.name='Restored';candidate.applications.characterCommand.session='S4';factory.failNextPut('characterCommand');await assert.rejects(A.restore(candidate,['resourceCommand','characterCommand'],before),/Injected/);assert.equal((await A.freshSnapshot()).applications.resourceCommand.settings.name,'Second');assert.equal(A.read('characterCommand').session,'S3');
 await A.restore(candidate,['resourceCommand'],before);assert.equal(A.read('resourceCommand').settings.name,'Restored');assert.equal(A.read('characterCommand').session,'S3');await assert.rejects(fresh.saveData(ck,c2),/Another tab/);
 // Restore validation baseline detects a change even if the data is identical.
 const prev=await A.freshSnapshot(),newClient=client(db2,await I.read(db2)).core;await newClient.saveData(rk,newClient.loadData(rk));await assert.rejects(A.restore(prev,['resourceCommand'],prev),/Campaign changed/);
 const failure=client(db,await I.read(db)).core,failed=failure.loadData(rk);failed.settings.name='Failed';factory.failNextPut(I.META);await assert.rejects(failure.saveData(rk,failed),/Injected/);assert(failure.hasFailed());assert.equal(failure.failedSnapshot().applications.resourceCommand.settings.name,'Failed');assert.equal((await I.read(db)).get('resourceCommand').data.settings.name,'Restored');await assert.rejects(failure.saveData(rk,failed),/Autosave blocked/);
 const reloaded=client(db2,await I.read(db2)).core;assert.equal(reloaded.read('resourceCommand').settings.name,'Restored');assert.equal(reloaded.snapshot().version,1);
 console.log('IndexedDB transaction-contract tests passed (test double): migration rollback, simultaneous writers, independent domains, queued saves, restore rollback, stale restores, failed writes, detached reads and legacy preservation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
