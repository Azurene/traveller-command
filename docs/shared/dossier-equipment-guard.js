/* Only one existing owned record may change in a dossier equipment edit. */
(function(root){'use strict';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function check(before,after,id,owner){
 const req=(ok,msg)=>{if(!ok)throw Error(msg);};
 const old=before.equipment.find(e=>e.id===id&&e.owner===owner),next=after.equipment.find(e=>e.id===id&&e.owner===owner);
 req(old&&next,'Equipment or owner changed. Reopen the dossier editor.');
 req(equal({...before,equipment:before.equipment.filter(e=>e.id!==id)},{...after,equipment:after.equipment.filter(e=>e.id!==id)}),'Dossier edits may only change the selected equipment record.');
 for(const k of ['id','owner','value','cap','ruleTL','status'])req(equal(old[k],next[k]),'Use Resource Command to change '+k+'.');
 for(const k of ['acquisition','sale','catalogueId','catalogueRevision'])req(equal(old.inventory?.[k],next.inventory?.[k]),'Acquisition, sale and catalogue links cannot be changed here.');
 return true;
}
function save(core,key,original,next){if(!equal(core.read('resourceCommand'),original))throw Error('Inventory changed while the editor was open. Cancel and reopen before saving.');return core.saveData(key,next);}
const api={check,save};root.DossierEquipmentGuard=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
