/* Synchronous key/value adapter for the current campaign store.
   This is NOT an atomic transaction API. An IndexedDB implementation must
   use a separate asynchronous domain transaction contract. */
(function(root){'use strict';
function createLocalStorage(getStorage=()=>root.localStorage){
  return Object.freeze({
    read(key){return getStorage().getItem(key);},
    write(key,value){if(typeof value!=='string')throw new TypeError('Storage values must be strings.');getStorage().setItem(key,value);},
    remove(key){getStorage().removeItem(key);}
  });
}
const api=Object.freeze({createLocalStorage});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CampaignStorage=api;
})(globalThis);
