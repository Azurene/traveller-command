/* Core Rulebook Update 2022, pp. 58-63. Numeric mechanics only. */
(function(root){'use strict';
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const targets=Object.freeze([2,4,6,8,10,12,14,16]);
const frames=Object.freeze([
 ['Seconds',1],['Combat rounds (6 seconds)',6],['10 seconds',10],['Minutes',60],['10 minutes',600],['Hours',3600],['4 hours',14400],['10 hours',36000],['Days',86400]
].map(([label,seconds])=>Object.freeze({label,seconds})));
function mode(boons=0,banes=0){requireThat(integer(boons,0,100)&&integer(banes,0,100),'Invalid Boon/Bane count.');return boons&&banes?'normal':boons?'boon':banes?'bane':'normal';}
function diceCount(m){requireThat(['normal','boon','bane'].includes(m),'Invalid roll mode.');return m==='normal'?2:3;}
function rollDice(n,rng=Math.random){requireThat(integer(n,1,100),'Invalid dice count.');return Array.from({length:n},()=>{const r=rng();requireThat(Number.isFinite(r)&&r>=0&&r<1,'Invalid random value.');return 1+Math.floor(r*6);});}
function sumDice(n,rng){return rollDice(n,rng).reduce((a,b)=>a+b,0);}
function keptDice(dice,m){requireThat(Array.isArray(dice)&&dice.length===diceCount(m)&&dice.every(d=>integer(d,1,6)),'Enter the required number of individual D6 results (1-6).');const sorted=[...dice].sort((a,b)=>a-b);return m==='boon'?sorted.slice(1):sorted.slice(0,2);}
function classify(effect){requireThat(Number.isSafeInteger(effect),'Invalid Effect.');return effect<=-6?'Exceptional failure':effect<=-2?'Average failure':effect===-1?'Marginal failure':effect===0?'Marginal success':effect<=5?'Average success':'Exceptional success';}
function chainDM(effect){classify(effect);return effect<=-6?-3:effect<=-2?-2:effect===-1?-1:effect===0?1:effect<=5?2:3;}
function difficulty(target,extraTasks=0){requireThat(targets.includes(target)&&integer(extraTasks,0,7),'Invalid difficulty or simultaneous task count.');const next=target+2*extraTasks;requireThat(targets.includes(next),'Adjusted difficulty exceeds the rulebook table; resolve manually with the Referee.');return next;}
function timeframe(index,adjustment=0,die=null){requireThat(integer(index,0,frames.length-1)&&integer(adjustment,-1,1),'Invalid timeframe.');const next=index+adjustment;requireThat(integer(next,0,frames.length-1),'No faster/slower timeframe exists in the table.');requireThat(die===null||integer(die,1,6),'Duration die must be 1-6.');return {index:next,label:frames[next].label,increment:frames[next].seconds,dm:adjustment*2,die,seconds:die===null?null:die*frames[next].seconds};}
function prepare({target=8,extraTasks=0,boons=0,banes=0,modifiers={},supportEffects=[],frame=null,adjustment=0,durationDie=null}={}){
 requireThat(modifiers&&typeof modifiers==='object'&&!Array.isArray(modifiers)&&Object.values(modifiers).every(x=>integer(x,-10000,10000)),'Invalid check modifiers.');
 requireThat(Array.isArray(supportEffects)&&supportEffects.length<=20,'Enter up to 20 supporting Effects.');
 const chain=supportEffects.reduce((a,b)=>a+chainDM(b),0),timing=frame===null?null:timeframe(frame,adjustment,durationDie);
 requireThat(timing||adjustment===0&&durationDie===null,'Select a timeframe first.');
 const dm=Object.values(modifiers).reduce((a,b)=>a+b,0)+chain+(timing?.dm??0);
 requireThat(Number.isSafeInteger(dm),'Invalid combined DM.');
 return {target:difficulty(target,extraTasks),baseTarget:target,extraTasks,mode:mode(boons,banes),boons,banes,modifiers:{...modifiers},supportEffects:[...supportEffects],chain, timing,dm};
}
function resolve(check,{dice=null,total=null}={}){const m=check.mode;diceCount(m);requireThat(Number.isSafeInteger(check.dm)&&targets.includes(check.target),'Invalid prepared check.');let kept=null,raw;
 if(dice!==null){requireThat(total===null,'Use individual dice or a total, not both.');kept=keptDice(dice,m);raw=kept.reduce((a,b)=>a+b,0);}else{requireThat(m==='normal'&&integer(total,2,12),'A normal check requires a 2D total; Boon/Bane requires three individual dice.');raw=total;}
 const result=raw+check.dm,effect=result-check.target;return {dice:dice===null?null:[...dice],kept,raw,total:result,effect,success:effect>=0,classification:classify(effect),nextDM:chainDM(effect)};
}
const distributions={};for(const m of ['normal','boon','bane']){const counts=Array(13).fill(0);for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=(m==='normal'?1:6);c++){const ds=m==='normal'?[a,b]:[a,b,c];const raw=keptDice(ds,m).reduce((x,y)=>x+y,0);counts[raw]++;}distributions[m]=Object.freeze(counts);}
function probability(check){diceCount(check.mode);requireThat(Number.isSafeInteger(check.dm)&&targets.includes(check.target),'Invalid prepared check.');const counts=distributions[check.mode],outcomes=counts.reduce((a,b)=>a+b,0),wins=counts.reduce((a,n,raw)=>a+(raw+check.dm>=check.target?n:0),0);return {wins,outcomes,probability:wins/outcomes};}
function opposed(a,b){classify(a.effect);classify(b.effect);return a.effect===b.effect?'tie':a.effect>b.effect?'first':'second';}
const api=Object.freeze({targets,frames,mode,diceCount,rollDice,sumDice,keptDice,classify,chainDM,difficulty,timeframe,prepare,resolve,probability,opposed});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TravellerTasks=api;
})(globalThis);
