/* TROZAL MOTION — universal Engine Phase / TC3D result downloads.
 * Export actions download JSON files locally; validation results remain visible
 * and can also be downloaded as reports. No cloud-drive upload is performed.
 */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TROZAL_ARTIFACT_DOWNLOADS=api;
  if(root&&root.document)api.install(root);
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const cache=new WeakMap();
function extractPayload(value){
  const raw=String(value==null?'':value).trim();
  if(!raw||/^(error\b|validation error:|export gagal\b|file siap diunduh:)/i.test(raw))return null;
  try{const data=JSON.parse(raw);return{data,text:JSON.stringify(data,null,2),extension:'json',mime:'application/json'};}catch(_){}
  const scheduleMarker=raw.indexOf('\nSchedule:');
  if(scheduleMarker>0){
    try{const data=JSON.parse(raw.slice(0,scheduleMarker));return{data,text:JSON.stringify(data,null,2),extension:'json',mime:'application/json'};}catch(_){}
  }
  return{text:raw,extension:'txt',mime:'text/plain;charset=utf-8'};
}
function slug(value){
  return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,72)||'canvas3d-result';
}
function filenameForPanel(panel,extension){
  const heading=typeof panel==='string'?panel:(panel&&panel.heading)||'';
  const id=typeof panel==='object'&&panel?panel.id:'';
  return 'trozal-'+slug(heading||id||'canvas3d-result')+'.'+(extension==='json'?'json':'txt');
}
function shouldAutoDownload(label,payload){
  const action=/(simulate|step|build|generate|analy[sz]e|reconstruct|bake|rig|solve|retarget|blend|run|create|compile|validate|export|package|manifest|import|convert|optimi[sz]e|recover|render|process|calculate|evaluate|apply|preview|test)/i;
  return !!payload&&!!payload.text&&action.test(String(label||''));
}
function download(doc,payload,filename){
  if(!doc||!doc.defaultView||!payload)throw new Error('Download runtime is unavailable');
  const win=doc.defaultView,blob=new win.Blob([payload.text],{type:payload.mime});
  const url=win.URL.createObjectURL(blob),anchor=doc.createElement('a');
  anchor.href=url;anchor.download=filename;anchor.style.display='none';
  (doc.body||doc.documentElement).appendChild(anchor);
  try{anchor.click();}finally{anchor.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);}
  return filename;
}
function panelName(panel){
  const heading=panel.querySelector('h3,h4');
  return heading&&heading.textContent?heading.textContent:panel.id||'canvas3d-result';
}
function install(win){
  const doc=win&&win.document;
  if(!doc||doc.__trozalArtifactDownloadsInstalled)return false;
  doc.__trozalArtifactDownloadsInstalled=true;
  const observed=new WeakSet();
  function enhancePanel(panel){
    if(!panel||panel.nodeType!==1||!panel.classList||!panel.classList.contains('panel'))return;
    panel.querySelectorAll('output,[data-report],pre').forEach(target=>{
      if(observed.has(target))return;
      observed.add(target);
      const bar=doc.createElement('div');
      bar.className='trozal-artifact-actions';
      bar.style.cssText='display:flex;gap:7px;flex-wrap:wrap;margin-top:7px';
      const button=doc.createElement('button');
      button.type='button';button.textContent='Unduh hasil';button.disabled=true;
      button.setAttribute('data-trozal-artifact-download','1');
      button.style.cssText='border:1px solid #60a5fa;border-radius:6px;padding:6px 10px;background:#17365a;color:#eff6ff;font-weight:700;cursor:pointer';
      button.addEventListener('click',()=>{
        const payload=cache.get(target)||extractPayload(target.textContent);
        if(!payload){button.textContent='Belum ada hasil';return;}
        try{const name=download(doc,payload,filenameForPanel(panelName(panel),payload.extension));button.textContent='Unduh ulang · '+name;}
        catch(error){button.textContent='Unduh gagal · coba lagi';}
      });
      bar.appendChild(button);
      target.insertAdjacentElement('afterend',bar);
      const refresh=()=>{
        const current=String(target.textContent||'').trim();
        if(/^file siap diunduh:/i.test(current))return;
        const payload=extractPayload(current);
        if(payload)cache.set(target,payload);
        button.disabled=!payload&&!cache.has(target);
      };
      const observer=new win.MutationObserver(refresh);
      observer.observe(target,{childList:true,subtree:true,characterData:true});
      refresh();
    });
  }
  function scan(){
    const dock=doc.getElementById('trozal3DStageDock');
    if(!dock)return;
    dock.querySelectorAll('.panel').forEach(enhancePanel);
  }
  const observer=new win.MutationObserver(scan);
  observer.observe(doc.documentElement||doc,{childList:true,subtree:true});
  scan();
  doc.addEventListener('click',event=>{
    const target=event.target;
    const button=target&&target.closest?target.closest('#trozal3DStageDock button'):null;
    if(!button||button.hasAttribute('data-trozal-artifact-download'))return;
    const label=button.textContent||'';
    if(!/(simulate|step|build|generate|analy[sz]e|reconstruct|bake|rig|solve|retarget|blend|run|create|compile|validate|export|package|manifest|import|convert|optimi[sz]e|recover|render|process|calculate|evaluate|apply|preview|test)/i.test(label))return;
    const panel=button.closest('.panel');
    if(!panel)return;
    win.queueMicrotask(()=>{
      const result=panel.querySelector('output,[data-report],pre');
      if(!result)return;
      const payload=extractPayload(result.textContent);
      if(!shouldAutoDownload(label,payload))return;
      cache.set(result,payload);
      const filename=filenameForPanel(panelName(panel),payload.extension);
      try{
        download(doc,payload,filename);
        result.textContent='File siap diunduh: '+filename;
      }catch(error){
        result.textContent='Paket siap. Gunakan tombol Unduh hasil untuk menyimpan file.';
      }
      scan();
    });
  });
  return true;
}
return Object.freeze({extractPayload,filenameForPanel,shouldAutoDownload,install});
});
