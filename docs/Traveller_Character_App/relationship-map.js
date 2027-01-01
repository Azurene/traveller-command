/* Character Command: campaign-wide directional relationship map. No dependencies. */
'use strict';
const RelationshipMap = (() => {
  const NS='http://www.w3.org/2000/svg';
  const colors={Ally:'#64d7c8',Contact:'#82aee0',Rival:'#e8bd70',Enemy:'#ff9b91',Personal:'#b59be2',Other:'#9caebf'};
  const nodeColors={Traveller:'#64d7c8',NPC:'#82aee0',Unlinked:'#9caebf'};
  const key=(kind,id)=>kind+':'+id;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const validPosition=p=>p&&typeof p.id==='string'&&p.id.length>0&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000;
  // Layout is optional presentation data. Discard malformed entries, never reject a campaign over layout.
  function migrate(d){
    const seen=new Set();
    d.relationshipMap={positions:(Array.isArray(d.relationshipMap?.positions)?d.relationshipMap.positions:[]).filter(p=>validPosition(p)&&!seen.has(p.id)&&seen.add(p.id)).map(p=>({id:p.id,x:p.x,y:p.y}))};
    return d;
  }
  function model(d){
    const nodes=new Map(),edges=[];
    for(const c of d.characters)nodes.set(key('traveller',c.dossierId),{id:key('traveller',c.dossierId),name:c.name,kind:'Traveller',record:c});
    for(const n of d.npcDirectory||[])nodes.set(key('npc',n.id),{id:key('npc',n.id),name:n.name,kind:'NPC',record:n});
    for(const c of d.characters)for(const r of c.connections||[]){
      const from=key('traveller',c.dossierId);
      let to=r.targetId?key('traveller',r.targetId):r.npcId?key('npc',r.npcId):key('unlinked',r.id);
      if(!nodes.has(to)){
        // Never merge unlinked names: identical names may be different people.
        to=key('unlinked',r.id);
        nodes.set(to,{id:to,name:r.name,kind:'Unlinked',record:r,owner:c});
      }
      Connections.sides(r).forEach((v,i)=>edges.push({id:JSON.stringify([r.id,i]),recordId:r.id,side:i?'reverse':'primary',direction:v.direction||'outgoing',mode:r.direction||'outgoing',from,to,owner:c,rel:v}));
    }
    return {nodes,edges};
  }
  function tone(type){const t=type.toLowerCase();return ['ally','contact','rival','enemy'].includes(t)?colors[t[0].toUpperCase()+t.slice(1)]:['family','friend','partner','personal'].includes(t)?colors.Personal:colors.Other;}
  function defaultPositions(g){
    const result=new Map();
    const travellers=[...g.nodes.values()].filter(n=>n.kind==='Traveller');
    const others=[...g.nodes.values()].filter(n=>n.kind!=='Traveller');
    // A stable two-sided layout, with shared contacts ordered by their linked owners.
    const rank=new Map(travellers.map((n,i)=>[n.id,i]));
    const ranks=new Map();for(const e of g.edges){const i=rank.get(e.from);if(!Number.isFinite(i))continue;const v=ranks.get(e.to)||{sum:0,count:0};v.sum+=i;v.count++;ranks.set(e.to,v);}
    const average=n=>{const v=ranks.get(n.id);return v?v.sum/v.count:Infinity;};
    others.sort((a,b)=>average(a)-average(b)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
    const height=Math.max(360,Math.max(travellers.length,others.length)*100);
    const place=(list,x)=>list.forEach((n,i)=>result.set(n.id,{x,y:70+(height-140)*(i+.5)/Math.max(1,list.length)}));
    place(travellers,140);place(others,760);
    return result;
  }
  let focus='',search='',type='',direction='',visibility='all',includeArchived=false,includeUnassigned=false,labels=true;
  let selection=null, graph,visible,positions,view,svg,drag=null;
  let nodeElements=new Map(),incidentEdges=new Map(),dragFrame=null;
  function cancelDragFrame(){if(dragFrame!==null){cancelAnimationFrame(dragFrame);dragFrame=null;}}
  function updateNode(id){const p=positions.get(id),node=nodeElements.get(id);if(node)node.setAttribute('transform',`translate(${p.x} ${p.y})`);for(const edge of incidentEdges.get(id)||[]){const geo=geometry(edge.e,edge.i,edge.group);for(const path of edge.paths)path.setAttribute('d',geo.d);if(edge.label){edge.label.setAttribute('x',geo.lx);edge.label.setAttribute('y',geo.ly+2);edge.background.setAttribute('x',geo.lx-edge.label.textContent.length*3.6-5);edge.background.setAttribute('y',geo.ly-12);}}}
  function queueNode(id){if(dragFrame!==null)return;const target=svg;dragFrame=requestAnimationFrame(()=>{dragFrame=null;if(svg===target&&target.isConnected)updateNode(id);});}
  function filterGraph(g){
    const query=search.trim().toLowerCase();
    const matches=n=>[n.name,n.kind,n.record.occupation,n.record.affiliation,n.record.location].join(' ').toLowerCase().includes(query);
    const edges=g.edges.filter(e=>(includeArchived||!e.rel.archived)&&(!type||e.rel.type===type)&&(!direction||(direction==='asymmetric'?e.mode==='asymmetric':e.direction===direction))&&(visibility==='all'||e.rel.known===(visibility==='known'))&&(!focus||e.from===focus||e.to===focus)&&(!query||matches(g.nodes.get(e.from))||matches(g.nodes.get(e.to))||e.rel.name.toLowerCase().includes(query)));
    const ids=new Set(edges.flatMap(e=>[e.from,e.to]));
    const eligibleIsolated=visibility==='all'&&!type&&!direction;
    for(const n of g.nodes.values()){
      if(eligibleIsolated&&(!focus||focus===n.id)&&(!query||matches(n))&&(n.kind==='Traveller'||(n.kind==='NPC'&&(includeUnassigned||focus===n.id))))ids.add(n.id);
    }
    return {nodes:[...g.nodes.values()].filter(n=>ids.has(n.id)),edges};
  }
  const opt=(value,label,selected)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`;
  const control=(action,label)=>`<button type="button" class="secondary" data-rm="${action}">${label}</button>`;
  function mapPage(){
    graph=model(state);
    if(focus&&!graph.nodes.has(focus))focus='';
    const types=[...new Set(graph.edges.map(e=>e.rel.type))].sort();
    if(type&&!types.includes(type))type='';
    return heading('Relationship map','Campaign-wide mind map · directional relationships · Referee only',btn('rm-directory','Connections directory'))+`<section class="panel" id="relationshipMapPanel">
      <div class="rm-toolbar"><label>Search people or affiliations<input id="rmSearch" type="search" value="${esc(search)}" placeholder="Name, faction, location"></label><label>Focus character<select id="rmFocus">${opt('','All characters',focus)}${[...graph.nodes.values()].map(n=>opt(n.id,n.name+' · '+n.kind+(n.kind==='Unlinked'?' ('+n.owner.name+')':''),focus)).join('')}</select></label><label>Relationship type<select id="rmType">${opt('','All types',type)}${types.map(t=>opt(t,t,type)).join('')}</select></label><label>Direction (relative to owner)<select id="rmDirection">${opt('','All directions',direction)}${Object.entries(Connections.directionLabels).map(([k,v])=>opt(k,v,direction)).join('')}</select></label><label>Visibility<select id="rmVisibility">${opt('all','All (Referee)',visibility)}${opt('known','Known to owner',visibility)}${opt('gm','GM only',visibility)}</select></label></div>
      <div class="rm-toolbar"><label class="inline"><input id="rmArchived" type="checkbox" ${includeArchived?'checked':''}> Include archived</label><label class="inline"><input id="rmUnassigned" type="checkbox" ${includeUnassigned?'checked':''}> Show unassigned NPCs</label><label class="inline"><input id="rmLabels" type="checkbox" ${labels?'checked':''}> Relationship labels</label>${control('clear','Clear filters')}</div>
      <div class="rm-controls">${control('zoom-in','+ Zoom')}${control('zoom-out','− Zoom')}${control('fit','Fit map')}${control('reset-layout','Reset layout')}${control('export','Export SVG (GM)')}<span class="muted compact">Drag a node to arrange it; drag the background to pan. Select a node or line for details.</span></div>
      <div class="rm-summary" id="rmSummary" role="status"></div><div class="rm-layout"><div class="rm-canvas"><svg id="rmSvg" xmlns="${NS}" role="group" aria-label="Interactive directional relationship map"></svg></div><aside id="rmInspector" class="rm-inspector" aria-label="Selected relationship details"></aside></div>
      <div class="rm-legend">${Object.entries(colors).map(([k,c])=>`<span><i style="background:${c}"></i>${esc(k)}</span>`).join('')}<span>→ Outgoing · ← Incoming · ↔ Mutual · — Undirected</span><span>Dashed = archived</span><span>Unlinked = separate identity</span></div>
      <p class="foot">Layout changes save in the current campaign backup. Filters and zoom are temporary. Known-to-owner is a Referee filter, not a player-safe view; map exports may contain private NPC identities.</p>
      <details><summary>Accessible list of visible nodes and relationships</summary><div id="rmList" class="rm-list"></div></details></section>`;
  }
  function el(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;}
  function setView(){svg.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`);}
  function bounds(){
    if(!visible.nodes.length)return {x:0,y:0,w:900,h:480};
    const p=visible.nodes.map(n=>positions.get(n.id));
    const x=Math.min(...p.map(p=>p.x))-140,y=Math.min(...p.map(p=>p.y))-100;
    return {x,y,w:Math.max(300,Math.max(...p.map(p=>p.x))+140-x),h:Math.max(240,Math.max(...p.map(p=>p.y))+100-y)};
  }
  function fit(){view=bounds();setView();}
  function zoom(factor,point){const w=clamp(view.w*factor,100,200000),f=w/view.w,h=view.h*f;const p=point||{x:view.x+view.w/2,y:view.y+view.h/2};view={x:p.x-(p.x-view.x)*f,y:p.y-(p.y-view.y)*f,w,h};setView();}
  function world(e){const m=svg.getScreenCTM();if(!m)return {x:0,y:0};return new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());}
  const short=(s,n=23)=>s.length>n?s.slice(0,n-1)+'…':s;
  function geometry(e,i,group){
    const a=positions.get(e.from),b=positions.get(e.to);
    let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<1){dx=1;dy=0;len=1;}
    // Parallel and reverse edges receive distinct curves in canonical orientation.
    const lane=(i-(group.length-1)/2)*36*(e.from<e.to?1:-1);
    const bend=lane+(Math.abs(dx)<150?60:0)*(e.from<e.to?1:-1);
    const cx=(a.x+b.x)/2-dy/len*bend,cy=(a.y+b.y)/2+dx/len*bend;
    const boundary=(p,q,pad)=>{const vx=q.x-p.x,vy=q.y-p.y;const t=1/Math.max(Math.abs(vx)/(91+pad),Math.abs(vy)/(27+pad),.0001);return {x:p.x+vx*t,y:p.y+vy*t};};
    const start=boundary(a,{x:cx,y:cy},['incoming','mutual'].includes(e.direction)?8:2),end=boundary(b,{x:cx,y:cy},['outgoing','mutual'].includes(e.direction)?8:2);
    const t=.48;const lx=(1-t)**2*start.x+2*(1-t)*t*cx+t*t*end.x,ly=(1-t)**2*start.y+2*(1-t)*t*cy+t*t*end.y;
    return {d:`M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`,lx,ly};
  }
  const edgeTitle=e=>graph.nodes.get(e.from).name+' '+Connections.arrow(e.direction)+' '+graph.nodes.get(e.to).name;
  function draw(target=svg,interactive=true){
    if(interactive){cancelDragFrame();nodeElements=new Map();incidentEdges=new Map();}
    target.replaceChildren();
    const defs=el('defs');
    Object.entries(colors).forEach(([k,c])=>{const m=el('marker',{id:'rm-arrow-'+k,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto-start-reverse'});m.append(el('path',{d:'M 0 0 L 10 5 L 0 10 z',fill:c}));defs.append(m);});target.append(defs);
    if(!visible.nodes.length){target.append(el('text',{x:450,y:240,'text-anchor':'middle',fill:'#9caebf','font-size':18},'No matching characters or relationships.'));return;}
    const groups=new Map();
    for(const e of visible.edges){const k=JSON.stringify([e.from,e.to].sort());if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);}
    for(const group of groups.values())group.forEach((e,i)=>{
      const color=tone(e.rel.type),colorKey=Object.keys(colors).find(k=>colors[k]===color),geo=geometry(e,i,group);
      const active=interactive&&selection?.kind==='edge'&&selection.id===e.id;
      const attrs=interactive?{'data-edge':e.id,tabindex:0,role:'button','aria-label':`${edgeTitle(e)}: ${e.rel.type}${e.rel.archived?' (archived)':''}`} : {};
      const g=el('g',attrs);g.append(el('title',{},`${edgeTitle(e)}: ${e.rel.type}${e.rel.archived?' · Archived':''}`));
      if(interactive)g.append(el('path',{d:geo.d,stroke:'transparent','stroke-width':18,fill:'none'}));
      g.append(el('path',{class:'rm-visible-edge',d:geo.d,stroke:color,'stroke-width':active?4:2.2,fill:'none',...(['outgoing','mutual'].includes(e.direction)?{'marker-end':`url(#rm-arrow-${colorKey})`}:{}),...(['incoming','mutual'].includes(e.direction)?{'marker-start':`url(#rm-arrow-${colorKey})`}:{}),...(e.rel.archived?{'stroke-dasharray':'7 5'}:{})}));
      if(labels){const label=short(e.rel.type+(e.rel.archived?' · archived':''),25);g.append(el('rect',{x:geo.lx-label.length*3.6-5,y:geo.ly-12,width:label.length*7.2+10,height:20,rx:4,fill:'#0c131c',stroke:color,'stroke-opacity':.35}));g.append(el('text',{x:geo.lx,y:geo.ly+2,'text-anchor':'middle','font-size':12,fill:color},label));}
      target.append(g);
      if(interactive){const record={e,i,group,paths:[...g.querySelectorAll('path')],label:g.querySelector('text'),background:g.querySelector('rect')};for(const id of new Set([e.from,e.to])){if(!incidentEdges.has(id))incidentEdges.set(id,[]);incidentEdges.get(id).push(record);}}
    });
    for(const n of visible.nodes){const p=positions.get(n.id),active=interactive&&selection?.kind==='node'&&selection.id===n.id;const g=el('g',{transform:`translate(${p.x} ${p.y})`,...(interactive?{'data-node':n.id,tabindex:0,role:'button','aria-label':n.name+' · '+n.kind}:{})});
      g.append(el('title',{},n.name+' · '+n.kind));g.append(el('rect',{x:-91,y:-27,width:182,height:54,rx:8,fill:active?'#1d3541':'#14212e',stroke:nodeColors[n.kind],'stroke-width':active?3:1.5,...(n.kind==='Unlinked'?{'stroke-dasharray':'4 3'}:{})}));
      g.append(el('text',{x:0,y:-3,'text-anchor':'middle','font-size':14,'font-weight':700,fill:'#e6edf3'},short(n.name)));g.append(el('text',{x:0,y:15,'text-anchor':'middle','font-size':11,fill:nodeColors[n.kind]},n.kind==='Unlinked'?'Unlinked · '+short(n.owner.name,15):n.kind==='NPC'?'Shared NPC':'Traveller'));target.append(g);if(interactive)nodeElements.set(n.id,g);
    }
  }
  const row=(label,value)=>value!==''&&value!==null&&value!==undefined?`<p><strong>${esc(label)}:</strong> ${esc(value)}</p>`:'';
  const relButton=e=>btn('conn-edit','Edit relationship',`data-owner="${esc(e.owner.dossierId)}" data-rel="${esc(e.recordId)}" data-side="${esc(e.side)}"`);
  function inspect(){
    const panel=$('rmInspector');if(!panel)return;
    if(selection?.kind==='edge'){
      const e=visible.edges.find(e=>e.id===selection.id);if(e){const r=e.rel;panel.innerHTML=`<h3>${esc(edgeTitle(e))}</h3><span class="pill">${esc(r.type)}</span>${row('Direction',Connections.directionLabels[e.direction])}${row('Status',r.status+(r.archived?' · Archived':''))}${row('Visibility',r.known?'Known to owner':'GM only')}${row('Origin',r.origin)}${row('Established',[r.established,r.establishedDate].filter(Boolean).join(' · '))}${row('Trust',r.trust===null?'':r.trust+'/5')}${row('Loyalty',r.loyalty===null?'':r.loyalty+'/5')}${row('Favors',r.favors)}${row('Known information',r.knownNotes)}${row('Referee notes',r.gmNotes)}<div class="actions">${relButton(e)}${btn('conn-log','Log interaction',`data-owner="${esc(e.owner.dossierId)}" data-rel="${esc(e.recordId)}" data-side="${esc(e.side)}"`)}</div><details><summary>Full relationship record history (GM) (${r.history.length})</summary>${r.history.slice().reverse().map(h=>row(h.session+' · '+h.action,h.detail)).join('')}</details>`;return;}
    }
    if(selection?.kind==='node'){
      const n=visible.nodes.find(n=>n.id===selection.id);if(n){const rows=visible.edges.filter(e=>e.from===n.id||e.to===n.id);const open=n.kind==='Traveller'?btn('conn-open','Open dossier',`data-owner="${esc(n.record.dossierId)}"`):n.kind==='NPC'?btn('conn-npc-view','Open shared NPC',`data-npc="${esc(n.record.id)}"`):'';panel.innerHTML=`<h3>${esc(n.name)}</h3><span class="pill">${esc(n.kind)}</span>${n.kind==='NPC'?row('Occupation',n.record.occupation)+row('Affiliation',n.record.affiliation)+row('Location',n.record.location)+row('Status',n.record.status):''}<div class="actions">${open}${control('focus-selected','Focus here')}</div><p>${rows.length} visible relationship${rows.length===1?'':'s'}</p>${rows.map(e=>`<button type="button" class="small-btn" data-rm-edge="${esc(e.id)}">${esc(edgeTitle(e))} · ${esc(e.rel.type)}</button>`).join('')||'<p>No matching connections.</p>'}`;return;}
    }
    panel.innerHTML='<h3>Relationship inspector</h3><p>Select a Traveller, NPC or relationship line to view details and open its existing editor.</p><p>Shared NPCs use one node, even when several Travellers are connected to them.</p>';
  }
  function list(){ $('rmList').innerHTML=`<h3>People (${visible.nodes.length})</h3>${visible.nodes.map(n=>`<button type="button" class="secondary" data-rm-node="${esc(n.id)}">${esc(n.name)} · ${esc(n.kind)}</button>`).join('')}<h3>Relationships (${visible.edges.length})</h3>${visible.edges.map(e=>`<button type="button" class="secondary" data-rm-edge="${esc(e.id)}">${esc(edgeTitle(e))} · ${esc(e.rel.type)}${e.rel.archived?' · Archived':''}</button>`).join('')}`;}
  function refresh(refit=true){visible=filterGraph(graph);if(selection&&!(selection.kind==='node'?visible.nodes:visible.edges).some(x=>x.id===selection.id))selection=null;$('rmSummary').textContent=`${visible.nodes.length} visible nodes · ${visible.edges.length} relationship lines · ${visible.nodes.filter(n=>n.kind==='NPC').length} shared NPCs`;if(refit)fit();draw();inspect();list();}
  function choose(kind,id,restoreFocus=false){selection={kind,id};draw();inspect();if(restoreFocus)[...svg.querySelectorAll(kind==='node'?'[data-node]':'[data-edge]')].find(n=>n.dataset[kind]===id)?.focus();}
  function savePosition(id){const p=positions.get(id);const old=state.relationshipMap.positions.filter(x=>graph.nodes.has(x.id)&&x.id!==id);state.relationshipMap.positions=[...old,{id,x:p.x,y:p.y}];save();}
  function clearFilters(){focus='';search='';type='';direction='';visibility='all';includeArchived=false;includeUnassigned=false;labels=true;selection=null;render();}
  function exportSvg(){
    if(!visible.nodes.length){notice('No visible nodes to export.',true);return;}
    const b=bounds(),w=Math.max(640,b.w),h=b.h+105;const out=el('svg',{xmlns:NS,width:Math.ceil(w),height:Math.ceil(h),viewBox:`${b.x} ${b.y-55} ${w} ${h}`,'font-family':'system-ui, sans-serif'});
    out.append(el('rect',{x:b.x,y:b.y-55,width:w,height:h,fill:'#0c131c'}));
    out.append(el('text',{x:b.x+18,y:b.y-28,fill:'#e6edf3','font-size':18,'font-weight':700},'Traveller · Relationship map · REFEREE ONLY'));
    out.append(el('text',{x:b.x+18,y:b.y-8,fill:'#9caebf','font-size':12},short(state.session,80)+' · '+visible.nodes.length+' nodes · '+visible.edges.length+' relationships · filtered view'));
    const layer=el('g');draw(layer,false);out.append(layer);
    const legend=Object.entries(colors);legend.forEach(([k,c],i)=>{const x=b.x+18+i*96,y=b.y+b.h+15;out.append(el('path',{d:`M${x} ${y} h18`,stroke:c,'stroke-width':3}));out.append(el('text',{x:x+23,y:y+4,fill:c,'font-size':11},k));});
    out.append(el('text',{x:b.x+18,y:b.y+b.h+37,fill:'#9caebf','font-size':11},'Arrows show direction · two heads = mutual · no heads = undirected · dashed = archived · GM only'));
    const data=new XMLSerializer().serializeToString(out);const url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='relationship-map-'+(state.session.replace(/[^a-z0-9-]+/gi,'-')||'campaign')+'_PRIVATE.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function mount(){
    cancelDragFrame();svg=$('rmSvg');graph=model(state);positions=defaultPositions(graph);for(const p of state.relationshipMap?.positions||[])if(positions.has(p.id))positions.set(p.id,{x:p.x,y:p.y});drag=null;
    refresh();
    const searchInput=$('rmSearch'),searchRefresh=TravellerUtils.debounce(()=>{if(searchInput.isConnected&&page==='relationshipMap')refresh();});searchInput.addEventListener('input',e=>{search=e.target.value;searchRefresh();});
    for(const [id,fn] of Object.entries({rmFocus:v=>focus=v,rmType:v=>type=v,rmDirection:v=>direction=v,rmVisibility:v=>visibility=v,rmArchived:v=>includeArchived=v,rmUnassigned:v=>includeUnassigned=v,rmLabels:v=>labels=v}))$(id).addEventListener('change',e=>{fn(e.target.type==='checkbox'?e.target.checked:e.target.value);refresh(id!=='rmLabels');});
    svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?.85:1.18,world(e));},{passive:false});
    svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;const n=e.target.closest('[data-node]'),edge=e.target.closest('[data-edge]');if(edge&&!n)return;const p=world(e);drag={pointer:e.pointerId,id:n?.dataset.node||'',start:p,clientX:e.clientX,clientY:e.clientY,original:n?{...positions.get(n.dataset.node)}:{...view},moved:false};svg.setPointerCapture(e.pointerId);});
    svg.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;if(Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)>4)drag.moved=true;if(!drag.moved)return;svg.classList.add('rm-dragging');const p=world(e);if(drag.id){positions.set(drag.id,{x:clamp(drag.original.x+p.x-drag.start.x,-100000,100000),y:clamp(drag.original.y+p.y-drag.start.y,-100000,100000)});queueNode(drag.id);}else{view.x+=drag.start.x-p.x;view.y+=drag.start.y-p.y;setView();}});
    const finish=(e,cancel=false)=>{if(!drag||drag.pointer!==e.pointerId)return;const d=drag;drag=null;svg.classList.remove('rm-dragging');if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);if(d.id){cancelDragFrame();if(d.moved){if(cancel)positions.set(d.id,d.original);updateNode(d.id);if(!cancel)savePosition(d.id);}else if(!cancel)choose('node',d.id);}};
    svg.addEventListener('pointerup',e=>finish(e));svg.addEventListener('pointercancel',e=>finish(e,true));svg.addEventListener('lostpointercapture',e=>finish(e,true));
    svg.addEventListener('click',e=>{const edge=e.target.closest('[data-edge]');if(edge)choose('edge',edge.dataset.edge);});
    svg.addEventListener('keydown',e=>{const n=e.target.closest('[data-node]'),edge=e.target.closest('[data-edge]');if(e.key==='Enter'||e.key===' '){if(n||edge){e.preventDefault();choose(n?'node':'edge',n?n.dataset.node:edge.dataset.edge,true);}}else if(n&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const id=n.dataset.node,p=positions.get(id),step=e.shiftKey?40:10;positions.set(id,{x:clamp(p.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),-100000,100000),y:clamp(p.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0),-100000,100000)});savePosition(id);choose('node',id,true);}});
  }
  function addShortcut(c){const root=c?$('dossierConnections'):$('content');if(!root)return;const html=`<div class="rm-shortcut">${btn('rm-open',c?'View this Traveller on the relationship map':'Open campaign relationship map',c?`data-map-focus="${esc(key('traveller',c.dossierId))}"`:'')}</div>`;if(c)root.querySelector('.panel-head')?.insertAdjacentHTML('afterend',html);else root.querySelector('.section-heading')?.insertAdjacentHTML('afterend',html);}
  function attach(){ $('content').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.action==='rm-open'){focus=b.dataset.mapFocus||'';search='';type='';direction='';visibility='all';includeArchived=false;selection=null;page='relationshipMap';render();return;}
    if(b.dataset.action==='rm-directory'){page='connections';render();return;}
    if(page!=='relationshipMap')return;
    if(b.dataset.rmNode){choose('node',b.dataset.rmNode);return;}if(b.dataset.rmEdge){choose('edge',b.dataset.rmEdge);return;}
    switch(b.dataset.rm){case 'zoom-in':zoom(.8);break;case 'zoom-out':zoom(1.25);break;case 'fit':fit();break;case 'clear':clearFilters();break;case 'reset-layout':if(confirm('Reset saved positions for all relationship map nodes? Relationships are not changed.')){state.relationshipMap.positions=[];save();positions=defaultPositions(graph);refresh();}break;case 'export':exportSvg();break;case 'focus-selected':if(selection?.kind==='node'){focus=selection.id;search='';$('rmFocus').value=focus;$('rmSearch').value='';refresh();}break;}
  });}
  return {migrate,model,defaultPositions,page:mapPage,mount,attach,addShortcut};
})();
