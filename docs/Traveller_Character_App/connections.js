/* Character Command: persistent directional relationships. */
'use strict';
const Connections = (() => {
  const types = ['Ally','Contact','Rival','Enemy','Acquaintance','Colleague','Family','Employer','Other'];
  const statuses = ['Active','Estranged','Missing','Deceased','Severed','Unknown'];
  const textFields = ['name','type','status','origin','established','establishedDate','occupation','affiliation','location','favors','knownNotes','gmNotes','targetId','importKey'];
  const uid = () => globalThis.crypto?.randomUUID?.() || 'rel-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const norm = s => s.trim().toLowerCase();
  const check = (ok,msg) => { if(!ok) throw Error(msg); };
  const score = v => v===null || (Number.isInteger(v)&&v>=0&&v<=5);
  function migrate(d){
    const ids=new Set(), relIds=new Set();
    for(const c of d.characters){
      c.dossierId ??= uid();
      check(typeof c.dossierId==='string'&&c.dossierId.trim()&&!ids.has(c.dossierId),'Invalid or duplicate dossier ID.'); ids.add(c.dossierId);
      c.connections ??= [];
      check(Array.isArray(c.connections),'Invalid connections for '+c.name);
      for(const r of c.connections){
        check(r&&typeof r==='object'&&!Array.isArray(r),'Invalid connection.');
        check(typeof r.id==='string'&&r.id.trim()&&!relIds.has(r.id),'Invalid or duplicate connection ID.'); relIds.add(r.id);
        check(textFields.every(k=>typeof r[k]==='string')&&r.name.trim()&&r.type.trim()&&statuses.includes(r.status)&&['Career','Campaign'].includes(r.origin),'Invalid connection fields.');
        check(typeof r.known==='boolean'&&typeof r.archived==='boolean'&&score(r.trust)&&score(r.loyalty),'Invalid connection settings.');
        check(r.targetId!==c.dossierId,'A connection cannot link to its own dossier.');
        check(Array.isArray(r.history)&&r.history.every(h=>h&&['session','date','action','detail'].every(k=>typeof h[k]==='string')),'Invalid connection history.');
      }
    }
    for(const c of d.characters) for(const r of c.connections) check(!r.targetId||ids.has(r.targetId),'Connection points to a missing dossier.');
    return d;
  }
  function blank(){return {id:uid(),name:'',type:'Contact',status:'Active',origin:'Campaign',established:'',establishedDate:'',occupation:'',affiliation:'',location:'',favors:'',knownNotes:'',gmNotes:'',targetId:'',importKey:'',known:false,archived:false,trust:null,loyalty:null,history:[]};}
  function event(session,action,detail){return {session,date:new Date().toISOString(),action,detail};}
  function importCareer(target,source,session){
    target.connections ??= [];
    let added=0;
    for(const item of source.connections){
      const name=item.name.trim()||'Unnamed connection', type=item.type.trim();
      const key=JSON.stringify([norm(item.name),norm(type),norm(item.note||'')]);
      if(target.connections.some(r=>r.importKey===key || (norm(r.name)===norm(name)&&norm(r.type)===norm(type))))continue;
      const r={...blank(),name,type,origin:'Career',established:'Character creation',known:true,knownNotes:item.note||'',importKey:key};
      r.history.push(event(session,'Career connection imported','Imported from Lifepath.'));target.connections.push(r);added++;
    }
    return added;
  }
  const find = id => state.characters.find(c=>c.dossierId===id);
  const nameOf = r => find(r.targetId)?.name || r.name;
  const all = () => state.characters.flatMap(c=>(c.connections||[]).map(r=>({c,r})));
  const tone = r => ['Enemy','Rival'].includes(r.type)?'bad':['Ally','Contact'].includes(r.type)?'good':'warn';
  const attr = (c,r) => `data-owner="${esc(c.dossierId)}"${r?` data-rel="${esc(r.id)}"`:''}`;
  const action = (a,label,c,r,cls='small-btn') => btn('conn-'+a,label,attr(c,r),cls);
  const detail = (label,value) => value?`<div><span class="muted">${label}: </span>${esc(value)}</div>`:'';
  function card(c,r,incoming=false,showOwner=false){
    const target=find(r.targetId);
    return `<article class="connection-card${r.archived?' archived':''}"><div class="panel-head"><div><h3>${esc(incoming?c.name:nameOf(r))}</h3><p>${incoming?'Incoming · '+esc(c.name)+' → '+esc(nameOf(r)):'Outgoing · '+esc(c.name)+' → '+esc(nameOf(r))}</p></div><span class="pill ${tone(r)}">${esc(r.type)}</span></div>
      <div class="connection-tags"><span class="pill">${esc(r.status)}</span><span class="pill">${esc(r.origin)}</span><span class="pill ${r.known?'good':'warn'}">${r.known?'Known to owner':'GM only'}</span>${r.archived?'<span class="pill">Archived</span>':''}</div>
      <div class="connection-details">${detail('Established', [r.established,r.establishedDate].filter(Boolean).join(' · '))}${detail('Occupation',r.occupation)}${detail('Affiliation',r.affiliation)}${detail('Location',r.location)}${detail('Favors / obligations',r.favors)}${detail('Trust',r.trust===null?'':r.trust+'/5')}${detail('Loyalty',r.loyalty===null?'':r.loyalty+'/5')}${detail('Known information',r.knownNotes)}${r.gmNotes?`<div class="connection-secret"><strong>Referee notes</strong><div>${esc(r.gmNotes)}</div></div>`:''}</div>
      <details><summary>Relationship history (${r.history.length})</summary>${r.history.slice().reverse().map(h=>`<div class="connection-event"><strong>${esc(h.action)}</strong> · ${esc(h.session)}<p>${esc(h.detail)}</p></div>`).join('')||'<p>No interactions recorded.</p>'}</details>
      <div class="actions connection-actions">${action('edit','Edit',c,r)}${action('log','Log interaction',c,r)}${action('archive',r.archived?'Restore':'Archive',c,r)}${incoming||showOwner?action('open','Open owner dossier',c):''}${!incoming&&target?action('open','Open linked dossier',target):''}</div></article>`;
  }
  function network(c,rows){
    const active=rows.filter(x=>!x.r.archived);
    if(!active.length)return '';
    // A hub-and-spoke map, laid out as accessible buttons instead of a dense canvas.
    return `<div class="connection-map"><div class="connection-hub">${esc(c.name)}<small>Selected Traveller</small></div><div class="connection-spokes">${active.map(({c:owner,r})=>{const incoming=owner!==c;const target=incoming?owner:find(r.targetId);return `<div class="connection-spoke"><span aria-hidden="true">${incoming?'←':'→'}</span>${target?action('open',esc(target.name),target):`<span class="connection-node">${esc(nameOf(r))}</span>`}<small>${esc(r.type)} · ${incoming?'Incoming':'Outgoing'}</small></div>`;}).join('')}</div></div>`;
  }
  function dossier(c){
    const rows=all().filter(x=>x.c===c||x.r.targetId===c.dossierId);
    const own=rows.filter(x=>x.c===c),incoming=rows.filter(x=>x.c!==c);
    return `<section class="panel connections-panel" id="dossierConnections"><div class="panel-head"><div><h3>Connections</h3><p>${own.filter(x=>!x.r.archived).length} outgoing · ${incoming.filter(x=>!x.r.archived).length} incoming · Referee view</p></div><div class="actions">${action('add','+ Add connection',c,null,'primary')}${action('export','Export known connections',c)}</div></div>${network(c,rows)}${!rows.length?'<p>No connections recorded. Add an NPC, organisation or another Traveller.</p>':''}<div class="connection-grid">${rows.filter(x=>!x.r.archived).map(x=>card(x.c,x.r,x.c!==c)).join('')}</div>${rows.some(x=>x.r.archived)?`<details><summary>Archived connections</summary><div class="connection-grid">${rows.filter(x=>x.r.archived).map(x=>card(x.c,x.r,x.c!==c)).join('')}</div></details>`:''}</section>`;
  }
  let search='', filter='All', visibility='All', ownerFilter='', archived=false;
  function directory(){
    const rows=all(), typesHere=[...new Set([...types,...rows.map(x=>x.r.type)])];
    const matches=rows.filter(({c,r})=>(archived||!r.archived)&&(!ownerFilter||ownerFilter===c.dossierId||ownerFilter===r.targetId)&&(filter==='All'||filter===r.type)&&(visibility==='All'||r.known===(visibility==='Known'))&&[c.name,nameOf(r),r.type,r.affiliation,r.location,r.occupation].join(' ').toLowerCase().includes(search.toLowerCase()));
    return heading('Connections directory','Search relationships across the party. Directional records; matching NPC names are not automatically merged.')+`<div class="metrics">${metric('Active connections',rows.filter(x=>!x.r.archived).length,'Outgoing records')}${metric('Allies / contacts',rows.filter(x=>!x.r.archived&&['Ally','Contact'].includes(x.r.type)).length,'Positive connections')}${metric('Rivals / enemies',rows.filter(x=>!x.r.archived&&['Rival','Enemy'].includes(x.r.type)).length,'Potential complications')}${metric('GM only',rows.filter(x=>!x.r.archived&&!x.r.known).length,'Not known to owner')}</div><section class="panel"><div class="filters"><label>Search<input id="connSearch" value="${esc(search)}" placeholder="NPC, Traveller, faction, location"></label><label>Relationship<select id="connType">${opts(['All',...typesHere],filter)}</select></label><label>Traveller<select id="connOwner"><option value="">All Travellers</option>${state.characters.map(c=>`<option value="${esc(c.dossierId)}" ${ownerFilter===c.dossierId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><label>Visibility<select id="connVisibility">${opts(['All','Known','GM only'],visibility)}</select></label><label class="inline"><input type="checkbox" id="connArchived" ${archived?'checked':''}> Include archived</label></div><div class="actions">${state.characters.map(c=>action('add','+ '+esc(c.name),c)).join('')}</div></section><div class="connection-grid">${matches.map(x=>card(x.c,x.r,false,true)).join('')||'<p class="empty">No matching connections.</p>'}</div>`;
  }
  const input=(k,label,v)=>`<label>${label}<input name="${k}" value="${esc(v)}" maxlength="300"></label>`;
  const area=(k,label,v)=>`<label class="full">${label}<textarea name="${k}" rows="3" maxlength="20000">${esc(v)}</textarea></label>`;
  function editor(c,r){
    const old=r||{...blank(),established:state.session};
    const rating=(k,label)=>`<label>${label} (optional)<select name="${k}"><option value="">Not rated</option>${opts(['0','1','2','3','4','5'],old[k]===null?'':String(old[k]))}</select></label>`;
    openModal(c.name+' · '+(r?'Edit connection':'Add connection'),`<p>Record one directional relationship. Link a Traveller or enter an NPC / organisation name. Private by default.</p><div class="form-grid"><label class="full">Link existing Traveller (optional)<select name="targetId"><option value="">Unlinked NPC / organisation</option>${state.characters.filter(x=>x!==c).map(x=>`<option value="${esc(x.dossierId)}" ${x.dossierId===old.targetId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${input('name','Connection name (if unlinked)',old.name)}<label>Relationship type<input name="type" list="connectionTypes" required maxlength="100" value="${esc(old.type)}"><datalist id="connectionTypes">${types.map(t=>`<option value="${t}">`).join('')}</datalist></label><label>Status<select name="status">${opts(statuses,old.status)}</select></label><label>Origin<select name="origin">${opts(['Career','Campaign'],old.origin)}</select></label>${input('established','Established session',old.established)}${input('establishedDate','In-universe date',old.establishedDate)}${input('occupation','Occupation',old.occupation)}${input('affiliation','Affiliation',old.affiliation)}${input('location','Last known location',old.location)}${rating('trust','Trust')}${rating('loyalty','Loyalty')}${area('favors','Favors / obligations',old.favors)}${area('knownNotes','Information known to Traveller',old.knownNotes)}${area('gmNotes','Referee-only notes',old.gmNotes)}<label class="full inline"><input type="checkbox" name="known" ${old.known?'checked':''}> Relationship is known to this Traveller (eligible for known-connections export)</label>${input('changeReason','Reason for change (optional)','')}</div>`,f=>{
      const next={...old};for(const k of textFields.filter(k=>k!=='importKey'))next[k]=String(f.get(k)||'').trim();
      if(next.targetId){const target=find(next.targetId);if(!target||target===c)throw Error('Choose another Traveller.');next.name=target.name;}
      if(!next.name||!next.type)throw Error('Name and relationship type are required.');
      next.known=f.has('known');for(const k of ['trust','loyalty'])next[k]=f.get(k)===''?null:Number(f.get(k));
      if(!score(next.trust)||!score(next.loyalty))throw Error('Invalid rating.');
      const changes=r?textFields.concat(['known','trust','loyalty']).filter(k=>next[k]!==old[k]).map(k=>`${k}: ${old[k]??'not rated'} → ${next[k]??'not rated'}`).join('\n'):'Created '+next.type+' connection to '+next.name;
      next.history=[...old.history,event(state.session,r?'Connection edited':'Connection added',[changes||'No field changes',String(f.get('changeReason')||'').trim()].filter(Boolean).join('\n'))];
      if(r)c.connections[c.connections.indexOf(r)]=next;else c.connections.push(next);
      commit(c,r?'Connection edited':'Connection added',next.name+' · '+next.type);
    });
  }
  function interaction(c,r){openModal(c.name+' · Log interaction',`<div class="form-grid">${area('interaction','What happened?', '')}</div>`,f=>{const detail=String(f.get('interaction')||'').trim();if(!detail)throw Error('Enter interaction details.');r.history.push(event(state.session,'Interaction',detail));commit(c,'Connection interaction',nameOf(r)+' · Interaction recorded.');},'Record interaction');}
  function exportKnown(c){
    const lines=[`# ${c.name} — Known connections`,'','For this Traveller. Review before sharing.',''];
    for(const r of c.connections.filter(r=>r.known&&!r.archived)){lines.push(`## ${nameOf(r)}`,`- Relationship: ${r.type}`,`- Status: ${r.status}`,r.knownNotes||'','');}
    if(lines.length===4)lines.push('No known connections recorded.');
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}));const a=document.createElement('a');a.href=url;a.download=c.name.replace(/[^a-z0-9-]+/gi,'-')+'_Known_Connections.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function attach(){
    $('content').addEventListener('click',e=>{const b=e.target.closest('[data-action^="conn-"]');if(!b)return;const c=find(b.dataset.owner),r=c?.connections.find(x=>x.id===b.dataset.rel);if(!c)return;switch(b.dataset.action){case 'conn-add':editor(c);break;case 'conn-edit':if(r)editor(c,r);break;case 'conn-log':if(r)interaction(c,r);break;case 'conn-archive':if(r&&confirm((r.archived?'Restore ':'Archive ')+nameOf(r)+'?')){r.archived=!r.archived;r.history.push(event(state.session,r.archived?'Archived':'Restored','Record and history retained.'));commit(c,r.archived?'Connection archived':'Connection restored',nameOf(r));}break;case 'conn-open':selected=c.name;page='character';render();$('dossierConnections')?.scrollIntoView({block:'start'});break;case 'conn-export':exportKnown(c);break;}});
    $('content').addEventListener('input',e=>{if(e.target.id==='connSearch'){search=e.target.value;const pos=e.target.selectionStart;render();$('connSearch').focus();$('connSearch').setSelectionRange(pos,pos);}});
    $('content').addEventListener('change',e=>{switch(e.target.id){case 'connType':filter=e.target.value;break;case 'connOwner':ownerFilter=e.target.value;break;case 'connVisibility':visibility=e.target.value;break;case 'connArchived':archived=e.target.checked;break;default:return;}render();});
  }
  return {migrate,importCareer,dossier,directory,attach};
})();
