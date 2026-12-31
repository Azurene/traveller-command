/* Embedded editor uses the same Resource Command forms and full validation. */
(function(){'use strict';
if(!dossierEditorMode)return;
document.body.classList.add('dossier-editor-only');
const channel='traveller-dossier-equipment-v1';
const send=(kind,message='')=>window.parent.postMessage({channel,kind,message},location.origin);
let opened=false;
window.addEventListener('message',event=>{
 if(event.source!==window.parent||event.origin!==location.origin||event.data?.channel!==channel||event.data.kind!=='open'||opened)return;
 opened=true;
 try{
  if(loadWarning||!hasSavedResources)throw Error(loadWarning||'No saved Resource Command inventory.');
  const {id,owner,mode}=event.data;
  if(!['details','record'].includes(mode)||typeof id!=='string'||typeof owner!=='string'||owner===FUND)throw Error('Invalid equipment selection.');
  const item=state.equipment.find(e=>e.id===id&&e.owner===owner);
  if(!item)throw Error('Equipment no longer belongs to this Traveller. Close and refresh the dossier.');
  dossierEditContext={id,owner};
  const dialog=$(mode==='details'?'invDialog':'itemDialog');
  dialog.addEventListener('close',()=>send(dossierEditSaved?'saved':'cancelled'),{once:true});
  if(mode==='details')Inventory.openDetails(item);
  else{
   openItem(item);
   const form=$('itemForm');
   for(const k of ['owner','value','cap','ruleTL','status'])form.elements.namedItem(k).disabled=true;
   const note=document.createElement('p');note.textContent='Edit name, category, quantity, TL, availability, location and notes. Ownership, reward status and financial fields are managed in Resource Command. Quantity changes do not post transactions.';
   form.querySelector('.form-grid').before(note);
  }
  send('opened');
 }catch(error){send('error',error.message);}
});
send('ready');
})();
