'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {makeFactory}=require('./indexeddb-double.cjs'),I=require('../docs/shared/campaign-indexeddb.js'),H=require('../docs/shared/database-health.js'),P=require('./privacy-check.cjs');
const factory=makeFactory(),source=['traveller-utils.js','campaign-storage.js','campaign-schema.js','campaign-core.js','campaign-database-core.js'].map(f=>fs.readFileSync(path.join(__dirname,'../docs/shared',f),'utf8')).join('\n');
const resource={version:1,settings:{name:'Synthetic',session:'S1'},accounts:[],transactions:[],equipment:[],catalogue:[]},character={schema:'traveller-character-command',version:1,session:'S1',characters:[],history:[]};
const entry=data=>({data,savedAt:'2026-01-01T00:00:00Z'});
function client(db,rows,opts={}){const ctx={CampaignIndexedDB:I,URLSearchParams,location:{search:''},structuredClone,console:{error(){}},Event:class{},dispatchEvent(){}};vm.createContext(ctx);vm.runInContext(source,ctx);return ctx.CampaignDatabaseCore.create(db,rows,opts);}
(async()=>{
 await assert.rejects(I.openExisting(factory,'absent'),/No existing/);await assert.rejects(I.openExisting(factory,'absent'),/No existing/);
 const db=await I.open(factory,'synthetic');const rows=await I.initialize(db,{resourceCommand:entry(resource),characterCommand:entry(character)});const readOnly=await I.openExisting(factory,'synthetic');assert.deepEqual(await I.read(readOnly),rows);
 const report=H.inspect(rows);assert(report.metadataOK);assert.equal(report.issues.length,0);assert.equal(Object.keys(report.backup.applications).length,2);report.backup.applications.resourceCommand.settings.name='detached';assert.equal(rows.get('resourceCommand').data.settings.name,'Synthetic');
 const broken=new Map(rows);broken.delete(I.META);broken.set('characterCommand',{id:'characterCommand',revision:0,data:{invalid:true}});broken.set('unknown',{id:'unknown',data:{}});const salvage=H.inspect(broken);assert(!salvage.metadataOK);assert.equal(Object.keys(salvage.backup.applications).length,1);assert(salvage.issues.length>=3);assert.throws(()=>client(db,broken),/Invalid database metadata/);
 const badRevision=new Map(rows);badRevision.set('resourceCommand',{...rows.get('resourceCommand'),revision:999});assert.throws(()=>client(db,badRevision),/Invalid database record/);
 const a=client(db,rows,{notify(){throw Error('observer failed');},changed(){throw Error('observer failed');}}),rk=a.registry.resourceCommand.key,ck=a.registry.characterCommand.key;
 const r=a.loadData(rk);r.settings.name='Committed';await a.saveData(rk,r);assert(!a.hasFailed());assert.equal((await I.read(db)).get('resourceCommand').data.settings.name,'Committed');
 // Start a write while a fresh backup is awaiting its read. No incomplete backup.
 const backupPromise=a.freshSnapshot();const next=a.loadData(rk);next.settings.name='New';const saving=a.saveData(rk,next);await assert.rejects(backupPromise,/save started during export/);await saving;
 const before=await a.freshSnapshot();const restore=a.restore(before,['resourceCommand'],before);const c=a.read('characterCommand');c.session='Not committed';await assert.rejects(a.saveData(ck,c),/restore is pending/);await restore;assert.equal((await I.read(db)).get('characterCommand').data.session,'S1');assert.equal(a.failedSnapshot().applications.characterCommand.session,'Not committed');
 // Invalid unrelated records must abort before any domain update is committed.
 const b=client(db,await I.read(db));const data=b.loadData(rk);data.settings.name='Must not commit';await I.transact(db,'readwrite',(_rows,store)=>store.put({id:'unknown',revision:1,data:{}}));await assert.rejects(b.saveData(rk,data),/Invalid database record/);assert.equal((await I.read(db)).get('resourceCommand').data.settings.name,'New');
 // Privacy check fixtures contain only synthetic data.
 assert(P.privateName('docs/hidden/Catalogue_PRIVATE.json'));assert(P.privateName('docs/exports/test.txt'));assert(P.privateName('manual.pdf'));assert(!P.privateName('docs/shared/INDEXEDDB.md'));
 assert(P.inspect('docs/Traveller_Resource_App/catalogue.json',()=>JSON.stringify([{id:'synthetic'}])).length);assert(P.inspect('docs/anything.json',()=>JSON.stringify({schema:'traveller-command',applications:{}})).length);assert(P.inspect('docs/Traveller_Character_App/seed.js',()=>`window.CAMPAIGN_SEED = ${JSON.stringify({...character,characters:[{id:'synthetic'}]})};`).length);assert.equal(P.inspect('docs/Traveller_Resource_App/catalogue.json',()=> '[]').length,0);
 console.log('Stabilization tests passed: read-only open, recovery extraction, invalid metadata/revisions, observer isolation, backup/save race, restore/save exclusion, corrupt-record write rejection and privacy fixtures.');
})().catch(e=>{console.error(e);process.exitCode=1;});
