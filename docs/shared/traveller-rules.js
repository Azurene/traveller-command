/* Existing characteristic, skill capacity and career reward limits.
   Existing Core Rulebook Update 2022 formulas and benefit limits (p. 47). No catalogue definitions or career tables. */
(function(root){'use strict';
const characteristicDM=n=>n===0?-3:n<=2?-2:n<=5?-1:n<=8?0:n<=11?1:n<=14?2:3;
const skillCapacity=stats=>3*(stats.INT+stats.EDU);
const benefitLimits=Object.freeze(Object.fromEntries(Object.entries({Armour:[10000,12],Weapon:[3000,12],Gun:[3000,12],Blade:[1000,12],'Cybernetic Implant':[75000,12],'Scientific Equipment':[2000,12],'Personal Vehicle':[300000,10],"Ship’s Boat":[10000000,12],"Ship's Boat":[10000000,12]}).map(([name,limit])=>[name,Object.freeze(limit)])));
const benefitLimit=name=>Object.hasOwn(benefitLimits,name)?[...benefitLimits[name]]:null;
const api=Object.freeze({characteristicDM,skillCapacity,benefitLimits,benefitLimit});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TravellerRules=api;
})(globalThis);
