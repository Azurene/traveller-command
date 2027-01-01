/* Native shared equipment dialogs; Resource Command remains the inventory owner. */
(function(){'use strict';
if(CampaignCore.validationMode)return;
EquipmentEditor.mount();
const key=CampaignCore.registry.resourceCommand.key;
let draft=null,original=null,selection=null,saved=false,committing=false;
const editor=EquipmentEditor.create({restricted:true,getState:()=>draft,notify:notice,async commit(next){
 if(committing)return 'A save is already pending.';committing=true;
 try{
  if(!selection)throw Error('No equipment edit is open.');
  editor.validateResources(next);
  DossierEquipmentGuard.check(draft,next,selection.id,selection.owner);
  // A second load elsewhere must not silently replace the editor's baseline.
  await DossierEquipmentGuard.save(CampaignCore,key,original,next);
  draft=next;saved=true;return null;
 }catch(e){return e.message;}finally{committing=false;}
}});
editor.init();
for(const dialog of [$('invDialog'),$('itemDialog')])dialog.addEventListener('close',()=>{
 const committed=saved;draft=original=selection=null;saved=false;
 if(!committed)return;
 try{if(page==='character'&&person())refreshEffective(person());notice('Equipment saved. Character statistics refreshed.');}
 catch(e){notice('Equipment saved. Refresh shared view: '+e.message,true);}
});
$('content').addEventListener('click',event=>{
 const button=event.target.closest('[data-dossier-equipment]');if(!button||selection||page!=='character')return;
 try{
  const raw=CampaignCore.loadData(key);if(!raw)throw Error('No saved Resource Command inventory.');
  original=TravellerUtils.cloneJSON(raw);draft=editor.validateResources(raw);
  const a=CampaignCore.accountMatch(person(),draft).account;if(!a)throw Error('Link a unique Resource Command account first.');
  const item=draft.equipment.find(e=>e.id===button.dataset.id&&e.owner===a.id);
  if(!item)throw Error('Equipment no longer belongs to this Traveller. Refresh shared view.');
  selection={id:item.id,owner:a.id};saved=false;
  if(button.dataset.dossierEquipment==='record')editor.openRecord(item);else editor.openDetails(item);
 }catch(e){draft=original=selection=null;notice(e.message,true);}
});
})();
