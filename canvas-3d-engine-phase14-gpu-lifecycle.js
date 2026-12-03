/* Engine Phase 14 — GPU device/context lifecycle, safe recovery and CPU failover. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE14=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function createController(options={}){
 const canvas=options.canvas||null,createGPU=options.createGPU,runCPU=options.runCPU,onState=typeof options.onState==='function'?options.onState:()=>{};
 if(typeof createGPU!=='function')throw Error('createGPU callback is required');
 if(typeof runCPU!=='function')throw Error('runCPU callback is required');
 let renderer=null,device=null,disposed=false,generation=0;
 const state={status:'initializing',backend:'cpu',generation:0,reason:null};
 function publish(status,reason=null){state.status=status;state.backend=status==='gpu-ready'?'webgl2':'cpu';state.generation=generation;state.reason=reason;onState(Object.freeze({...state}));}
 function dropRenderer(){renderer=null;device=null;}
 function activate(){if(disposed)throw Error('Engine Phase 14 controller is disposed');const next=createGPU();if(!next||typeof next.draw!=='function')throw Error('GPU factory must return a renderer with draw(input, options)');renderer=next;generation++;publish('gpu-ready');return{backend:'webgl2',generation};}
 function fail(reason,status='cpu-fallback'){dropRenderer();publish(status,String(reason&&reason.message||reason||'GPU unavailable'));}
 function onLost(event){if(event&&typeof event.preventDefault==='function')event.preventDefault();fail('WebGL context lost; CPU fallback active','context-lost');}
 function onRestored(){if(disposed)return;try{activate();}catch(error){fail(error,'cpu-fallback');}}
 if(canvas&&typeof canvas.addEventListener==='function'){canvas.addEventListener('webglcontextlost',onLost,false);canvas.addEventListener('webglcontextrestored',onRestored,false);}
 try{activate();}catch(error){fail(error,'cpu-fallback');}
 function execute(input,drawOptions={}){if(disposed)throw Error('Engine Phase 14 controller is disposed');if(renderer){try{return{...renderer.draw(input,drawOptions),backend:'webgl2',gpuExecuted:true,generation,reason:null};}catch(error){fail(error,'cpu-fallback');return{...runCPU(input,drawOptions),backend:'cpu',gpuExecuted:false,generation,reason:String(error&&error.message||error)};}}return{...runCPU(input,drawOptions),backend:'cpu',gpuExecuted:false,generation,reason:state.reason};}
 function watchDevice(nextDevice){if(disposed)throw Error('Engine Phase 14 controller is disposed');if(!nextDevice||!nextDevice.lost||typeof nextDevice.lost.then!=='function')throw Error('A WebGPU device with a lost promise is required');device=nextDevice;const watched=device;watched.lost.then(info=>{if(disposed||device!==watched)return;fail(info&&info.message||'WebGPU device lost','device-lost');}).catch(error=>{if(!disposed&&device===watched)fail(error,'device-lost');});return true;}
 function retry(){try{return activate();}catch(error){fail(error,'cpu-fallback');return{backend:'cpu',generation,reason:state.reason};}}
 function getState(){return Object.freeze({...state});}
 function dispose(){if(disposed)return;disposed=true;if(canvas&&typeof canvas.removeEventListener==='function'){canvas.removeEventListener('webglcontextlost',onLost,false);canvas.removeEventListener('webglcontextrestored',onRestored,false);}if(renderer&&typeof renderer.dispose==='function'){try{renderer.dispose();}catch(_){}}dropRenderer();publish('disposed');}
 return Object.freeze({execute,watchDevice,retry,getState,dispose});
}
function createWebGL2Controller(canvas,phase12,runCPU,onState){if(!canvas||typeof canvas.getContext!=='function')throw Error('A canvas with getContext is required');if(!phase12||typeof phase12.createRenderer!=='function')throw Error('Engine Phase 12 renderer is required');return createController({canvas,runCPU,onState,createGPU(){const gl=canvas.getContext('webgl2');if(!gl)throw Error('WebGL2 context unavailable');return phase12.createRenderer(gl);}});}
return Object.freeze({version:1,createController,createWebGL2Controller});
});
