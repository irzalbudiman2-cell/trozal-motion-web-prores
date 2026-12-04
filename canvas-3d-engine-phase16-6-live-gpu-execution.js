/* Engine Phase 16.6 — execute Phase 16 skeletal packets through the real Phase 12 WebGL2 draw API. */
(function(root,factory){
 const api=factory(root.TROZAL_ENGINE_PHASE16_5,root.TROZAL_ENGINE_PHASE12);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_ENGINE_PHASE16_6=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(bridge,phase12){
 'use strict';
 if(!bridge||!phase12||typeof phase12.createRenderer!=='function')throw Error('Engine Phase 16.5 and Phase 12 createRenderer are required');
 function validateViewProjection(value){
  if(value==null)return;
  if(!Array.isArray(value)&&!ArrayBuffer.isView(value))throw Error('viewProjection must be a 4x4 matrix');
  if(value.length!==16||Array.from(value).some(v=>!Number.isFinite(Number(v))))throw Error('viewProjection must contain 16 finite values');
 }
 function createLiveRenderer(gl,options={}){
  const factory=options.rendererFactory||phase12.createRenderer;
  if(typeof factory!=='function')throw Error('Phase 12 renderer factory is unavailable');
  const renderer=factory(gl);
  if(!renderer||typeof renderer.draw!=='function')throw Error('Phase 12 renderer must expose draw()');
  let disposed=false;
  function drawFrame(rig,geometry,poseOverrides={},drawOptions={}){
   if(disposed)throw Error('Live skeletal renderer is disposed');
   validateViewProjection(drawOptions.viewProjection);
   const packet=bridge.createRenderPacket(rig,geometry,poseOverrides);
   try{
    const result=renderer.draw({positions:packet.positions,joints:packet.joints,weights:packet.weights,boneMatrices:packet.boneMatrices},drawOptions);
    return{...result,backend:'webgl2',gpuExecuted:true,phase:'16.6',packet};
   }catch(error){
    return{backend:'cpu-fallback',gpuExecuted:false,phase:'16.6',positions:bridge.deformCPU(packet),packet,reason:error&&error.message?error.message:String(error)};
   }
  }
  function bind(rig,geometry,initialPose={}){
   let pose={...initialPose};
   return{
    setPose(next){if(!next||typeof next!=='object'||Array.isArray(next))throw Error('Pose overrides must be an object');pose={...next};return this;},
    getPose(){return{...pose};},
    render(drawOptions={}){return drawFrame(rig,geometry,pose,drawOptions);},
    dispose(){dispose();}
   };
  }
  function dispose(){if(disposed)return;disposed=true;if(typeof renderer.dispose==='function')renderer.dispose();}
  return Object.freeze({drawFrame,bind,dispose,get disposed(){return disposed;}});
 }
 function createViewportBinding(canvas,rig,geometry,options={}){
  if(!canvas||typeof canvas.getContext!=='function')throw Error('A viewport canvas is required');
  const gl=canvas.getContext('webgl2',options.contextAttributes||{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL2 viewport context is unavailable');
  const live=createLiveRenderer(gl,options);
  return Object.freeze({gl,render:(pose={},drawOptions={})=>live.drawFrame(rig,geometry,pose,drawOptions),dispose:()=>live.dispose()});
 }
 return Object.freeze({version:'16.6.0',createLiveRenderer,createViewportBinding,validateViewProjection});
});
