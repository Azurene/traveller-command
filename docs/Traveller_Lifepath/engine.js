/* Pure rules helpers. No network or browser dependencies. */
(function(root){'use strict';
const ATTR=['STR','DEX','END','INT','EDU','SOC'];
const R=root.TravellerRules||(typeof require==='function'?require('../shared/traveller-rules.js'):null);
const dm=R.characteristicDM;
const totalSkills=c=>c.skills.reduce((n,s)=>n+s.level,0);
const capacity=c=>R.skillCapacity(c.stats);
const skillLevel=(c,name,specialty='')=>{const same=c.skills.filter(s=>s.name===name);const exact=same.find(s=>s.specialty.toLowerCase()===specialty.toLowerCase());return exact?exact.level:same.length?0:-3};
function grant(c,name,specialty,level,increment=false,limit=4){
 const existing=c.skills.find(s=>s.name===name&&s.specialty.toLowerCase()===specialty.toLowerCase());
 const old=existing?.level??0;const next=Math.min(limit,increment?old+1:Math.max(old,level));
 if(next<old||next>old&&totalSkills(c)+next-old>capacity(c))return false;
 if(existing)existing.level=next;else c.skills.push({name,specialty,level:next});return true;
}
function newCharacter(id,name){return {id,name,homeworld:'',species:'Human',pronouns:'',stats:Object.fromEntries(ATTR.map(a=>[a,7])),skills:[],age:18,stage:'stats',rolled:[],background:[],terms:[],careers:[],current:null,term:null,education:null,educationUsed:false,drafted:false,blockedCareer:'',cash:0,debt:0,shares:0,pension:0,tas:false,benefits:[],cashRolls:0,queue:[],log:[],connections:[],notes:'',equipment:'',finished:false,rulesReviewAcknowledged:true,qualBonus:0,forcedCareer:'',advDM:0,benefitDM:0,crisis:false};}
function parseCheck(text,stats){const m=text.match(/^(STR|DEX|END|INT|EDU|SOC)(?: or (STR|DEX|END|INT|EDU|SOC))? (\d+)\+$/);if(!m)throw Error('Unsupported check: '+text);let attr=m[2]&&dm(stats[m[2]])>dm(stats[m[1]])?m[2]:m[1];return {attr,target:+m[3],modifier:dm(stats[attr])};}
function qualification(c,career,assignment){if(career.name==='Drifter'||(career.name==='Noble'&&c.stats.SOC>=10))return {automatic:true,modifier:0,target:0,attr:'—'};const q=parseCheck(career.qualification,c.stats);let extra=-c.careers.length; if(['Army','Marine'].includes(career.name)&&c.age>=30||career.name==='Navy'&&c.age>=34)extra-=2;const e=c.education;if(e?.graduated&&e.type==='University'&&(['Agent','Army','Marine','Navy','Scholar','Scout'].includes(career.name)||career.name==='Citizen'&&assignment==='Corporate'||career.name==='Entertainer'&&assignment==='Journalist'))extra+=e.honours?2:1;if(e?.type==='Academy'&&e.career===career.name&&e.completedTerms===c.terms.length&&(e.graduated||e.gradTotal>2))return {automatic:true,modifier:0,target:0,attr:'—'};return {...q,modifier:q.modifier+extra+c.qualBonus};}
function rankBonus(career,assignment,rank,officer){const key=career.officer.length?(officer?'OFFICER':'ENLISTED'):career.name==='Agent'&&assignment!=='Law Enforcement'?'INTELLIGENCE/CORPORATE':career.name==='Scout'?'TITLE':assignment.toUpperCase();return career.ranks[key]?.find(r=>r.rank===rank)||{title:'—',bonus:'—'};}
const rankRolls=r=>r>=5?3:r>=3?2:r>=1?1:0;
const pension=(name,terms)=>terms>=5&&!['Scout','Rogue','Prisoner','Drifter'].includes(name)?10000+(terms-5)*2000:0;
function ageLoss(result){return result>=1?[]:result===0?[1]:result===-1?[1,1]:result===-2?[1,1,1]:result===-3?[2,1,1]:result===-4?[2,2,1]:[2,2,2];}
const benefitLimit=R.benefitLimit;
const firstCareerStage=(c,preCommission=false)=>preCommission?'preCommission':c.careers.length===1&&c.current?.terms===0?'survival':'skill';
const gamblerCashDM=c=>skillLevel(c,'Gambler')>=1?1:0;
const api={firstCareerStage,gamblerCashDM,ATTR,dm,totalSkills,capacity,skillLevel,grant,newCharacter,parseCheck,qualification,rankBonus,rankRolls,pension,ageLoss,benefitLimit};if(typeof module!=='undefined')module.exports=api;else root.Life=api;
})(typeof window!=='undefined'?window:globalThis);
