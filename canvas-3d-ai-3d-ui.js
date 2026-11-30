/* TROZAL MOTION · Canvas 3D Stage 7J AI scene composer */
(() => {
 'use strict';
 if(window.__TROZAL_CANVAS3D_AI3D_UI__)return;
 window.__TROZAL_CANVAS3D_AI3D_UI__=true;
 const $=id=>document.getElementById(id);
 function mount(){
  const host=$('trozal3DLeft');if(!host||$('trozal3DAi3dPanel'))return;
  if(!window.TROZAL_CANVAS3D_AI_3D)return;
  const panel=document.createElement('section');panel.id='trozal3DAi3dPanel';
  panel.innerHTML='<h4>AI PROMPT + IMAGE TO 3D · 7J</h4><label>Describe the asset<textarea id="trozal3DAi3dPrompt" rows="3" placeholder="Example: cinematic dragon flying, high detail"></textarea></label><label>Visual reference image (optional)<input id="trozal3DAi3dImage" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="trozal3DAi3dImageInfo" role="status">Image stays in this browser and is used as visual guidance.</div><button type="button" id="trozal3DAi3dGenerate" class="primary" style="width:100%">✦ Generate Scene from Prompt</button><p id="trozal3DAi3dStatus" role="status">Creates editable Scene v2 parts from local procedural builders. Image analysis guides color and proportions; it does not reconstruct a full photogrammetric mesh.</p>';
  const style=document.createElement('style');style.id='trozal3DAi3dStyles';style.textContent='#trozal3DAi3dPanel{margin:10px 0;padding:10px;border:1px solid #7662a8;border-radius:9px;background:linear-gradient(145deg,#211b3d,#13243a);color:#eeeaff}#trozal3DAi3dPanel h4{margin:0 0 9px;color:#c8b6ff;font-size:10px;letter-spacing:.07em}#trozal3DAi3dPanel label{display:block;margin:8px 0;color:#d6cdee;font-size:10px}#trozal3DAi3dPanel textarea,#trozal3DAi3dPanel input{display:block;width:100%;box-sizing:border-box;margin-top:4px}#trozal3DAi3dPanel textarea{resize:vertical;min-height:54px;background:#10172a;color:#fff;border:1px solid #655a8d;border-radius:5px;padding:6px}#trozal3DAi3dPanel button{margin-top:8px;padding:8px;border:1px solid #9d8bdb;border-radius:6px;background:#514184;color:#fff;cursor:pointer;font:inherit;font-weight:700}#trozal3DAi3dImageInfo,#trozal3DAi3dStatus{font-size:9px;color:#b9c4df;line-height:1.5;overflow-wrap:anywhere}';
  document.head.appendChild(style);host.insertBefore(panel,host.firstChild);
  const imageInput=$('trozal3DAi3dImage'),imageInfo=$('trozal3DAi3dImageInfo'),status=$('trozal3DAi3dStatus');
  let imageAnalysis=null;
  imageInput.addEventListener('change',async()=>{
   imageAnalysis=null;const file=imageInput.files&&imageInput.files[0];if(!file){imageInfo.textContent='No image selected.';return;}
   if(!/^image\/(png|jpeg|webp)$/.test(file.type)){imageInfo.textContent='Unsupported image format.';return;}
   if(file.size>12*1024*1024){imageInfo.textContent='Image must be 12 MB or smaller.';imageInput.value='';return;}
   try{
    const url=URL.createObjectURL(file);
    try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=Math.min(256,img.naturalWidth);canvas.height=Math.max(1,Math.round(img.naturalHeight*canvas.width/img.naturalWidth));const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);imageAnalysis=window.TROZAL_CANVAS3D_AI_3D.analyzeImageData(ctx.getImageData(0,0,canvas.width,canvas.height),img.naturalWidth,img.naturalHeight);imageInfo.textContent='Reference ready · '+img.naturalWidth+'×'+img.naturalHeight+' · average '+imageAnalysis.averageColor+' · local only.';}finally{URL.revokeObjectURL(url);}
   }catch(error){imageAnalysis=null;imageInfo.textContent='Image analysis failed · '+(error?.message||String(error));}
  });
  $('trozal3DAi3dGenerate').addEventListener('click',()=>{
   try{
    const studio=window.TROZAL_CANVAS_3D;if(!studio)throw new Error('Canvas 3D studio is not ready.');
    const project=studio.getProject();if(!project||!Array.isArray(project.objects))throw new Error('Current Scene v2 is unavailable.');
    const result=window.TROZAL_CANVAS3D_AI_3D.build({prompt:$('trozal3DAi3dPrompt').value,imageAnalysis},{procedural:window.TROZAL_CANVAS3D_PROCEDURAL_ASSETS,organic:window.TROZAL_CANVAS3D_ORGANIC});
    if(project.objects.length+result.objects.length>100)throw new Error('Scene limit is 100 objects. Remove unused parts first.');
    const prefix='ai3d-'+Date.now().toString(36)+'-';
    const objects=result.objects.map((o,i)=>({...o,id:prefix+i}));
    project.objects=project.objects.concat(objects);project.selected=objects[0].id;studio.applyProject(project);
    status.textContent=result.label+' generated · '+result.partCount+' editable parts · '+result.intent.family+' · Scene v2 ready.';
   }catch(error){status.textContent='Generation failed · '+(error?.message||String(error));}
  });
 }
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});mount();
})();
