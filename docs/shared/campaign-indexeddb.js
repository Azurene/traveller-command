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
function update(db,id,entry,expected,check=()=>{}){return transact(db,'readwrite',(rows,store)=>{
 check(rows);const m=meta(rows),old=rows.get(id);fail(m&&m.epoch===expected.epoch&&(old?.revision??null)===expected.revision,'Another tab or a campaign restore changed this application. Export unsaved work, then reload.');
 const row={...entry,id,revision:m.sequence+1},next={...m,sequence:m.sequence+1};store.put(row);store.put(next);rows.set(id,row);rows.set(META,next);return rows;
});}
function restore(db,entries,expected,check=()=>{}){return transact(db,'readwrite',(rows,store)=>{
 check(rows);const m=meta(rows);fail(m&&m.sequence===expected.sequence&&m.epoch===expected.epoch,'Campaign changed during restore. Review and retry.');
 const next={...m,epoch:m.epoch+1,sequence:m.sequence+1};for(const [id,entry] of Object.entries(entries)){const row={...entry,id,revision:next.sequence};store.put(row);rows.set(id,row);}store.put(next);rows.set(META,next);return rows;
});}
const api={DB,STORE,META,open,openExisting:(factory=root.indexedDB,name=DB)=>open(factory,name,{existingOnly:true}),transact,initialize,update,restore,meta,read:db=>transact(db,'readonly',rows=>rows)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CampaignIndexedDB=api;
})(globalThis);
