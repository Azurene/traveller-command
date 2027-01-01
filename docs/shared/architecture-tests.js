'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const U=require('./traveller-utils.js'), R=require('./traveller-rules.js');
const S=require('./campaign-schema.js'), A=require('./campaign-storage.js');
const T=require('./character-transfer.js'), L=require('../Traveller_Lifepath/engine.js');
const docs=path.resolve(__dirname,'..'), pkg=require('../../package.json'), lock=require('../../package-lock.json'), release=require('./release.js');
assert.equal(pkg.version,release.version);assert.equal(lock.version,release.version);assert.equal(lock.packages[''].version,release.version);
assert.equal(Object.keys(pkg.dependencies||{}).length+Object.keys(pkg.devDependencies||{}).length,0);
assert.equal(T.dm,R.characteristicDM);assert.equal(L.dm,R.characteristicDM);
assert.deepEqual([0,1,2,3,5,6,8,9,11,12,14,15].map(R.characteristicDM),[-3,-2,-2,-1,-1,0,0,1,1,2,2,3]);
assert.equal(R.skillCapacity({INT:10,EDU:8}),54);
for(const name of Object.keys(T.limits))assert.deepEqual(L.benefitLimit(name),T.limits[name]);
assert.equal(R.benefitLimit('not a reward'),null);const cap=R.benefitLimit('Armour');cap[0]=1;assert.equal(R.benefitLimit('Armour')[0],10000);
assert.equal(U.escapeHTML(`<a x="'">&`),'&lt;a x=&quot;&#39;&quot;&gt;&amp;');assert.equal(U.escapeHTML(null),'');assert.equal(U.signed(0),'+0');
const original={nested:[{value:1}]};const cloned=U.cloneJSON(original);cloned.nested[0].value=2;assert.equal(original.nested[0].value,1);
const data=new Map();const backing={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const adapter=A.createLocalStorage(()=>backing);assert.equal(adapter.read('missing'),null);adapter.write('key','value');assert.equal(adapter.read('key'),'value');assert.throws(()=>adapter.write('key',{}),TypeError);adapter.remove('key');assert.equal(adapter.read('key'),null);
assert.throws(()=>A.createLocalStorage(()=>{throw Error('denied');}).read('x'),/denied/);
const modules=['traveller-utils.js','campaign-storage.js','campaign-schema.js','campaign-core.js'];
function client(search=''){const ctx={localStorage:backing,URLSearchParams,location:{search},Event:class{},dispatchEvent(){}};vm.createContext(ctx);for(const file of modules)vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx,{filename:file});return ctx.CampaignCore;}
const core=client(), resource={version:1,settings:{name:'Synthetic'},accounts:[],transactions:[],equipment:[]}, key=S.registry.resourceCommand.key;
backing.setItem(key,JSON.stringify(resource));const loaded=core.loadData(key);core.migrateData(key,loaded);assert.equal(backing.getItem(key),JSON.stringify(resource));loaded.settings.name='Updated';core.saveData(key,loaded);assert.equal(core.read('resourceCommand').settings.name,'Updated');loaded.settings.name='Unsaved';assert.equal(core.read('resourceCommand').settings.name,'Updated');
const other=client();other.loadData(key);core.saveData(key,loaded);assert.throws(()=>other.saveData(key,resource),/Another tab/);
const validator=client('?campaignValidate=1');assert.equal(validator.loadData(key),null);validator.saveData(key,resource);assert.equal(core.read('resourceCommand').settings.name,'Unsaved');
assert.throws(()=>S.identify({schema:'traveller-command',version:2,applications:{}}),/Unsupported/);
// Verify every static entry point uses one shared transfer implementation and loads prerequisites first.
for(const folder of ['',...Object.values(S.registry).map(x=>x.folder)]){
 const htmlPath=path.join(docs,folder,'index.html'),html=fs.readFileSync(htmlPath,'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m=>({file:path.resolve(path.dirname(htmlPath),m[1]),defer:/\bdefer\b/.test(m[0])}));
 for(const script of scripts)assert(fs.existsSync(script.file),`Missing script ${script.file}`);
 const index=name=>scripts.findIndex(x=>x.file===path.join(__dirname,name));
 const coreIndex=index('campaign-core.js');assert(coreIndex>=0);
 for(const name of modules.slice(0,-1).concat('traveller-rules.js')){assert(index(name)>=0&&index(name)<coreIndex,`${folder}: ${name} must load before core`);assert.equal(scripts[index(name)].defer,scripts[coreIndex].defer);}
 if(folder&&folder!=='Campaign_Tracker_Autosave'){const i=index('character-transfer.js');assert(i>=0);assert(index('traveller-rules.js')<i);assert(!fs.existsSync(path.join(docs,folder,'character-transfer.js')));}
}
console.log('Architecture tests passed: shared rules, utilities, storage adapter, object save API, legacy preservation, validation isolation, script order and release consistency.');
