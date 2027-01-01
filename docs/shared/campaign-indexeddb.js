/* Native IndexedDB persistence. A transaction reads the latest revision and
   commits all affected domains together; no localStorage writes after migration. */
(function(root){'use strict';
const DB='TravellerCommand', STORE='domains', META='@meta';
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
function open(factory=root.indexedDB,name=DB,{existingOnly=false}={}){return new Promise((resolve,reject)=>{
 if(!factory){reject(Error('IndexedDB is unavailable. No campaign data was changed.'));return;}
 const req=existingOnly?factory.open(name):factory.open(name,1);let abandoned=false,missing=false;
 req.onupgradeneeded=()=>{if(existingOnly){missing=true;req.transaction.abort();return;}req.result.createObjectStore(STORE,{keyPath:'id'});};
 req.onerror=()=>reject(missing?Error('No existing campaign database on this origin.'):req.error||Error('Cannot open campaign database.'));
 req.onblocked=()=>{abandoned=true;reject(Error('Database upgrade blocked. Close other Traveller tabs and reload.'));};
 req.onsuccess=()=>{const db=req.result;if(abandoned){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
});}
// The callback MUST be synchronous, inside the active request handler. Resolve
// only on transaction completion, not on the success of an individual put.
function transact(db,mode,mutate){return new Promise((resolve,reject)=>{
 let tx, result, failure;
 try{if(mode==='readwrite'){try{tx=db.transaction(STORE,mode,{durability:'strict'});}catch(e){if(!(e instanceof TypeError))throw e;tx=db.transaction(STORE,mode);}}else tx=db.transaction(STORE,mode);}catch(e){reject(e);return;}
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||tx.error||Error('Campaign transaction aborted.'));
 let store,request;try{store=tx.objectStore(STORE);request=store.getAll();}catch(e){failure=e;try{tx.abort();}catch{reject(e);}return;}
 request.onerror=()=>{failure=request.error||Error('Campaign read failed.');};
 request.onsuccess=()=>{try{const rows=new Map(request.result.map(x=>[x.id,x]));result=mutate(rows,store);fail(!result?.then,'Transaction callback must be synchronous.');}catch(e){failure=e;tx.abort();}};
});}
const meta=rows=>rows.get(META)||null;
function initialize(db,entries,check=()=>{}){return transact(db,'readwrite',(rows,store)=>{
 fail(!meta(rows)&&!rows.size,'Another tab initialized the database. Reload to use it.');check();
 const m={id:META,epoch:1,sequence:1,initializedAt:new Date().toISOString()};store.put(m);rows.set(META,m);
 for(const [id,entry] of Object.entries(entries)){const row={id,revision:1,...entry};store.put(row);rows.set(id,row);}return rows;
});}
// Events live in optional metadata, so existing v3 databases need no upgrade.
// A successful transaction and its event always share the same commit boundary.
const text=(x,max=240)=>typeof x==='string'&&x.length<=max;
const eventFields=['id','revision','recordedAt','category','source','summary','visibility','sessionId','session','campaignSeconds','domains','entities'];
const domainIds=['characterCommand','resourceCommand','campaignTracker','characterFoundry','lifepath'];
function validateEvents(events){
 fail(Array.isArray(events),'Invalid campaign event history.');const seen=new Set();
 for(const e of events){fail(e&&Object.keys(e).length===eventFields.length&&eventFields.every(k=>Object.hasOwn(e,k))&&text(e.id,160)&&e.id&&!seen.has(e.id)&&Number.isSafeInteger(e.revision)&&e.revision>=1&&text(e.recordedAt,40)&&Number.isFinite(Date.parse(e.recordedAt))&&text(e.category,80)&&e.category&&text(e.source,80)&&e.source&&text(e.summary)&&e.visibility==='referee'&&text(e.sessionId,240)&&text(e.session,240)&&(e.campaignSeconds===null||Number.isSafeInteger(e.campaignSeconds)&&e.campaignSeconds>=0)&&Array.isArray(e.domains)&&e.domains.length&&new Set(e.domains).size===e.domains.length&&e.domains.every(id=>domainIds.includes(id))&&Array.isArray(e.entities)&&e.entities.length<=100&&e.entities.every(r=>r&&Object.keys(r).length===2&&Object.hasOwn(r,'type')&&Object.hasOwn(r,'id')&&text(r.type,80)&&r.type&&text(r.id,240)&&r.id),'Invalid or duplicate campaign event.');seen.add(e.id);}
 return events;
}
function eventLog(m){return validateEvents(m?.events===undefined?[]:m.events);}
const eventKey=e=>JSON.stringify(eventFields.map(k=>k==='entities'?e.entities.map(r=>[r.type,r.id]):e[k]));
function mergeEvents(current,incoming){const result=[...validateEvents(current)],byId=new Map(result.map(e=>[e.id,e]));for(const e of validateEvents(incoming)){if(byId.has(e.id)){fail(eventKey(byId.get(e.id))===eventKey(e),'Conflicting campaign event ID. Review the backup.');continue;}result.push(e);byId.set(e.id,e);}return result;}
function appendEvent(m,rows,domains,options={}){
 const tracker=rows.get('campaignTracker')?.data,c=rows.get('characterCommand')?.data,r=rows.get('resourceCommand')?.data;
 const sessionId=tracker?.activeSession,session=tracker?.sessions?.find(s=>s.id===sessionId)?.title||c?.session||r?.settings?.session||'';
 const e={id:root.crypto?.randomUUID?.()||'event-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),revision:m.sequence,recordedAt:new Date().toISOString(),category:options.category??'domain.saved',source:options.source??domains[0],summary:options.summary??'Saved application data',visibility:'referee',sessionId:String(sessionId??'').slice(0,240),session:String(session).slice(0,240),campaignSeconds:Number.isSafeInteger(tracker?.clock?.elapsed)&&tracker.clock.elapsed>=0?tracker.clock.elapsed:null,domains:[...domains],entities:structuredClone(options.entities??[])};
 // Only the supported event fields are stored. No full data snapshots in events.
 validateEvents([e]);return {...m,events:mergeEvents(eventLog(m),[e])};
}
function updateMany(db,entries,expected,check=()=>{},options={}){return transact(db,'readwrite',(rows,store)=>{
 check(rows);const m=meta(rows),ids=Object.keys(entries),tokens=expected?.revisions;
 fail(m&&m.epoch===expected?.epoch&&tokens&&typeof tokens==='object'&&ids.length&&ids.every(id=>domainIds.includes(id)&&Object.hasOwn(tokens,id))&&Object.keys(tokens).every(id=>domainIds.includes(id)&&(rows.get(id)?.revision??null)===tokens[id]),'Another tab or a campaign restore changed this application. Export unsaved work, then reload.');
 fail(Number.isSafeInteger(m.sequence+1),'Database revision limit reached.');
 const proposed=new Map(rows),next={...m,sequence:m.sequence+1};
 for(const id of ids){proposed.set(id,{...entries[id],id,revision:next.sequence});}
 proposed.set(META,next);check(proposed);const validation=options.validate?.(rows,proposed);fail(!validation?.then,'Transaction validation must be synchronous.');
 const withEvent=appendEvent(next,proposed,ids,options.event??(ids.length>1?{category:'transaction.committed',source:'campaignCore',summary:'Committed multiple application datasets'}:{}));
 for(const id of ids)store.put(proposed.get(id));store.put(withEvent);proposed.set(META,withEvent);return proposed;
});}
function update(db,id,entry,expected,check=()=>{}){return updateMany(db,{[id]:entry},{epoch:expected.epoch,revisions:{[id]:expected.revision}},check);}
function restore(db,entries,expected,check=()=>{},options={}){return transact(db,'readwrite',(rows,store)=>{
 check(rows);const m=meta(rows);fail(m&&m.sequence===expected.sequence&&m.epoch===expected.epoch,'Campaign changed during restore. Review and retry.');
 fail(Number.isSafeInteger(m.sequence+1)&&Number.isSafeInteger(m.epoch+1),'Database revision limit reached.');
 const ids=Object.keys(entries),proposed=new Map(rows);fail(ids.length&&ids.every(id=>domainIds.includes(id)),'Invalid restore domains.');
 const next={...m,epoch:m.epoch+1,sequence:m.sequence+1};
 for(const [id,entry] of Object.entries(entries))proposed.set(id,{...entry,id,revision:next.sequence});
 proposed.set(META,next);check(proposed);
 if(options.events!==undefined)next.events=mergeEvents(eventLog(m),options.events);
 const withEvent=appendEvent(next,proposed,ids,{category:'campaign.restored',source:'campaignCore',summary:'Restored selected application datasets'});
 for(const id of ids)store.put(proposed.get(id));store.put(withEvent);proposed.set(META,withEvent);return proposed;
});}
const api={DB,STORE,META,open,openExisting:(factory=root.indexedDB,name=DB)=>open(factory,name,{existingOnly:true}),transact,initialize,update,updateMany,restore,meta,eventLog,validateEvents,mergeEvents,read:db=>transact(db,'readonly',rows=>rows)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CampaignIndexedDB=api;
})(globalThis);
