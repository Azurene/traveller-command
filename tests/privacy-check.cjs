'use strict';
// Checks the Git index (what can be committed) AND the served docs tree,
// including ignored files. No file contents are printed or transmitted.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const {privateName}=require('../private-path.cjs');
const starters={
 'Traveller_Character_App':d=>empty(d,['characters','history','npcDirectory'])&&!(d.relationshipMap?.positions?.length),
 'Traveller_Character_Foundry':d=>empty(d,['characters'])&&d.selectedId==null,
 'Traveller_Lifepath':d=>empty(d,['characters'])&&d.selectedId==null,
 'Traveller_Resource_App':d=>empty(d,['transactions','equipment','catalogue','inventoryIgnored'])&&Array.isArray(d.accounts)&&d.accounts.length===1&&d.accounts[0].id==='Party fund'&&['cash','shares','passages','pension'].every(k=>d.accounts[0][k]===0)&&d.accounts[0].tas===false,
 'Campaign_Tracker_Autosave':d=>empty(d,['trackers','history'])&&d.sessions?.length===1&&empty(d.sessions[0],['clues','notes'])&&d.clock?.elapsed===0&&empty(d.clock,['countdowns','history'])
};
function empty(d,keys){return !!d&&keys.every(k=>Array.isArray(d[k])&&d[k].length===0);}
function inspect(p,read){const errors=[];if(privateName(p))errors.push('private filename or directory');
 const match=p.match(/^docs\/([^/]+)\/(campaign\.json|seed\.js)$/);
 if(match&&starters[match[1]]){try{let text=read();if(match[2]==='seed.js'){const m=text.match(/window\.[A-Z_]+\s*=\s*([\s\S]+);\s*$/);if(!m)throw Error('seed format');text=m[1];}if(!starters[match[1]](JSON.parse(text)))errors.push('populated or unexpected public starter');}catch{errors.push('cannot verify public starter');}}
 else if(/\.json$/i.test(p)){try{const d=JSON.parse(read());if(p==='docs/Traveller_Resource_App/catalogue.json'){if(!Array.isArray(d)||d.length)errors.push('populated public catalogue');}else if(d?.schema==='traveller-command'||d?.schema==='traveller-indexeddb-recovery'||d?.schema==='traveller-legacy-recovery'||(d?.applications&&typeof d.applications==='object')||Array.isArray(d?.characters)||Array.isArray(d?.equipment)||Array.isArray(d?.catalogue)||Array.isArray(d?.definitions)||Array.isArray(d?.items)||Array.isArray(d)&&d.some(x=>x&&typeof x==='object'))errors.push('possible campaign or catalogue JSON');}catch{errors.push('unreadable JSON');}}
 return errors;}
function run(){const problems=[];const report=(p,source,read)=>{for(const reason of inspect(p,read))problems.push(`${source}: ${p} — ${reason}`);};
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 for(const p of new Set(tracked)){report(p,'Git index',()=>execFileSync('git',['show',':'+p],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}));}
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name),p=path.relative(root,file).split(path.sep).join('/');if(e.isSymbolicLink()){problems.push(`Served tree: ${p} — symlink requires review`);continue;}if(e.isDirectory()){if(privateName(p+'/'))problems.push(`Served tree: ${p} — private directory`);walk(file);}else if(e.isFile())report(p,'Served tree',()=>fs.readFileSync(file,'utf8'));}}
 walk(path.join(root,'docs'));
 if(problems.length){console.error('Privacy check failed (paths only):\n'+problems.join('\n'));process.exitCode=1;}else console.log('Privacy check passed: Git index and served docs tree; known public starters empty. This is not a copyright or secret-scanning audit.');}
if(require.main===module){try{run();}catch(e){console.error('Privacy check could not complete:',e.message);process.exitCode=1;}}
module.exports={privateName,inspect};
