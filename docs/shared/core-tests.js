'use strict';
// Dependency-free tests: node docs/shared/core-tests.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const data=new Map(), storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
const code=['traveller-utils.js','campaign-storage.js','campaign-schema.js','campaign-core.js'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
function client(){const c={localStorage:storage,URLSearchParams,location:{search:''},Event:class{},dispatchEvent(){}};vm.createContext(c);vm.runInContext(code,c);return c.CampaignCore;}
const A=client(),B=client(),rKey=A.registry.resourceCommand.key,cKey=A.registry.characterCommand.key;
const r={version:1,settings:{name:'Test',session:'S1',tl:10},accounts:[{id:'Test',cash:100,shares:0,passages:0}],transactions:[],equipment:[]};
const c={schema:'traveller-character-command',version:1,session:'S1',characters:[{name:'Test',dossierId:'d1'}],history:[]};
storage.setItem(rKey,JSON.stringify(r));storage.setItem(cKey,JSON.stringify(c));
assert.equal(A.read('resourceCommand').accounts[0].cash,100);A.getItem(rKey);A.migrateItem(rKey,JSON.stringify(r));assert.equal(storage.getItem(rKey),JSON.stringify(r));
B.getItem(rKey);A.getItem(cKey);r.transactions.push({from:'Test',to:'Outside party',resource:'cash',amount:10});A.setItem(rKey,JSON.stringify(r));assert.equal(A.balance(A.read('resourceCommand'),'Test').cash,90);assert.throws(()=>B.setItem(rKey,JSON.stringify(r)),/Another tab/);
A.setItem(cKey,JSON.stringify(c));assert.equal(A.read('resourceCommand').transactions.length,1);assert.equal(A.accountMatch(c.characters[0],r).method,'Name match (not linked)');r.accounts[0].dossierId='d1';assert.equal(A.accountMatch(c.characters[0],r).method,'ID');
const old=A.snapshot();const next=JSON.parse(JSON.stringify(old));next.applications.resourceCommand.settings.session='S2';A.restore(next,['resourceCommand'],old);assert.equal(A.read('resourceCommand').settings.session,'S2');assert.equal(A.read('characterCommand').session,'S1');assert.throws(()=>A.setItem(cKey,JSON.stringify(c)),/Another tab/);
const before=A.snapshot(),originalSet=storage.setItem;storage.setItem=(k,v)=>{if(k.includes('.characterCommand'))throw Error('quota');originalSet(k,v);};assert.throws(()=>A.restore(before,['resourceCommand'],before),/quota/);storage.setItem=originalSet;assert.equal(A.read('resourceCommand').settings.session,'S2');
const foundry={characters:[{id:'npc1',type:'NPC',name:'NPC',role:'Scientist',faction:'Test',location:'A',status:'Active'}]};assert.equal(A.syncNpcs(c,foundry),true);const npcId=c.npcDirectory[0].id;foundry.characters[0].location='B';A.syncNpcs(c,foundry);assert.equal(c.npcDirectory[0].id,npcId);assert.equal(c.npcDirectory[0].location,'B');assert.equal(c.npcDirectory.length,1);
assert.throws(()=>A.identify({schema:'traveller-command',version:1,applications:{unknown:{}}}),/Unknown application/);
console.log('Shared core tests passed: migration, ledger balance, stable links, stale writes, selective restore, quota rollback, NPC identity, schema rejection.');
