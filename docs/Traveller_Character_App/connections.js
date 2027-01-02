/* Character Command: persistent directional relationships. */
'use strict';
const Connections = (() => {
  const types = ['Ally','Contact','Rival','Enemy','Acquaintance','Colleague','Family','Employer','Other'];
  const directions = ['outgoing','incoming','mutual','undirected','asymmetric'];
  const directionLabels = {outgoing:'Outgoing →',incoming:'Incoming ←',mutual:'Mutual ↔',undirected:'Undirected —',asymmetric:'Independent both ways'};
  const arrow = (d,flip=false) => ({outgoing:flip?'←':'→',incoming:flip?'→':'←',mutual:'↔',undirected:'—',asymmetric:'⇄'})[d||'outgoing'];
  const statuses = ['Active','Estranged','Missing','Deceased','Severed','Unknown'];
  const textFields = ['name','type','status','origin','established','establishedDate','occupation','affiliation','location','favors','knownNotes','gmNotes','targetId','importKey'];
  const uid = () => globalThis.crypto?.randomUUID?.() || 'rel-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const norm = s => s.trim().toLowerCase();
  const check = (ok,msg) => { if(!ok) throw Error(msg); };
  const score = v => v===null || (Number.isInteger(v)&&v>=0&&v<=5);
  const reverseFields=['type','status','favors','knownNotes','gmNotes'];
  const blankReverse=()=>({type:'Contact',status:'Active',trust:null,loyalty:null,known:false,favors:'',knownNotes:'',gmNotes:''});
  const sides=r=>r.direction==='asymmetric'?[{...r,direction:'outgoing'},{...r,...Object.fromEntries(Object.keys(blankReverse()).map(k=>[k,r.reverse[k]])),direction:'incoming'}]:[r];
  const directionOptions=d=>directions.map(k=>`<option value="${k}" ${k===d?'selected':''}>${directionLabels[k]}</option>`).join('');
  const npcFields=['name','occupation','affiliation','location','status','contact','gmNotes','sourceId'];
  function migrate(d){
    d.npcDirectory ??= [];
    check(Array.isArray(d.npcDirectory),'Invalid shared NPC directory.');
    const npcIds=new Set(), sourceIds=new Set();
    for(const n of d.npcDirectory){
      check(n&&typeof n==='object'&&!Array.isArray(n),'Invalid shared NPC.');
      check(typeof n.id==='string'&&n.id.trim()&&!npcIds.has(n.id),'Invalid or duplicate NPC ID.'); npcIds.add(n.id);
      check(npcFields.every(k=>typeof n[k]==='string')&&n.name.trim()&&n.status.trim(),'Invalid shared NPC fields.');
      if(n.sourceId){check(!sourceIds.has(n.sourceId),'Duplicate Foundry NPC ID.');sourceIds.add(n.sourceId);}
    }
    const ids=new Set(), relIds=new Set();
    for(const c of d.characters){
      c.dossierId ??= uid();
      check(typeof c.dossierId==='string'&&c.dossierId.trim()&&!ids.has(c.dossierId),'Invalid or duplicate dossier ID.'); ids.add(c.dossierId);
      c.connections ??= [];
      check(Array.isArray(c.connections),'Invalid connections for '+c.name);
      const linkedNpcs=new Set();
      for(const r of c.connections){
        check(r&&typeof r==='object'&&!Array.isArray(r),'Invalid connection.');
        check(typeof r.id==='string'&&r.id.trim()&&!relIds.has(r.id),'Invalid or duplicate connection ID.'); relIds.add(r.id);
        check(textFields.every(k=>typeof r[k]==='string')&&r.name.trim()&&r.type.trim()&&statuses.includes(r.status)&&['Career','Campaign'].includes(r.origin),'Invalid connection fields.');
        check(typeof r.known==='boolean'&&typeof r.archived==='boolean'&&score(r.trust)&&score(r.loyalty),'Invalid connection settings.');
        check(r.targetId!==c.dossierId,'A connection cannot link to its own dossier.');
        r.direction ??= 'outgoing';
        check(directions.includes(r.direction),'Invalid relationship direction.');
        r.reverse ??= null;
        if(r.reverse!==null){const v=r.reverse;check(v&&typeof v==='object'&&!Array.isArray(v)&&reverseFields.every(k=>typeof v[k]==='string')&&v.type.trim()&&statuses.includes(v.status)&&score(v.trust)&&score(v.loyalty)&&typeof v.known==='boolean','Invalid reverse relationship.');}
        check(r.direction!=='asymmetric'||r.reverse!==null,'Independent relationship requires reverse details.');
        r.npcId ??= '';
        check(typeof r.npcId==='string'&&(!r.npcId||npcIds.has(r.npcId)),'Connection points to a missing shared NPC.');
        check(!(r.npcId&&r.targetId),'A connection cannot link to both an NPC and a Traveller.');
        if(r.npcId){check(!linkedNpcs.has(r.npcId),'Duplicate relationship to a shared NPC for '+c.name);linkedNpcs.add(r.npcId);}
        check(Array.isArray(r.history)&&r.history.every(h=>h&&['session','date','action','detail'].every(k=>typeof h[k]==='string')),'Invalid connection history.');
      }
    }
    for(const c of d.characters) for(const r of c.connections) check(!r.targetId||ids.has(r.targetId),'Connection points to a missing dossier.');
    return d;
  }
  function blank(){return {id:uid(),name:'',type:'Contact',status:'Active',origin:'Campaign',established:'',establishedDate:'',occupation:'',affiliation:'',location:'',favors:'',knownNotes:'',gmNotes:'',targetId:'',npcId:'',importKey:'',direction:'outgoing',reverse:null,known:false,archived:false,trust:null,loyalty:null,history:[]};}
  function event(session,action,detail){return {session,date:new Date().toISOString(),action,detail};}
  function importCareer(target,source,session){
    target.connections ??= [];
    let added=0;
    for(const item of source.connections){
      const name=item.name.trim()||'Unnamed connection', type=item.type.trim();
      const key=JSON.stringify([norm(item.name),norm(type),norm(item.note||'')]);
      if(target.connections.some(r=>r.importKey===key || (norm(r.name)===norm(name)&&(r.npcId||norm(r.type)===norm(type)))))continue;
      const r={...blank(),name,type,origin:'Career',established:'Character creation',known:true,knownNotes:item.note||'',importKey:key};
      r.history.push(event(session,'Career connection imported','Imported from Lifepath.'));target.connections.push(r);added++;
    }
    return added;
  }
  let connectionIndexCache=null;
  function resetIndex(){connectionIndexCache=null;}
  function connectionIndex(){
    if(connectionIndexCache)return connectionIndexCache;
    const rows=[],byNpc=new Map(),byDossier=new Map(),npcById=new Map();
    for(const c of state.characters){byDossier.set(c.dossierId,c);for(const r of c.connections||[]){const row={c,r};rows.push(row);if(r.npcId){const list=byNpc.get(r.npcId)||[];list.push(row);byNpc.set(r.npcId,list);}}}
    for(const n of state.npcDirectory||[])npcById.set(n.id,n);
    return connectionIndexCache={rows,byNpc,byDossier,npcById};
  }
  const find = id => connectionIndex().byDossier.get(id);
  const npcList = () => state.npcDirectory ??= [];
  const findNpc = id => connectionIndex().npcById.get(id);
  const nameOf = r => find(r.targetId)?.name || findNpc(r.npcId)?.name || r.name;
  const npcAction = (a,label,n,cls='small-btn') => btn('conn-npc-'+a,label,n?`data-npc="${esc(n.id)}"`:'',cls);
  const npcLabel = n => n.name + (n.affiliation?' · '+n.affiliation:'') + ' ['+n.id.slice(-8)+']';
  const npcOption = (n,sel) => `<option value="${esc(n.id)}" ${n.id===sel?'selected':''}>${esc(npcLabel(n))}</option>`;
  const npcRows = n => connectionIndex().byNpc.get(n.id)||[];
  const duplicateNpc = (c,id,except) => c.connections.some(r=>r!==except&&r.npcId===id);
  const sameUnlinked = (c,n,except) => c.connections.some(r=>r!==except&&!r.npcId&&!r.targetId&&norm(r.name)===norm(n.name));
  const all = () => connectionIndex().rows;
  const tone = r => ['Enemy','Rival'].includes(r.type)?'bad':['Ally','Contact'].includes(r.type)?'good':'warn';
  const attr = (c,r) => `data-owner="${esc(c.dossierId)}"${r?` data-rel="${esc(r.id)}"`:''}`;
  const action = (a,label,c,r,cls='small-btn') => btn('conn-'+a,label,attr(c,r),cls);
  const detail = (label,value) => value?`<div><span class="muted">${label}: </span>${esc(value)}</div>`:'';
  function card(c,r,incoming=false,showOwner=false){
    const target=find(r.targetId), npc=findNpc(r.npcId);
    return `<details class="connection-card${r.archived?' archived':''}"><summary class="connection-summary"><div><strong>${esc(incoming?c.name:nameOf(r))}</strong><small>${esc(c.name)} ${arrow(r.direction)} ${esc(nameOf(r))} · ${esc(r.status)} · ${r.known?'Known to owner':'GM only'}</small></div><span class="pill ${tone(r)}">${esc(r.type)}${r.direction==='asymmetric'?' / '+esc(r.reverse.type):''}</span></summary><div class="connection-card-body">
      <div class="connection-tags"><span class="pill">${esc(r.status)}</span><span class="pill">${esc(r.origin)}</span><span class="pill ${r.known?'good':'warn'}">${r.direction==='asymmetric'?'Outgoing · ':''}${r.known?'Known to owner':'GM only'}</span>${r.archived?'<span class="pill">Archived</span>':''}${npc?'<span class="pill good">Shared NPC</span>':''}</div>
      <div class="connection-details">${detail('Established', [r.established,r.establishedDate].filter(Boolean).join(' · '))}${npc?`${detail('Shared NPC occupation',npc.occupation)}${detail('Shared NPC affiliation',npc.affiliation)}${detail('Shared NPC location',npc.location)}${detail('Shared NPC status',npc.status)}${detail('Contact details',npc.contact)}${r.name!==npc.name?detail('Recorded / known name',r.name):''}${detail('Relationship-specific occupation',r.occupation)}${detail('Relationship-specific affiliation',r.affiliation)}${detail('Relationship-specific location',r.location)}`:`${detail('Occupation',r.occupation)}${detail('Affiliation',r.affiliation)}${detail('Location',r.location)}`}${detail('Favors / obligations',r.favors)}${detail('Trust',r.trust===null?'':r.trust+'/5')}${detail('Loyalty',r.loyalty===null?'':r.loyalty+'/5')}${detail('Known information',r.knownNotes)}${r.gmNotes?`<div class="connection-secret"><strong>Referee notes</strong><div>${esc(r.gmNotes)}</div></div>`:''}</div>
      ${r.direction==='asymmetric'?reverseCard(r.reverse):''}
      <details><summary>Relationship history (${r.history.length})</summary>${r.history.slice().reverse().map(h=>`<div class="connection-event"><strong>${esc(h.action)}</strong> · ${esc(h.session)}<p>${esc(h.detail)}</p></div>`).join('')||'<p>No interactions recorded.</p>'}</details>
      <div class="actions connection-actions">${action('edit','Edit',c,r)}${action('log','Log interaction',c,r)}${action('archive',r.archived?'Restore':'Archive',c,r)}${action('delete','Delete',c,r,'danger-button')}${incoming||showOwner?action('open','Open owner dossier',c):''}${!incoming&&target?action('open','Open linked dossier',target):''}${npc?npcAction('view','View shared NPC',npc):!r.targetId?action('promote-foundry','Create or link Foundry NPC',c,r):''}</div></div></details>`;
  }
  function reverseCard(v){return `<div class="reverse-details connection-details"><h3>Incoming side · ${esc(v.type)}</h3>${detail('Status',v.status)}${detail('Visibility',v.known?'Known to owner':'GM only')}${detail('Trust',v.trust===null?'':v.trust+'/5')}${detail('Loyalty',v.loyalty===null?'':v.loyalty+'/5')}${detail('Favors / obligations',v.favors)}${detail('Known information',v.knownNotes)}${v.gmNotes?`<div class="connection-secret"><strong>Incoming Referee notes</strong><div>${esc(v.gmNotes)}</div></div>`:''}</div>`;}
  function network(c,rows){
    const active=rows.filter(x=>!x.r.archived);
    if(!active.length)return '';
    // A hub-and-spoke map, laid out as accessible buttons instead of a dense canvas.
    return `<div class="connection-map"><div class="connection-hub">${esc(c.name)}<small>Selected Traveller</small></div><div class="connection-spokes">${active.map(({c:owner,r})=>{const incoming=owner!==c;const target=incoming?owner:find(r.targetId);return `<div class="connection-spoke"><span aria-hidden="true">${arrow(r.direction,incoming)}</span>${target?action('open',esc(target.name),target):findNpc(r.npcId)?npcAction('view',esc(nameOf(r)),findNpc(r.npcId)):`<span class="connection-node">${esc(nameOf(r))}</span>`}<small>${esc(r.type)}${r.direction==='asymmetric'?' / '+esc(r.reverse.type):''} · ${esc(directionLabels[incoming&&r.direction==='outgoing'?'incoming':incoming&&r.direction==='incoming'?'outgoing':r.direction||'outgoing'])}</small></div>`;}).join('')}</div></div>`;
  }
  function dossier(c){
    resetIndex();
    const rows=all().filter(x=>x.c===c||x.r.targetId===c.dossierId);
    const own=rows.filter(x=>x.c===c),incoming=rows.filter(x=>x.c!==c);
    return `<section class="panel connections-panel" id="dossierConnections"><div class="panel-head"><div><h3>Connections</h3><p>${own.filter(x=>!x.r.archived).length} owned records · ${incoming.filter(x=>!x.r.archived).length} linked from other dossiers · Referee view</p></div><div class="actions">${action('add','+ Add connection',c,null,'primary')}${action('export','Export known connections',c)}</div></div>${network(c,rows)}${!rows.length?'<p>No connections recorded. Add an NPC, organisation or another Traveller.</p>':''}<div class="connection-grid">${rows.filter(x=>!x.r.archived).map(x=>card(x.c,x.r,x.c!==c)).join('')}</div>${rows.some(x=>x.r.archived)?`<details><summary>Archived connections</summary><div class="connection-grid">${rows.filter(x=>x.r.archived).map(x=>card(x.c,x.r,x.c!==c)).join('')}</div></details>`:''}</section>`;
  }
  let search='', filter='All', visibility='All', ownerFilter='', archived=false, directionFilter='All';
  function directory(){
    resetIndex();
    const rows=all(), typesHere=[...new Set([...types,...rows.flatMap(x=>sides(x.r).map(v=>v.type))])];
    const matches=rows.filter(({c,r})=>(archived||!r.archived)&&(!ownerFilter||ownerFilter===c.dossierId||ownerFilter===r.targetId)&&(directionFilter==='All'||r.direction===directionFilter)&&sides(r).some(v=>(filter==='All'||filter===v.type)&&(visibility==='All'||v.known===(visibility==='Known')))&&[c.name,nameOf(r),r.name,r.type,r.reverse?.type,r.affiliation,r.location,r.occupation,findNpc(r.npcId)?.affiliation,findNpc(r.npcId)?.location,findNpc(r.npcId)?.occupation].join(' ').toLowerCase().includes(search.toLowerCase()));
    const grouped=state.characters.map(c=>({c,rows:matches.filter(x=>x.c===c)})).filter(g=>g.rows.length);
    return heading('Connections directory','Manage shared NPC identities and independent Traveller relationships. Existing unlinked names are not automatically merged.')+`<div class="metrics">${metric('Active connections',rows.filter(x=>!x.r.archived).length,'Owned relationship records')}${metric('Allies / contacts',rows.filter(x=>!x.r.archived&&sides(x.r).some(v=>['Ally','Contact'].includes(v.type))).length,'Positive connections')}${metric('Rivals / enemies',rows.filter(x=>!x.r.archived&&sides(x.r).some(v=>['Rival','Enemy'].includes(v.type))).length,'Potential complications')}${metric('GM only',rows.filter(x=>!x.r.archived&&sides(x.r).some(v=>!v.known)).length,'At least one hidden side')}</div><section class="panel"><div class="filters"><label>Search<input id="connSearch" value="${esc(search)}" placeholder="NPC, Traveller, faction, location"></label><label>Relationship<select id="connType">${opts(['All',...typesHere],filter)}</select></label><label>Traveller<select id="connOwner"><option value="">All Travellers</option>${state.characters.map(c=>`<option value="${esc(c.dossierId)}" ${ownerFilter===c.dossierId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><label>Direction (relative to owner)<select id="connDirection"><option value="All">All directions</option>${directionOptions(directionFilter)}</select></label><label>Visibility<select id="connVisibility">${opts(['All','Known','GM only'],visibility)}</select></label><label class="inline"><input type="checkbox" id="connArchived" ${archived?'checked':''}> Include archived</label></div><div class="actions">${state.characters.map(c=>action('add','+ '+esc(c.name),c)).join('')}</div></section>${sharedDirectory()}${unconnectedFoundryDirectory()}<h3 class="npc-results-heading">Individual relationships</h3><p>Type and visibility filters match either active side; direction filters select the record mode. Cards are grouped by relationship owner for quick scanning.</p><div class="connection-groups">${grouped.map(g=>`<details class="connection-group"><summary class="connection-group-heading"><h4>${esc(g.c.name)}</h4><span>${g.rows.length} relationship${g.rows.length===1?'':'s'}</span></summary><div class="connection-grid">${g.rows.map(x=>card(x.c,x.r,false,true)).join('')}</div></details>`).join('')||'<p class="empty">No matching connections.</p>'}</div>`;
  }
  const input=(k,label,v)=>`<label>${label}<input name="${k}" value="${esc(v)}" maxlength="300"></label>`;
  const area=(k,label,v)=>`<label class="full">${label}<textarea name="${k}" rows="3" maxlength="20000">${esc(v)}</textarea></label>`;
  const directionInput=d=>`<label class="full">Relationship direction (relative to dossier owner)<select name="direction" id="connectionDirection">${directionOptions(d)}</select></label><div class="full actions"><button type="button" class="secondary small-btn" data-direction-quick="reverse">Reverse one-way direction</button><button type="button" class="secondary small-btn" data-direction-quick="mutual">Make mutual</button></div>`;
  const ratingField=(k,label,value)=>`<label>${label} (optional)<select name="${k}"><option value="">Not rated</option>${opts(['0','1','2','3','4','5'],value===null?'':String(value))}</select></label>`;
  function reverseEditor(old){const v=old.reverse||blankReverse();return `<fieldset class="full reverse-editor" id="connectionReverse" ${old.direction==='asymmetric'?'':'hidden disabled'}><legend>Incoming side · other person towards Traveller</legend><div class="form-grid"><label>Incoming relationship type<input name="reverseType" required maxlength="100" list="connectionTypes" value="${esc(v.type)}"></label><label>Incoming status<select name="reverseStatus">${opts(statuses,v.status)}</select></label>${ratingField('reverseTrust','Incoming trust',v.trust)}${ratingField('reverseLoyalty','Incoming loyalty',v.loyalty)}${area('reverseFavors','Incoming favors / obligations',v.favors)}${area('reverseKnownNotes','Incoming information known to Traveller',v.knownNotes)}${area('reverseGmNotes','Incoming Referee-only notes',v.gmNotes)}<label class="full inline"><input type="checkbox" name="reverseKnown" ${v.known?'checked':''}> Incoming side is known to this Traveller</label></div></fieldset>`;}
  function readDirection(f){const d=String(f.get('direction')||'');check(directions.includes(d),'Invalid direction.');return d;}
  function readReverse(f){const v=blankReverse();for(const k of reverseFields)v[k]=String(f.get('reverse'+k[0].toUpperCase()+k.slice(1))||'').trim();for(const k of ['trust','loyalty']){const x=f.get('reverse'+k[0].toUpperCase()+k.slice(1));v[k]=x===''?null:x===null?NaN:Number(x);}v.known=f.has('reverseKnown');check(v.type&&statuses.includes(v.status)&&score(v.trust)&&score(v.loyalty),'Invalid incoming relationship fields.');return v;}
  function directionEditorHint(){const d=$('connectionDirection')?.value;const box=$('connectionReverse');if(box){box.hidden=d!=='asymmetric';box.disabled=box.hidden;}const reverseButton=$('dialogBody').querySelector('[data-direction-quick=reverse]');if(reverseButton)reverseButton.disabled=!['outgoing','incoming'].includes(d);const label=$('connectionPrimaryHint');if(label)label.textContent=d==='asymmetric'?'Outgoing side · Traveller towards other person':d==='incoming'?'Incoming side · other person towards Traveller':d==='mutual'?'Mutual relationship · shared type and ratings':d==='undirected'?'Undirected association':'Outgoing side · Traveller towards other person';}
  function editor(c,r){
    const old=r||{...blank(),established:state.session};
    const rating=(k,label)=>`<label>${label} (optional)<select name="${k}"><option value="">Not rated</option>${opts(['0','1','2','3','4','5'],old[k]===null?'':String(old[k]))}</select></label>`;
    openModal(c.name+' · '+(r?'Edit connection':'Add connection'),`<p>Select a direction and a shared NPC, another Traveller or an unlinked name. Private by default. Independent mode stores two sides; switching away retains the incoming details privately for later reuse.</p><div class="form-grid"><label class="full">Link existing Traveller (optional)<select name="targetId"><option value="">Unlinked NPC / organisation</option>${state.characters.filter(x=>x!==c).map(x=>`<option value="${esc(x.dossierId)}" ${x.dossierId===old.targetId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><label class="full">Shared NPC (optional)<select name="npcId"><option value="">No shared NPC</option>${npcList().map(n=>npcOption(n,old.npcId)).join('')}</select></label>${input('name','Recorded / known name (required if unlinked)',old.name)}${directionInput(old.direction||'outgoing')}<p class="full" id="connectionPrimaryHint"></p><label>Relationship type<input name="type" list="connectionTypes" required maxlength="100" value="${esc(old.type)}"><datalist id="connectionTypes">${types.map(t=>`<option value="${t}">`).join('')}</datalist></label><label>Status<select name="status">${opts(statuses,old.status)}</select></label><label>Origin<select name="origin">${opts(['Career','Campaign'],old.origin)}</select></label>${input('established','Established session',old.established)}${input('establishedDate','In-universe date',old.establishedDate)}${input('occupation','Relationship-specific occupation',old.occupation)}${input('affiliation','Relationship-specific affiliation',old.affiliation)}${input('location','Relationship-specific location',old.location)}${rating('trust','Trust')}${rating('loyalty','Loyalty')}${area('favors','Favors / obligations',old.favors)}${area('knownNotes','Information known to Traveller',old.knownNotes)}${area('gmNotes','Referee-only notes',old.gmNotes)}<label class="full inline"><input type="checkbox" name="known" ${old.known?'checked':''}> Relationship is known to this Traveller (eligible for known-connections export)</label>${reverseEditor(old)}${input('changeReason','Reason for change (optional)','')}</div>`,async f=>{
      const next={...old};for(const k of textFields.filter(k=>k!=='importKey'))next[k]=String(f.get(k)||'').trim();
      next.npcId=String(f.get('npcId')||'');
      next.direction=readDirection(f);
      next.reverse=next.direction==='asymmetric'?readReverse(f):old.reverse||null;
      if(next.npcId){
        const n=findNpc(next.npcId);if(!n)throw Error('Choose a valid shared NPC.');
        if(next.targetId)throw Error('Choose either a shared NPC or a linked Traveller, not both.');
        if(duplicateNpc(c,n.id,r))throw Error('This Traveller already has a relationship to this NPC (including archived). Edit or restore it instead.');
        if(sameUnlinked(c,n,r)&&!(r&&!r.targetId&&!r.npcId&&norm(r.name)===norm(n.name)))throw Error('A matching unlinked relationship already exists. Edit that record to link it instead.');
        if(!next.name)next.name=n.name;
      }
      if(next.targetId){const target=find(next.targetId);if(!target||target===c)throw Error('Choose another Traveller.');next.name=target.name;}
      if(!next.name||!next.type)throw Error('Name and relationship type are required.');
      next.known=f.has('known');for(const k of ['trust','loyalty'])next[k]=f.get(k)===''?null:Number(f.get(k));
      if(!score(next.trust)||!score(next.loyalty))throw Error('Invalid rating.');
      const changes=r?textFields.concat(['npcId','known','trust','loyalty','direction']).filter(k=>next[k]!==old[k]).map(k=>`${k}: ${old[k]??'not rated'} → ${next[k]??'not rated'}`).join('\n'):'Created '+next.type+' connection to '+next.name;
      next.history=[...old.history,event(state.session,r?'Connection edited':'Connection added',[changes||'No primary field changes',JSON.stringify(next.reverse)!==JSON.stringify(old.reverse)?'Incoming side: '+JSON.stringify(old.reverse)+' → '+JSON.stringify(next.reverse):'',String(f.get('changeReason')||'').trim()].filter(Boolean).join('\n'))];
      if(r)c.connections[c.connections.indexOf(r)]=next;else c.connections.push(next);
      await commit(c,r?'Connection edited':'Connection added',next.name+' · '+next.type+' · '+directionLabels[next.direction]);
    });
    directionEditorHint();
  }
  function interaction(c,r,side=''){openModal(c.name+' · Log interaction'+(side==='reverse'?' · Incoming side':side==='primary'?' · Primary side':'' ),`<div class="form-grid">${area('interaction','What happened?', '')}</div>`,async f=>{const detail=String(f.get('interaction')||'').trim();if(!detail)throw Error('Enter interaction details.');r.history.push(event(state.session,side==='reverse'?'Incoming interaction':side==='primary'?'Primary interaction':'Interaction',detail));await commit(c,'Connection interaction',nameOf(r)+' · Interaction recorded.');},'Record interaction');}
  async function deleteConnection(c,r){
    const label=nameOf(r), index=c.connections.indexOf(r);
    if(index<0||!confirm(`Delete the individual connection to ${label}? This permanently removes the relationship record and its history.`))return;
    c.connections.splice(index,1);
    log(c,'Connection deleted',label+' · '+r.type+' · Relationship record permanently removed.');
    await save();render();if(storageOK)notice('Deleted individual connection to '+label+'.');
  }
  function exportKnown(c){
    const lines=[`# ${c.name} — Known connections`,'','For this Traveller. Review before sharing.',''];
    for(const r of c.connections.filter(r=>!r.archived)){for(const v of sides(r).filter(v=>v.known)){lines.push(`## ${r.npcId?r.name:nameOf(r)}`,`- Relationship: ${v.type}`,`- Direction: ${directionLabels[v.direction||'outgoing']}`,`- Status: ${v.status}`,v.knownNotes||'','');}}
    if(lines.length===4)lines.push('No known connections recorded.');
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}));const a=document.createElement('a');a.href=url;a.download=c.name.replace(/[^a-z0-9-]+/gi,'-')+'_Known_Connections.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  // Shared identity records live at the backup root. Relationships remain per Traveller.
  let npcFocus='';
  function sharedDirectory(){
    const focus=findNpc(npcFocus);
    const query=search.trim().toLowerCase();
    const npcs=npcList().filter(n=>npcRows(n).length>1&&(!focus||n.id===focus.id)&&(!query||[n.name,n.occupation,n.affiliation,n.location,n.status,...npcRows(n).map(x=>x.c.name)].join(' ').toLowerCase().includes(query)));
    return `<section class="panel connections-panel" id="sharedNpcDirectory"><div class="panel-head"><div><h3>Shared NPC directory</h3><p>${npcs.length} multi-Traveller identities · one record per NPC</p></div><div class="actions">${npcAction('new','+ Create NPC',null,'primary')}${npcAction('import','Import Foundry NPCs',null)}${focus?npcAction('clear','Show all NPCs',null):''}</div></div><p>Only NPCs connected to more than one Traveller appear here. NPCs with zero or one relationship remain in the unshared Foundry section below.</p><div class="connection-grid">${npcs.map(n=>npcCard(n)).join('')||'<p class="empty">No multi-Traveller shared NPCs yet.</p>'}</div></section>`;
  }
  function unconnectedFoundryDirectory(){
    const query=search.trim().toLowerCase();
    const npcs=npcList().filter(n=>n.sourceId&&npcRows(n).length<=1&&(!query||[n.name,n.occupation,n.affiliation,n.location,n.status].join(' ').toLowerCase().includes(query)));
    return `<section class="panel connections-panel" id="unconnectedFoundryDirectory"><div class="panel-head"><div><h3>Unshared Foundry NPCs</h3><p>${npcs.length} Foundry identities with zero or one Traveller connection</p></div></div><p>These Foundry NPCs are not yet shared across multiple Travellers. Assign another Traveller when a second relationship becomes relevant.</p><div class="connection-grid">${npcs.map(n=>foundryNpcCard(n)).join('')||'<p class="empty">No unshared Foundry NPCs.</p>'}</div></section>`;
  }
  function foundryNpcCard(n){
    const rows=npcRows(n);
    return `<details class="connection-card shared-npc-card"><summary class="connection-summary"><div><strong>${esc(n.name)}</strong><small>${esc(n.occupation||'NPC')} · ${esc(n.affiliation||'No affiliation recorded')}</small></div><span class="pill">${rows.length?'Single connection':'No connection'}</span></summary><div class="connection-card-body"><div class="connection-details">${detail('Location',n.location)}${detail('Contact details',n.contact)}${rows.length?detail('Current Traveller',rows[0].c.name):''}${n.gmNotes?`<div class="connection-secret"><strong>Shared Referee notes</strong><div>${esc(n.gmNotes)}</div></div>`:''}</div><div class="actions connection-actions">${npcAction('assign','Assign Travellers',n,'primary')}${npcAction('edit','Edit Foundry NPC',n)}</div></div></details>`;
  }
  function npcCard(n){
    const rows=npcRows(n),active=rows.filter(x=>!x.r.archived);
    return `<details class="connection-card shared-npc-card"><summary class="connection-summary"><div><strong>${esc(n.name)}</strong><small>${esc(n.status)} · ${active.length} active relationship${active.length===1?'':'s'}</small></div><span class="pill">${esc(n.status)}</span></summary><div class="connection-card-body"><div class="connection-tags"><span class="pill good">${active.length} active relationships</span>${n.sourceId?'<span class="pill">Foundry identity</span>':''}${rows.length!==active.length?`<span class="pill">${rows.length-active.length} archived</span>`:''}</div><div class="connection-details">${detail('Location',n.location)}${detail('Contact details',n.contact)}${n.gmNotes?`<div class="connection-secret"><strong>Shared Referee notes</strong><div>${esc(n.gmNotes)}</div></div>`:''}</div><div class="npc-members"><div class="connection-hub">${esc(n.name)}<small>Shared NPC</small></div>${rows.map(({c,r})=>`<div class="npc-member"><div>${action('open',esc(c.name),c)}<small class="muted">${esc(r.status)}${r.archived?' · Archived':''}</small></div><span class="pill ${tone(r)}">${arrow(r.direction)} ${esc(r.type)}${r.direction==='asymmetric'?' / '+esc(r.reverse.type):''}</span>${action('edit','Edit',c,r)}</div>`).join('')||'<p>No Travellers linked yet.</p>'}</div><div class="actions connection-actions">${npcAction('assign','+ Assign Travellers',n,'primary')}${npcAction('log','Log group interaction',n)}${npcAction('edit','Edit NPC',n)}${!n.sourceId?npcAction('foundry','Link/create Foundry NPC',n):''}${npcAction('delete','Delete NPC',n,'danger-button')}</div></div></details>`;
  }
  function foundryLinkEditor(n=null,promote=null){
    const foundry=CampaignCore.read('characterFoundry');
    if(!foundry)throw Error('Character Foundry is unavailable. Open it once, then try again.');
    const r=promote?.r, base={name:n?.name||r?.name||'',role:n?.occupation||'',faction:n?.affiliation||'',location:n?.location||'',status:n?.status||'Active'};
    const options=foundry.characters.filter(c=>c.type==='NPC'&&!c.archived).map(c=>`<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.role||'NPC')}</option>`).join('');
    openModal('Link or create Foundry NPC',`<p>Select an existing Foundry NPC, or leave this set to Create new and enter the basic identity. A new NPC can be fully developed later in Character Foundry.</p><div class="form-grid"><label class="full">Foundry NPC<select name="foundryId"><option value="">Create new Foundry NPC</option>${options}</select></label>${input('foundryName','New NPC name',base.name)}${input('foundryRole','Occupation / role',base.role)}${input('foundryFaction','Faction',base.faction)}${input('foundryLocation','Location',base.location)}${input('foundryStatus','Status',base.status)}</div>`,async f=>{
      const nextFoundry=clone(foundry),foundryId=String(f.get('foundryId')||'');
      let target=foundryId?nextFoundry.characters.find(c=>c.id===foundryId&&c.type==='NPC'&&!c.archived):null;
      if(foundryId&&!target)throw Error('Choose a valid active Foundry NPC.');
      if(!target){
        const name=String(f.get('foundryName')||'').trim();check(name,'Enter a name for the new Foundry NPC.');
        target={id:uid(),name,type:'NPC',role:String(f.get('foundryRole')||'').trim(),species:'Human',homeworld:'',faction:String(f.get('foundryFaction')||'').trim()||'Unaffiliated',location:String(f.get('foundryLocation')||'').trim(),pronouns:'',status:String(f.get('foundryStatus')||'').trim()||'Active',trait:'',motive:'',secret:'',publicNotes:'',gmNotes:'',relationships:'',benefits:'',creation:'manual',archived:false,combatant:false,experience:0,age:18,cash:0,shares:0,pension:0,debt:0,tas:false,attributes:{STR:7,DEX:7,END:7,INT:7,EDU:7,SOC:7},skills:[],gear:[],terms:[]};
        nextFoundry.characters.push(target);nextFoundry.selectedId=target.id;
      }
      const nextCommand=clone(state),nextFields={sourceId:target.id,name:target.name,occupation:target.role||'',affiliation:target.faction||'',location:target.location||'',status:target.status||'Active'};
      let nextNpc;
      if(n){nextNpc=nextCommand.npcDirectory.find(x=>x.id===n.id);if(!nextNpc)throw Error('The shared NPC record could not be found. Refresh and try again.');Object.assign(nextNpc,nextFields);}
      else{nextNpc={id:uid(),name:target.name,occupation:target.role||'',affiliation:target.faction||'',location:target.location||'',status:target.status||'Active',contact:'',gmNotes:'',sourceId:target.id};nextCommand.npcDirectory.push(nextNpc);}
      if(promote){const owner=nextCommand.characters.find(x=>x.dossierId===promote.c.dossierId),rel=owner?.connections.find(x=>x.id===promote.r.id);if(!rel)throw Error('The individual relationship could not be found. Refresh and try again.');rel.npcId=nextNpc.id;if(!rel.name)rel.name=target.name;rel.history.push(event(state.session,'Linked Foundry NPC','Linked to '+target.name+'.'));}
      nextCommand.history.unshift({session:state.session,date:new Date().toISOString(),name:target.name,action:foundryId?'Foundry NPC linked':'Foundry NPC created',detail:(promote?'Created a shared connection from an individual relationship. ':'')+'Linked Character Foundry identity to Connections.'});
      const backup=CampaignCore.snapshot(),expected=CampaignCore.snapshot();backup.applications.characterCommand=nextCommand;backup.applications.characterFoundry=nextFoundry;
      await CampaignCore.restore(backup,['characterCommand','characterFoundry'],expected);state=validate(CampaignCore.loadData(KEY));render();if(storageOK)notice((foundryId?'Linked ':'Created and linked ')+target.name+' in Character Foundry.');
    },'Save Foundry link');
  }
  function npcEditor(n=null,promote=null){
    const r=promote?.r;
    const foundry=CampaignCore.read('characterFoundry');
    const foundryRecord=n?.sourceId&&foundry?.characters.find(c=>c.id===n.sourceId&&c.type==='NPC');
    const owned=!!foundryRecord;
    const old=n||{id:uid(),name:r?.name||'',occupation:r?.occupation||'',affiliation:r?.affiliation||'',location:r?.location||'',status:'Active',contact:'',gmNotes:'',sourceId:''};
    openModal(n?'Edit shared NPC':'Create shared NPC',`<p>${promote?'Create a shared identity and link this existing relationship without changing its history or visibility. If this NPC already exists, cancel and use Edit connection to link it.':owned?'Foundry-linked identity fields update Character Foundry and the shared Connections directory together. Contact details and Referee notes remain local to Connections.':'Shared identity information is Referee-only. Editing it updates all linked dossier views, not relationship-specific notes.'}</p><div class="form-grid">${input('name','NPC name',old.name)}${input('status','NPC status',old.status)}${input('occupation','Occupation',old.occupation)}${input('affiliation','Affiliation',old.affiliation)}${input('location','Location',old.location)}${input('contact','Contact details',old.contact)}${area('gmNotes','Shared Referee notes',old.gmNotes)}</div>`,async f=>{
      const next={...old};for(const k of npcFields.filter(k=>k!=='sourceId'))next[k]=String(f.get(k)||'').trim();
      check(next.name&&next.status,'NPC name and status are required.');
      if(!n&&npcList().some(x=>norm(x.name)===norm(next.name))&&!confirm('An NPC with this name already exists. Create a separate identity anyway?'))throw Error('Cancelled. Use the existing NPC if appropriate.');
      if(owned){
        const nextFoundry=clone(foundry),target=nextFoundry.characters.find(c=>c.id===n.sourceId&&c.type==='NPC');
        if(!target)throw Error('The linked Foundry NPC could not be found. Refresh and try again.');
        Object.assign(target,{name:next.name,role:next.occupation,faction:next.affiliation,location:next.location,status:next.status});
        const nextCommand=clone(state),nextNpc=nextCommand.npcDirectory.find(x=>x.id===n.id);
        if(!nextNpc)throw Error('The shared NPC record could not be found. Refresh and try again.');
        Object.assign(nextNpc,next);
        nextCommand.history.unshift({session:state.session,date:new Date().toISOString(),name:next.name,action:'Shared NPC and Foundry identity edited',detail:'Updated the linked Foundry NPC and shared Connections identity.'});
        const backup=CampaignCore.snapshot(),expected=CampaignCore.snapshot();
        backup.applications.characterCommand=nextCommand;backup.applications.characterFoundry=nextFoundry;
        await CampaignCore.restore(backup,['characterCommand','characterFoundry'],expected);
        state=validate(CampaignCore.loadData(KEY));render();if(storageOK)notice('Updated '+next.name+' in Character Foundry and Connections.');
        return;
      }
      if(n)npcList()[npcList().indexOf(n)]=next;else npcList().push(next);
      if(promote){r.npcId=next.id;r.history.push(event(state.session,'Linked shared NPC','Linked to '+next.name));log(promote.c,'Connection linked',next.name);}
      log({name:next.name},n?'Shared NPC edited':'Shared NPC created','Shared identity saved.');
      await save();render();if(storageOK)notice('Shared NPC saved.');
    });
  }
  async function deleteNpc(n){
    const rows=npcRows(n), count=rows.length;
    const detailText=count?`This will delete the shared identity and unlink ${count} relationship record${count===1?'':'s'}. The relationship records and their histories will remain.`:'This permanently removes the shared identity record.';
    if(!confirm(`Delete shared NPC ${n.name}? ${detailText}`))return;
    for(const {c,r} of rows){
      r.npcId='';
      if(!r.name.trim())r.name=n.name;
      r.history.push(event(state.session,'Shared NPC deleted','Unlinked from deleted shared identity '+n.name+'.'));
      log(c,'Shared NPC deleted','Unlinked relationship from '+n.name+'.');
    }
    const index=npcList().indexOf(n);if(index>=0)npcList().splice(index,1);
    log({name:n.name},'Shared NPC deleted',count?`Deleted shared identity and unlinked ${count} relationship record${count===1?'':'s'}.`:'Deleted shared identity with no linked relationships.');
    await save();render();if(storageOK)notice('Deleted shared NPC '+n.name+'.'+(count?' Linked relationships were preserved.':''));
  }
  function memberChoices(rows){
    return `<div class="npc-choice-tools actions"><button type="button" class="secondary small-btn" data-npc-select="all">Select all eligible</button><button type="button" class="secondary small-btn" data-npc-select="none">Clear selection</button></div><div class="npc-choices">${rows.map(({c,disabled=false,reason='',checked=false})=>`<label class="inline"><input type="checkbox" name="members" value="${esc(c.dossierId)}" ${disabled?'disabled':''} ${checked&&!disabled?'checked':''}> <span>${esc(c.name)}${reason?`<small class="muted">${esc(reason)}</small>`:''}</span></label>`).join('')||'<p>No Travellers available.</p>'}</div>`;
  }
  function assignNpc(n){
    const rows=state.characters.map(c=>{const existing=c.connections.find(r=>r.npcId===n.id);const unlinked=sameUnlinked(c,n);return {c,disabled:!!existing||unlinked,reason:existing?(existing.archived?'Archived relationship — restore individually':'Already linked'):unlinked?'Matching unlinked name — use Edit to link existing record':''};});
    openModal('Assign Travellers · '+n.name,`<p>Creates one independent relationship for each selected Traveller. Existing or archived links are not overwritten. Matching unlinked names are skipped until you link them manually.</p>${memberChoices(rows)}<div class="form-grid">${directionInput('outgoing')}<p class="full" id="connectionPrimaryHint"></p><label>Initial relationship<input name="type" required maxlength="100" list="sharedTypes" value="Contact"><datalist id="sharedTypes">${types.map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label><label>Relationship status<select name="status">${opts(statuses,'Active')}</select></label><label>Origin<select name="origin">${opts(['Campaign','Career'],'Campaign')}</select></label>${input('established','Established session',state.session)}${input('establishedDate','In-universe date','')}<label class="full inline"><input type="checkbox" name="known"> Known to all selected Travellers (unchecked = GM only)</label>${reverseEditor({direction:'outgoing'}).replace('list="connectionTypes"','list="sharedTypes"')}</div>`,async f=>{
      const members=[...new Set(f.getAll('members'))].map(find).filter(Boolean);
      const type=String(f.get('type')||'').trim(),status=String(f.get('status')),origin=String(f.get('origin'));
      check(members.length,'Select at least one eligible Traveller.');check(type&&statuses.includes(status)&&['Career','Campaign'].includes(origin),'Invalid relationship fields.');
      check(members.every(c=>!duplicateNpc(c,n.id)&&!sameUnlinked(c,n)),'An existing relationship needs review. Reopen the editor.');
      const direction=readDirection(f),reverse=direction==='asymmetric'?readReverse(f):null;
      for(const c of members){const r={...blank(),direction,reverse:reverse?{...reverse}:null,npcId:n.id,name:n.name,type,status,origin,established:String(f.get('established')||'').trim(),establishedDate:String(f.get('establishedDate')||'').trim(),known:f.has('known')};r.history.push(event(state.session,'Connection added','Shared NPC assignment: '+n.name+' · '+type+' · '+directionLabels[direction]));c.connections.push(r);log(c,'Connection added',n.name+' · '+type);}
      await save();render();if(storageOK)notice('Added '+members.length+' independent relationships to '+n.name+'.');
    },'Assign selected Travellers');
    directionEditorHint();
  }
  function groupInteraction(n){
    const rows=npcRows(n).map(({c,r})=>({c,disabled:r.archived,reason:r.archived?'Archived — restore individually':r.type,checked:!r.archived}));
    openModal('Group interaction · '+n.name,`<p>Record the same event in the selected Travellers’ separate relationship histories. This does not change their relationship type, ratings or known information.</p>${memberChoices(rows)}<div class="form-grid">${area('interaction','What happened?','')}</div>`,async f=>{
      const ids=new Set(f.getAll('members')),detail=String(f.get('interaction')||'').trim();const selectedRows=npcRows(n).filter(({c,r})=>ids.has(c.dossierId)&&!r.archived);
      check(selectedRows.length&&detail,'Select at least one active relationship and enter details.');
      for(const {c,r} of selectedRows){r.history.push(event(state.session,'Group interaction',detail));log(c,'Connection interaction',n.name+' · Group interaction recorded.');}
      await save();render();if(storageOK)notice('Interaction logged for '+selectedRows.length+' Travellers.');
    },'Record group interaction');
  }
  function foundryPreview(d){
    check(d&&d.schema==='traveller-character-foundry'&&d.version===1&&Array.isArray(d.characters),'Choose a Character Foundry version 1 backup.');
    const ids=new Set();const candidates=[];
    for(const c of d.characters){
      if(c?.type!=='NPC'||c.archived===true)continue;
      check(typeof c.id==='string'&&c.id.trim()&&!ids.has(c.id)&&typeof c.name==='string'&&c.name.trim(),'Invalid or duplicate Foundry NPC identity.');ids.add(c.id);
      const str=k=>typeof c[k]==='string'?c[k].trim():'';
      const existing=npcList().find(n=>n.sourceId===c.id);
      const sameName=npcList().some(n=>norm(n.name)===norm(c.name));
      candidates.push({sourceId:c.id,name:c.name.trim(),occupation:str('role'),affiliation:str('faction'),location:str('location'),status:str('status')||'Active',existing:!!existing,sameName});
    }
    openModal('Import NPC identities from Foundry',`<p>Imports name, role, faction, location, status and Foundry ID only. No skills, finances, secrets or notes. Archived NPCs are skipped. Existing Foundry IDs are skipped; same-name records require explicit selection and are not merged.</p><div class="npc-choices">${candidates.map(n=>`<label class="inline"><input type="checkbox" name="foundryNpc" value="${esc(n.sourceId)}" ${n.existing?'disabled':n.sameName?'':'checked'}><span>${esc(n.name)}<small class="muted">${esc(n.occupation)}${n.existing?' · Already imported':n.sameName?' · Same name exists; select only if a distinct identity':''}</small></span></label>`).join('')||'<p>No active NPCs found.</p>'}</div>`,async f=>{
      const chosen=new Set(f.getAll('foundryNpc'));const additions=candidates.filter(n=>chosen.has(n.sourceId)&&!npcList().some(x=>x.sourceId===n.sourceId));
      check(additions.length,'Select at least one new NPC.');
      for(const {existing,sameName,...n} of additions){npcList().push({...n,id:uid(),contact:'',gmNotes:''});log({name:n.name},'Shared NPC imported','Identity imported from Character Foundry.');}
      npcFocus='';await save();render();if(storageOK)notice('Imported '+additions.length+' NPC identities. Existing relationships unchanged.');
    },'Import selected NPCs');
  }
  function attach(){
    $('dialogBody').addEventListener('change',e=>{if(e.target.id==='connectionDirection')directionEditorHint();});
    $('dialogBody').addEventListener('click',e=>{const b=e.target.closest('[data-direction-quick]'),select=$('connectionDirection');if(!b||!select)return;if(b.dataset.directionQuick==='mutual')select.value='mutual';else if(['outgoing','incoming'].includes(select.value))select.value=select.value==='outgoing'?'incoming':'outgoing';directionEditorHint();});
    $('dialogBody').addEventListener('click',e=>{const b=e.target.closest('[data-npc-select]');if(!b)return;for(const input of $('dialogBody').querySelectorAll('input[name=members]:not(:disabled)'))input.checked=b.dataset.npcSelect==='all';});
    const picker=document.createElement('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;picker.id='npcFoundryFile';document.body.append(picker);
    picker.addEventListener('change',async()=>{try{const file=picker.files[0];if(file)foundryPreview(JSON.parse(await file.text()));}catch(e){notice('NPC import rejected: '+e.message,true);}finally{picker.value='';}});
    $('content').addEventListener('click',async e=>{const b=e.target.closest('[data-action^="conn-"]');if(!b)return;
      if(b.dataset.action.startsWith('conn-npc-')){const n=findNpc(b.dataset.npc);switch(b.dataset.action){case 'conn-npc-new':npcEditor();break;case 'conn-npc-import':picker.click();break;case 'conn-npc-view':if(n){npcFocus=n.id;page='connections';search='';render();$('sharedNpcDirectory')?.scrollIntoView({block:'start'});}break;case 'conn-npc-clear':npcFocus='';render();break;case 'conn-npc-edit':if(n)npcEditor(n);break;case 'conn-npc-foundry':if(n&&!n.sourceId)foundryLinkEditor(n);break;case 'conn-npc-assign':if(n)assignNpc(n);break;case 'conn-npc-log':if(n)groupInteraction(n);break;case 'conn-npc-delete':if(n)await deleteNpc(n);break;}return;}
      const c=find(b.dataset.owner),r=c?.connections.find(x=>x.id===b.dataset.rel);if(!c)return;switch(b.dataset.action){case 'conn-add':editor(c);break;case 'conn-edit':if(r)editor(c,r);break;case 'conn-promote':if(r&&!r.targetId&&!r.npcId)npcEditor(null,{c,r});break;case 'conn-promote-foundry':if(r&&!r.targetId&&!r.npcId)foundryLinkEditor(null,{c,r});break;case 'conn-log':if(r)interaction(c,r,b.dataset.side||'');break;case 'conn-archive':if(r&&confirm((r.archived?'Restore ':'Archive ')+nameOf(r)+'?')){r.archived=!r.archived;r.history.push(event(state.session,r.archived?'Archived':'Restored','Record and history retained.'));await commit(c,r.archived?'Connection archived':'Connection restored',nameOf(r));}break;case 'conn-delete':if(r)await deleteConnection(c,r);break;case 'conn-open':selected=c.name;page='character';render();$('dossierConnections')?.scrollIntoView({block:'start'});break;case 'conn-export':exportKnown(c);break;}});
    $('content').addEventListener('input',e=>{if(e.target.id==='connSearch'){search=e.target.value;const pos=e.target.selectionStart;render();$('connSearch').focus();$('connSearch').setSelectionRange(pos,pos);}});
    $('content').addEventListener('change',e=>{switch(e.target.id){case 'connType':filter=e.target.value;break;case 'connDirection':directionFilter=e.target.value;break;case 'connOwner':ownerFilter=e.target.value;break;case 'connVisibility':visibility=e.target.value;break;case 'connArchived':archived=e.target.checked;break;default:return;}render();});
  }
  return {migrate,importCareer,dossier,directory,attach,arrow,directionLabels,sides};
})();
