/* TC3D Stage 32 — universal scene, animation and render interchange. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE32=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const BACKENDS=['generic','canvas2d','webgl1','webgl2','webgpu'];
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
function validate(input={},options={}){const p=clone(input),issues=[],warnings=[],add=(code,path,severity='error')=>(severity==='warning'?warnings:issues).push({code,path,severity});if(p.format!=='TROZAL-TC3D-UNIVERSAL-INTERCHANGE')add('invalid-format','format');if(p.version!=='32.0.0')add('unsupported-version','version');if(!p.scene||typeof p.scene!=='object')add('missing-scene','scene');const backend=options.backend||p.render?.backend||'generic';if(!BACKENDS.includes(backend))add('unsupported-render-backend','render.backend');const fps=Number(p.render?.fps),duration=Number(p.scene?.duration);if(!Number.isFinite(fps)||fps<1||fps>240)add('invalid-fps','render.fps');if(!Number.isFinite(duration)||duration<=0)add('invalid-duration','scene.duration');for(const key of ['objects','materials','lights','cameras','rigs','animations'])if(p.scene&&p.scene[key]!==undefined&&!Array.isArray(p.scene[key]))add('invalid-scene-collection','scene.'+key);const ids=new Set();for(const key of ['objects','materials','lights','cameras','rigs'])for(const [i,x] of (p.scene?.[key]||[]).entries()){if(!x.id)add('missing-entity-id','scene.'+key+'['+i+'].id');else if(ids.has(key+':'+x.id))add('duplicate-entity-id','scene.'+key+'['+i+'].id');ids.add(key+':'+x.id);}if(!p.scene?.animations?.length)add('scene-has-no-animation','scene.animations','warning');if(p.assets!==undefined&&!Array.isArray(p.assets))add('invalid-assets','assets');return{valid:issues.length===0,issues,warnings,stats:{objects:p.scene?.objects?.length||0,materials:p.scene?.materials?.length||0,lights:p.scene?.lights?.length||0,cameras:p.scene?.cameras?.length||0,rigs:p.scene?.rigs?.length||0,animations:p.scene?.animations?.length||0,assets:p.assets?.length||0},backend,document:p};}
function createPackage(scene={},options={}){const s=clone(scene.scene||scene),pkg={format:'TROZAL-TC3D-UNIVERSAL-INTERCHANGE',version:'32.0.0',scene:{id:s.id||'scene-32',name:s.name||'TROZAL Universal Scene',duration:Number(s.duration||options.duration||1),objects:s.objects||[],materials:s.materials||[],lights:s.lights||[],cameras:s.cameras||[],rigs:s.rigs||[],animations:s.animations||[]},render:{backend:options.backend||'generic',fps:Number(options.fps||s.fps||30),colorSpace:options.colorSpace||'srgb',alpha:options.alpha!==false,shadows:options.shadows!==false},assets:clone(scene.assets||[]),manifest:{createdBy:'TROZAL MOTION TC3D Stage 32',deterministic:true}};const v=validate(pkg,{backend:pkg.render.backend});if(!v.valid)throw Error('invalid-tc3d-stage32-package:'+v.issues.map(x=>x.code).join(','));pkg.manifest.stats=v.stats;return pkg;}
function importPackage(input,options={}){const p=typeof input==='string'?JSON.parse(input):clone(input),v=validate(p,options);if(!v.valid)throw Error('invalid-tc3d-stage32-package:'+v.issues.map(x=>x.code).join(','));return p;}
function exportPackage(input,options={}){return stable(importPackage(input,options));}
async function applyToCanvas(input,options={}){
 const g=typeof globalThis!=='undefined'?globalThis:{},canvas=options.canvas||g.TROZAL_CANVAS_3D,p=importPackage(input,options);
 if(!canvas||typeof canvas.getProject!=='function'||typeof canvas.applyProjectAsync!=='function')throw Error('canvas3d-project-apply-api-unavailable');
 const current=clone(canvas.getProject()||{}),sourceObjects=Array.isArray(p.scene.objects)?p.scene.objects:[];
 if(!sourceObjects.length)throw Error('canvas3d-import-requires-at-least-one-object');
 if(sourceObjects.length>100)throw Error('canvas3d-object-limit-exceeded');
 if(Number(p.scene.duration)<1||Number(p.scene.duration)>120)throw Error('canvas3d-duration-must-be-between-1-and-120-seconds');
 const materials=new Map((p.scene.materials||[]).filter(m=>m&&m.id!=null).map(m=>[String(m.id),m]));
 const allowed=new Set(['cube','sphere','torus','cylinder','cone','plane','mesh']),defaults={x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,color:'#36c7dc',metallic:.3,roughness:.34,emission:0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,parentId:null,keyframes:[]};
 const vec=(v)=>Array.isArray(v)?v.slice(0,3):v&&typeof v==='object'?[v.x,v.y,v.z]:null;
 let materialCount=0;const objects=sourceObjects.map((raw,index)=>{
  if(!raw||raw.id==null)throw Error('scene-object-id-required');
  const id=String(raw.id),type=raw.type==='box'?'cube':String(raw.type||'cube');
  if(!allowed.has(type))throw Error('unsupported-canvas3d-object-type:'+type);
  if(type==='mesh'&&!raw.meshData&&!raw.skeletal)throw Error('mesh-object-requires-mesh-data:'+id);
  const tr=raw.transform||{},pos=vec(raw.position||tr.position),rot=vec(raw.rotation||tr.rotation),scale=vec(raw.scale||tr.scale);
  const object={...defaults,...clone(raw),id,type,name:String(raw.name||('Object '+(index+1))).slice(0,40)};
  if(pos&&pos.length===3){object.x=Number(pos[0])||0;object.y=Number(pos[1])||0;object.z=Number(pos[2])||0;}
  if(rot&&rot.length===3){object.rx=Number(rot[0])||0;object.ry=Number(rot[1])||0;object.rz=Number(rot[2])||0;}
  if(scale&&scale.length===3){object.sx=Number(scale[0])||1;object.sy=Number(scale[1])||1;object.sz=Number(scale[2])||1;}
  const materialId=raw.materialId??raw.materialRef??raw.materialSlot,material=materialId!=null?materials.get(String(materialId)):null;
  if(material){materialCount++;if(material.color)object.color=material.color;if(material.metallic!=null)object.metallic=material.metallic;if(material.roughness!=null)object.roughness=material.roughness;if(material.emission!=null)object.emission=material.emission;if(material.materialPreset)object.materialPreset=material.materialPreset;if(material.textureDataUrl)object.textureDataUrl=material.textureDataUrl;}
  return object;
 });
 const ids=new Set();for(const o of objects){if(ids.has(o.id))throw Error('duplicate-scene-object-id:'+o.id);ids.add(o.id);}
 const byObject=new Map(objects.map(o=>[o.id,o])),animated=new Set();
 const vector3=v=>Array.isArray(v)?v.slice(0,3):v&&typeof v==='object'?[v.x,v.y,v.z]:null;
 for(const animation of p.scene.animations||[]){
  const tracks=Array.isArray(animation.tracks)?animation.tracks:[animation];
  for(const track of tracks){
   const target=track.objectId??track.targetId??track.object??track.target,object=target!=null?byObject.get(String(target)):null;
   const keys=track.keyframes||track.keys||animation.keyframes;if(!object||!Array.isArray(keys))continue;
   const property=String(track.property||track.path||'transform').toLowerCase(),timeline=new Map((object.keyframes||[]).map(k=>[Number(k.time),clone(k)]));
   for(const key of keys){
    const time=Number(key.time);if(!Number.isFinite(time)||time<0)continue;
    const raw=key.values??key.value??key.transform??{},values={};
    if(property.includes('position')||property.includes('translation')){const v=vector3(raw);if(v){values.x=Number(v[0])||0;values.y=Number(v[1])||0;values.z=Number(v[2])||0;}}
    else if(property.includes('rotation')){const v=vector3(raw);if(v){values.rx=Number(v[0])||0;values.ry=Number(v[1])||0;values.rz=Number(v[2])||0;}}
    else if(property.includes('scale')){const v=vector3(raw);if(v){values.sx=Number(v[0])||1;values.sy=Number(v[1])||1;values.sz=Number(v[2])||1;}}
    else if(raw&&typeof raw==='object'){for(const k of ['x','y','z','rx','ry','rz','sx','sy','sz'])if(raw[k]!=null)values[k]=Number(raw[k]);}
    if(!Object.keys(values).length)continue;
    const previous=timeline.get(time)||{time,values:{}};timeline.set(time,{time,values:{...(previous.values||{}),...values},easing:key.easing});
   }
   object.keyframes=[...timeline.values()].sort((a,b)=>a.time-b.time);if(object.keyframes.length)animated.add(object.id);
  }
 }
 current.version=2;current.objects=objects;current.selected=objects[0].id;current.duration=Number(p.scene.duration);current.loop=p.render.loop!==false;current.contactShadows={...(current.contactShadows||{}),enabled:p.render.shadows!==false};current.shadowMap={...(current.shadowMap||{}),enabled:p.render.shadows!==false};
 const fpsOptions=[24,30,60],requestedFps=Number(p.render.fps);current.fps=fpsOptions.includes(requestedFps)?requestedFps:fpsOptions.reduce((a,b)=>Math.abs(b-requestedFps)<Math.abs(a-requestedFps)?b:a,30);
 const existingLights=Array.isArray(current.lights)?current.lights:[];
 if((p.scene.lights||[]).length){current.lights=[0,1,2].map(i=>{const l=p.scene.lights[i];if(!l)return existingLights[i]||{name:'Light '+(i+1),x:0,y:3,z:3,color:'#ffffff',intensity:1};const position=vec(l.position)||[];return{name:String(l.name||l.id||('Light '+(i+1))),x:Number(l.x??position[0])||0,y:Number(l.y??position[1])||3,z:Number(l.z??position[2])||3,color:l.color||'#ffffff',intensity:Number(l.intensity)||1};});}
 current.trozalTC3D={format:p.format,version:p.version,sceneId:p.scene.id,materials:clone(p.scene.materials||[]),lights:clone(p.scene.lights||[]),cameras:clone(p.scene.cameras||[]),rigs:clone(p.scene.rigs||[]),animations:clone(p.scene.animations||[]),assets:clone(p.assets||[]),render:clone(p.render)};
 await canvas.applyProjectAsync(current);
 let cameraApplied=false;const camera=(p.scene.cameras||[]).find(x=>x&&x.position);
 if(camera&&typeof canvas.setCameraPose==='function'){
  const position=vec(camera.position),target=vec(camera.target)||[0,.2,0];
  if(position&&position.length===3){canvas.setCameraPose({position:position.map(Number),target:target.map(Number),projection:camera.projection||'perspective',orthoScale:camera.orthoScale,fov:camera.fov});cameraApplied=true;}
 }
 let rigsApplied=0,rigsSkipped=0;
 for(const rig of p.scene.rigs||[]){
  if(rig&&rig.id&&rig.rig&&rig.geometry&&typeof canvas.registerPhase16Rig==='function'){
   await canvas.registerPhase16Rig(String(rig.id),{rig:rig.rig,geometry:rig.geometry,color:rig.color,transform:rig.transform});rigsApplied++;
  }else rigsSkipped++;
 }
 let renderer={requested:p.render.backend,active:canvas.status&&canvas.status.renderer||null,applied:false,reason:'generic-backend-does-not-switch-renderer'};
 if(typeof options.applyRenderer==='function'){await options.applyRenderer(p.render.backend,p.render,canvas);renderer={requested:p.render.backend,active:canvas.status&&canvas.status.renderer||p.render.backend,applied:true};}
 else if(p.render.backend!=='generic'&&typeof canvas.setRenderer==='function'){try{await canvas.setRenderer(p.render.backend);const active=canvas.status&&canvas.status.renderer||null;renderer={requested:p.render.backend,active,applied:active===p.render.backend,reason:active===p.render.backend?null:'renderer-backend-not-confirmed'};}catch(error){renderer={requested:p.render.backend,active:canvas.status&&canvas.status.renderer||null,applied:false,reason:error&&error.message||String(error)};}}
 else if(p.render.backend!=='generic')renderer.reason='canvas-renderer-switch-api-unavailable';
 return{applied:true,sceneId:p.scene.id,objectsApplied:objects.length,animatedObjects:animated.size,materialsApplied:materialCount,lightsApplied:Math.min(3,(p.scene.lights||[]).length),rigsApplied,rigsSkipped,cameraApplied,fpsApplied:current.fps,renderer,project:current};
}
function buildRenderHandoff(input,options={}){const p=importPackage(input,options);return{format:'TROZAL-TC3D-RENDER-HANDOFF',version:'32.0.0',sceneId:p.scene.id,backend:p.render.backend,fps:p.render.fps,duration:p.scene.duration,frameCount:Math.floor(p.render.fps*p.scene.duration)+1,alpha:p.render.alpha,colorSpace:p.render.colorSpace,shadows:p.render.shadows,collections:{objects:p.scene.objects.length,materials:p.scene.materials.length,lights:p.scene.lights.length,cameras:p.scene.cameras.length,rigs:p.scene.rigs.length,animations:p.scene.animations.length},package:p};}
function mountPanel(){if(typeof document==='undefined')return false;const host=document.getElementById('trozal3DStageDock');if(!host||document.getElementById('tc3dStage32InterchangePanel'))return false;const slot=host.querySelector('[data-ted-placeholder="tc3d-stage-32"]');const p=document.createElement('details');p.className='ted-stage';p.id='tc3dStage32InterchangePanel';p.style.cssText='border:1px solid #60a5fa;background:linear-gradient(145deg,#172554,#10243f 65%,#0c4a6e);color:#dbeafe;border-radius:9px;padding:11px;margin:8px 0';p.innerHTML='<summary style="color:#bfdbfe;font-weight:800">TC3D Stage 32 · Universal Scene & Render Interchange</summary><div><p>Validasi paket scene, sinkronkan koleksi scene dan metadata render, lalu buat render handoff portabel.</p><label>Target renderer</label><select data-backend style="width:100%;background:#0b1c36;color:#eff6ff;border:1px solid #3b82f6;padding:6px"><option value="generic">Generic</option><option value="canvas2d">Canvas 2D</option><option value="webgl1">WebGL 1</option><option value="webgl2">WebGL 2</option><option value="webgpu">WebGPU</option></select><textarea data-source rows="8" style="width:100%;box-sizing:border-box;background:#0b1c36;color:#eff6ff;border:1px solid #3b82f6;border-radius:6px;padding:8px;font:11px monospace">{"id":"scene-demo","name":"Universal cinematic scene","duration":5,"fps":30,"objects":[{"id":"hero"}],"materials":[{"id":"hero-material"}],"lights":[{"id":"key-light"}],"cameras":[{"id":"main-camera"}],"rigs":[{"id":"hero-rig"}],"animations":[{"id":"hero-walk"}]}</textarea><div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button type="button" data-validate>Validate scene</button><button type="button" data-handoff disabled>Build render handoff</button><button type="button" data-apply disabled>Apply scene to Canvas 3D</button><button type="button" data-export disabled>Export package</button></div><output data-status style="white-space:pre-wrap;display:block;font-size:11px">Ready · select renderer and validate a scene.</output></div>';const input=p.querySelector('[data-source]'),backend=p.querySelector('[data-backend]'),out=p.querySelector('[data-status]'),handoff=p.querySelector('[data-handoff]'),applyBtn=p.querySelector('[data-apply]'),exportBtn=p.querySelector('[data-export]');let pkg=null;const build=()=>createPackage(JSON.parse(input.value),{backend:backend.value});p.querySelector('[data-validate]').onclick=()=>{try{pkg=build();const r=validate(pkg,{backend:backend.value});handoff.disabled=applyBtn.disabled=exportBtn.disabled=false;out.textContent='VALID · '+JSON.stringify(r.stats)+'\nRenderer: '+backend.value+' · '+pkg.render.fps+' FPS · '+pkg.scene.duration+'s';}catch(e){pkg=null;handoff.disabled=applyBtn.disabled=exportBtn.disabled=true;out.textContent='INVALID · '+e.message;}};handoff.onclick=()=>{try{if(!pkg)pkg=build();const h=buildRenderHandoff(pkg);out.textContent='RENDER HANDOFF READY\n'+JSON.stringify(h,null,2);}catch(e){out.textContent='HANDOFF ERROR · '+e.message;}};applyBtn.onclick=async()=>{try{if(!pkg)pkg=build();applyBtn.disabled=true;const result=await applyToCanvas(pkg);out.textContent='SCENE APPLIED · '+result.objectsApplied+' scene object(s) applied · '+result.animatedObjects+' animated object(s) · '+result.rigsApplied+' rig(s) registered · camera '+(result.cameraApplied?'applied':'unchanged')+' · renderer '+(result.renderer.applied?'switched to '+result.renderer.active:'not switched: '+result.renderer.reason);}catch(e){out.textContent='APPLY ERROR · '+e.message;}finally{applyBtn.disabled=false;}};exportBtn.onclick=()=>{try{if(!pkg)pkg=build();const data=exportPackage(pkg),u=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='tc3d-stage32-universal-interchange.json';a.click();URL.revokeObjectURL(u);out.textContent='EXPORTED · TC3D Stage 32 package';}catch(e){out.textContent='EXPORT ERROR · '+e.message;}};if(slot)slot.replaceWith(p);else host.appendChild(p);return true;}
if(typeof document!=='undefined'){const run=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();}
return Object.freeze({VERSION:'32.0.0',BACKENDS,validate,createPackage,importPackage,exportPackage,buildRenderHandoff,applyToCanvas,mountPanel});
});