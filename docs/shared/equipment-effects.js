/* Explicit, referee-approved equipment effects. No rulebook or campaign data embedded. */
(function(root){'use strict';
const Combat=root.CombatLoadout||(typeof require==='function'?require('./combat-loadout.js'):null);
const attributes=['STR','DEX','END','INT','EDU','SOC'];
const activations=['Inactive','Equipped','Installed','Active'];
const kinds={attribute:'Characteristic adjustment',skill:'Learned skill DM',expert:'Expert software (bandwidth)',task:'Conditional task DM',protection:'Armour protection',radiation:'Radiation protection',carry:'Carrying capacity (kg)'};
const blank=()=>({activation:'Inactive',hostCapacity:0,hostId:'',effects:[],wornQty:null,poweredSupport:false,container:''});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x), integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const norm=x=>String(x??'').trim().toLowerCase();
const esc=(root.TravellerUtils||(typeof require==='function'?require('./traveller-utils.js'):null)).escapeHTML;
const sign=(root.TravellerUtils||(typeof require==='function'?require('./traveller-utils.js'):null)).signed;
const dm=(root.TravellerRules||(typeof require==='function'?require('./traveller-rules.js'):null)).characteristicDM;
function validate(m,template=false){
 requireThat(object(m)&&activations.includes(m.activation)&&integer(m.hostCapacity,0,100)&&typeof m.hostId==='string'&&Array.isArray(m.effects)&&m.effects.length<=100,'Invalid equipment mechanics.');
 requireThat(!template||(m.activation==='Inactive'&&!m.hostId),'Catalogue effects must not activate or bind a specific host.');
 requireThat(m.wornQty==null||Number.isSafeInteger(m.wornQty)&&m.wornQty>=0,'Invalid worn quantity.');
 requireThat(m.poweredSupport===undefined||typeof m.poweredSupport==='boolean','Invalid powered armour setting.');
 requireThat(m.container===undefined||typeof m.container==='string','Invalid carrying container.');
 requireThat(!template||(m.wornQty==null&&!m.container),'Catalogue cannot specify worn quantities or a personal container.');
 let expertCount=0;
 for(const e of m.effects){requireThat(object(e)&&Object.hasOwn(kinds,e.kind)&&typeof e.target==='string'&&typeof e.note==='string'&&typeof e.stack==='boolean','Invalid equipment effect.');
  requireThat(e.kind!=='attribute'||attributes.includes(e.target),'Select a characteristic (STR, DEX, END, INT, EDU, SOC).');
  requireThat(!['skill','expert'].includes(e.kind)||e.target.trim()&&norm(e.target)!=='jack-of-all-trades','Enter an applicable skill (and speciality if needed).');
  requireThat(e.kind!=='task'||e.note.trim(),'Conditional task effects need a condition or explanation.');
  requireThat(!e.stack||['protection','radiation'].includes(e.kind),'Only explicit protective layers may stack.');
  const limits=e.kind==='expert'?[1,3]:['protection','radiation'].includes(e.kind)?[0,1000]:e.kind==='carry'?[-100,100]:[-20,20];
  requireThat(integer(e.value,...limits),'Invalid numeric equipment effect: '+kinds[e.kind]);
  if(e.kind==='expert')expertCount++;
 }
 requireThat(expertCount<=1,'Use one Expert program per equipment record.');return m;
}
function mechanics(e){return e?.inventory?.mechanics||blank();}
function owned(e){return e.qty>0&&['Confirmed','Purchased','Other'].includes(e.status)&&!e.inventory?.sale;}
function carried(e){return owned(e)&&e.availability==='Carried';}
function ready(e){return carried(e)&&e.inventory?.condition==='Serviceable'&&mechanics(e).activation!=='Inactive'&&(!armour(e)||wornQuantity(e)>0);}
function reason(e){if(!owned(e))return 'Not available / confirmed';if(e.availability!=='Carried')return 'Not carried';if(e.inventory?.condition!=='Serviceable')return 'Condition not serviceable';if(mechanics(e).activation==='Inactive')return 'Inactive';if(armour(e)&&wornQuantity(e)===0)return 'Armour not worn';return '';}
function numberStat(s){return typeof s==='string'&&/^\+?\d+(?:\.\d+)?$/.test(s.trim())&&Number.isFinite(Number(s))?Number(s):null;}
// The existing string-valued mass statistic is the portable source of truth.
// Only an explicit negligible marker invokes the Core Rulebook p. 97 approximation.
function massInfo(s){
 const text=norm(s);
 if(['negligible','negligible mass','negligible weight'].includes(text))return {mode:'negligible',unit:0.1};
 if(['zero mass','zero weight'].includes(text))return {mode:'zero',unit:0};
 const unit=typeof s==='string'?numberStat(s.trim().replace(/\s*kg$/i,'')):null;
 return {mode:unit===null?'unknown':unit===0?'zero':'listed',unit};
}
function massLabel(s){const m=massInfo(s);return m.mode==='negligible'?'Negligible (0.1 kg/unit)':m.mode==='zero'?'Zero mass (0 kg)':m.mode==='listed'?m.unit+' kg':'Unknown'+(typeof s==='string'&&s.trim()&&!/^unknown$/i.test(s.trim())?' — '+s.trim():'');}
// Compensated summation avoids accumulating floating-point errors across stacks.
function sumMass(values){let sum=0,correction=0;for(const value of values){const y=(value??0)-correction,t=sum+y;correction=(t-sum)-y;sum=t;}return sum;}
function exceedsMass(mass,limit){return mass-limit>8*Number.EPSILON*Math.max(1,Math.abs(mass),Math.abs(limit));}
function armour(e){return norm(e.category)==='armour';}
function wornQuantity(e){const m=mechanics(e);if(!carried(e)||!armour(e))return 0;return Math.min(e.qty,m.wornQty??(['Equipped','Active'].includes(m.activation)?1:0));}
function powered(e){return armour(e)&&carried(e)&&e.inventory?.condition==='Serviceable'&&mechanics(e).activation==='Active'&&(mechanics(e).poweredSupport===true||/\bbattle\s*dress\b/i.test(e.item));}
function loadRow(e,previewWorn){const {unit,mode:massMode}=massInfo(e.inventory?.stats?.mass),isCarried=carried(e),isArmour=armour(e),worn=isCarried&&isArmour?(previewWorn===undefined?wornQuantity(e):Math.max(0,Math.min(e.qty,previewWorn))):0,ratio=powered(e)?0:.25;
 const att=Combat.attachmentMass(e,massInfo), full=unit===null?null:(unit+att.unit)*e.qty, wornUnit=unit===null?null:(unit+att.unit)*ratio;
 return {id:e.id,name:e.item,qty:e.qty,unit:unit===null?null:unit+att.unit,massMode,full,wornUnit,worn,isArmour,isCarried,ratio,attachmentUnknown:att.unknown,attachmentMass:att.unit,availability:e.availability,container:mechanics(e).container||e.location||'',mass:!isCarried?0:unit===null?(att.unit?att.unit*((e.qty-worn)+ratio*worn):null):(massMode==='negligible'?((e.qty-worn)+ratio*worn)/10:unit*((e.qty-worn)+ratio*worn))+att.unit*((e.qty-worn)+ratio*worn)};}
function skillLabel(s,p){return s+(p?' ('+p+')':'');}
function matches(target,s,p){return norm(target)===norm(skillLabel(s,p));}
function strongest(values){return Math.max(0,...values)+Math.min(0,...values);}
// Core Rulebook pp. 100, 102: conditional values are totals, not bonuses.
function armourProtection(e,modified){
 const s=modified.base||{},raw=String(s.protection||'').trim();
 let general=numberStat(raw),laser=numberStat(s.protectionLaser),blade=numberStat(s.protectionBlade);
 const combined=raw.match(/^\+?(\d+)\s*\(\+?(\d+)\s+vs\.?\s+lasers?\s+only\)$/i);
 const only=raw.match(/^\+?(\d+)\s+vs\.?\s+(lasers?|blades?)\s+only$/i);
 if(combined){general=Number(combined[1]);laser??=Number(combined[2]);}
 if(only){general=0;if(/^laser/i.test(only[2]))laser??=Number(only[1]);else blade??=Number(only[1]);}
 const explicit=mechanics(e).effects.find(f=>f.kind==='protection');
 if(explicit)general=explicit.value;
 const delta=modified.adjustments.protection||0;
 const hits=numberStat(s.laserHits)||0;
 const add=v=>Math.max(0,v+delta);
 return {general:general===null?null:add(general),laser:laser===null?(general===null?null:add(general)):add(Math.max(general??0,laser-hits)),blade:blade===null?(general===null?null:add(general)):add(blade),layer:norm(s.armourLayer)==='reflec'||norm(e.item)==='reflec'?'reflec':'ordinary',explicitStack:!!explicit?.stack};
}
function armourProficiency(c,e){const requirement=String(e.inventory?.stats?.skill||'').trim();if(!requirement||norm(requirement)==='none'||requirement==='—')return {dm:0};const m=requirement.match(/^(.+?)\s+(\d+)$/);if(!m)return {dm:0,warning:'Unresolved armour skill requirement: '+requirement};const learned=(c.skills||[]).filter(x=>norm(x.skill)===norm(m[1]));const level=learned.length?Math.max(...learned.map(x=>x.level)):-1;return {dm:level<0?-3:-Math.max(0,Number(m[2])-level),requirement,level};}
function calculate(c,items=[],catalogue=root.MasterCatalogue?.all?.()||[]){
 const warnings=[],sources=[],hosts=new Map(),expertRows=[],effects=[],effective={...c.current},armourRows=[],proficiency=[];
 const lookup=new Map();for(const c of catalogue)if(!lookup.has(c.id))lookup.set(c.id,c);
 const modifiedById=new Map(items.map(e=>[e.id,Combat.effective(e,lookup)]));
 const definition=e=>lookup.get(e.inventory?.catalogueId);
 const tags=e=>definition(e)?.master?.tags||[];
 const builtIn=e=>tags(e).includes('expert-host')||norm(e.inventory?.stats?.hostInterface)==='built-in'||norm(e.item)==='wafer jack';
 const validItems=items.filter(e=>{try{validate(mechanics(e));return true;}catch(err){warnings.push(e.item+': '+err.message);return false;}});
 for(const e of validItems){const m=mechanics(e);const modified=modifiedById.get(e.id);warnings.push(...modified.warnings.map(w=>e.item+': '+w));if(m.activation!=='Inactive'&&!ready(e))warnings.push(e.item+': '+reason(e)+'. Effects disabled.');if(armour(e)&&wornQuantity(e)>0){const p=armourProficiency(c,e);if(p.warning)warnings.push(e.item+': '+p.warning);if(p.dm<0){proficiency.push({...p,item:e.item,itemId:e.id});warnings.push(e.item+': armour proficiency DM '+p.dm+' (p. 100).');}}
  if(!ready(e))continue;
  if((m.hostCapacity>0||definition(e)?.master?.family==='computer'||norm(e.inventory?.stats?.hostInterface)==='required')&&['Installed','Active'].includes(m.activation))hosts.set(e.id,{id:e.id,name:e.item,capacity:m.hostCapacity,used:0,programs:[],activeCount:0,interfaceActive:builtIn(e),builtIn:builtIn(e),unresolved:false});
  if(armour(e)&&wornQuantity(e)>0&&['Equipped','Active'].includes(m.activation)){const row=armourProtection(e,modified);armourRows.push({...row,item:e.item,itemId:e.id});if(row.general===null)warnings.push(e.item+': general protection unresolved.');}
  for(const [index,f] of m.effects.entries()){
   if(armour(e)&&['protection','radiation'].includes(f.kind)&&(!['Equipped','Active'].includes(m.activation)||wornQuantity(e)===0))continue;
   if(armour(e)&&f.kind==='protection')continue;
   if(armour(e)&&m.poweredSupport&&f.kind==='attribute'&&(m.activation!=='Active'||wornQuantity(e)===0))continue;
   if(Combat.weapon(e)&&Combat.config(e).readiness!=='Unspecified'&&!Combat.usable(e,validItems))continue;
   const row={...f,item:e.item,itemId:e.id,id:e.id+':'+index};
   if(armour(e)&&['protection','radiation'].includes(f.kind)&&m.effects.find(x=>x.kind===f.kind)===f)row.value=Math.max(0,f.value+(modified.adjustments[f.kind]||0));
   if(f.kind==='expert'){if(m.activation!=='Active'){warnings.push(e.item+': Expert program must be Active.');continue;}expertRows.push({...row,hostId:m.hostId});}else effects.push(row);
  }
  if(armour(e)&&wornQuantity(e)>0&&['Equipped','Active'].includes(m.activation))for(const kind of ['radiation']){
   if(m.effects.some(f=>f.kind===kind))continue;
   const n=numberStat(modified.stats[kind]);if(n!==null&&Number.isInteger(n))effects.push({kind,value:n,item:e.item,itemId:e.id,stack:false,note:'Recorded armour statistic',target:''});
  }
 }
 for(const e of validItems.filter(Combat.weapon))effects.push(...Combat.conditional(e,validItems,lookup,modifiedById.get(e.id)));
 // All active software on a host consumes processing, not just Expert (pp. 110–111).
 for(const program of validItems){const m=mechanics(program),def=definition(program),stats=program.inventory?.stats||{};
  if(!ready(program)||m.activation!=='Active')continue;
  const p=expertRows.find(x=>x.itemId===program.id),isSoftware=!!p||def?.master?.family==='software'||norm(program.category)==='software';
  if(!isSoftware)continue;
  const h=hosts.get(m.hostId),host=validItems.find(x=>x.id===m.hostId);
  if(!h||m.hostId===program.id){warnings.push(program.item+': No eligible installed/active host.');continue;}
  const issue=program.owner!==host.owner?'host belongs to another account':Number.isInteger(program.tl)&&Number.isInteger(host.tl)&&host.tl<program.tl?'Host TL below software TL':root.MasterCatalogue?.hostIssue(program,host,lookup)||'';
  if(issue){warnings.push(program.item+': '+issue+'; software benefits disabled.');continue;}
  const role=norm(stats.softwareRole),isInterface=role==='interface'||/^intelligent interface(?:\/1)?$/i.test(program.item)||def?.master?.tags?.includes('intelligent-interface');
  if(h.builtIn&&!p){warnings.push(program.item+': Wafer Jack is an Expert-only host.');continue;}
  const bandwidth=p?p.value:isInterface?1:numberStat(stats.bandwidth);
  if(bandwidth===null||!Number.isInteger(bandwidth)){h.unresolved=true;warnings.push(program.item+': active software bandwidth unknown.');continue;}
  const listed=numberStat(stats.bandwidth);if(p&&listed!==null&&listed!==p.value){h.unresolved=true;warnings.push(program.item+': Expert level and recorded bandwidth disagree.');continue;}
  h.used+=bandwidth;h.activeCount++;if(isInterface)h.interfaceActive=true;if(p)h.programs.push(p);
 }
 for(const h of hosts.values()){if(h.unresolved||h.used>h.capacity||h.capacity===0&&h.activeCount>1){warnings.push(h.name+': Bandwidth '+h.used+'/'+h.capacity+' exceeded or unresolved. All Expert programs on this host are disabled.');continue;}if(h.programs.length&&!h.interfaceActive){warnings.push(h.name+': Intelligent Interface required (p. 111). Expert benefits disabled.');continue;}effects.push(...h.programs);}
 for(const a of attributes){const list=effects.filter(e=>e.kind==='attribute'&&e.target===a);effective[a]=Math.max(0,Math.min(99,c.current[a]+strongest(list.map(e=>e.value))));if(list.length)sources.push(...list);}
 const layers={};for(const k of ['protection','radiation']){const list=effects.filter(e=>e.kind===k);const ordinary=list.filter(e=>!e.stack),stacked=list.filter(e=>e.stack);layers[k]={value:Math.max(0,...ordinary.map(e=>e.value))+stacked.reduce((n,e)=>n+e.value,0),sources:list};if(ordinary.length>1)warnings.push('Multiple '+k+' sources: only highest non-stacking value used. Confirm layering.');}
 // Ordinary armour does not stack. Reflec may be layered with another suit (p. 102).
 const ordinary=armourRows.filter(r=>r.layer!=='reflec'&&!r.explicitStack),reflec=armourRows.filter(r=>r.layer==='reflec'),approved=armourRows.filter(r=>r.layer!=='reflec'&&r.explicitStack);
 if(ordinary.length+effects.filter(e=>e.kind==='protection'&&!e.stack).length>1)warnings.push('Multiple ordinary armour layers: only the highest protection is counted; review worn loadout (p. 100).');
 if(reflec.length>1)warnings.push('Multiple Reflec layers: only one layer counted.');
 if(approved.length)warnings.push('Explicit Referee-approved armour layering in use.');
 const nonArmour=effects.filter(e=>e.kind==='protection');
 const protectionFor=kind=>Math.max(0,...ordinary.map(r=>r[kind]??0),...nonArmour.filter(r=>!r.stack).map(r=>r.value))+Math.max(0,...reflec.map(r=>r[kind]??0))+approved.reduce((n,r)=>n+(r[kind]??0),0)+nonArmour.filter(r=>r.stack).reduce((n,r)=>n+r.value,0);
 const protectionByType=Object.fromEntries(['general','laser','blade'].map(k=>[k,protectionFor(k)]));
 layers.protection={value:protectionByType.general,sources:[...armourRows.map(r=>({kind:'protection',value:r.general??0,item:r.item,itemId:r.itemId,stack:r.layer==='reflec'||r.explicitStack})),...nonArmour]};
 const armourPenalty=Math.min(0,...proficiency.map(p=>p.dm));
 const loadRows=items.filter(owned).map(e=>loadRow(e));
 const mass=sumMass(loadRows.map(r=>r.mass)),unknown=loadRows.filter(r=>r.isCarried&&(r.unit===null||r.attachmentUnknown.length)).map(r=>r.name+(r.attachmentUnknown.length?' (attachment mass: '+r.attachmentUnknown.join(', ')+')':''));
 const athletics=['Strength','Endurance'].reduce((n,p)=>n+Math.max(0,...(c.skills||[]).filter(s=>s.skill==='Athletics'&&s.specialty===p).map(s=>s.level)),0);
 const limit=Math.max(0,effective.STR+effective.END+athletics+strongest(effects.filter(e=>e.kind==='carry').map(e=>e.value)));
 return {catalogue,modifiedById,effective,effects,sources,layers,armourRows,protectionByType,armourPenalty,proficiency,hosts:[...hosts.values()],warnings,mass,unknown,limit,items,loadRows};
}
function check(model,{skill, specialty='',attribute,learned,baseSkillDM,conditionalId=''}){
 let sd=baseSkillDM,source='';const applicable=[];
 if(skill!=='Characteristic only'&&skill!=='Jack-of-all-Trades')for(const e of model.effects){if(!matches(e.target,skill,specialty))continue;
  if(e.kind==='skill'&&learned>=0)applicable.push({e,dm:baseSkillDM+e.value});
  if(e.kind==='expert'&&['INT','EDU'].includes(attribute))applicable.push({e,dm:learned>=0?baseSkillDM+1:e.value-1});
 }
 // Positive equipment skill benefits do not stack; explicit penalties are retained.
 const positive=applicable.filter(x=>x.dm>=baseSkillDM).sort((a,b)=>b.dm-a.dm)[0];const negative=applicable.filter(x=>x.dm<baseSkillDM).sort((a,b)=>a.dm-b.dm)[0];
 if(positive){sd=positive.dm;source=positive.e.item;}if(negative){sd+=negative.dm-baseSkillDM;source+=(source?' + ':'')+negative.e.item;}
 const conditional=model.effects.filter(e=>e.kind==='task'&&(!e.target.trim()||matches(e.target,skill,specialty)));
 const chosen=conditional.find(e=>e.id===conditionalId);const ad=attribute==='None'?0:dm(model.effective[attribute]);
 return {skillDM:sd,attributeDM:ad,conditionalDM:chosen?.value||0,source,conditional,chosen};
}
function forCharacter(c,snapshot,index){try{const core=root.CampaignCore,r=snapshot===undefined?core.read('resourceCommand'):snapshot,match=core.accountMatch(c,r);const lookup=index||core.resourceIndex?.(r);const model=calculate(c,match.account?(lookup?lookup.equipmentByOwner.get(match.account.id)||[]:r.equipment.filter(e=>e.owner===match.account.id)):[],r?.catalogue||[]);model.resourceSnapshot=r;model.link=match.method;model.loadKnown=!!match.account;if(!match.account)model.warnings.push('No unique resource account. Link it in Resource Command.');return model;}catch(e){const m=calculate(c,[],[]);m.resourceSnapshot=null;m.loadKnown=false;m.warnings.push('Equipment unavailable: '+e.message);return m;}}
function describe(f){return kinds[f.kind]+(f.target?' · '+f.target:'')+' · '+(f.kind==='expert'?f.value+' bandwidth':sign(f.value))+(f.stack?' · additive layer':'')+(f.note?' · '+f.note:'');}
function panel(c,model=forCharacter(c)){
 const items=model.items.filter(owned), weapons=items.filter(e=>e.inventory?.stats?.damage||norm(e.category)==='weapon'||norm(e.category)==='blade');
 const stat=(title,v)=>`<div><small>${esc(title)}</small><strong>${esc(v)}</strong></div>`;
 const mass=model.mass.toLocaleString('en-US',{maximumFractionDigits:2});
 return `<section class="panel equipment-effects-panel" id="effectiveEquipment"><div class="panel-head"><div><h3>Equipment effects & combat reference</h3><p>Derived from Resource Command · ${esc(model.link||'')}</p></div><a href="../Traveller_Resource_App/index.html">Configure equipment</a></div><div class="core-metrics">${stat('General protection',model.layers.protection.value)}${stat('Laser protection',model.protectionByType.laser)}${stat('Blade protection',model.protectionByType.blade)}${stat('Armour proficiency DM',sign(model.armourPenalty))}${stat('Radiation protection',model.layers.radiation.value)}${stat('Known carried mass',mass+' kg'+(model.unknown.length?' + unknown':''))}${stat('Unpenalised load',model.limit+' kg')}</div><p>${exceedsMass(model.mass,2*model.limit)?'Known load exceeds twice the limit. Referee review required.':exceedsMass(model.mass,model.limit)?'Known load exceeds the limit; physical actions normally DM−2.':'Known load is within the limit.'} ${model.unknown.length?'Missing mass: '+esc(model.unknown.join(', '))+'.':''} See Encumbrance & physical condition for per-item mass and check penalties.</p>${model.warnings.map(w=>`<p class="warn-text">${esc(w)}</p>`).join('')}<h3>Active mechanical effects</h3>${(model.effects.length||model.armourRows.length)?[...model.effects,...model.layers.protection.sources.filter(e=>model.armourRows.some(r=>r.itemId===e.itemId)).map(e=>({...e,target:'',note:'Worn armour; see typed protection above'}))].map(e=>`<div class="effect-line"><strong>${esc(e.item)}</strong><span>${esc(describe(e))}</span></div>`).join(''):'<p>No active equipment effects. Configure activation and effects in Resource Command.</p>'}${model.hosts.map(h=>`<p>${esc(h.name)} · Bandwidth ${h.used}/${h.capacity}${h.used>h.capacity?' · Over capacity':''}</p>`).join('')}<h3>Weapon reference</h3><div class="core-gear">${weapons.map(e=>{const s=e.inventory?.stats||{};return `<details><summary>${esc(e.item)} · ${esc(s.damage||'Damage unknown')} · ${esc(s.range||'Range unknown')}</summary><p>${esc(e.availability)} · ${esc(mechanics(e).activation)} · ${esc(e.inventory?.condition||'Unknown')}</p>${['skill','traits','capacity','effect'].filter(k=>s[k]).map(k=>`<p>${esc(k)}: ${esc(s[k])}</p>`).join('')}${(e.inventory?.attachments||[]).map(a=>`<p>${esc(a.name)} · ${esc(a.status)} · ${esc(a.effect)}</p>`).join('')}${e.inventory?.remaining!=null?`<p>Remaining: ${esc(e.inventory.remaining)} ${esc(e.inventory.remainingUnit)}</p>`:''}</details>`;}).join('')||'<p>No weapons recorded.</p>'}</div><p class="foot">Weapons and attachments are references, not automatic attack bonuses. Learned skills and training remain unchanged. Conditional task DMs require selection for each check.</p></section>`;
}
root.EquipmentEffects={attributes,activations,kinds,blank,validate,mechanics,ready,calculate,check,forCharacter,describe,panel,dm,sign,loadRow,wornQuantity,powered,massInfo,massLabel,sumMass,exceedsMass,armourProtection,armourProficiency};
if(typeof module!=='undefined')module.exports=root.EquipmentEffects;
})(globalThis);
