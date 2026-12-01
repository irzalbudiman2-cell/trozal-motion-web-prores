const a=require('node:assert/strict'),E=require('../canvas-3d-engine-phase3-4.js');
const rig=[{translation:[0,0,0]},{translation:[1,0,0]}],b=E.buildWeights([0,0,0,.5,0,0,1,0,0],rig);a.equal(E.validateWeights(b,2).valid,true);
const id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],shift=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,0,1];const sk=E.skinCPU([0,0,0],{vertexCount:1,jointIndices:[0,0,0,0],jointWeights:[1,0,0,0]},[id]);a.deepEqual(Array.from(sk),[0,0,0]);
a.deepEqual(Array.from(E.blendMorph([0,0,0],[[1,2,3]],[.5])),[.5,1,1.5]);
const graph={schema:'trozal-motion-graph-v1',tracks:[{semanticRole:'root',keys:[{time:0,translation:[0,0,0],rotation:[0,0,0]},{time:1,translation:[1,0,0],rotation:[0,1,0]}]}]};a.deepEqual(E.sampleMotionGraph(graph,.5)[0].translation,[.5,0,0]);a.equal(E.blendPoses(E.sampleMotionGraph(graph,0),E.sampleMotionGraph(graph,1),.5).length,1);a.equal(E.retargetPose(E.sampleMotionGraph(graph,1),['root','wing']).length,2);
a.deepEqual(E.simulateParticles({count:10,seed:'x'},.5),E.simulateParticles({count:10,seed:'x'},.5));a.ok(E.simulateParticles({count:10,seed:'x'},.5).every(p=>p.position.every(Number.isFinite)));a.equal(E.selectSimulationBackend(null),'cpu');
a.deepEqual(Array.from(E.packParticles([{position:[1,2,3],velocity:[4,5,6],age:.25,life:2}])),[1,2,3,1,4,5,6,0,.25,2,1,0]);
a.ok(E.shaders.particleWGSL.includes('@compute'));
a.ok(E.shaders.particleWGSL.includes('params.gravity'));
a.equal(typeof E.createParticleGPUBackend,'function');
a.throws(()=>E.packParticles([]),/particle count/);
console.log('Engine Phase 3-4 tests passed');

;(async()=>{
 globalThis.GPUBufferUsage={STORAGE:1,COPY_DST:2,COPY_SRC:4,UNIFORM:8,MAP_READ:16};
 globalThis.GPUMapMode={READ:1};
 let dispatched=0;
 const fakeBuffer=()=>({destroy(){},async mapAsync(){},getMappedRange(){return new ArrayBuffer(48)},unmap(){}});
 const device={
  createShaderModule:({code})=>({code,async getCompilationInfo(){return{messages:[]};}}),
  async createComputePipelineAsync(){return{getBindGroupLayout(){return{};}};},
  createBuffer:fakeBuffer,createBindGroup(){return{};},
  queue:{writeBuffer(){},submit(){}},
  createCommandEncoder(){return{beginComputePass(){return{setPipeline(){},setBindGroup(){},dispatchWorkgroups(n){dispatched=n;},end(){}};},finish(){return{};},copyBufferToBuffer(){}};}
 };
 const gpu=await E.createParticleGPUBackend(device,[{position:[0,1,0],velocity:[1,2,0],age:0,life:3}]);
 a.equal(gpu.backend,'webgpu');a.equal(gpu.count,1);a.equal(gpu.step(1/60),true);a.equal(dispatched,1);
 const read=await gpu.read();a.equal(read.length,1);a.equal(typeof read[0].active,'boolean');gpu.destroy();
 console.log('Engine Phase 4 WebGPU particle backend tests passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
