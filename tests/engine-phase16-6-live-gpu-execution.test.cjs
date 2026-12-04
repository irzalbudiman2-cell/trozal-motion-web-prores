const test=require('node:test');
const assert=require('node:assert/strict');
require('../canvas-3d-engine-phase16-skeletal-rig.js');
require('../canvas-3d-engine-phase16-1-gpu-skinning.js');
require('../canvas-3d-engine-phase12-renderer-gpu.js');
require('../canvas-3d-engine-phase16-5-renderer-bridge.js');
const api=require('../canvas-3d-engine-phase16-6-live-gpu-execution.js');
const rig=()=>globalThis.TROZAL_ENGINE_PHASE16.createRig([{id:'root',parentId:null,translation:[0,0,0]},{id:'tip',parentId:'root',translation:[1,0,0]}]);
const geometry=()=>({positions:[0,0,0,1,0,0],influences:[[{boneId:'root',weight:1}],[{boneId:'root',weight:.25},{boneId:'tip',weight:.75}]]});
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function factorySpy(behavior={}){const calls=[];return{calls,factory:()=>({draw(input,options){calls.push({input,options});if(behavior.throwDraw)throw Error('simulated GPU draw failure');return{vertexCount:input.positions.length/3,drawMode:options.mode??4};},dispose(){calls.push({disposed:true});}})};}
test('executes Phase 16 packet through Phase 12 draw contract',()=>{const spy=factorySpy(),live=api.createLiveRenderer({}, {rendererFactory:spy.factory}),out=live.drawFrame(rig(),geometry(),{}, {viewProjection:identity,color:[1,0,0,1]});assert.equal(out.gpuExecuted,true);assert.equal(out.phase,'16.6');assert.equal(spy.calls[0].input.weights.length,8);assert.deepEqual(spy.calls[0].options.viewProjection,identity);});
test('rebuilds skinning palette from per-frame pose overrides',()=>{const spy=factorySpy(),live=api.createLiveRenderer({}, {rendererFactory:spy.factory}),r=rig(),g=geometry();live.drawFrame(r,g,{});live.drawFrame(r,g,{tip:{translation:[2,0,0]}});assert.notDeepEqual(spy.calls[0].input.boneMatrices,spy.calls[1].input.boneMatrices);});
test('binding supports live pose updates and frame rendering',()=>{const spy=factorySpy(),live=api.createLiveRenderer({}, {rendererFactory:spy.factory}),binding=live.bind(rig(),geometry());binding.setPose({tip:{translation:[1.5,0,0]}});assert.equal(binding.render({viewProjection:identity}).gpuExecuted,true);assert.equal(binding.getPose().tip.translation[0],1.5);});
test('falls back to deterministic CPU deformation when GPU draw fails',()=>{const spy=factorySpy({throwDraw:true}),live=api.createLiveRenderer({}, {rendererFactory:spy.factory}),out=live.drawFrame(rig(),geometry());assert.equal(out.gpuExecuted,false);assert.equal(out.backend,'cpu-fallback');assert.equal(out.positions.length,6);assert.ok(out.positions.every(Number.isFinite));});
test('validates viewport matrices and disposes renderer resources',()=>{assert.throws(()=>api.validateViewProjection([1,2]),/16 finite/);const spy=factorySpy(),live=api.createLiveRenderer({}, {rendererFactory:spy.factory});assert.throws(()=>live.drawFrame(rig(),geometry(),{}, {viewProjection:[1,2]}),/16 finite/);live.dispose();assert.equal(live.disposed,true);assert.equal(spy.calls.at(-1).disposed,true);assert.throws(()=>live.drawFrame(rig(),geometry()),/disposed/);});
test('creates a WebGL2 viewport binding on the supplied canvas',()=>{const spy=factorySpy(),gl={},canvas={getContext(type){assert.equal(type,'webgl2');return gl;}},binding=api.createViewportBinding(canvas,rig(),geometry(),{rendererFactory:spy.factory});assert.equal(binding.gl,gl);assert.equal(binding.render({}, {viewProjection:identity}).gpuExecuted,true);binding.dispose();});
