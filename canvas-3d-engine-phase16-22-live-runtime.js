/* Engine Phase 16.22 — live motion graph runtime bound to the active Phase 16.8 rig / 16.9 animator. */
(function(root,factory){
 const api=factory(root,typeof module!=='undefined'&&module.exports?require('./canvas-3d-engine-phase16-21-complex-motion-graph.js'):root.TROZAL_ENGINE_PHASE16_21,typeof module!=='undefined'&&module.exports?(()=>{try{return require('./canvas-3d-engine-phase16-9-skeletal-animation.js');}catch(_){return null;}})():root.TROZAL_ENGINE_PHASE16_9);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_ENGINE_PHASE16_22=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,graphEngine,animationApi){
 'use strict';
 const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function resolveDefaultAdapters(){
  const shared=root&&root.TROZAL_PHASE168_WORKSPACE,workspace=shared&&shared.workspace,renderer=root&&root.TROZAL_CANVAS_3D;
  let animator=null,activeClip=null,appliedFrames=0,lastStatus='no-rig';
  function ensureAnimator(){
   if(animator)return animator;
   if(!workspace||!animationApi||typeof animationApi.createRigAnimator!=='function')throw Error('Create Demo Humanoid in Rig Workspace first (Phase 16.8).');
   animator=animationApi.createRigAnimator(workspace,animationApi.createDemoClips());
   return animator;
  }
  function clipName(id){const clips=ensureAnimator().getClips(),wanted=normalize(id),match=clips.find(c=>normalize(c.name)===wanted||normalize(c.name).includes(wanted)||wanted.includes(normalize(c.name)));if(!match)throw Error('Animation clip not found in active rig: '+id);return match.name;}
  function applyPose(result){if(!workspace)return;const pose=workspace.getPoseOverrides();if(renderer&&typeof renderer.setPhase16RigPose==='function'&&shared.rigId)renderer.setPhase16RigPose(shared.rigId,pose);appliedFrames++;lastStatus='pose-applied';}
  return{
   attach(){ensureAnimator();lastStatus='attached';},
   detach(){animator=null;activeClip=null;lastStatus='detached';},
   applyClip(value){const a=ensureAnimator(),name=clipName(value.clipId);if(activeClip!==name){a.select(name);activeClip=name;}a.seek(Math.max(0,Number(value.time)||0));applyPose(value);},
   applyBlend(value){const items=(value.items||[]).map(x=>({value:x.value,weight:Number(x.weight)||0})).filter(x=>x.value&&x.value.clipId);if(!items.length)return;const a=ensureAnimator(),primary=items[0],secondary=items[1];const first=clipName(primary.value.clipId);if(activeClip!==first){a.select(first);activeClip=first;}if(secondary){const second=clipName(secondary.value.clipId);a.setBlend(second,Math.max(0,Math.min(1,secondary.weight)));}else a.setBlend(null,0);a.seek(Math.max(0,Number(primary.value.time)||0));applyPose(value);},
   applyState(value){if(value&&value.state){const a=ensureAnimator(),name=clipName(value.state);if(activeClip!==name){a.select(name);activeClip=name;}applyPose(value);}},
   applyOutput(value){if(value&&value.kind==='clip'){const a=ensureAnimator(),name=clipName(value.clipId);if(activeClip!==name){a.select(name);activeClip=name;}a.seek(Math.max(0,Number(value.time)||0));applyPose(value);}else if(value&&value.kind==='blend'){const items=(value.items||[]).map(x=>({value:x.value,weight:Number(x.weight)||0})).filter(x=>x.value&&x.value.clipId);if(items.length){const a=ensureAnimator(),first=clipName(items[0].value.clipId);if(activeClip!==first){a.select(first);activeClip=first;}if(items[1])a.setBlend(clipName(items[1].value.clipId),Math.max(0,Math.min(1,items[1].weight)));a.seek(Math.max(0,Number(items[0].value.time)||0));applyPose(value);}}else if(value&&value.kind==='state'){const a=ensureAnimator(),name=clipName(value.state);if(activeClip!==name){a.select(name);activeClip=name;}applyPose(value);}},
   emitEvent(value){lastStatus='event:'+String(value.event||'unknown');},
   afterFrame(){if(renderer&&typeof renderer.render==='function')renderer.render();},
   getStatus(){return{rigAttached:!!workspace,rendererBound:!!(renderer&&typeof renderer.setPhase16RigPose==='function'),animatorReady:!!animator,activeClip,appliedFrames,lastStatus};}
  };
 }
 function createRuntime(options={}){
  if(!graphEngine||typeof graphEngine.evaluateMotionGraph!=='function')throw Error('phase16-21-motion-graph-engine-required');
  const graph=options.graph||{nodes:[],edges:[]},adapters=options.adapters||resolveDefaultAdapters(),baseContext=options.context||{};
  let attached=false,lastTime=0,lastResult=null,target=null,frameCount=0;
  const call=(name,...args)=>typeof adapters[name]==='function'?adapters[name](...args):undefined;
  function tick(time,context={}){
   const t=Number(time);if(!Number.isFinite(t)||t<0)throw Error('invalid-runtime-time');
   const result=graphEngine.evaluateMotionGraph(graph,{...baseContext,...context,time:t});
   for(const node of graph.nodes||[]){
    const value=result.nodeValues[node.id];if(value===undefined)continue;
    const meta={node,time:t,result,target};
    if(node.type==='clip')call('applyClip',value,meta);
    else if(node.type==='blend')call('applyBlend',value,meta);
    else if(node.type==='state')call('applyState',value,meta);
    else if(node.type==='constraint')call('applyConstraint',value,meta);
    else if(node.type==='output')call('applyOutput',value,meta);
    else if(node.type==='event'&&value.fired)call('emitEvent',value,meta);
   }
   call('afterFrame',result,{time:t,target});lastTime=t;lastResult=result;frameCount++;return result;
  }
  function attach(nextTarget){target=nextTarget===undefined?null:nextTarget;call('attach',target,{graph});attached=true;return{attached,target};}
  function detach(){if(!attached)return false;call('detach',target,{time:lastTime,result:lastResult});attached=false;target=null;return true;}
  function seek(time,context={}){call('beforeSeek',{from:lastTime,to:Number(time),result:lastResult});return tick(time,context);}
  function getStatus(){return{attached,time:lastTime,frameCount,adapterMethods:Object.keys(adapters).filter(k=>typeof adapters[k]==='function'),adapterStatus:typeof adapters.getStatus==='function'?adapters.getStatus():null};}
  return Object.freeze({attach,detach,tick,seek,getState:()=>({attached,time:lastTime,result:lastResult,frameCount}),getGraph:()=>JSON.parse(JSON.stringify(graph)),getStatus});
 }
 function mountPanel(){
  if(typeof document==='undefined'||document.getElementById('trozalPhase1622RuntimePanel'))return false;
  const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;
  const p=document.createElement('section');p.id='trozalPhase1622RuntimePanel';p.className='panel workspace-panel';
  p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #34d399;border-radius:9px;background:#10352d;color:#d1fae5';
  p.innerHTML='<h3>Engine Phase 16.22 · Live Motion Graph Runtime</h3><p>Evaluate the motion graph and apply clip/blend/state results to the active Phase 16.8 rig through the Phase 16.9 animator.</p><label>Runtime graph JSON</label><textarea rows="7" style="width:100%" aria-label="Runtime graph JSON">{"nodes":[{"id":"walk","type":"clip","clipId":"Walk Cycle"},{"id":"out","type":"output"}],"edges":[{"from":"walk","to":"out"}]}</textarea><div style="display:flex;gap:7px;flex-wrap:wrap"><button type="button" data-action="attach">Attach Runtime</button><button type="button" data-action="tick">Evaluate 1s</button><button type="button" data-action="detach">Detach</button></div><output aria-live="polite">Create Demo Humanoid in Rig Workspace before attaching the live runtime.</output>';
  host.appendChild(p);const ta=p.querySelector('textarea'),out=p.querySelector('output');let runtime=null;
  p.querySelector('[data-action="attach"]').addEventListener('click',()=>{try{runtime=createRuntime({graph:JSON.parse(ta.value)});runtime.attach();const s=runtime.getStatus();out.textContent='RUNTIME ATTACHED · rig '+(s.adapterStatus?.rigAttached?'connected':'not connected')+' · renderer '+(s.adapterStatus?.rendererBound?'connected':'not connected')+' · adapters '+s.adapterMethods.join(', ');}catch(e){out.textContent='ATTACH ERROR · '+e.message;}});
  p.querySelector('[data-action="tick"]').addEventListener('click',()=>{try{if(!runtime)throw Error('attach-runtime-first');const result=runtime.tick(Number(p.querySelector('[data-time]')?.value||1));const s=runtime.getStatus();out.textContent='FRAME APPLIED · t='+result.time.toFixed(3)+'s · '+s.frameCount+' frames · '+(s.adapterStatus?.activeClip||'graph evaluated')+' · '+(s.adapterStatus?.lastStatus||'no adapter');}catch(e){out.textContent='RUNTIME ERROR · '+e.message;}});
  p.querySelector('[data-action="detach"]').addEventListener('click',()=>{out.textContent=runtime&&runtime.detach()?'RUNTIME DETACHED':'RUNTIME NOT ATTACHED';});
  return true;
 }
 if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
 return Object.freeze({VERSION:'16.22.1',createRuntime,resolveDefaultAdapters,mountPanel});
});