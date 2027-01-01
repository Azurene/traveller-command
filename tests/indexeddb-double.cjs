/* Test-only transactional IndexedDB double. Native browser check is separate.
   Models request callbacks, serialized transactions, commit/abort, and failures. */
function makeFactory(){const databases=new Map();let failPut=null;
 function open(name){const req={};queueMicrotask(()=>{let backing=databases.get(name),fresh=!backing;if(fresh){backing={rows:new Map(),tail:Promise.resolve()};databases.set(name,backing);}req.result={createObjectStore(){},close(){},transaction(store,mode){let finish;const done=new Promise(r=>finish=r),prior=backing.tail;backing.tail=done;let aborted=false,working,request,started=false;const tx={error:null,abort(){if(aborted)return;aborted=true;queueMicrotask(()=>{tx.onabort?.();finish();});},objectStore(){return {getAll(){request={};return request;},put(row){if(mode!=='readwrite')throw Error('readonly');if(failPut===row.id){failPut=null;throw Error('Injected write failure');}working.set(row.id,structuredClone(row));}};}};prior.then(()=>{if(aborted)return;working=new Map([...backing.rows].map(([k,v])=>[k,structuredClone(v)]));started=true;request.result=[...working.values()];request.onsuccess?.();if(!aborted){if(mode==='readwrite')backing.rows=working;tx.oncomplete?.();finish();}});return tx;}};if(fresh)req.onupgradeneeded?.();req.onsuccess?.();});return req;}
 return {open,failNextPut:id=>{failPut=id;}};
}
module.exports={makeFactory};
