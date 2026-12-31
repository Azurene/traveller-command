'use strict';
const assert=require('node:assert/strict');
const G=require('./dossier-equipment-guard.js');
const before={accounts:[{id:'A',cash:100}],transactions:[{id:'purchase',amount:10}],catalogue:[],settings:{session:'S1'},equipment:[{id:'one',owner:'A',item:'Armour',qty:1,value:10,cap:null,ruleTL:null,status:'Purchased',inventory:{acquisition:{transactionId:'purchase'},catalogueId:'',stats:{mass:'12'}}},{id:'two',owner:'B',item:'Other'}]};
const clone=()=>JSON.parse(JSON.stringify(before));
let after=clone();after.equipment[0].inventory.stats.mass='Negligible';after.equipment[0].qty=2;assert.equal(G.check(before,after,'one','A'),true);
for(const change of [d=>d.transactions[0].amount=1,d=>d.accounts[0].cash=0,d=>d.equipment[1].item='Changed',d=>d.equipment.push({id:'three'}),d=>d.settings.session='S2']){after=clone();change(after);assert.throws(()=>G.check(before,after,'one','A'),/selected equipment record/);}
for(const k of ['value','cap','ruleTL','status']){after=clone();after.equipment[0][k]='changed';assert.throws(()=>G.check(before,after,'one','A'),/Use Resource Command/);}
for(const k of ['acquisition','sale','catalogueId']){after=clone();after.equipment[0].inventory[k]='changed';assert.throws(()=>G.check(before,after,'one','A'),/cannot be changed/);}
after=clone();after.equipment[0].owner='B';assert.throws(()=>G.check(before,after,'one','A'),/owner changed/);assert.throws(()=>G.check(before,clone(),'two','A'),/owner changed/);
console.log('Dossier equipment tests passed: selected-record edits, ledger/account isolation, owner and reward restrictions, acquisition links.');
