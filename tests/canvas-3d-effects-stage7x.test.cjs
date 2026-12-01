const a=require('node:assert/strict'),E=require('../canvas-3d-effects-stage7x.js');for(const t of E.types){const x=E.createEmitter({type:t,count:32,duration:1,fps:12,seed:'repeat'}),y=E.createEmitter({type:t,count:32,duration:1,fps:12,seed:'repeat'});a.deepEqual(x.particles,y.particles);a.equal(E.validate(x).valid,true);a.ok(E.sample(x,.5).every(p=>p.position.every(Number.isFinite)&&p.alpha>=0&&p.alpha<=1));a.equal(E.frames(x).length,13);}a.throws(()=>E.createEmitter({type:'bad'}));a.throws(()=>E.createEmitter({origin:[0,NaN,0]}));console.log('Stage 7X tests passed');
;(async()=>{
 const emitter=E.createEmitter({type:'fire',count:8,duration:2,seed:'phase4-cpu'});
 const runtime=await E.createRuntime(emitter,null);
 a.equal(runtime.backend,'cpu');
 a.equal(runtime.step(.1),true);
 a.deepEqual(await runtime.sample(),E.sample(emitter,.1));
 runtime.destroy();
 globalThis.TROZAL_ENGINE_PHASE3_4=require('../canvas-3d-engine-phase3-4.js');globalThis.GPUBufferUsage={STORAGE:1,COPY_DST:2,COPY_SRC:4,UNIFORM:8,MAP_READ:16};globalThis.GPUMapMode={READ:1};
 const fakeBuffer=()=>({destroy(){},async mapAsync(){},getMappedRange(){return new ArrayBuffer(8*48)},unmap(){}});
 const device={createShaderModule:({code})=>({code,async getCompilationInfo(){return{messages:[]};}}),async createComputePipelineAsync(){return{getBindGroupLayout(){return{};}};},createBuffer:fakeBuffer,createBindGroup(){return{};},queue:{writeBuffer(){},submit(){}},createCommandEncoder(){return{beginComputePass(){return{setPipeline(){},setBindGroup(){},dispatchWorkgroups(){},end(){}};},finish(){return{};},copyBufferToBuffer(){}};}};
 const gpuRuntime=await E.createRuntime(emitter,device);a.equal(gpuRuntime.backend,'webgpu');a.equal(gpuRuntime.step(1/60),true);a.deepEqual(await gpuRuntime.sample(),[]);gpuRuntime.destroy();
 console.log('Stage 7X CPU fallback and WebGPU runtime integration tests passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
