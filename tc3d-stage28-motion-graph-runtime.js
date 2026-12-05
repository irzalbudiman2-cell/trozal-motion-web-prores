/* TC3D Stage 28 — runtime manifest plus executable deterministic motion-graph runtime. */
(function(root,factory){
 const api=factory(typeof module!=='undefined'&&module.exports?require('./tc3d-stage27-complex-motion-graph.js'):root.TROZAL_TC3D_STAGE27,typeof module!=='undefined'&&module.exports?require('./canvas-3d-engine-phase16-21-complex-motion-graph.js'):root.TROZAL_ENGINE_PHASE16_21,typeof module!=='undefined'&&module.exports?require('./canvas-3d-engine-phase16-22-live-runtime.js'):root.TROZAL_ENGINE_PHASE16_22);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_TC3D_STAGE28=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(stage27,graphEngine,liveRuntime){
 'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v));
 const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
 const ADAPTERS=new Set(['canvas2d','webgl1','webgl2','webgpu','generic']);
 function validateRuntimeManifest(input={}){
  const m=clone(input),issues=[],add=(code,path)=>issues.push({code,path});
  if(m.format!=='TC3D-MOTION-GRAPH-RUNTIME')add('invalid-format','format');
  if(m.version!=='28.0.0')add('unsupported-version','version');
  if(!m.source||m.source.format!=='TC3D-COMPLEX-MOTION-GRAPH')add('missing-stage27-source','source');
  if(!Array.isArray(m.bindings))add('invalid-bindings','bindings');
  else{const ids=new Set();m.bindings.forEach((b,i)=>{if(!b.nodeId)add('missing-node-id','bindings['+i+'].nodeId');if(ids.has(b.nodeId))add('duplicate-node-binding','bindings['+i+'].nodeId');ids.add(b.nodeId);if(!ADAPTERS.has(b.backend||'generic'))add('unsupported-backend','bindings['+i+'].backend');if(!b.adapter)add('missing-adapter','bindings['+i+'].adapter');});}
  if(!m.playback||!Number.isFinite(Number(m.playback.fps))||Number(m.playback.fps)<=0)add('invalid-playback-fps','playback.fps');
  if(m.source?.graph&&graphEngine){const g=graphEngine.validateMotionGraph(m.source.graph);if(!g.valid)g.issues.forEach(x=>add('invalid-source-graph:'+x.code,'source.graph.'+x.path));}
  return{valid:issues.length===0,issues,manifest:m,stats:{bindings:Array.isArray(m.bindings)?m.bindings.length:0,backendCount:new Set((m.bindings||[]).map(b=>b.backend||'generic')).size}};
 }
 function createRuntimeManifest(packageInput,options={}){
  if(!stage27)throw Error('tc3d-stage27-module-required');
  const pkg=stage27.importPackage(packageInput),graph=clone(pkg.project.motionGraph||{nodes:[],edges:[]}),nodes=graph.nodes||[];
  const bindings=nodes.map(n=>({nodeId:n.id,backend:options.backend||'generic',adapter:options.adapterByType&&options.adapterByType[n.type]||'default-'+n.type,required:n.type==='output'||n.type==='constraint'}));
  const manifest={format:'TC3D-MOTION-GRAPH-RUNTIME',version:'28.0.0',source:{format:pkg.format,version:pkg.version,manifest:pkg.manifest,graph},bindings,playback:{fps:Number(options.fps)||Number(pkg.project.renderSettings.fps)||30,startFrame:0,endFrame:Number(options.endFrame)||0,loop:options.loop!==false},runtime:{deterministic:true,clock:'timeline',eventPolicy:'ordered',missingAdapterPolicy:'report'}};
  const v=validateRuntimeManifest(manifest);if(!v.valid)throw Error('invalid-tc3d-runtime-manifest:'+v.issues.map(x=>x.code).join(','));return manifest;
 }
 function importRuntimeManifest(input){const m=typeof input==='string'?JSON.parse(input):clone(input),v=validateRuntimeManifest(m);if(!v.valid)throw Error('invalid-tc3d-runtime-manifest:'+v.issues.map(x=>x.code).join(','));return m;}
 function exportRuntimeManifest(input){return stable(importRuntimeManifest(input));}
 function toRuntimeConfig(input){const m=importRuntimeManifest(input);return{fps:m.playback.fps,bindings:clone(m.bindings),deterministic:m.runtime.deterministic,clock:m.runtime.clock,sourceFormat:m.source.format,sourceVersion:m.source.version,graph:clone(m.source.graph||{nodes:[],edges:[]})};}
 function createRuntime(input,options={}){
  if(!liveRuntime||typeof liveRuntime.createRuntime!=='function')throw Error('phase16-22-live-runtime-required');
  let manifest;
  try{manifest=importRuntimeManifest(input);}catch(_){manifest=createRuntimeManifest(input,options);}
  if(!manifest.source.graph)throw Error('runtime-manifest-missing-executable-graph');
  const runtime=liveRuntime.createRuntime({graph:manifest.source.graph,adapters:options.adapters,context:options.context});
  return Object.freeze({manifest,attach:target=>runtime.attach(target),detach:()=>runtime.detach(),tick:(time,context)=>runtime.tick(time,context),seek:(time,context)=>runtime.seek(time,context),getStatus:()=>runtime.getStatus(),getState:()=>runtime.getState()});
 }
 function mountPanel(){
  if(typeof document==='undefined'||document.getElementById('tc3dStage28RuntimePanel'))return false;
  const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DLeft')||document.getElementById('trozal3DRight');if(!host)return false;
  const p=document.createElement('section');p.id='tc3dStage28RuntimePanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #a78bfa;border-radius:9px;background:#292047;color:#ede9fe';
  p.innerHTML='<h3>TC3D Stage 28 · Runtime Interchange</h3><p>Build a portable manifest or execute its motion graph through the active Phase 16.22 rig/renderer runtime.</p><textarea rows="8" style="width:100%" aria-label="TC3D Stage 27 package JSON">{"format":"TC3D-COMPLEX-MOTION-GRAPH","version":"27.0.0","project":{"motionGraph":{"nodes":[{"id":"walk","type":"clip","clipId":"Walk Cycle"},{"id":"out","type":"output"}],"edges":[{"from":"walk","to":"out"}]},"clips":[{"id":"Walk Cycle"}],"renderSettings":{"fps":30}},"manifest":{"packageType":"complex-motion-graph","sections":[],"stats":{}}}</textarea><div style="display:flex;gap:7px;flex-wrap:wrap"><button type="button" data-build>Build Runtime Manifest</button><button type="button" data-run>Attach & Run at 1s</button><button type="button" data-stop>Detach Runtime</button></div><output aria-live="polite">Ready · create a Demo Humanoid in Rig Workspace to apply runtime motion to the viewport.</output>';
  host.appendChild(p);const ta=p.querySelector('textarea'),out=p.querySelector('output');let runtime=null,manifest=null;
  p.querySelector('[data-build]').addEventListener('click',()=>{try{manifest=createRuntimeManifest(JSON.parse(ta.value));out.textContent='MANIFEST BUILT · '+manifest.bindings.length+' node bindings · '+manifest.playback.fps+' FPS · executable graph preserved';}catch(e){out.textContent='MANIFEST ERROR · '+e.message;}});
  p.querySelector('[data-run]').addEventListener('click',()=>{try{runtime=createRuntime(manifest||JSON.parse(ta.value));runtime.attach();const result=runtime.tick(1);const status=runtime.getStatus();out.textContent='RUNTIME EXECUTED · '+result.order.length+' graph nodes · '+status.frameCount+' frame · '+(status.adapterStatus?.activeClip||'graph evaluated')+' · '+(status.adapterStatus?.lastStatus||'adapter status unavailable');}catch(e){out.textContent='RUNTIME ERROR · '+e.message;}});
  p.querySelector('[data-stop]').addEventListener('click',()=>{out.textContent=runtime&&runtime.detach()?'RUNTIME DETACHED':'NO ACTIVE RUNTIME';});
  return true;
 }
 if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
 return Object.freeze({VERSION:'28.1.0',validateRuntimeManifest,createRuntimeManifest,importRuntimeManifest,exportRuntimeManifest,toRuntimeConfig,createRuntime,mountPanel});
});