'use strict';
const assert=require('node:assert/strict'),E=require('./equipment-effects.js');
const c={current:{STR:6,DEX:7,END:4,INT:5,EDU:13,SOC:8},skills:[{skill:'Athletics',specialty:'Strength',level:1}]};
const fx=(kind,target,value,note='',stack=false)=>({kind,target,value,note,stack});
const item=(id,activation,effects=[],extra={})=>({id,item:id,qty:1,status:'Confirmed',availability:'Carried',category:'General Equipment',inventory:{condition:'Serviceable',stats:{mass:'1'},mechanics:{...E.blank(),activation,effects,...extra}}});
const aug=item('aug','Installed',[fx('attribute','STR',3)]),second=item('second','Installed',[fx('attribute','STR',2)]),penalty=item('penalty','Active',[fx('attribute','STR',-1)]);
let m=E.calculate(c,[aug,second,penalty]);assert.equal(m.effective.STR,8);assert.equal(c.current.STR,6);assert.equal(m.limit,13);
aug.availability='Stored';assert.equal(E.calculate(c,[aug]).effective.STR,6);aug.availability='Carried';aug.inventory.condition='Broken';assert.equal(E.calculate(c,[aug]).effective.STR,6);
const armour=item('armour','Equipped');armour.category='Armour';armour.inventory.stats={mass:'12',protection:'+8',radiation:'60'};
const armour2=item('armour2','Equipped',[fx('protection','',5)]),layer=item('layer','Installed',[fx('protection','',2,'Approved layer',true)]);
m=E.calculate(c,[armour,armour2,layer]);assert.equal(m.layers.protection.value,10);assert.equal(m.layers.radiation.value,60);assert.equal(m.mass,5);assert.ok(m.warnings.length);
const host=item('host','Installed',[],{hostCapacity:2});const expert=item('expert','Active',[fx('expert','Admin',1)],{hostId:'host'});const remote=item('remote','Active',[fx('expert','Electronics (Remote Ops)',2)],{hostId:'host'});
const query={skill:'Admin',attribute:'EDU',learned:-1,baseSkillDM:-3};m=E.calculate(c,[host,expert]);assert.equal(E.check(m,query).skillDM,0);assert.equal(E.check(m,{...query,learned:0,baseSkillDM:0}).skillDM,1);assert.equal(E.check(m,{...query,attribute:'DEX'}).skillDM,-3);
m=E.calculate(c,[host,expert,remote]);assert.equal(m.hosts[0].used,3);assert.equal(E.check(m,query).skillDM,-3);assert.ok(m.warnings.some(x=>x.includes('exceeded')));
assert.equal(E.check(E.calculate(c,[expert]),query).skillDM,-3);host.inventory.mechanics.hostCapacity=4;m=E.calculate(c,[host,expert,remote]);assert.equal(E.check(m,{skill:'Electronics',specialty:'Remote Ops',attribute:'INT',learned:-1,baseSkillDM:-3}).skillDM,1);assert.equal(E.check(m,{skill:'Electronics',specialty:'Computers',attribute:'INT',learned:-1,baseSkillDM:-3}).skillDM,-3);
const toolkit=item('toolkit','Equipped',[fx('task','Admin',2,'When using toolkit')]);m=E.calculate(c,[toolkit]);assert.equal(E.check(m,query).conditionalDM,0);assert.equal(E.check(m,{...query,conditionalId:'toolkit:0'}).conditionalDM,2);assert.equal(E.check(m,{...query,skill:'Medic',conditionalId:'toolkit:0'}).conditionalDM,0);
const legacy={id:'legacy',item:'legacy',qty:1,status:'Confirmed',availability:'Carried',inventory:{stats:{}}};m=E.calculate(c,[legacy]);assert.equal(m.unknown.length,1);assert.equal(m.effects.length,0);
assert.throws(()=>E.validate({...E.blank(),effects:[fx('expert','Admin',4)]}));assert.throws(()=>E.validate({...E.blank(),effects:[fx('task','Admin',1)]}));assert.throws(()=>E.validate({...E.blank(),activation:'Active'},true));
assert.deepEqual(JSON.parse(JSON.stringify(expert)).inventory.mechanics,expert.inventory.mechanics);
console.log('Equipment effects tests passed: non-stacking, activation, protection, mass, Expert bandwidth and eligibility, conditional checks, validation and legacy records.');
// Run the v2.2 rules regression suite as part of the existing npm test:equipment command.
require('./physical-condition-tests.js');

// Run the mass classification regression suite with the existing equipment tests.
require("./equipment-mass-tests.js");

// Combat loadout regression tests.
require("./combat-loadout-tests.js");

// Dossier equipment editing guard regression tests.
require("./dossier-equipment-tests.js");

require('./equipment-catalogue-tests.js');

require('node:child_process').execFileSync(process.execPath,[require('node:path').join(__dirname,'reliability-tests.js')],{stdio:'inherit'});
