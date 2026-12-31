/* Shared Lifepath character interchange v1. Offline, no dependencies. */
(function(root){'use strict';
const ATTR=['STR','DEX','END','INT','EDU','SOC'];
const clone=x=>JSON.parse(JSON.stringify(x));
const text=x=>typeof x==='string';
const nonblank=x=>text(x)&&x.trim().length>0;
const int=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const dm=n=>n===0?-3:n<=2?-2:n<=5?-1:n<=8?0:n<=11?1:n<=14?2:3;
const key=s=>s.trim().toLowerCase();
const limits={Armour:[10000,12],Weapon:[3000,12],Gun:[3000,12],Blade:[1000,12],'Cybernetic Implant':[75000,12],'Scientific Equipment':[2000,12],'Personal Vehicle':[300000,10],"Ship’s Boat":[10000000,12],"Ship's Boat":[10000000,12]};
function normalize(raw){
 const c=clone(raw);assert(c&&nonblank(c.id)&&nonblank(c.name)&&int(c.age,999),'Invalid character identity or age.');
 assert(ATTR.every(a=>int(c.stats?.[a],99)),'Invalid characteristic scores.');
 assert(['cash','debt','shares','pension'].every(k=>int(c[k]))&&typeof c.tas==='boolean','Invalid financial resources.');
 assert(['skills','terms','benefits','connections'].every(k=>Array.isArray(c[k])),'Missing character records.');
 for(const k of ['species','homeworld','pronouns','notes','equipment'])assert(text(c[k]),'Invalid '+k+'.');
 const keys=new Set();for(const s of c.skills){assert(s&&nonblank(s.name)&&text(s.specialty)&&int(s.level,594),'Invalid skill.');const k=JSON.stringify([key(s.name),key(s.specialty)]);assert(!keys.has(k),'Duplicate skill: '+s.name);keys.add(k);}
 for(const t of c.terms)assert(t&&nonblank(t.name)&&int(t.age,999)&&text(t.assignment??'')&&text(t.notes??''),'Invalid career term.');
 for(const b of c.benefits)assert(b&&nonblank(b.name)&&text(b.selection??'')&&text(b.notes??'')&&text(b.career??''),'Invalid benefit.');
 for(const r of c.connections)assert(r&&nonblank(r.type)&&text(r.name)&&text(r.note??''),'Invalid connection.');
 assert(typeof c.finished==='boolean','Missing character completion status.');
 if(c.log!==undefined)assert(Array.isArray(c.log)&&c.log.every(l=>l&&text(l.text)&&int(l.age,999)),'Invalid creation history.');
 return c;
}
function read(data){
 assert(data&&data.version===1,'Unsupported character file version.');
 let list,currency;
 if(data.schema==='traveller-character-transfer'){assert(data.source==='traveller-lifepath','Unsupported character source.');list=[data.character];currency=data.currency;}
 else if(data.schema==='traveller-lifepath'){list=data.characters;currency=data.settings?.currency;}
 else throw Error('Choose a Lifepath character export or Lifepath backup, not an app-specific backup.');
 assert(Array.isArray(list)&&list.length>0,'No characters in this file.');
 assert(['gu','gold units','gold units (gu)','cr','credits'].includes(String(currency).toLowerCase()),'Unknown currency. Only GU and Credits (1:1) are supported.');
 const result=list.map(normalize);assert(new Set(result.map(c=>c.id)).size===result.length,'Duplicate character IDs in file.');return result;
}
function pack(c,currency='GU'){return {schema:'traveller-character-transfer',version:1,source:'traveller-lifepath',currency,exportedAt:new Date().toISOString(),character:normalize(c)};}
const career=c=>c.terms.filter(t=>t.assignment!=='Education').map(t=>t.name+(t.assignment?' - '+t.assignment:'')).at(-1)||'No career recorded';
const skillRows=c=>c.skills.map(s=>({skill:s.name.trim(),specialty:s.specialty.trim(),level:s.level}));
const benefitText=c=>c.benefits.map(b=>`${b.name}: ${b.selection||'Pending selection'}${b.career?' ('+b.career+')':''}${b.notes?' — '+b.notes:''}${limits[b.name]?' [Rulebook cap '+limits[b.name][0].toLocaleString('en-US')+' GU / TL'+limits[b.name][1]+']':''}`).join('\n');
const relationships=c=>c.connections.map(r=>`${r.type}: ${r.name||'Unnamed'}${r.note?' — '+r.note:''}`).join('\n');
const careerRows=c=>c.terms.map(t=>({career:t.name+(t.assignment?' - '+t.assignment:''),rank:t.rank==null?'':String(t.rank)+(t.officer?' (officer)':''),years:4,notes:[`Age ${t.age}–${t.age+4}`,t.survived==null?'':`Survival: ${t.survived?'passed':'failed'}`,t.advancement?'Advancement: '+t.advancement:'',t.event!=null?'Event roll: '+t.event:'',t.mishap!=null?'Mishap roll: '+t.mishap:'',t.notes].filter(Boolean).join(' · ')}));
function match(c,rows){
 const byId=rows.filter(r=>r.sourceId===c.id);assert(byId.length<=1,'Multiple records linked to this character ID.');if(byId.length)return {row:byId[0],kind:'id'};
 const byName=rows.filter(r=>key(r.name)===key(c.name));assert(byName.length<=1,'Multiple records have this name. Resolve duplicates before importing.');if(byName.length){assert(!byName[0].sourceId,'This name belongs to a different linked character. Rename the incoming character in Lifepath.');return {row:byName[0],kind:'name'};}return {row:null,kind:'new'};
}
function summary(c){return `${c.name} · ${c.species||'Human'} · Age ${c.age}\n${career(c)}\n${ATTR.map(a=>`${a} ${c.stats[a]} (DM ${dm(c.stats[a])>=0?'+':''}${dm(c.stats[a])})`).join('  |  ')}\n${c.skills.length} skill records · ${c.terms.length} terms · ${c.benefits.length} benefits\n${c.cash.toLocaleString('en-US')} GU · ${c.shares} ship shares · ${c.pension.toLocaleString('en-US')} GU annual pension · TAS ${c.tas?'yes':'no'}\nDebt: ${c.debt.toLocaleString('en-US')} GU · ${c.finished?'Creation complete':'Creation NOT finalised'}\n\nSkills: ${c.skills.map(s=>s.name+(s.specialty?' ('+s.specialty+')':'')+' '+s.level).join(', ')||'None'}\n\nBenefits:\n${benefitText(c)||'None'}${c.equipment?'\n\nEquipment notes (unstructured):\n'+c.equipment:''}\n\nReview: benefit selections and free-text equipment have no verified item TL or price. Confirm against TL10 and individual benefit caps before use.`;}
// Adapter exposes list(), groups, apply(c,match,selected). No state changes before confirmation.
function install(adapter){
 const button=document.getElementById('transferBtn');const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;document.body.append(file);
 const dlg=document.createElement('dialog');dlg.id='transferDialog';dlg.style.cssText='width:min(680px,92vw);max-height:90vh;overflow:auto;padding:22px;';
 dlg.innerHTML='<form id="transferForm"><h2>Import Lifepath character</h2><p>Merge one character without replacing this app’s backup.</p><label>Character<select id="transferChoice"></select></label><pre id="transferPreview" style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;max-height:260px;overflow:auto;padding:10px;border:1px solid #64748b;border-radius:6px"></pre><p id="transferMatch"></p><div id="transferGroups"></div><label id="transferIncomplete" hidden><input type="checkbox" id="transferAllow"> Allow unfinished character (Referee review required)</label><p id="transferError" role="alert" style="color:#e08383"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="transferCancel">Cancel</button><button type="submit" id="transferConfirm" class="primary">Import character</button></div></form>';
 document.body.append(dlg);const $=id=>document.getElementById(id);let list=[],selected=null;
 function preview(){try{selected=list[Number($('transferChoice').value)];const m=match(selected,adapter.list());$('transferPreview').textContent=summary(selected);$('transferMatch').textContent=m.row?(m.kind==='id'?'Existing linked record: ':'Same name found; explicitly link to existing record: ')+m.row.name+'. Existing data is preserved unless you select a replacement below.':'New character: a separate record will be created.';$('transferGroups').replaceChildren();if(m.row)for(const g of adapter.groups){const label=document.createElement('label');label.style.cssText='display:flex;align-items:start;gap:8px;margin:8px 0';const cb=document.createElement('input');cb.type='checkbox';cb.value=g[0];cb.name='transferGroup';cb.style.width='auto';label.append(cb,document.createTextNode(g[1]));$('transferGroups').append(label);}else{const p=document.createElement('p');p.textContent=adapter.newNote;$('transferGroups').append(p);}$('transferIncomplete').hidden=selected.finished;$('transferAllow').checked=false;$('transferConfirm').disabled=false;$('transferConfirm').textContent=m.row?'Link / update existing':'Add character';$('transferError').textContent='';}catch(e){$('transferError').textContent=e.message;$('transferConfirm').disabled=true;}}
 function openData(data){list=read(data);if(!list.length)throw Error('No characters in the saved Lifepath library.');$('transferChoice').replaceChildren(...list.map((c,i)=>new Option(c.name+(c.finished?'':' (unfinished)'),String(i))));preview();dlg.showModal();}
 button.onclick=()=>file.click();file.onchange=async()=>{try{const f=file.files[0];if(f)openData(JSON.parse(await f.text()));}catch(e){adapter.error('Character import rejected: '+e.message);}finally{file.value='';}};
 if(root.CampaignCore&&!root.CampaignCore.validationMode){const shared=document.createElement('button');shared.type='button';shared.className='secondary';shared.textContent='Import saved Lifepath';button.after(shared);shared.onclick=()=>{try{const data=root.CampaignCore.read('lifepath');if(!data)throw Error('No saved Lifepath library on this browser.');openData(data);}catch(e){adapter.error(e.message);}};}
 $('transferChoice').onchange=preview;$('transferCancel').onclick=()=>dlg.close();$('transferForm').onsubmit=e=>{e.preventDefault();try{assert(selected,'Select a character.');assert(selected.finished||$('transferAllow').checked,'Confirm that this unfinished character is intentional.');const m=match(selected,adapter.list());const groups=new Set([...dlg.querySelectorAll('input[name=transferGroup]:checked')].map(x=>x.value));adapter.apply(selected,m,groups);dlg.close();}catch(err){$('transferError').textContent=err.message;}};
}
const api={ATTR,clone,dm,key,limits,read,pack,career,skillRows,benefitText,relationships,careerRows,match,install};if(typeof module!=='undefined')module.exports=api;else root.CharacterTransfer=api;
})(typeof window!=='undefined'?window:globalThis);
