/* Engine Phase 16.22 — live motion graph runtime and renderer/rig adapter integration. */
(function(root,factory){
 const api=factory(typeof module!=='undefined'&&module.exports?require('./canvas-3d-engine-phase16-21-complex-motion-graph.js'):root.TROZAL_ENGINE_PHASE16_21);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_ENGINE_PHASE16_22=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(graphEngine){
 'use strict';
 function createRuntime(options={}){
  if(!graphEngine||typeof graphEngine.evaluateMotionGraph!=='function')throw Error('phase16-21-motion-graph-engine-required');
  const graph=options.graph||{nodes:[],edges:[]},adapters=options.adapters||{},baseContext=options.context||{};
  let attached=false,lastTime=0,lastResult=null,target=null;
  const call=(name,...args)=>typeof adapters[name]==='function'?adapters[name](...args):undefined;
  function tick(time,context={}){
   const t=Number(time);if(!Number.isFinite(t)||t<0)throw Error('invalid-runtime-time');
   const result=graphEngine.evaluateMotionGraph(graph,{...baseContext,...context,time:t});
   for(const node of graph.nodes||[]){
    const value=result.nodeValues[node.id];
    if(value===undefined)continue;
    if(node.type==='clip')call('applyClip',value,{node, time:t, result, target});
    else if(node.type==='blend')call('applyBlend',value,{node,time:t,result,target});
    else if(node.type==='state')call('applyState',value,{node,time:t,result,target});
    else if(node.type==='constraint')call('applyConstraint',value,{node,time:t,result,target});
    else if(node.type==='output')call('applyOutput',value,{node,time:t,result,target});
    else if(node.type==='event'&&value.fired)call('emitEvent',value,{node,time:t,result,target});
   }
   call('afterFrame',result,{time:t,target});
   lastTime=t;lastResult=result;return result;
  }
  function attach(nextTarget){target=nextTarget===undefined?null:nextTarget;attached=true;call('attach',target,{graph});return{attached,target};}
  function detach(){if(!attached)return false;call('detach',target,{time:lastTime,result:lastResult});attached=false;target=null;return true;}
  function seek(time,context={}){call('beforeSeek',{from:lastTime,to:Number(time),result:lastResult});return tick(time,context);}
  return Object.freeze({attach,detach,tick,seek,getState:()=>({attached,time:lastTime,result:lastResult}),getGraph:()=>JSON.parse(JSON.stringify(graph))});
 }
 function mountPanel(){
  if(typeof document==='undefined'||document.getElementById('trozalPhase1622RuntimePanel'))return false;
  const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;
  const p=document.createElement('section');p.id='trozalPhase1622RuntimePanel';p.className='panel workspace-panel';
  p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #34d399;border-radius:9px;background:#10352d;color:#d1fae5';
  p.innerHTML='<h3>Engine Phase 16.22 · Live Motion Graph Runtime</h3><p>Connect graph evaluation to renderer, rig, constraint and event adapters.</p><label>Runtime graph JSON</label><textarea rows="7" style="width:100%" aria-label="Runtime graph JSON">{"nodes":[{"id":"walk","type":"clip","clipId":"walk-cycle"},{"id":"out","type":"output"}],"edges":[{"from":"walk","to":"out"}]}</textarea><div style="display:flex;gap:7px;flex-wrap:wrap"><button type="button" data-action="attach">Attach Runtime</button><button type="button" data-action="tick">Evaluate 1s</button><button type="button" data-action="detach">Detach</button></div><output aria-live="polite"></output><small>Renderer-specific adapters are injected by the active Canvas 2D/WebGL/WebGPU backend.</small>';
  host.appendChild(p);const ta=p.querySelector('textarea'),out=p.querySelector('output');let runtime=null;
  p.querySelector('[data-action="attach"]').addEventListener('click',()=>{try{runtime=createRuntime({graph:JSON.parse(ta.value)});runtime.attach();out.textContent='Runtime attached. Renderer adapters: '+(Object.keys(adaptersSafe()).length?'available':'awaiting active renderer');}catch(e){out.textContent=e.message;}});
  p.querySelector('[data-action="tick"]').addEventListener('click',()=>{try{if(!runtime)throw Error('attach-runtime-first');out.textContent=JSON.stringify(runtime.tick(1));}catch(e){out.textContent=e.message;}});
  p.querySelector('[data-action="detach"]').addEventListener('click',()=>{out.textContent=runtime&&runtime.detach()?'Runtime detached':'Runtime not attached';});
  function adaptersSafe(){return{};}
  return true;
 }
 if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
 return Object.freeze({VERSION:'16.22.0',createRuntime,mountPanel});
});
