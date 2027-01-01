/* Shared, dependency-free interface helpers. No campaign state or persistence. */
(function(root){
  'use strict';
  let nextId=0;
  const tableSelector='.table-wrap,.tablewrap';
  function setCurrent(buttons, isCurrent){
    for(const button of buttons){
      const active=Boolean(isCurrent(button));
      button.classList.toggle('active',active);
      if(active)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
  }
  function labelDialog(dialog){
    dialog.classList.add('tc-dialog');
    if(dialog.hasAttribute('aria-label')||dialog.hasAttribute('aria-labelledby'))return;
    const heading=dialog.querySelector('h1,h2,h3');
    if(!heading){dialog.setAttribute('aria-label','Dialog');return;}
    if(!heading.id){let id;do{id='tc-dialog-title-'+(++nextId);}while(dialog.ownerDocument.getElementById(id));heading.id=id;}
    dialog.setAttribute('aria-labelledby',heading.id);
  }
  function canFocus(node){return node?.isConnected&&!node.disabled&&!node.closest('[hidden],[inert]')&&node.getClientRects().length>0;}
  function openDialog(dialog, opener=dialog.ownerDocument.activeElement){
    if(dialog.open)return;
    labelDialog(dialog);
    const doc=dialog.ownerDocument;
    // Native showModal handles modality, Escape and initial focus. Restore only if
    // native restoration failed (e.g. a successful save replaced the opener).
    const restore=()=>queueMicrotask(()=>{
      if(dialog.open||doc.querySelector('dialog[open]'))return;
      const active=doc.activeElement;
      if(active&&active!==doc.body&&active!==doc.documentElement&&canFocus(active)&&!dialog.contains(active))return;
      const fallback=doc.querySelector('main');
      const target=canFocus(opener)?opener:fallback;
      if(canFocus(target))target.focus({preventScroll:true});
    });
    dialog.addEventListener('close',restore,{once:true});
    try{dialog.showModal();}catch(error){dialog.removeEventListener('close',restore);throw error;}
  }
  function prepareTable(wrapper){
    const table=wrapper.querySelector('table');if(!table)return;
    wrapper.classList.add('tc-scroll-region');
    // Keep keyboard access even when an initially hidden view is revealed later.
    if(!wrapper.hasAttribute('tabindex'))wrapper.tabIndex=0;
    if(!wrapper.hasAttribute('role'))wrapper.setAttribute('role','region');
    if(!wrapper.hasAttribute('aria-label')&&!wrapper.hasAttribute('aria-labelledby')){
      const heading=wrapper.closest('section,.panel')?.querySelector('h2,h3');
      const label=table.caption?.textContent.trim()||heading?.textContent.trim()||'Data table';
      wrapper.setAttribute('aria-label',label+' (scrollable table)');
    }
    for(const cell of table.querySelectorAll('thead th:not([scope])'))cell.setAttribute('scope','col');
  }
  function enhance(node){
    if(node.nodeType!==1&&node.nodeType!==9)return;
    if(node.matches?.(tableSelector))prepareTable(node);
    for(const wrapper of node.querySelectorAll(tableSelector))prepareTable(wrapper);
  }
  function install(doc){
    enhance(doc);
    // Observe additions, not attributes or text changes. Avoid rescanning the
    // entire page on each dice roll, countdown update or map drag.
    const observer=new root.MutationObserver(records=>{
      const wrappers=new Set();
      for(const record of records){
        const parent=record.target.closest?.(tableSelector);
        if(parent)wrappers.add(parent);
        for(const node of record.addedNodes)if(node.nodeType===1)enhance(node);
      }
      for(const wrapper of wrappers)if(wrapper.isConnected)prepareTable(wrapper);
    });
    observer.observe(doc.body,{childList:true,subtree:true});
    const skip=doc.querySelector('.tc-skip-link');
    skip?.addEventListener('click',event=>{
      const main=doc.querySelector('main');if(!main)return;
      event.preventDefault();main.focus();main.scrollIntoView({block:'start'});
    });
    return observer;
  }
  const api={setCurrent,labelDialog,openDialog,prepareTable,install};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else {root.TravellerUI=api;root.document.addEventListener('DOMContentLoaded',()=>{if(!root.CampaignCore?.validationMode)install(root.document);},{once:true});}
})(globalThis);
