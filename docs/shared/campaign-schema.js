/* Campaign domain registry, envelope validation and legacy migrations. */
(function(root){'use strict';
const registry=Object.freeze({
 characterCommand:{key:'traveller.character-command.v1',folder:'Traveller_Character_App',label:'Character Command',schema:'traveller-character-command'},
 resourceCommand:{key:'traveller-resource-command-v1',folder:'Traveller_Resource_App',label:'Resource Command'},
 campaignTracker:{key:'traveller.campaignTracker.v3.autosave',folder:'Campaign_Tracker_Autosave',label:'Campaign Tracker'},
 characterFoundry:{key:'traveller-character-foundry-v1',folder:'Traveller_Character_Foundry',label:'Character Foundry',schema:'traveller-character-foundry'},
 lifepath:{key:'traveller-lifepath-v1',folder:'Traveller_Lifepath',label:'Traveller Lifepath',schema:'traveller-lifepath'}
});
const ids=Object.freeze(Object.keys(registry));
const clone=(root.TravellerUtils||(typeof require==='function'?require('./traveller-utils.js'):null)).cloneJSON;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
// Convert recognized legacy tracker data before current-schema checks.
function migrateTracker(s,copy=true){
 requireThat(object(s),'Invalid campaign tracker data.');
 requireThat(s.version===undefined||[1,2,3].includes(s.version),'Unsupported campaign tracker version.');
 if(copy)s=clone(s);
  // Accept the previous application format as well as the new ID-based format.
  if (Array.isArray(s.trackers) && !s.sessions && Array.isArray(s.clues)) {
    const old = s; const sid = String(old.session ?? '1');
    s = { ...old, activeSession: sid, trackers: old.trackers.map((t, i) => ({ ...t, id: `tracker-${i + 1}`, min: 0, max: t.statuses.length - 1, level: old.levels?.[i] ?? t.start })), sessions: [{ id: sid, title: old.campaign?.subtitle || `Session ${sid}`, discoveryTitle: old.campaign?.discoveryTitle, clues: old.clues.map((text, i) => ({ id: `clue-${i + 1}`, text, done: old.checks?.[i] ?? false })), notes: (old.noteFields || []).map((label, i) => ({ id: `note-${i + 1}`, label, text: old.notes?.[i] ?? '' })) }], history: (old.history || []).map(h => ({ trackerId: `tracker-${h.i + 1}`, trackerName: old.trackers[h.i]?.name, from: h.from, to: h.to, reason: h.reason, sessionId: String(h.session ?? sid), time: h.time || '' })) };
    for (const k of ['levels', 'clues', 'checks', 'noteFields', 'notes', 'session']) delete s[k];
  }
 if(Array.isArray(s.sessions)&&Array.isArray(s.trackers)){
  s.history??=[];s.version=3;
 }
 return s;
}
function migrated(id,d){return shape(id,id==='campaignTracker'?migrateTracker(d):d);}
function shape(id,d){requireThat(ids.includes(id)&&object(d),'Invalid application data: '+id);
 if(registry[id].schema)requireThat(d.schema===registry[id].schema&&d.version===1&&Array.isArray(d.characters),'Incompatible '+registry[id].label+' data.');
 if(id==='characterCommand')requireThat(typeof d.session==='string'&&Array.isArray(d.history),'Invalid character history/session.');
 if(id==='resourceCommand')requireThat(d.version===1&&object(d.settings)&&['accounts','transactions','equipment'].every(k=>Array.isArray(d[k])),'Invalid resource data.');
 if(id==='campaignTracker')requireThat(d.version===3&&['sessions','trackers','history'].every(k=>Array.isArray(d[k])),'Invalid campaign tracker data.');
 if(['characterFoundry','lifepath'].includes(id))requireThat(object(d.settings),'Missing application settings.');
 return d;
}
function identify(d){if(!object(d))throw Error('Invalid JSON root.');if(d.schema==='traveller-command'){requireThat(d.version===1&&object(d.applications),'Unsupported unified backup.');requireThat(Object.keys(d.applications).every(k=>ids.includes(k)),'Unknown application in backup.');const b=clone(d);for(const [id,data] of Object.entries(b.applications))b.applications[id]=migrated(id,data);return b;}
 let id=ids.find(k=>registry[k].schema&&registry[k].schema===d.schema);if(!id&&Array.isArray(d.accounts))id='resourceCommand';if(!id&&Array.isArray(d.trackers))id='campaignTracker';if(!id&&d.state&&Array.isArray(d.state.trackers)){const b=identify(d.state);b.metadata.filenames={campaignTracker:d.filename||'campaign.json'};return b;}
 requireThat(id,'Unrecognized application backup. Use full application backups, not single character exports.');return {schema:'traveller-command',version:1,metadata:{},applications:{[id]:clone(migrated(id,d))}};
}
const api=Object.freeze({registry,ids,shape,migrateTracker,migrated,identify});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CampaignSchema=api;
})(globalThis);
