/* Traveller Command 2.0: domain-owned, versioned local campaign storage. */
(function(root){'use strict';
const registry=Object.freeze({
 characterCommand:{key:'traveller.character-command.v1',folder:'Traveller_Character_App',label:'Character Command',schema:'traveller-character-command'},
 resourceCommand:{key:'traveller-resource-command-v1',folder:'Traveller_Resource_App',label:'Resource Command'},
 campaignTracker:{key:'traveller.campaignTracker.v3.autosave',folder:'Campaign_Tracker_Autosave',label:'Campaign Tracker'},
 characterFoundry:{key:'traveller-character-foundry-v1',folder:'Traveller_Character_Foundry',label:'Character Foundry',schema:'traveller-character-foundry'},
 lifepath:{key:'traveller-lifepath-v1',folder:'Traveller_Lifepath',label:'Traveller Lifepath',schema:'traveller-lifepath'}
});
const ids=Object.keys(registry), prefix='traveller.command.core.v1.', pointer=prefix+'generation', clone=x=>JSON.parse(JSON.stringify(x));
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const uid=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const validationMode=new URLSearchParams(root.location?.search||'').get('campaignValidate')==='1';
const storage=()=>root.localStorage, generation=()=>storage().getItem(pointer)||'initial';
const key=(g,id)=>prefix+g+'.'+id, baseline=new Map();
const domainFor=k=>ids.find(id=>registry[id].key===k);
function shape(id,d){requireThat(ids.includes(id)&&object(d),'Invalid application data: '+id);
 if(registry[id].schema)requireThat(d.schema===registry[id].schema&&d.version===1&&Array.isArray(d.characters),'Incompatible '+registry[id].label+' data.');
 if(id==='characterCommand')requireThat(typeof d.session==='string'&&Array.isArray(d.history),'Invalid character history/session.');
 if(id==='resourceCommand')requireThat(d.version===1&&object(d.settings)&&['accounts','transactions','equipment'].every(k=>Array.isArray(d[k])),'Invalid resource data.');
 if(id==='campaignTracker')requireThat(d.version===3&&['sessions','trackers','history'].every(k=>Array.isArray(d[k])),'Invalid campaign tracker data.');
 if(['characterFoundry','lifepath'].includes(id))requireThat(object(d.settings),'Missing application settings.');
 return d;
}
function readEntry(id,g=generation()){
 requireThat(ids.includes(id),'Unknown domain.');const raw=storage().getItem(key(g,id));
 if(raw!==null){const e=JSON.parse(raw);requireThat(object(e)&&object(e.data),'Invalid shared storage entry.');shape(id,e.data);return {entry:e,token:raw};}
 // Only the initial generation may fall back to pre-upgrade saves. Never mutate them.
 if(g!=='initial')return {entry:null,token:null};
 const legacy=storage().getItem(registry[id].key);if(legacy===null)return {entry:null,token:null};
 const d=JSON.parse(legacy), tracker=id==='campaignTracker';const data=tracker?d.state:d;
 // Tracker's native validator can migrate older state; legacy v3 is expected here.
 shape(id,data);return {entry:{data,filename:tracker?d.filename:undefined,savedAt:tracker?d.savedAt:null},token:'legacy:'+legacy};
}
function read(id){if(validationMode)return null;const e=readEntry(id).entry;return e?clone(e.data):null;}
function getItem(k){const id=domainFor(k);requireThat(id,'Unknown application storage key.');if(validationMode)return null;
 const g=generation(),r=readEntry(id,g);baseline.set(id,{g,token:r.token});if(!r.entry)return null;
 return JSON.stringify(id==='campaignTracker'?{filename:r.entry.filename||'campaign.json',state:r.entry.data,savedAt:r.entry.savedAt}:r.entry.data);
}
function setItem(k,raw){const id=domainFor(k);requireThat(id,'Unknown application storage key.');if(validationMode)return;
 const g=generation(),r=readEntry(id,g),old=baseline.get(id);requireThat(!old||(old.g===g&&old.token===r.token),'Another tab or a campaign restore changed this application. Export your unsaved work, then reload.');
 const payload=JSON.parse(raw),tracker=id==='campaignTracker',data=shape(id,tracker?payload.state:payload);
 const entry={data,savedAt:new Date().toISOString(),...(tracker?{filename:payload.filename||'campaign.json'}:{})}, serialized=JSON.stringify(entry);
 storage().setItem(key(g,id),serialized);baseline.set(id,{g,token:serialized});
 root.dispatchEvent?.(new Event('traveller-campaign-change'));
}
function migrateItem(k,raw){const id=domainFor(k),old=baseline.get(id);if(!validationMode&&old?.token?.startsWith('legacy:'))setItem(k,raw);}
function snapshot(){const g=generation(), applications={}, savedAt={}, filenames={};for(const id of ids){const e=readEntry(id,g).entry;if(e){applications[id]=clone(e.data);savedAt[id]=e.savedAt||null;if(e.filename)filenames[id]=e.filename;}}
 const t=applications.campaignTracker,r=applications.resourceCommand,c=applications.characterCommand;
 return {schema:'traveller-command',version:1,metadata:{exportedAt:new Date().toISOString(),campaign:r?.settings?.name||t?.campaign?.title||'Traveller Campaign',session:sessionLabel(t)||c?.session||r?.settings?.session||'',currency:'GU',technologyLevel:r?.settings?.tl??10,savedAt,filenames},applications};}
function sessionLabel(t=read('campaignTracker')){return t?.sessions?.find(s=>s.id===t.activeSession)?.title||'';}
function identify(d){if(!object(d))throw Error('Invalid JSON root.');if(d.schema==='traveller-command'){requireThat(d.version===1&&object(d.applications),'Unsupported unified backup.');requireThat(Object.keys(d.applications).every(k=>ids.includes(k)),'Unknown application in backup.');for(const [id,data] of Object.entries(d.applications))shape(id,data);return clone(d);}
 let id=ids.find(k=>registry[k].schema&&registry[k].schema===d.schema);if(!id&&Array.isArray(d.accounts))id='resourceCommand';if(!id&&Array.isArray(d.trackers))id='campaignTracker';if(!id&&d.state&&Array.isArray(d.state.trackers)){const b=identify(d.state);b.metadata.filenames={campaignTracker:d.filename||'campaign.json'};return b;}
 requireThat(id,'Unrecognized application backup. Use full application backups, not single character exports.');shape(id,d);return {schema:'traveller-command',version:1,metadata:{},applications:{[id]:clone(d)}};
}
// One pointer switch publishes a fully staged restore. Other tabs must reload.
function restore(backup,selected=Object.keys(backup.applications),expected=null){requireThat(!validationMode,'Read-only validation context.');const b=identify(backup),g=generation();requireThat(selected.length&&new Set(selected).size===selected.length&&selected.every(id=>Object.hasOwn(b.applications,id)),'Select available applications to restore.');
 if(expected)requireThat(JSON.stringify(snapshot().applications)===JSON.stringify(expected.applications),'Campaign changed during validation. Review and retry.');
 const next=uid(), staged=[];try{for(const id of ids){let e;if(selected.includes(id)){e={data:b.applications[id],savedAt:new Date().toISOString()};if(id==='campaignTracker')e.filename=b.metadata?.filenames?.[id]||'campaign.json';}else e=readEntry(id,g).entry;if(e){const k=key(next,id);storage().setItem(k,JSON.stringify(e));staged.push(k);}}
 requireThat(generation()===g,'Another restore occurred. Retry.');if(expected)requireThat(JSON.stringify(snapshot().applications)===JSON.stringify(expected.applications),'Campaign changed during restore. Retry.');storage().setItem(pointer,next);
 }catch(e){for(const k of staged)storage().removeItem(k);throw e;}
 // The legacy keys are never removed. Previous shared generation is no longer active.
 for(const id of ids){try{storage().removeItem(key(g,id));}catch{}}
 root.dispatchEvent?.(new Event('traveller-campaign-change'));return next;
}
function balance(d,account){const a=d.accounts.find(x=>x.id===account);if(!a)return null;const b={...a};for(const t of d.transactions){if(t.from===account)b[t.resource]-=t.amount;if(t.to===account)b[t.resource]+=t.amount;}return b;}
function accountMatch(c,d){const accounts=d?.accounts?.filter(a=>a.id!=='Party fund')||[];const byId=accounts.filter(a=>(c.sourceId&&a.sourceId===c.sourceId&&(!a.dossierId||a.dossierId===c.dossierId))||a.dossierId===c.dossierId&&!!c.dossierId&&(!a.sourceId||!c.sourceId||a.sourceId===c.sourceId));if(byId.length===1)return {account:byId[0],method:'ID'};if(byId.length>1)return {account:null,method:'Ambiguous ID'};const names=accounts.filter(a=>a.id.trim().toLowerCase()===c.name.trim().toLowerCase()&&(!c.sourceId||!a.sourceId||c.sourceId===a.sourceId)&&(!a.dossierId||a.dossierId===c.dossierId));return {account:names.length===1?names[0]:null,method:names.length===1?'Name match (not linked)':'No unique account'};}
function syncNpcs(d,foundry=read('characterFoundry')){if(!foundry)return false;let changed=false;d.npcDirectory??=[];for(const c of foundry.characters.filter(c=>c.type==='NPC')){let n=d.npcDirectory.find(n=>n.sourceId===c.id);if(!n){if(c.archived)continue;let id='foundry:'+c.id;if(d.npcDirectory.some(n=>n.id===id))continue;n={id,sourceId:c.id,name:c.name,occupation:'',affiliation:'',location:'',status:'Active',contact:'',gmNotes:''};d.npcDirectory.push(n);changed=true;}
 const fields={name:c.name,occupation:c.role||'',affiliation:c.faction||'',location:c.location||'',status:c.archived?'Archived':c.status||'Active'};for(const [k,v] of Object.entries(fields))if(n[k]!==v){n[k]=v;changed=true;}}
 return changed;}
function isChange(e,id){return e.key===null||e.key===pointer||e.key===registry[id]?.key||e.key===key(generation(),id);}
root.CampaignCore={registry,ids,shape,read,getItem,setItem,migrateItem,snapshot,identify,restore,balance,accountMatch,syncNpcs,sessionLabel,isChange,validationMode};
})(globalThis);
