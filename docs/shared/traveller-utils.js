/* Shared pure helpers; no storage, DOM or network dependencies. */
(function(root){'use strict';
const cloneJSON=value=>JSON.parse(JSON.stringify(value));
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const signed=n=>n>=0?'+'+n:String(n);
const uid=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const api=Object.freeze({cloneJSON,escapeHTML,signed,uid});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TravellerUtils=api;
})(globalThis);
