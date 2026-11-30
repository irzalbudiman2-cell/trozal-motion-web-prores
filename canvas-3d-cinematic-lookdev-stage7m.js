/* TROZAL MOTION · Stage 7M Cinematic Look Development */
(function(root){
 'use strict';
 const clamp=(v,a,b,d)=>{const n=Number(v);return Number.isFinite(n)?Math.max(a,Math.min(b,n)):d;};
 const clone=v=>JSON.parse(JSON.stringify(v));
 const PRESETS={
  cinematic:{label:'Cinematic Creature',environment:'dark',ambient:.72,hdri:1.05,hdriEnabled:true,lights:[
   {name:'Key',x:-4,y:5,z:3,color:'#ffd6a0',intensity:2.35},
   {name:'Fill',x:4,y:1,z:2,color:'#668bd8',intensity:.62},
   {name:'Rim',x:0,y:4,z:-5,color:'#9c82ff',intensity:2.25}],camera:{yaw:.68,pitch:.22,distance:8.2,target:[0,.5,0]},shadow:{enabled:true,resolution:2048,bias:.002,softness:1.55},grid:false,material:{metallic:.48,roughness:.38,emission:0}},
  product:{label:'Premium Product Studio',environment:'studio',ambient:1.08,hdri:.85,hdriEnabled:true,lights:[
   {name:'Key',x:-3,y:4,z:4,color:'#fff0d5',intensity:2.2},
   {name:'Fill',x:4,y:1,z:3,color:'#b8d9ff',intensity:1.05},
   {name:'Rim',x:0,y:3,z:-4,color:'#ffffff',intensity:1.55}],camera:{yaw:.72,pitch:.18,distance:6.4,target:[0,.25,0]},shadow:{enabled:true,resolution:2048,bias:.0018,softness:1.3},grid:false,material:{metallic:.72,roughness:.22,emission:0}},
  fantasy:{label:'Fantasy / Magical',environment:'warm',ambient:1.05,hdri:1.2,hdriEnabled:true,lights:[
   {name:'Key',x:-3,y:4,z:2,color:'#ffbd78',intensity:2.05},
   {name:'Fill',x:4,y:1,z:4,color:'#5ac8ff',intensity:.72},
   {name:'Rim',x:0,y:4,z:-4,color:'#bb79ff',intensity:2.4}],camera:{yaw:.8,pitch:.28,distance:8.8,target:[0,.4,0]},shadow:{enabled:true,resolution:2048,bias:.002,softness:1.8},grid:false,material:{metallic:.38,roughness:.46,emission:.06}},
  neon:{label:'Neon / Sci-Fi',environment:'neon',ambient:.8,hdri:.95,hdriEnabled:true,lights:[
   {name:'Key',x:-4,y:3,z:3,color:'#40eaff',intensity:2.5},
   {name:'Fill',x:4,y:1,z:2,color:'#ff42cf',intensity:1.75},
   {name:'Rim',x:0,y:4,z:-4,color:'#765cff',intensity:2.6}],camera:{yaw:.62,pitch:.2,distance:7.4,target:[0,.35,0]},shadow:{enabled:true,resolution:1024,bias:.0025,softness:1.25},grid:false,material:{metallic:.82,roughness:.19,emission:.18}},
  daylight:{label:'Natural Daylight',environment:'daylight',ambient:1.8,hdri:.7,hdriEnabled:true,lights:[
   {name:'Key',x:-3,y:5,z:4,color:'#fff4df',intensity:1.7},
   {name:'Fill',x:4,y:2,z:3,color:'#c5e4ff',intensity:.85},
   {name:'Rim',x:0,y:3,z:-4,color:'#ffffff',intensity:.7}],camera:{yaw:.72,pitch:.25,distance:7.2,target:[0,.25,0]},shadow:{enabled:true,resolution:1024,bias:.0025,softness:1.1},grid:false,material:{metallic:.24,roughness:.58,emission:0}}
 };
 function createLookdevProject(project,presetName,scope='all'){
  if(!project||project.version!==2||!Array.isArray(project.objects)||!Array.isArray(project.lights))throw new TypeError('A valid Scene v2 project is required.');
  const preset=PRESETS[presetName];if(!preset)throw new RangeError('Unknown cinematic look preset: '+presetName);
  const next=clone(project);next.environment=preset.environment;next.light=preset.ambient;
  next.lighting={...(next.lighting||{}),ambientEnabled:true,ambientIntensity:preset.ambient,hdriEnabled:preset.hdriEnabled,hdriIntensity:preset.hdri};
  next.hdriIntensity=preset.hdri;next.lights=preset.lights.map(l=>({...l}));
  next.camera={...(next.camera||{}),...preset.camera,target:[...preset.camera.target]};
  next.contactShadows={...(next.contactShadows||{}),enabled:true,intensity:.72,softness:.78};
  next.shadowMap={...(next.shadowMap||{}),...preset.shadow};
  next.showGrid=preset.grid;
  const selected=String(next.selected||'');
  next.objects=next.objects.map(o=>{
   if(scope==='selected'&&o.id!==selected)return o;
   return {...o,metallic:preset.material.metallic,roughness:preset.material.roughness,emission:preset.material.emission};
  });
  next.cinematicLook={version:1,preset:presetName,label:preset.label,scope,appliedAt:0};
  return next;
 }
 function applyLookdev(api,presetName,scope='all'){
  if(!api||typeof api.getProject!=='function'||typeof api.applyProject!=='function')throw new Error('Canvas 3D API is not ready.');
  const before=api.getProject(),next=createLookdevProject(before,presetName,scope);
  api.applyProject(next);
  return {preset:presetName,label:PRESETS[presetName].label,objects:next.objects.length,scope,environment:next.environment};
 }
 const api={version:1,presets:PRESETS,createLookdevProject,applyLookdev};
 root.TROZAL_CANVAS3D_LOOKDEV=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(typeof document==='undefined'||typeof window==='undefined')return;
 if(window.__TROZAL_CANVAS3D_LOOKDEV_UI__)return;window.__TROZAL_CANVAS3D_LOOKDEV_UI__=true;
 const $=id=>document.getElementById(id);
 function mount(){
  const host=$('trozal3DLeft');if(!host||$('trozal3DCinematicLookdev'))return;
  const panel=document.createElement('section');panel.id='trozal3DCinematicLookdev';
  panel.innerHTML='<h4>CINEMATIC LOOK DEVELOPMENT · 7M</h4><p>Preset pencahayaan 3-point, environment, kamera, bayangan dan material untuk karakter, naga, produk, kendaraan, arsitektur serta scene universal.</p><label>Look preset<select id="t7mPreset"><option value="cinematic">Cinematic Creature</option><option value="product">Premium Product Studio</option><option value="fantasy">Fantasy / Magical</option><option value="neon">Neon / Sci-Fi</option><option value="daylight">Natural Daylight</option></select></label><label>Apply material to<select id="t7mScope"><option value="all">All scene objects</option><option value="selected">Selected object only</option></select></label><button id="t7mApply" type="button">Apply Cinematic Look</button><div id="t7mStatus" role="status">Presets update Scene v2 lighting, camera and material settings. Existing geometry, rig and animation are retained.</div>';
  const style=document.createElement('style');style.id='trozal3DCinematicLookdevStyles';style.textContent='#trozal3DCinematicLookdev{margin:10px 0;padding:10px;border:1px solid #6b8cc8;border-radius:9px;background:linear-gradient(145deg,#17243e,#241b37);color:#eef4ff}#trozal3DCinematicLookdev h4{margin:0 0 6px;color:#c8dcff;font-size:10px;letter-spacing:.07em}#trozal3DCinematicLookdev p,#t7mStatus{font-size:9px;line-height:1.5;color:#c1cde5}#trozal3DCinematicLookdev label{display:block;font-size:10px;color:#dce8ff;margin:7px 0}#trozal3DCinematicLookdev select{width:100%;margin-top:3px;padding:7px;background:#101a2b;color:#eff4ff;border:1px solid #526789;border-radius:6px}#trozal3DCinematicLookdev button{width:100%;padding:8px;margin:8px 0;border:1px solid #8aa9df;border-radius:6px;background:linear-gradient(135deg,#c7d9ff,#799de0);color:#14223e;font-weight:800;cursor:pointer}';
  document.head.appendChild(style);host.insertBefore(panel,host.firstChild);
  $('t7mApply').addEventListener('click',()=>{const status=$('t7mStatus');try{const result=applyLookdev(window.TROZAL_CANVAS_3D,$('t7mPreset').value,$('t7mScope').value);status.textContent=result.label+' applied · '+result.objects+' objects · '+result.scope+' materials. Scene geometry, rig and animation retained.';}catch(e){status.textContent='Look development failed · '+(e?.message||String(e));}});
 }
 new MutationObserver(mount).observe(document.documentElement,{childList:true,subtree:true});mount();
})(typeof globalThis!=='undefined'?globalThis:this);
