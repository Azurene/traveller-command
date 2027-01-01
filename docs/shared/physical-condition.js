/* Encumbrance, fatigue and gravity (Core Rulebook Update 2022, pp. 80–81, 97–98, 100).
   Condition events are owned by Character Command; clock references never change campaign time. */
(function(root){'use strict';
const hour=3600, day=24*hour, week=7*day;
const activities=['awake','heavy','rest'];
const req=(ok,msg)=>{if(!ok)throw Error(msg);};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const natural=x=>Number.isSafeInteger(x)&&x>=0;
const text=x=>typeof x==='string';
const esc=(root.TravellerUtils||(typeof require==='function'?require('./traveller-utils.js'):null)).escapeHTML;
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
const duration=s=>`${Math.floor(s/day)}d ${Math.floor(s%day/hour)}h ${Math.floor(s%hour/60)}m ${s%60}s`;
const blank=()=>({events:[]});
function validate(p){req(obj(p)&&Array.isArray(p.events),'Invalid physical condition.');const refs=new Set();let sum=0,melee=0;
 for(const e of p.events){req(obj(e)&&text(e.session)&&text(e.note)&&text(e.recordedAt),'Invalid physical condition event.');
  if(e.kind==='activity'){req(activities.includes(e.activity)&&natural(e.seconds)&&e.seconds>0&&natural(e.end)&&e.end<=99&&text(e.clockRef),'Invalid activity.');sum+=e.seconds;req(Number.isSafeInteger(sum),'Activity duration overflow.');if(e.clockRef){req(!refs.has(e.clockRef),'Clock interval already allocated to this Traveller.');refs.add(e.clockRef);}}
  else if(e.kind==='melee'){req(natural(e.count)&&e.count>0&&natural(e.end)&&e.end<=99,'Invalid melee count.');melee+=e.count;req(Number.isSafeInteger(melee),'Melee count overflow.');}
  else if(e.kind==='gravity'){req(typeof e.g==='number'&&Number.isFinite(e.g)&&e.g>=0&&e.g<=100&&natural(e.required)&&e.required<=6*week,'Invalid gravity setting.');}
  else req(['endCombat','fatigue'].includes(e.kind),'Unknown physical condition event.');
 }return p;
}
function migrate(d){for(const c of d.characters){c.physicalCondition??=blank();validate(c.physicalCondition);}return d;}
function gravityBand(g){return g>=1.4?'High':g<=.7?'Low':'Normal';}
function gravityDuration(g,roll,hasAthletics){req(Number.isInteger(roll)&&roll>=1&&roll<=6,'Enter a 1D result (1–6).');return gravityBand(g)==='Normal'?0:roll*(hasAthletics?day:week);}
function derive(p=blank()){validate(p);const s={awake:0,heavy:0,melee:0,fatigued:false,causes:[],gravity:1,gravityRemaining:0};
 const fatigue=cause=>{s.fatigued=true;if(!s.causes.includes(cause))s.causes.push(cause);};
 for(const e of p.events){switch(e.kind){
 case 'activity':s.gravityRemaining=Math.max(0,s.gravityRemaining-e.seconds);if(e.activity==='rest'){s.awake=s.heavy=s.melee=0;s.fatigued=false;s.causes=[];break;}s.awake+=e.seconds;if(e.activity==='heavy')s.heavy+=e.seconds;if(s.awake>(e.end+18)*hour)fatigue('Awake too long');if(s.heavy>e.end*hour)fatigue('Heavy labour');break;
 case 'melee':s.melee+=e.count;if(s.melee>e.end)fatigue('Consecutive melee attacks');break;
 case 'endCombat':s.melee=0;break;
 case 'fatigue':fatigue('Referee marked fatigue');break;
 case 'gravity':s.gravity=e.g;s.gravityRemaining=e.required;break;
 }}return s;
}
function loadStatus(model){if(root.EquipmentEffects.exceedsMass(model.mass,model.limit*2))return 'Over maximum';if(root.EquipmentEffects.exceedsMass(model.mass,model.limit))return 'Encumbered';if(model.unknown.length||model.loadKnown===false)return 'Incomplete';return 'Unencumbered';}
function penalties(model,s,{physical=false,skillCheck=true}={}){const encumbrance=physical&&root.EquipmentEffects.exceedsMass(model.mass,model.limit)?-2:0,fatigue=s.fatigued?-2:0,gravity=skillCheck&&s.gravityRemaining>0&&(gravityBand(s.gravity)==='High'||gravityBand(s.gravity)==='Low'&&physical)?-1:0;const armour=model.armourPenalty||0;return {encumbrance,fatigue,gravity,armour,total:encumbrance+fatigue+gravity+armour};}
function clockRef(e){return e.id?'id:'+e.id:JSON.stringify([e.recordedAt??'',e.sessionId??'',e.previousElapsed,e.seconds,e.reason]);}
function clockOptions(p,tracker){const used=new Set(p.events.filter(e=>e.kind==='activity'&&e.clockRef).map(e=>e.clockRef));return (tracker?.clock?.history||[]).filter(e=>natural(e.seconds)&&e.seconds>0&&!used.has(clockRef(e))).reverse();}
function missingClockRefs(p,tracker){const refs=new Set((tracker?.clock?.history||[]).map(clockRef));return p.events.filter(e=>e.kind==='activity'&&e.clockRef&&!refs.has(e.clockRef));}
function activity(p,model,{activity,seconds,clockRef:ref='',end=model.effective.END,session='',note='',recordedAt=new Date().toISOString()}){
 // A known overload counts as heavy labour even when the Referee selected ordinary awake time.
 if(activity==='awake'&&root.EquipmentEffects.exceedsMass(model.mass,model.limit))activity='heavy';
 const e={kind:'activity',activity,seconds,clockRef:ref,end,session,note,recordedAt};validate({events:[...p.events,e]});return e;
}
function panel(c,model){const p=c.physicalCondition||blank(),s=derive(p),status=loadStatus(model),end=model.effective.END,tracker=readTracker(),missing=missingClockRefs(p,tracker);
 const stat=(label,value)=>`<div><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`;
 const rows=model.loadRows.map(r=>`<tr><td class="wrap">${esc(r.name)}<small>${esc(r.availability)}${r.container?' · '+esc(r.container):''}${r.attachmentMass?' · includes '+fmt(r.attachmentMass)+' kg accessories per unit':''}${r.attachmentUnknown?.length?' · unresolved accessory mass: '+esc(r.attachmentUnknown.join(', ')):''}</small></td><td>${r.qty}</td><td>${r.unit===null?'Unknown':fmt(r.unit)+' kg'+(r.massMode==='negligible'?' (negligible)':r.massMode==='zero'?' (zero)':'')}</td><td>${!r.isArmour?'—':r.wornUnit===null?'Unknown':fmt(r.wornUnit)+' kg'}</td><td>${r.worn}</td><td>${r.mass===null?'Unknown':fmt(r.mass)+' kg'+(r.isCarried&&r.unit===null?' + unknown':'')}</td><td>${r.isCarried&&r.isArmour?`<input aria-label="Preview worn quantity for ${esc(r.name)}" data-preview-worn="${esc(r.id)}" type="number" min="0" max="${r.qty}" step="1" value="${r.worn}">`:'—'}</td></tr>`).join('');
 const last=p.events.slice(-12).reverse().map(e=>`<p>${esc(e.session)} · ${esc(eventLabel(e))}${e.note?' · '+esc(e.note):''}</p>`).join('');
 return `<section class="panel physical-panel" id="physicalCondition"><div class="panel-head"><div><h3>Encumbrance & physical condition</h3><p>Core Rulebook pp. 80–81, 97–98, 100 · Referee-controlled activities</p></div><a href="../Traveller_Resource_App/index.html">Manage actual equipment</a></div><div class="core-metrics">${stat('Normal capacity',fmt(model.limit)+' kg')}${stat('Maximum capacity',fmt(model.limit*2)+' kg')}${stat('Known carried mass',fmt(model.mass)+' kg'+(model.unknown.length?' + unknown':''))}${stat('Load status',status)}</div>
 <p class="${root.EquipmentEffects.exceedsMass(model.mass,model.limit)||status==='Incomplete'?'warn-text':''}">${root.EquipmentEffects.exceedsMass(model.mass,model.limit*2)?'Beyond the standard carrying allowance; Referee intervention required. ':''}${root.EquipmentEffects.exceedsMass(model.mass,model.limit)?'Physical actions DM−2; awake time under this load counts as heavy labour. ':''}${status==='Incomplete'||model.unknown.length?'Mass data incomplete: '+esc(model.unknown.join(', ')||'no linked resource account')+'. ':''} Capacity uses effective STR + END + Athletics (Strength/Endurance) levels and approved equipment modifiers.</p>
 <h3>Carried vs. worn equipment</h3><p>Negligible items count as 0.1 kg each (10 per kg); unknown mass remains flagged. Only the specified worn armour units receive the reduction. Stored items contribute zero. Powered and active Battle Dress (or an approved equivalent) contributes zero when worn.</p><div class="table-wrap"><table class="load-table"><thead><tr><th>Item / container</th><th>Qty</th><th>Carried / unit</th><th>Worn / unit</th><th>Actually worn</th><th>Actual load</th><th>Preview worn</th></tr></thead><tbody>${rows||'<tr><td colspan="7">No inventory records.</td></tr>'}</tbody></table></div><div class="physical-preview"><strong id="loadPreview">Preview: ${fmt(model.mass)} kg${model.unknown.length?' + unknown':''}</strong><button type="button" class="secondary" data-condition="previewReset">Reset preview</button></div><p class="foot">Preview changes are hypothetical; they do not change equipment, protection, fatigue or checks. To change actual worn quantities, use Resource Command → Stats & effects. Containers are descriptive; their own mass must be recorded separately.</p>
 <h3>Fatigue & activity</h3><div class="core-metrics">${stat('Fatigue',s.fatigued?'Fatigued (DM−2)':'Not fatigued')}${stat('Awake',duration(s.awake)+' / '+(end+18)+'h')}${stat('Heavy labour',duration(s.heavy)+' / '+end+'h')}${stat('Consecutive melee',s.melee+' / '+end)}</div><p>${esc(s.causes.join(' · ')||'Fatigue begins only after exceeding a threshold.')} Adequate rest clears fatigue; the Referee decides when rest is sufficient.</p>
 <div class="actions"><button type="button" class="primary" data-condition="activity">Log activity / allocate clock time</button><button type="button" class="secondary" data-condition="melee">Log melee attacks</button><button type="button" class="secondary" data-condition="endCombat">End melee sequence</button><button type="button" class="secondary" data-condition="fatigue">Mark fatigued</button></div>
 <h3>Gravity & acclimatisation</h3><div class="core-metrics">${stat('Gravity',fmt(s.gravity)+' G · '+gravityBand(s.gravity))}${stat('Acclimatisation',s.gravityRemaining?duration(s.gravityRemaining):'No penalty')}</div><p>${s.gravityRemaining?gravityBand(s.gravity)==='High'?'DM−1 to skill checks.':'DM−1 to physical skill checks.':'No gravity skill DM.'} No automatic gravity multiplier to carrying capacity. Zero-G movement and other hazards remain Referee decisions.</p><button type="button" class="secondary" data-condition="gravity">Set gravity / acclimatisation</button>
 ${missing.length?`<p class="warn-text">${missing.length} logged clock allocation(s) no longer exist in Campaign Tracker (undo/reset/restore). Review activity history and undo affected entries or restore a consistent backup. No condition history was silently removed.</p>`:''}<details><summary>Physical condition history (${p.events.length})</summary>${last||'<p>No activity recorded.</p>'}${p.events.length>12?'<p>Latest 12 shown; full history in JSON.</p>':''}<button type="button" class="secondary" data-condition="undo" ${p.events.length?'':'disabled'}>Undo last condition event</button></details></section>`;
}
function readTracker(){try{return root.CampaignCore?.read('campaignTracker')||null;}catch{return null;}}
function eventLabel(e){switch(e.kind){case 'activity':return e.activity+' · '+duration(e.seconds)+(e.clockRef?' · clock allocation':' · manual');case 'melee':return e.count+' melee attack(s)';case 'endCombat':return 'Ended melee sequence';case 'fatigue':return 'Marked fatigued';case 'gravity':return e.g+' G · '+duration(e.required)+' acclimatisation';}}
root.PhysicalCondition={blank,validate,migrate,derive,gravityBand,gravityDuration,loadStatus,penalties,clockRef,clockOptions,missingClockRefs,activity,panel,readTracker,eventLabel,duration};
if(typeof module!=='undefined')module.exports=root.PhysicalCondition;
})(globalThis);
