/* Shared clock mutation. Caller owns the draft and commits it with the appropriate transaction. */
(function(root){'use strict';
function advance(state,seconds,reason,{id=root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),recordedAt=new Date().toISOString()}={}){
 const clock=state?.clock??{elapsed:0,countdowns:[],history:[]};
 if(!state||!Number.isSafeInteger(clock.elapsed)||clock.elapsed<0||!Number.isSafeInteger(seconds)||seconds<=0||!Number.isSafeInteger(clock.elapsed+seconds)||!Array.isArray(clock.countdowns)||!Array.isArray(clock.history))throw Error('Invalid or excessive campaign duration.');
 if(typeof reason!=='string'||!reason.trim()||typeof id!=='string'||!id||clock.history.some(e=>e.id===id))throw Error('Invalid or duplicate clock event.');
 const entry={id,type:'advance',seconds,reason,sessionId:state.activeSession,previousElapsed:clock.elapsed,previousCountdowns:structuredClone(clock.countdowns),recordedAt,triggeredEvents:[]};
 const countdowns=structuredClone(clock.countdowns);
 for(const c of countdowns){if(c.status!=='active')continue;c.remaining=Math.max(0,c.remaining-seconds);for(const t of c.thresholds){if(!t.triggered&&c.remaining<=t.remaining){t.triggered=true;entry.triggeredEvents.push({countdown:c.name,event:t.description});}}if(c.remaining===0){c.status='expired';entry.triggeredEvents.push({countdown:c.name,event:c.consequence||'Countdown expired.'});}}
 state.clock={...clock,elapsed:clock.elapsed+seconds,countdowns,history:[entry,...clock.history]};return entry;
}
const api={advance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CampaignTime=api;
})(globalThis);
