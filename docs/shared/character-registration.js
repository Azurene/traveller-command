/* Atomic Lifepath registration into Character Command and Resource Command. */
(function(root){'use strict';
const clone=root.TravellerUtils?.cloneJSON||(typeof require==='function'?require('./traveller-utils.js').cloneJSON:null);
const uid=root.TravellerUtils?.uid||(typeof require==='function'?require('./traveller-utils.js').uid:null);
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=x=>typeof x==='string';
const key=x=>String(x??'').trim().toLowerCase();
const resourceSeed=(session='Session 1')=>({version:1,settings:{name:'Traveller Campaign',session,tl:10,shareValue:1000000},accounts:[{id:'Party fund',cash:0,shares:0,passages:0,pension:0,tas:false}],transactions:[],equipment:[],catalogue:[],inventoryIgnored:[]});
function dossier(c,session,skills){
 const dossierId='traveller:'+c.id;
 return {dossierId,name:c.name,age:c.age,species:c.species,homeworld:c.homeworld,role:'Player character',career:root.CharacterTransfer.career(c),base:clone(c.stats),current:clone(c.stats),originalDM:Object.fromEntries(Object.entries(c.stats).map(([a,v])=>[a,root.TravellerRules.characteristicDM(v)])),skills:clone(skills),training:null,notes:'',connections:[],sourceId:c.id,registeredAt:new Date().toISOString(),registeredSession:session};
}
function equipment(c,accountId){
 const rows=[];
 for(const [i,b] of c.benefits.entries()){
  const lim=root.CharacterTransfer.limits[b.name];
  rows.push({id:'lifepath:'+c.id+':benefit:'+i,owner:accountId,category:b.name,item:b.selection?.trim()||'Unspecified '+b.name,qty:1,value:null,tl:null,cap:lim?.[0]??null,ruleTL:lim?.[1]??null,status:lim?'Pending':'Other',availability:'Unknown',location:'',notes:[b.career?'Career: '+b.career:'',b.notes||'',b.selection?'Imported selection; verify item versus alternate reward, value and TL.':'Unresolved benefit; review before claiming.'].filter(Boolean).join(' · '),importReview:true});
 }
 if(c.equipment.trim())rows.push({id:'lifepath:'+c.id+':equipment-notes',owner:accountId,category:'Imported equipment notes',item:'Unstructured equipment — review',qty:0,value:null,tl:null,cap:null,ruleTL:null,status:'Other',availability:'Unknown',location:'',notes:c.equipment,importReview:true});
 return rows;
}
function register(c,domains,{session='Session 1',skills,connections=true}={}){
 fail(c&&text(c.id)&&text(c.name),'A valid Lifepath character is required.');
 const characterCommand=clone(domains.characterCommand||{schema:'traveller-character-command',version:1,session,characters:[],history:[],npcDirectory:[],relationshipMap:{positions:[]}});
 const resourceCommand=clone(domains.resourceCommand||resourceSeed(session));
 characterCommand.characters??=[];characterCommand.history??=[];characterCommand.npcDirectory??=[];characterCommand.relationshipMap??={positions:[]};
 resourceCommand.accounts??=[];resourceCommand.transactions??=[];resourceCommand.equipment??=[];resourceCommand.catalogue??=[];resourceCommand.inventoryIgnored??=[];
 const linked=characterCommand.characters.find(x=>x.sourceId===c.id);fail(!linked,'This Lifepath character is already registered in Character Command.');
 const named=characterCommand.characters.find(x=>key(x.name)===key(c.name));fail(!named,'A Character Command dossier already uses this name: '+c.name+'.');
 const account=resourceCommand.accounts.find(x=>x.sourceId===c.id||key(x.id)===key(c.name));fail(!account,'A Resource Command account already uses this character identity or name.');
 const dossierId='traveller:'+c.id;
 fail(!characterCommand.characters.some(x=>x.dossierId===dossierId),'The stable dossier ID is already in use: '+dossierId+'.');
 const skillRows=clone(skills||root.CharacterTransfer.skillRows(c));
 const target=dossier(c,session,skillRows);
 let importedConnections=0;
 if(connections&&root.Connections?.importCareer)importedConnections=root.Connections.importCareer(target,c,session);
 characterCommand.characters.push(target);
 characterCommand.history.unshift({session,date:new Date().toISOString(),name:target.name,action:'Coordinated character registration',detail:'Registered from Lifepath into Character Command and Resource Command · '+importedConnections+' career connections added'});
 const accountRecord={id:c.name,dossierId,sourceId:c.id,cash:c.cash,shares:c.shares,passages:0,pension:c.pension,tas:c.tas,debt:c.debt,lifepathResources:{cash:c.cash,shares:c.shares,pension:c.pension,tas:c.tas,debt:c.debt,benefits:clone(c.benefits),equipment:c.equipment}};
 resourceCommand.accounts.push(accountRecord);resourceCommand.equipment.push(...equipment(c,accountRecord.id));
 return {changes:{characterCommand,resourceCommand},dossier:target,account:accountRecord,importedConnections,equipmentCount:resourceCommand.equipment.filter(x=>x.owner===accountRecord.id).length};
}
function install({buttonId='registerBtn',getSession=()=>'',getSkills,after=()=>{},error=message=>message}={}){
 const button=document.getElementById(buttonId);if(!button||!root.CampaignCore||root.CampaignCore.validationMode)return;
 const fileDialog=document.createElement('dialog');fileDialog.id='registrationDialog';fileDialog.innerHTML='<form method="dialog" id="registrationForm"><h2>Register Lifepath character</h2><p>This creates a Character Command dossier and a linked Resource Command account in one atomic operation. Existing records are not updated.</p><label>Character<select id="registrationChoice"></select></label><pre id="registrationPreview" style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;max-height:260px;overflow:auto;padding:10px;border:1px solid #64748b;border-radius:6px"></pre><p id="registrationError" role="alert" style="color:#e08383"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="registrationCancel">Cancel</button><button type="submit" id="registrationConfirm" class="primary">Register character</button></div></form>';
 document.body.append(fileDialog);const $=id=>document.getElementById(id);let list=[];
 const preview=()=>{const c=list[Number($('registrationChoice').value)];$('registrationPreview').textContent=c?root.CharacterTransfer.summary(c):'';$('registrationError').textContent='';};
 const open=async data=>{list=root.CharacterTransfer.read(data);$('registrationChoice').replaceChildren(...list.map((c,i)=>new Option(c.name+(c.finished?'':' (unfinished)'),String(i))));preview();root.TravellerUI.openDialog(fileDialog);};
 button.onclick=()=>{try{const data=root.CampaignCore.read('lifepath');if(!data)throw Error('No saved Lifepath library is available on this browser.');open(data);}catch(e){error('Registration unavailable: '+e.message,true);}};
 $('registrationChoice').onchange=preview;$('registrationCancel').onclick=()=>fileDialog.close();$('registrationForm').onsubmit=async e=>{e.preventDefault();try{const c=list[Number($('registrationChoice').value)];fail(c,'Select a Lifepath character.');fail(c.finished,'Only completed Lifepath characters can be registered.');const captured=root.CampaignCore.captureDomains(['lifepath','characterCommand','resourceCommand']);const current={characterCommand:captured.applications.characterCommand,resourceCommand:captured.applications.resourceCommand};const result=register(c,current,{session:getSession()||'Session 1',skills:getSkills?.(c),connections:true});await root.CampaignCore.commitDomains(result.changes,captured,{category:'character.registered',source:'characterRegistration',summary:'Registered Lifepath character across Character and Resource Command',entities:[{type:'traveller',id:result.dossier.dossierId},{type:'account',id:result.account.id}]});fileDialog.close();await after(result);}
 catch(err){$('registrationError').textContent=err.message;}};
}
const api={resourceSeed,register,install};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CharacterRegistration=api;
})(typeof window!=='undefined'?window:globalThis);
