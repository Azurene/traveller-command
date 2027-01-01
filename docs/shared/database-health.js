/* Read-only inspection and salvage. No campaign writes or database deletion. */
(function(root){'use strict';
const I=root.CampaignIndexedDB||(typeof require==='function'?require('./campaign-indexeddb.js'):null);
const S=root.CampaignSchema||(typeof require==='function'?require('./campaign-schema.js'):null);
function inspect(rows){
 const m=I.meta(rows),metadataOK=!!(m&&m.id===I.META&&Number.isSafeInteger(m.epoch)&&m.epoch>=1&&Number.isSafeInteger(m.sequence)&&m.sequence>=m.epoch);
 const issues=[],domains=[],applications={},savedAt={},filenames={};
 let eventHistory;try{eventHistory=I.eventLog(m);}catch{issues.push('Invalid campaign event history; raw export only for events.');}
 if(!metadataOK)issues.push('Missing or invalid database metadata.');
 for(const [id,row] of rows){if(id===I.META)continue;if(!S.ids.includes(id))issues.push('Unrecognized database record (included in raw recovery export).');}
 for(const id of S.ids){const row=rows.get(id);if(!row){domains.push({id,status:'Not saved'});continue;}
  const revisionOK=Number.isSafeInteger(row.revision)&&row.revision>=1&&(!metadataOK||row.revision<=m.sequence)&&row.id===id;
  if(!revisionOK)issues.push(S.registry[id].label+': invalid record revision or identity.');
  try{const data=S.migrated(id,row.data);applications[id]=structuredClone(data);savedAt[id]=typeof row.savedAt==='string'?row.savedAt:null;if(id==='campaignTracker'&&typeof row.filename==='string')filenames[id]=row.filename;domains.push({id,status:revisionOK?'Shape valid':'Shape valid; revision suspect',savedAt:savedAt[id],revision:row.revision});}
  catch{issues.push(S.registry[id].label+': data shape invalid.');domains.push({id,status:'Invalid data; raw export only'});}
 }
 return {metadataOK,epoch:metadataOK?m.epoch:null,sequence:metadataOK?m.sequence:null,issues,domains,backup:{schema:'traveller-command',version:1,metadata:{recoveryCandidate:true,exportedAt:new Date().toISOString(),savedAt,filenames,...(metadataOK&&!issues.length&&eventHistory?{campaignEvents:structuredClone(eventHistory),eventHistoryScope:'full'}:{})},applications}};
}
const api={inspect};if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}root.CampaignHealth=api;
const $=id=>document.getElementById(id);if(!$('healthRefresh'))return;
let raw=null,candidate=null;
function download(data,label){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));a.href=url;a.download=`Traveller_Command_${label}_${new Date().toISOString().replace(/[:.]/g,'-')}_PRIVATE.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function legacy(){const storage={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&(k.startsWith('traveller.command.core.v1.')||S.ids.some(id=>S.registry[id].key===k)))storage[k]=localStorage.getItem(k);}return {schema:'traveller-legacy-recovery',storage};}
async function storageStatus(){try{const manager=navigator.storage;const persisted=await manager?.persisted?.(),estimate=await manager?.estimate?.();$('persistence').textContent=persisted===true?'Persistent storage granted':persisted===false?'Best-effort storage (browser may evict data)':'Persistence status unavailable';$('estimate').textContent=estimate&&Number.isFinite(estimate.usage)&&Number.isFinite(estimate.quota)?`Approximate origin usage: ${(estimate.usage/1048576).toFixed(2)} MiB / ${(estimate.quota/1048576).toFixed(0)} MiB quota`:'Storage estimate unavailable';}catch{$('persistence').textContent='Storage status unavailable';}}
async function refresh(){const btn=$('healthRefresh');btn.disabled=true;raw=candidate=null;$('rawExport').disabled=$('candidateExport').disabled=true;$('domainRows').replaceChildren();$('healthStatus').textContent='Inspecting existing database…';let db;try{db=await I.openExisting();const rows=await I.read(db);raw={schema:'traveller-indexeddb-recovery',version:1,exportedAt:new Date().toISOString(),rows:[...rows.values()]};const report=inspect(rows);candidate=report.backup;$('healthStatus').textContent=report.issues.length?report.issues.join(' '):`Database shape valid · epoch ${report.epoch} · revision ${report.sequence}`;for(const d of report.domains){const tr=document.createElement('tr');for(const value of [S.registry[d.id].label,d.status,d.savedAt||'—']){const td=document.createElement('td');td.textContent=value;tr.append(td);}$('domainRows').append(tr);}$('rawExport').disabled=false;$('candidateExport').disabled=!Object.keys(candidate.applications).length;}catch(e){$('healthStatus').textContent='Inspection unavailable: '+e.message;}finally{db?.close();btn.disabled=false;await storageStatus();}}
$('healthRefresh').onclick=refresh;$('rawExport').onclick=()=>{if(raw)try{download(raw,'RAW_DATABASE_RECOVERY');}catch(e){$('healthStatus').textContent='Raw export failed: '+e.message;}};$('candidateExport').onclick=()=>{if(candidate)try{download(candidate,'RECOVERY_CANDIDATE');}catch(e){$('healthStatus').textContent='Candidate export failed: '+e.message;}};$('legacyExport').onclick=()=>{try{download(legacy(),'RAW_LEGACY_RECOVERY');}catch(e){$('healthStatus').textContent='Legacy export failed: '+e.message;}};
$('persistRequest').onclick=async()=>{try{const granted=await navigator.storage?.persist?.();$('persistResult').textContent=granted===true?'Browser granted persistent storage. Backups are still required.':granted===false?'Browser did not grant persistent storage. Keep regular backups.':'Persistent storage requests are unavailable.';}catch(e){$('persistResult').textContent='Request failed: '+e.message;}await storageStatus();};
$('origin').textContent=location.origin;refresh();
})(globalThis);
