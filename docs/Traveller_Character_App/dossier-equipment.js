/* Host the authoritative equipment editor without navigating away from the dossier. */
(function(){'use strict';
if(CampaignCore.validationMode)return;
const channel='traveller-dossier-equipment-v1',dialog=$('dossierEquipmentDialog'),frame=$('dossierEquipmentFrame'),status=$('dossierEquipmentStatus');
let request=null,timeout=null,opened=false,saved=false;
function refresh(){if(page!=='character'||!person())return;const panel=document.querySelector('.core-dossier');if(panel)panel.outerHTML=CampaignViews.dossier(person());refreshEffective(person());}
function close(){if(dialog.open)dialog.close();}
function discard(){if(!opened||confirm('Close equipment editor and discard any unsaved changes?'))close();}
$('dossierEquipmentClose').addEventListener('click',discard);
dialog.addEventListener('cancel',e=>{e.preventDefault();discard();});
dialog.addEventListener('close',()=>{clearTimeout(timeout);request=null;opened=false;frame.hidden=true;frame.removeAttribute('src');try{refresh();if(saved)notice('Equipment saved to Resource Command. Character statistics refreshed.');}catch(e){notice((saved?'Equipment saved. ':'')+'Refresh shared view: '+e.message,true);}saved=false;});
$('content').addEventListener('click',event=>{
 const button=event.target.closest('[data-dossier-equipment]');if(!button||dialog.open||page!=='character')return;
 try{
  if(!['http:','https:'].includes(location.protocol))throw Error('Open Traveller Command over HTTP(S) to edit shared equipment.');
  const c=person(),r=CampaignCore.read('resourceCommand'),a=CampaignCore.accountMatch(c,r).account;
  if(!a)throw Error('Link a unique Resource Command account first.');
  const item=r.equipment.find(e=>e.id===button.dataset.id&&e.owner===a.id);
  if(!item)throw Error('Equipment no longer belongs to this Traveller. Refresh shared view.');
  request={channel,kind:'open',id:item.id,owner:a.id,mode:button.dataset.dossierEquipment};
  opened=false;saved=false;status.textContent='Loading shared equipment editor…';frame.hidden=true;
  $('dossierEquipmentTitle').textContent=(request.mode==='record'?'Edit record · ':'Edit equipment · ')+item.item;
  dialog.showModal();
  // Only the editor-mode fragment appears in the URL; private IDs stay in postMessage.
  frame.src='../Traveller_Resource_App/index.html#dossier-equipment-editor';
  timeout=setTimeout(()=>{if(request&&!opened)status.textContent='Editor did not load. Close and try again, or use Resource Command.';},12000);
 }catch(error){notice(error.message,true);}
});
window.addEventListener('message',event=>{
 if(!request||!dialog.open||event.source!==frame.contentWindow||event.origin!==location.origin||event.data?.channel!==channel)return;
 const {kind,message}=event.data;
 if(kind==='ready'){frame.contentWindow.postMessage(request,location.origin);return;}
 if(kind==='opened'){clearTimeout(timeout);opened=true;frame.hidden=false;status.textContent='Changes save directly to Resource Command. No duplicate inventory.';return;}
 if(kind==='error'){clearTimeout(timeout);status.textContent=message||'Unable to open equipment editor.';return;}
 if(kind==='saved'||kind==='cancelled'){saved=kind==='saved';close();}
});
})();
