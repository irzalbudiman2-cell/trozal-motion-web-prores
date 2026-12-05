/* TROZAL MOTION · Stage 7U Dragon Anatomy panel */
(() => {
 'use strict';
 if(window.__TROZAL_DRAGON_ANATOMY_7U_UI__)return;
 window.__TROZAL_DRAGON_ANATOMY_7U_UI__=true;
 const $=id=>document.getElementById(id);
 function mount(){
  const host=$('trozal3DStageDock')||$('trozal3DLeft'),api=window.TROZAL_CANVAS3D_DRAGON_ANATOMY_STAGE7U;
  if(!host||!api||$('trozal3DDragonAnatomy7UPanel'))return;
  const panel=document.createElement('section');
  panel.id='trozal3DDragonAnatomy7UPanel';
  panel.innerHTML='<h4>STAGE 7U · UNIVERSAL DRAGON ANATOMY</h4><label>Mesh quality<select id="trozal3DDragon7UQuality"><option value="low">Low · preview</option><option value="medium" selected>Medium · balanced</option><option value="high">High · detail</option></select></label><label>Deterministic seed<input id="trozal3DDragon7USeed" type="text" maxlength="96" value="golden-dragon-001"></label><label>Model scale <output id="trozal3DDragon7UScaleValue">1.00×</output><input id="trozal3DDragon7UScale" type="range" min="0.5" max="2" step="0.05" value="1"></label><button type="button" id="trozal3DDragon7UGenerate" class="primary" style="width:100%">Generate Editable Dragon Anatomy</button><p id="trozal3DDragon7UStatus" role="status" style="font-size:9px;line-height:1.5;color:#a8d9e9">Builds separate mesh parts for jaw, horns, wings, limbs, claws, scales and segmented tail.</p>';
  const style=document.createElement('style');
  style.id='trozal3DDragonAnatomy7UStyles';
  style.textContent='#trozal3DDragonAnatomy7UPanel{margin:10px 0;padding:10px;border:1px solid #9b7041;border-radius:9px;background:linear-gradient(145deg,#332516,#1c2028);color:#f5e7ce}#trozal3DDragonAnatomy7UPanel h4{margin:0 0 9px;color:#ffd28b;font-size:10px;letter-spacing:.06em}#trozal3DDragonAnatomy7UPanel label{display:block;margin:7px 0;color:#e7d3b4;font-size:10px}#trozal3DDragonAnatomy7UPanel input,#trozal3DDragonAnatomy7UPanel select{display:block;width:100%;margin-top:4px;background:#17130f;color:#fff0d6;border:1px solid #755633;border-radius:5px;padding:6px}#trozal3DDragonAnatomy7UPanel button{margin-top:8px;padding:8px;border:1px solid #c38e4c;border-radius:6px;background:#80552b;color:#fff;cursor:pointer;font:inherit;font-weight:700}';
  document.head.appendChild(style);
  host.insertBefore(panel,host.firstChild);
  const quality=$('trozal3DDragon7UQuality'),seed=$('trozal3DDragon7USeed'),scale=$('trozal3DDragon7UScale'),scaleValue=$('trozal3DDragon7UScaleValue'),status=$('trozal3DDragon7UStatus');
  scale.addEventListener('input',()=>{scaleValue.textContent=Number(scale.value).toFixed(2)+'×';});
  $('trozal3DDragon7UGenerate').addEventListener('click',()=>{
   try{
    const studio=window.TROZAL_CANVAS_3D;
    if(!studio)throw new Error('Canvas 3D Studio belum siap.');
    const project=studio.getProject();
    if(!project||!Array.isArray(project.objects))throw new Error('Scene v2 tidak tersedia.');
    const result=api.generateDragon({quality:quality.value,seed:seed.value,scale:Number(scale.value),idPrefix:'dragon7u-'+String(seed.value).replace(/[^a-z0-9_-]/gi,'-')+'-'+project.objects.length});
    if(project.objects.length+result.partCount>100)throw new Error('Scene akan melewati batas 100 objek. Hapus objek yang tidak digunakan atau pilih scene kosong.');
    project.objects=project.objects.concat(result.objects);
    project.selected=result.objects[0].id;
    studio.applyProject(project);
    status.textContent='Berhasil · '+result.partCount+' mesh anatomi · '+result.vertexCount.toLocaleString()+' vertices · '+result.quality+' · Scene JSON v2.';
   }catch(error){status.textContent='Generation failed · '+(error?.message||String(error));}
  });
 }
 const observer=new MutationObserver(mount);
 observer.observe(document.documentElement,{childList:true,subtree:true});
 mount();
})();
