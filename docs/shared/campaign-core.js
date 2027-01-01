/* Traveller Command 2.0: domain-owned, versioned local campaign storage. */
(function(root){'use strict';
const {registry,ids,shape,migrateTracker,migrated,identify}=root.CampaignSchema;
const prefix='traveller.command.core.v1.', pointer=prefix+'generation', clone=root.TravellerUtils.cloneJSON;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const uid=root.TravellerUtils.uid;
const validationMode=new URLSearchParams(root.location?.search||'').get('campaignValidate')==='1';
const storage=root.CampaignStorage.createLocalStorage(), generation=()=>storage.read(pointer)||'initial';
const key=(g,id)=>prefix+g+'.'+id, baseline=new Map();
const domainFor=k=>ids.find(id=>registry[id].key===k);
const blocked=new Set(), readCache=new Map();
// Cache parsed entries only; always read the actual storage token before reuse.
// A read-only reference must never advance an application's write baseline.
const copyData=value=>typeof root.structuredClone==='function'?root.structuredClone(value):clone(value);
function cached(id,g,token,parse){const old=readCache.get(id);if(old&&old.g===g&&old.token===token)return old.result;readCache.delete(id);const result={entry:parse(),token};readCache.set(id,{g,token,result});return result;}

function blockWrites(k){const id=domainFor(k);if(id)blocked.add(id);}
function readEntry(id,g=generation()){
 requireThat(ids.includes(id),'Unknown domain.');const raw=storage.read(key(g,id));
 if(raw!==null)return cached(id,g,raw,()=>{const e=JSON.parse(raw);requireThat(object(e)&&object(e.data),'Invalid shared storage entry.');e.data=migrated(id,e.data);return e;});
 // Only the initial generation may fall back to pre-upgrade saves. Never mutate them.
 if(g!=='initial')return cached(id,g,null,()=>null);
 const legacy=storage.read(registry[id].key);if(legacy===null)return cached(id,g,null,()=>null);
 return cached(id,g,'legacy:'+legacy,()=>{const d=JSON.parse(legacy),tracker=id==='campaignTracker';return {data:migrated(id,tracker?d.state:d),filename:tracker?d.filename:undefined,savedAt:tracker?d.savedAt:null};});
}
function read(id){if(validationMode)return null;const e=readEntry(id).entry;return e?copyData(e.data):null;}
function readRevision(id){if(validationMode)return null;const g=generation();return {generation:g,token:readEntry(id,g).token};}
function getItem(k){const id=domainFor(k);requireThat(id,'Unknown application storage key.');if(validationMode)return null;
 const g=generation();let r;try{r=readEntry(id,g);}catch(e){blocked.add(id);throw e;}baseline.set(id,{g,token:r.token});if(!r.entry)return null;
 return JSON.stringify(id==='campaignTracker'?{filename:r.entry.filename||'campaign.json',state:r.entry.data,savedAt:r.entry.savedAt}:r.entry.data);
}
function setItem(k,raw){const id=domainFor(k);requireThat(id,'Unknown application storage key.');if(validationMode)return;
 requireThat(!blocked.has(id),'Saved data failed validation. Autosave blocked; restore a valid backup through the launcher and reload.');
 const g=generation(),r=readEntry(id,g),old=baseline.get(id);requireThat(old?(old.g===g&&old.token===r.token):!r.entry,'Another tab or a campaign restore changed this application. Export your unsaved work, then reload.');
 const payload=JSON.parse(raw),tracker=id==='campaignTracker',data=shape(id,tracker?payload.state:payload);
 const entry={data,savedAt:new Date().toISOString(),...(tracker?{filename:payload.filename||'campaign.json'}:{})}, serialized=JSON.stringify(entry);
 requireThat(generation()===g&&readEntry(id,g).token===r.token,'Another tab changed this application. Reload before saving.');
 storage.write(key(g,id),serialized);readCache.delete(id);baseline.set(id,{g,token:serialized});
 root.dispatchEvent?.(new Event('traveller-campaign-change'));
}
// Object-based API for native apps; raw-string API remains for compatibility.
function loadData(k){const raw=getItem(k);return raw===null?null:JSON.parse(raw);}
function saveData(k,data){return setItem(k,JSON.stringify(data));}
function migrateData(k,data){return migrateItem(k,JSON.stringify(data));}
function migrateItem(k,raw){const id=domainFor(k),old=baseline.get(id);if(!validationMode&&old?.token?.startsWith('legacy:'))setItem(k,raw);}
function snapshot(){const g=generation(), applications={}, savedAt={}, filenames={};for(const id of ids){const e=readEntry(id,g).entry;if(e){applications[id]=copyData(e.data);savedAt[id]=e.savedAt||null;if(e.filename)filenames[id]=e.filename;}}
 const t=applications.campaignTracker,r=applications.resourceCommand,c=applications.characterCommand;
 return {schema:'traveller-command',version:1,metadata:{exportedAt:new Date().toISOString(),campaign:r?.settings?.name||t?.campaign?.title||'Traveller Campaign',session:sessionLabel(t)||c?.session||r?.settings?.session||'',currency:'GU',technologyLevel:r?.settings?.tl??10,savedAt,filenames},applications};}
function sessionLabel(t=read('campaignTracker')){return t?.sessions?.find(s=>s.id===t.activeSession)?.title||'';}
// One pointer switch publishes a fully staged restore. Other tabs must reload.
function restore(backup,selected=Object.keys(backup.applications),expected=null){requireThat(!validationMode,'Read-only validation context.');const b=identify(backup),g=generation();requireThat(selected.length&&new Set(selected).size===selected.length&&selected.every(id=>Object.hasOwn(b.applications,id)),'Select available applications to restore.');
 if(expected)requireThat(JSON.stringify(snapshot().applications)===JSON.stringify(expected.applications),'Campaign changed during validation. Review and retry.');
 const next=uid(), staged=[];try{for(const id of ids){let e;if(selected.includes(id)){e={data:b.applications[id],savedAt:new Date().toISOString()};if(id==='campaignTracker')e.filename=b.metadata?.filenames?.[id]||'campaign.json';}else e=readEntry(id,g).entry;if(e){const k=key(next,id);storage.write(k,JSON.stringify(e));staged.push(k);}}
 requireThat(generation()===g,'Another restore occurred. Retry.');if(expected)requireThat(JSON.stringify(snapshot().applications)===JSON.stringify(expected.applications),'Campaign changed during restore. Retry.');storage.write(pointer,next);readCache.clear();
 }catch(e){for(const k of staged)storage.remove(k);throw e;}
 // The legacy keys are never removed. Previous shared generation is no longer active.
 for(const id of ids){try{storage.remove(key(g,id));}catch{}}
 root.dispatchEvent?.(new Event('traveller-campaign-change'));return next;
}
function balance(d,account){const a=d.accounts.find(x=>x.id===account);if(!a)return null;const b={...a};for(const t of d.transactions){if(t.from===account)b[t.resource]-=t.amount;if(t.to===account)b[t.resource]+=t.amount;}return b;}
// Build indexes for one read snapshot. Never cache indexes over editable live data.
function resourceIndex(d){const equipmentByOwner=new Map(),equipmentById=new Map(),purchaseById=new Map(),catalogueById=new Map();for(const e of d?.equipment||[]){if(!equipmentByOwner.has(e.owner))equipmentByOwner.set(e.owner,[]);equipmentByOwner.get(e.owner).push(e);if(!equipmentById.has(e.id))equipmentById.set(e.id,e);const id=e.inventory?.acquisition?.transactionId;if(id&&!purchaseById.has(id))purchaseById.set(id,e);}for(const c of d?.catalogue||[])if(!catalogueById.has(c.id))catalogueById.set(c.id,c);return {equipmentByOwner,equipmentById,purchaseById,catalogueById};}
function accountMatch(c,d){const accounts=d?.accounts?.filter(a=>a.id!=='Party fund')||[];const byId=accounts.filter(a=>(c.sourceId&&a.sourceId===c.sourceId&&(!a.dossierId||a.dossierId===c.dossierId))||a.dossierId===c.dossierId&&!!c.dossierId&&(!a.sourceId||!c.sourceId||a.sourceId===c.sourceId));if(byId.length===1)return {account:byId[0],method:'ID'};if(byId.length>1)return {account:null,method:'Ambiguous ID'};const names=accounts.filter(a=>a.id.trim().toLowerCase()===c.name.trim().toLowerCase()&&(!c.sourceId||!a.sourceId||c.sourceId===a.sourceId)&&(!a.dossierId||a.dossierId===c.dossierId));return {account:names.length===1?names[0]:null,method:names.length===1?'Name match (not linked)':'No unique account'};}
function syncNpcs(d,foundry=read('characterFoundry')){if(!foundry)return false;let changed=false;d.npcDirectory??=[];for(const c of foundry.characters.filter(c=>c.type==='NPC')){let n=d.npcDirectory.find(n=>n.sourceId===c.id);if(!n){if(c.archived)continue;let id='foundry:'+c.id;if(d.npcDirectory.some(n=>n.id===id))continue;n={id,sourceId:c.id,name:c.name,occupation:'',affiliation:'',location:'',status:'Active',contact:'',gmNotes:''};d.npcDirectory.push(n);changed=true;}
 const fields={name:c.name,occupation:c.role||'',affiliation:c.faction||'',location:c.location||'',status:c.archived?'Archived':c.status||'Active'};for(const [k,v] of Object.entries(fields))if(n[k]!==v){n[k]=v;changed=true;}}
 return changed;}
function isChange(e,id){return e.key===null||e.key===pointer||e.key===registry[id]?.key||e.key===key(generation(),id);}
root.CampaignCore={registry,ids,shape,migrateTracker,blockWrites,read,readRevision,resourceIndex,getItem,setItem,migrateItem,loadData,saveData,migrateData,snapshot,identify,restore,balance,accountMatch,syncNpcs,sessionLabel,isChange,validationMode};
})(globalThis);
