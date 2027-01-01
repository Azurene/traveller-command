'use strict';
const assert=require('node:assert/strict'),E=require('./equipment-effects.js'),P=require('./physical-condition.js'),M=require('./equipment-catalogue.js'),L=require('../Traveller_Lifepath/engine.js');
const c={current:{STR:7,DEX:7,END:7,INT:7,EDU:8,SOC:7},skills:[]};
const item=(id,category,stats,activation,extra={})=>({id,item:id,owner:'synthetic',qty:1,status:'Confirmed',availability:'Carried',category,inventory:{condition:'Serviceable',stats:{mass:'0',...stats},mechanics:{...E.blank(),activation,...extra}}});
// pp. 100, 102: missing skills, typed protection, permitted layering and manual degradation.
const suit=item('synthetic suit','Armour',{protection:'8',skill:'Vacc Suit 2'},'Equipped');
let model=E.calculate(c,[suit]);assert.equal(model.armourPenalty,-3);assert.equal(P.penalties(model,P.derive(P.blank()),{physical:false}).total,-3);
c.skills=[{skill:'Vacc Suit',specialty:'',level:0}];assert.equal(E.calculate(c,[suit]).armourPenalty,-2);c.skills[0].level=2;assert.equal(E.calculate(c,[suit]).armourPenalty,0);suit.inventory.mechanics.wornQty=0;assert.equal(E.calculate(c,[suit]).armourPenalty,0);suit.inventory.mechanics.wornQty=1;
const typed=item('synthetic conditional','Armour',{protection:'1',protectionLaser:'6',laserHits:'2'},'Equipped');assert.deepEqual(E.calculate(c,[typed]).protectionByType,{general:1,laser:4,blade:1});
typed.inventory.stats.protection='+1 (+6 vs lasers only)';delete typed.inventory.stats.protectionLaser;assert.equal(E.calculate(c,[typed]).protectionByType.laser,4);typed.inventory.stats.laserHits='9';assert.equal(E.calculate(c,[typed]).protectionByType.laser,1);
const layer=item('synthetic permitted layer','Armour',{protection:'0',protectionLaser:'10',armourLayer:'reflec'},'Equipped');assert.deepEqual(E.calculate(c,[suit,layer]).protectionByType,{general:8,laser:18,blade:8});assert.match(E.calculate(c,[suit,typed]).warnings.join(' '),/Multiple ordinary armour/);
const blade=item('synthetic blade layer','Armour',{protection:'+1 vs blades only'},'Equipped');assert.deepEqual(E.calculate(c,[blade]).protectionByType,{general:0,laser:0,blade:1});
// pp. 106–107, 110–111: interface and all active software count against host capacity.
const host=item('synthetic host','General Equipment',{hostInterface:'required'},'Installed',{hostCapacity:3});
const expert=item('synthetic expert','Software',{bandwidth:'2',softwareRole:'expert'},'Active',{hostId:host.id,effects:[{kind:'expert',target:'Admin',value:2,note:'',stack:false}]});
const iface=item('synthetic interface','Software',{bandwidth:'1',softwareRole:'interface'},'Active',{hostId:host.id});
const other=item('synthetic other','Software',{bandwidth:'1'},'Active',{hostId:host.id});
const q={skill:'Admin',attribute:'EDU',learned:-1,baseSkillDM:-3};
assert.equal(E.check(E.calculate(c,[host,expert]),q).skillDM,-3);model=E.calculate(c,[host,expert,iface]);assert.equal(model.hosts[0].used,3);assert.equal(E.check(model,q).skillDM,1);
model=E.calculate(c,[host,expert,iface,other]);assert.equal(model.hosts[0].used,4);assert.equal(E.check(model,q).skillDM,-3);
host.inventory.stats.hostInterface='built-in';assert.equal(E.check(E.calculate(c,[host,expert]),q).skillDM,1);
// pp. 18, 68: first-career stage and Gambler threshold.
const lc=L.newCharacter('synthetic','Synthetic');lc.careers=[{}];lc.current={terms:0};assert.equal(L.firstCareerStage(lc),'survival');assert.equal(L.firstCareerStage(lc,true),'preCommission');lc.current.terms=1;assert.equal(L.firstCareerStage(lc),'skill');lc.current.terms=0;lc.careers.push({});assert.equal(L.firstCareerStage(lc),'skill');assert.equal(L.gamblerCashDM(lc),0);L.grant(lc,'Gambler','',0);assert.equal(L.gamblerCashDM(lc),0);L.grant(lc,'Gambler','',1);assert.equal(L.gamblerCashDM(lc),1);
// Explicit catalogue replacement retains other definitions and never changes owned records.
const a={id:'a',stats:{protection:'1'}},b={id:'b'},newA={id:'a',stats:{protection:'2'}};assert.deepEqual(M.mergeDefinitions([a,b],[newA]),[a,b]);assert.deepEqual(M.mergeDefinitions([a,b],[newA],true),[newA,b]);assert.equal(a.stats.protection,'1');
const linked={inventory:{stats:{laserHits:'3'},mechanics:E.blank()}};M.link(linked,{id:'synthetic',stats:{protection:'1',protectionLaser:'6'}},true);assert.equal(linked.inventory.stats.laserHits,'3');
console.log('Core rules tests passed: armour proficiency, typed protection, degradation, layering, software interfaces and processing, Lifepath first term, Gambler, catalogue merge.');
