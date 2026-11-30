/* TROZAL MOTION · CANVAS 3D Stage 7H Procedural Asset UI */
(() => {
 'use strict';
 if (window.__TROZAL_CANVAS3D_PROCEDURAL_UI__) return;
 window.__TROZAL_CANVAS3D_PROCEDURAL_UI__ = true;
 const $ = id => document.getElementById(id);
 function mount() {
  const host=$('trozal3DLeft');
  if(!host||$('trozal3DProceduralPanel'))return;
  const api=window.TROZAL_CANVAS3D_PROCEDURAL_ASSETS;
  if(!api)return;
  const panel=document.createElement('section');panel.id='trozal3DProceduralPanel';
  panel.innerHTML='<h4>UNIVERSAL PROCEDURAL ASSET BUILDER · 7H</h4><label>Asset category<select id="trozal3DProceduralKind"></select></label><label>Asset scale <output id="trozal3DProceduralScaleValue">1.00×</output><input id="trozal3DProceduralScale" type="range" min="0.5" max="2" step="0.05" value="1"></label><button type="button" id="trozal3DProceduralGenerate" class="primary" style="width:100%">＋ Generate Editable Asset</button><p id="trozal3DProceduralStatus" role="status" style="font-size:9px;color:#8fc4d9;line-height:1.5">Build multi-part objects for characters, robots, vehicles, products, architecture, furniture and props. Every part remains independently editable.</p>';
  const style=document.createElement('style');style.id='trozal3DProceduralStyles';style.textContent='#trozal3DProceduralPanel{margin:10px 0;padding:10px;border:1px solid #347d89;border-radius:9px;background:linear-gradient(145deg,#10283a,#102033);color:#e2f5ff}#trozal3DProceduralPanel h4{margin:0 0 9px;color:#8de0e5;font-size:10px;letter-spacing:.07em}#trozal3DProceduralPanel label{display:block;margin:7px 0;color:#b9d5e4;font-size:10px}#trozal3DProceduralPanel select,#trozal3DProceduralPanel input{display:block;width:100%;margin-top:4px}#trozal3DProceduralPanel button{margin-top:8px;padding:8px;border:1px solid #5cb6c1;border-radius:6px;background:#176477;color:#fff;cursor:pointer;font:inherit;font-weight:700}';
  document.head.appendChild(style);
  const select=panel.querySelector('#trozal3DProceduralKind');
  api.categories().forEach(c=>select.add(new Option(c.label+' · '+c.partCount+' parts',c.id)));
  host.insertBefore(panel,host.firstChild);
  const scale=panel.querySelector('#trozal3DProceduralScale'),scaleValue=panel.querySelector('#trozal3DProceduralScaleValue'),status=panel.querySelector('#trozal3DProceduralStatus');
  scale.addEventListener('input',()=>{scaleValue.textContent=Number(scale.value).toFixed(2)+'×';});
  panel.querySelector('#trozal3DProceduralGenerate').addEventListener('click',()=>{
   try{
    const studio=window.TROZAL_CANVAS_3D;if(!studio)throw new Error('Canvas 3D studio is not ready.');
    const project=studio.getProject(),result=api.generate(select.value,{idPrefix:'asset-'+Date.now().toString(36),scale:Number(scale.value)});
    if(!project||!Array.isArray(project.objects))throw new Error('Current Scene v2 is unavailable.');
    if(project.objects.length+result.objects.length>100)throw new Error('Scene limit is 100 objects. Delete unused objects before generating this asset.');
    project.objects=project.objects.concat(result.objects);project.selected=result.objects[0].id;
    studio.applyProject(project);
    status.textContent=result.label+' generated · '+result.partCount+' editable parts · Scene JSON v2 ready.';
   }catch(error){status.textContent='Generation failed · '+(error?.message||String(error));}
  });
 }
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});mount();
})();
