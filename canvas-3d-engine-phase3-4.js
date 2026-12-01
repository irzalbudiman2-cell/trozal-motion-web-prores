/* TROZAL Engine Phase 3-4 runtime foundation (7V2/7W2/7X2).
 * Renderer-neutral deterministic algorithms; CPU reference is authoritative.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE3_4=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_VERTICES=1000000,MAX_JOINTS=512,MAX_PARTICLES=10000,finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vec3=v=>Array.isArray(v)&&v.length===3&&v.every(finite)?v:[0,0,0];
function buildWeights(positions,joints,limit=4){
 if(!Array.isArray(positions)&&!ArrayBuffer.isView(positions))throw Error('positions required');
 if(!Array.isArray(joints)||!joints.length||joints.length>MAX_JOINTS)throw Error('invalid joint list');
 if(positions.length%3||positions.length/3>MAX_VERTICES)throw Error('vertex budget or position layout invalid');
 const count=positions.length/3,indices=new Uint16Array(count*4),weights=new Float32Array(count*4),k=Math.max(1,Math.min(4,Math.floor(limit)||4));
 const centers=joints.map(j=>vec3(j.bindPosition||j.translation));
 for(let v=0;v<count;v++){const p=[positions[v*3],positions[v*3+1],positions[v*3+2]];if(p.some(x=>!finite(x)))throw Error('non-finite vertex');
  const ranked=centers.map((c,i)=>({i,d:(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2})).sort((a,b)=>a.d-b.d).slice(0,k);
  let sum=0;const raw=ranked.map(x=>1/Math.max(1e-8,x.d));sum=raw.reduce((a,b)=>a+b,0);
  ranked.forEach((x,n)=>{indices[v*4+n]=x.i;weights[v*4+n]=raw[n]/sum;});
 }
 return{jointIndices:indices,jointWeights:weights,vertexCount:count,influencesPerVertex:4};
}
function validateWeights(binding,jointCount){
 const e=[],n=binding?.vertexCount;if(!Number.isInteger(n)||n<0||n>MAX_VERTICES)e.push('invalid vertexCount');
 if(binding?.jointIndices?.length!==n*4||binding?.jointWeights?.length!==n*4)e.push('influence array size mismatch');
 if(!e.length)for(let v=0;v<n;v++){let sum=0;for(let k=0;k<4;k++){const i=binding.jointIndices[v*4+k],w=binding.jointWeights[v*4+k];if(!Number.isInteger(i)||i<0||i>=jointCount)e.push('joint index out of range');if(!finite(w)||w<0)e.push('invalid weight');sum+=w;}if(Math.abs(sum-1)>1e-4)e.push('weights are not normalized');}
 return{valid:!e.length,errors:e};
}
function skinCPU(positions,binding,matrices){
 const n=positions.length/3;if(!Number.isInteger(n)||n>MAX_VERTICES||!validateWeights(binding,matrices.length).valid)throw Error('invalid skin input');
 const out=new Float32Array(positions.length),ix=binding.jointIndices,w=binding.jointWeights;
 for(let v=0;v<n;v++){const x=positions[v*3],y=positions[v*3+1],z=positions[v*3+2];let ox=0,oy=0,oz=0;
  for(let k=0;k<4;k++){const p=v*4+k,wt=w[p],m=matrices[ix[p]];if(!m||m.length!==16)throw Error('invalid joint matrix');ox+=(m[0]*x+m[4]*y+m[8]*z+m[12])*wt;oy+=(m[1]*x+m[5]*y+m[9]*z+m[13])*wt;oz+=(m[2]*x+m[6]*y+m[10]*z+m[14])*wt;}
  out.set([ox,oy,oz],v*3);
 }return out;
}
function blendMorph(base,targets,weights){
 if(!Array.isArray(targets)||!Array.isArray(weights)||targets.length!==weights.length)throw Error('morph target/weight mismatch');
 const out=Float32Array.from(base);for(let t=0;t<targets.length;t++){const d=targets[t];if(d.length!==out.length||!finite(weights[t]))throw Error('invalid morph target');const w=clamp(weights[t],0,1);for(let i=0;i<out.length;i++)out[i]+=d[i]*w;}return out;
}
function sampleTrack(keys,time){
 if(!Array.isArray(keys)||!keys.length)throw Error('motion track has no keys');const t=clamp(Number(time)||0,keys[0].time,keys[keys.length-1].time);let i=1;while(i<keys.length&&keys[i].time<t)i++;const a=keys[Math.max(0,i-1)],b=keys[Math.min(keys.length-1,i)],u=a===b?0:(t-a.time)/(b.time-a.time);
 const mix=(x,y)=>x.map((v,k)=>v+(y[k]-v)*u);return{translation:mix(a.translation||[0,0,0],b.translation||[0,0,0]),rotation:mix(a.rotation||[0,0,0],b.rotation||[0,0,0])};
}
function sampleMotionGraph(graph,time){
 if(graph?.schema!=='trozal-motion-graph-v1'||!Array.isArray(graph.tracks)||graph.tracks.length>MAX_JOINTS)throw Error('invalid motion graph');
 return graph.tracks.map(t=>({semanticRole:String(t.semanticRole||t.jointId||''),...sampleTrack(t.keys,time)}));
}
function blendPoses(a,b,weight){if(a.length!==b.length)throw Error('pose shape mismatch');const w=clamp(weight,0,1);return a.map((x,i)=>{if(x.semanticRole!==b[i].semanticRole)throw Error('pose role mismatch');return{semanticRole:x.semanticRole,translation:x.translation.map((v,k)=>v+(b[i].translation[k]-v)*w),rotation:x.rotation.map((v,k)=>v+(b[i].rotation[k]-v)*w)};});}
function retargetPose(pose,targetRoles){const map=new Map(pose.map(p=>[p.semanticRole,p]));return targetRoles.map(role=>{const p=map.get(role);return p?{semanticRole:role,translation:p.translation.slice(),rotation:p.rotation.slice()}:{semanticRole:role,translation:[0,0,0],rotation:[0,0,0]};});}
function rng(seed){let x=2166136261;for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619);return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function simulateParticles(options={},time=0){
 const count=Math.floor(clamp(options.count??128,1,MAX_PARTICLES)),duration=clamp(options.duration??3,.05,60),gravity=clamp(options.gravity??-9.81,-50,50),seed=rng(options.seed??'trozal-phase4'),origin=vec3(options.origin),spread=clamp(options.spread??1,0,100),speed=clamp(options.speed??2,0,100),ground=finite(options.ground)?options.ground:0,t=clamp(time,0,duration),out=[];
 for(let i=0;i<count;i++){const delay=seed()*.25,life=.25+seed()*Math.max(.25,duration*.65),age=t-delay;if(age<0||age>life)continue;const theta=seed()*Math.PI*2,rad=seed()*spread,vx=Math.cos(theta)*rad, vz=Math.sin(theta)*rad,vy=seed()*speed;
  let x=origin[0]+vx*age,y=origin[1]+vy*age+.5*gravity*age*age,z=origin[2]+vz*age;const hit=y<ground;if(hit)y=ground;
  out.push({id:i,position:[x,y,z],age,life,alpha:clamp(1-age/life,0,1),collision:hit});
 }return out;
}
function selectSimulationBackend(gpuDevice){return gpuDevice&&typeof gpuDevice.createComputePipeline==='function'?'webgpu':'cpu';}
const particleWGSL=`
struct Particle { position: vec4<f32>, velocity: vec4<f32>, ageLife: vec4<f32> };
struct Params { dt: f32, gravity: f32, ground: f32, count: u32 };
@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
 let i = id.x;
 if (i >= params.count || i >= arrayLength(&particles)) { return; }
 var p = particles[i];
 if (p.ageLife.z < 0.5) { return; }
 let oldAge = p.ageLife.x;
 let nextAge = oldAge + params.dt;
 let activeDt = max(0.0, min(nextAge, p.ageLife.y)) - max(0.0, min(oldAge, p.ageLife.y));
 p.ageLife.x = nextAge;
 if (activeDt > 0.0) {
   p.velocity.y = p.velocity.y + params.gravity * activeDt;
   p.position = vec4<f32>(p.position.xyz + p.velocity.xyz * activeDt, p.position.w);
   if (p.position.y < params.ground) {
     p.position.y = params.ground;
     p.velocity.y = 0.0;
     p.ageLife.w = 1.0;
   }
 }
 if (nextAge >= p.ageLife.y) { p.ageLife.z = 0.0; }
 particles[i] = p;
}`;
function packParticles(particles){
 if(!Array.isArray(particles)||!particles.length||particles.length>MAX_PARTICLES)throw Error('particle count must be between 1 and '+MAX_PARTICLES);
 const data=new Float32Array(particles.length*12);
 particles.forEach((p,i)=>{
  const pos=vec3(p.position),vel=vec3(p.velocity),o=i*12;
  const age=Number(p.age)||0,life=Number(p.life);
  if(!finite(age)||!finite(life)||life<=0)throw Error('invalid particle age/life');
  data.set([pos[0],pos[1],pos[2],1,vel[0],vel[1],vel[2],0,age,life,p.active===false?0:1,p.collision?1:0],o);
 });
 return data;
}
async function createParticleGPUBackend(device,particles){
 if(!device||typeof device.createShaderModule!=='function'||typeof device.createBuffer!=='function')throw Error('WebGPU device is required');
 const packed=packParticles(particles),count=particles.length,usage=globalThis.GPUBufferUsage,mapUsage=globalThis.GPUMapMode;
 if(!usage||!mapUsage)throw Error('WebGPU buffer constants are unavailable');
 const module=device.createShaderModule({code:particleWGSL});
 if(module.getCompilationInfo){const info=await module.getCompilationInfo(),errors=info.messages.filter(m=>m.type==='error');if(errors.length)throw Error('Particle WGSL compilation failed: '+errors.map(m=>m.message).join(' | '));}
 const pipeline=await (device.createComputePipelineAsync?device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}}):Promise.resolve(device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'main'}})));
 const particleBuffer=device.createBuffer({size:packed.byteLength,usage:usage.STORAGE|usage.COPY_DST|usage.COPY_SRC});
 const paramsBuffer=device.createBuffer({size:16,usage:usage.UNIFORM|usage.COPY_DST});
 const readBuffer=device.createBuffer({size:packed.byteLength,usage:usage.MAP_READ|usage.COPY_DST});
 device.queue.writeBuffer(particleBuffer,0,packed);
 const bindGroup=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:particleBuffer}},{binding:1,resource:{buffer:paramsBuffer}}]});
 let destroyed=false;
 function step(dt,options={}){
  if(destroyed)throw Error('particle backend is destroyed');
  const values=new ArrayBuffer(16),view=new DataView(values);
  view.setFloat32(0,clamp(Number(dt)||0,0,.1),true);
  view.setFloat32(4,clamp(options.gravity??-9.81,-50,50),true);
  view.setFloat32(8,finite(options.ground)?options.ground:0,true);
  view.setUint32(12,count,true);
  device.queue.writeBuffer(paramsBuffer,0,values);
  const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass();
  pass.setPipeline(pipeline);pass.setBindGroup(0,bindGroup);pass.dispatchWorkgroups(Math.ceil(count/64));pass.end();
  device.queue.submit([encoder.finish()]);
  return true;
 }
 async function read(){
  if(destroyed)throw Error('particle backend is destroyed');
  const encoder=device.createCommandEncoder();encoder.copyBufferToBuffer(particleBuffer,0,readBuffer,0,packed.byteLength);device.queue.submit([encoder.finish()]);
  await readBuffer.mapAsync(mapUsage.READ);const result=new Float32Array(readBuffer.getMappedRange()).slice();readBuffer.unmap();
  return Array.from({length:count},(_,i)=>{const o=i*12;return{id:i,position:[result[o],result[o+1],result[o+2]],velocity:[result[o+4],result[o+5],result[o+6]],age:result[o+8],life:result[o+9],active:result[o+10]>=.5,collision:result[o+11]>=.5};});
 }
 function destroy(){if(destroyed)return;destroyed=true;particleBuffer.destroy();paramsBuffer.destroy();readBuffer.destroy();}
 return Object.freeze({backend:'webgpu',count,step,read,destroy});
}
const shaders={skinningWGSL:'struct Joint { matrix: mat4x4<f32> }; @group(0) @binding(0) var<storage,read> joints: array<Joint>; @group(0) @binding(1) var<storage,read_write> output: array<vec4<f32>>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3<u32>) { let i=id.x; if(i>=arrayLength(&output)){return;} }',particleWGSL};
return Object.freeze({version:1,limits:{maxVertices:MAX_VERTICES,maxJoints:MAX_JOINTS,maxParticles:MAX_PARTICLES},buildWeights,validateWeights,skinCPU,blendMorph,sampleTrack,sampleMotionGraph,blendPoses,retargetPose,simulateParticles,selectSimulationBackend,packParticles,createParticleGPUBackend,shaders});
});
