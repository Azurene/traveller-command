/* Pure workspace helpers. Task resolution delegates to TravellerTasks. */
(function(root){'use strict';
const T=root.TravellerTasks||(typeof require==='function'?require('./task-engine.js'):null);
function parse(expression){
 const text=String(expression).trim().toUpperCase().replace(/\s+/g,'');
 if(text==='D66')return {expression:'D66',count:2,sides:6,modifier:0,mode:'d66'};
 if(/^D66[+-]/.test(text))throw Error('D66 is an ordered table roll; use 1D66 for a 66-sided die.');
 if(text==='3DBOON'||text==='3DBANE')return {expression:text==='3DBOON'?'3D Boon':'3D Bane',count:3,sides:6,modifier:0,mode:text==='3DBOON'?'boon':'bane'};
 const m=/^(\d{0,3})D(\d{0,3})([+-]\d{1,4})?$/.exec(text);
 if(!m)throw Error('Use a dice expression such as 2D, 4D-2, 1D20, D66 or 3D Boon.');
 const count=Number(m[1]||1),sides=Number(m[2]||6),modifier=Number(m[3]||0);
 if(count<1||count>100||sides<2||sides>100||Math.abs(modifier)>999)throw Error('Use 1–100 dice, 2–100 sides and a modifier from −999 to +999.');
 return {expression:count+'D'+(sides===6?'':sides)+(modifier?modifier>0?'+'+modifier:String(modifier):''),count,sides,modifier,mode:'sum'};
}
function resolve(expression,dice){const p=parse(expression);if(!Array.isArray(dice)||dice.length!==p.count||!dice.every(n=>Number.isInteger(n)&&n>=1&&n<=p.sides))throw Error(`Enter ${p.count} individual dice from 1 to ${p.sides}.`);
 const kept=['boon','bane'].includes(p.mode)?T.keptDice(dice,p.mode):[...dice];return {...p,dice:[...dice],kept,total:p.mode==='d66'?dice[0]*10+dice[1]:kept.reduce((a,b)=>a+b,0)+p.modifier};}
function roll(expression,rng=Math.random){const p=parse(expression);const dice=p.sides===6?T.rollDice(p.count,rng):Array.from({length:p.count},()=>{const r=rng();if(!Number.isFinite(r)||r<0||r>=1)throw Error('Invalid random value.');return 1+Math.floor(r*p.sides);});return resolve(expression,dice);}
const api=Object.freeze({parse,resolve,roll});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TaskWorkspaceRules=api;
})(globalThis);
