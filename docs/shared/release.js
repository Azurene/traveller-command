/* Suite release identity. package.json and lockfile are checked by architecture-tests. */
(function(root){'use strict';
const release=Object.freeze({version:'3.1.0',label:'Database Stabilization'});
if(typeof module!=='undefined'&&module.exports)module.exports=release;
else {root.TravellerRelease=release;const badge=document.getElementById('suiteRelease');if(badge)badge.textContent=`SUITE ${release.version} · ${release.label.toUpperCase()}`;}
})(globalThis);
