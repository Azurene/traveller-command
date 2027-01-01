/* Shared pure helpers; no storage, DOM or network dependencies. */
(function(root){'use strict';
const cloneJSON=value=>JSON.parse(JSON.stringify(value));
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const signed=n=>n>=0?'+'+n:String(n);
const uid=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function paginate(rows,page=0,size=50){const pages=Math.max(1,Math.ceil(rows.length/size));const index=Math.min(pages-1,Math.max(0,Number.isInteger(page)?page:0));return {rows:rows.slice(index*size,(index+1)*size),index,pages,total:rows.length,start:rows.length?index*size+1:0,end:Math.min(rows.length,(index+1)*size)};}
function debounce(fn,ms=120){let timer;const run=(...args)=>{clearTimeout(timer);timer=setTimeout(()=>{timer=undefined;fn(...args);},ms);};run.cancel=()=>{clearTimeout(timer);timer=undefined;};return run;}
const api=Object.freeze({cloneJSON,escapeHTML,signed,uid,paginate,debounce});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TravellerUtils=api;
})(globalThis);
