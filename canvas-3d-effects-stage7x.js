/* Engine Stage 7X: deterministic renderer-neutral cinematic particle simulation. */
(function(g,f){const a=f();if(typeof module!=='undefined'&&module.exports)module.exports=a;if(g)g.TROZAL_CANVAS3D_STAGE7X=a;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';const cfg={fire:{c:['#ffef9a','#ff9a36','#e83d1b'],life:[.35,1.1],speed:[.35,1.6],g:.55,spread:.22,growth:.8},smoke:{c:['#6e7784','#a5aab1','#d3d5d8'],life:[1.4,4],speed:[.15,.75],g:-.12,spread:.5,growth:1.1},water:{c:['#b8f5ff','#55c9f0','#2187d1'],life:[.5,1.8],speed:[1,4],g:1.8,spread:.38,growth:-.18},explosion:{c:['#fff0ad','#ff8b2c','#a92a19'],life:[.25,1.4],speed:[1.5,5],g:1.2,spread:1,growth:-.25},dust:{c:['#b6a18a','#8d7964','#d0c2ae'],life:[.7,2.5],speed:[.2,1.5],g:.35,spread:.8,growth:.35},magic:{c:['#b9a5ff','#6be8ff','#ffb8ed'],life:[.8,2.4],speed:[.3,1.8],g:-.08,spread:.6,growth:.2}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));function rand(seed){let s=2166136261;for(const c of String(seed))s=Math.imul(s^c.charCodeAt(0),16777619);return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function createEmitter(o={}){const type=String(o.type||'fire'),c=cfg[type];if(!c)throw Error('Unsupported effect type');const count=Math.round(clamp(o.count??96,1,1000)),duration=clamp(o.duration??2,.1,20),fps=Math.round(clamp(o.fps??24,6,60)),origin=Array.isArray(o.origin)?o.origin.map(Number):[0,0,0];if(origin.length!==3||origin.some(v=>!Number.isFinite(v)))throw Error('Invalid emitter origin');const r=rand(o.seed??'trozal-7x'),particles=Array.from({length:count},(_,i)=>{const th=r()*Math.PI*2,u=r()*2-1,rad=Math.sqrt(1-u*u),speed=c.speed[0]+r()*(c.speed[1]-c.speed[0]),life=c.life[0]+r()*(c.life[1]-c.life[0]);return{id:type+'-'+i,delay:type==='explosion'?0:r()*Math.min(.5,duration*.25),life,velocity:[Math.cos(th)*rad*speed+(r()-.5)*c.spread,Math.abs(u)*.75*speed+.2,Math.sin(th)*rad*speed+(r()-.5)*c.spread],size:.035+r()*.11,color:c.c[Math.floor(r()*c.c.length)]};});return{schema:'trozal-effects-7x-v1',id:String(o.id||'effect-'+type),type,origin,duration,fps,particles,forces:{gravity:c.g,growth:c.growth},metadata:{stage:'7X',deterministic:true,rendererNeutral:true,simulation:'analytic-particles'}};}
function sample(e,time){if(e?.schema!=='trozal-effects-7x-v1')throw Error('Invalid effects emitter');const t=clamp(time,0,e.duration),g=e.forces.gravity;return e.particles.filter(p=>t>=p.delay&&t<=p.delay+p.life).map(p=>{const age=t-p.delay,u=clamp(age/p.life,0,1);return{id:p.id,position:e.origin.map((v,k)=>v+p.velocity[k]*age+(k===1?.5*g*age*age:0)),size:Math.max(.001,p.size*(1+e.forces.growth*u)),color:p.color,alpha:(1-u)**2,age,life:p.life};});}
function frames(e,fps=e.fps){const rate=Math.round(clamp(fps,1,60));return Array.from({length:Math.ceil(e.duration*rate)+1},(_,i)=>({time:i/rate,instances:sample(e,i/rate)}));}

async function createRuntime(e,device){
 const report=validate(e);if(!report.valid)throw Error('Invalid Stage 7X emitter: '+report.errors.join('; '));
 const engine=typeof globalThis!=='undefined'&&globalThis.TROZAL_ENGINE_PHASE3_4;
 let gpu=null,elapsed=0,fallbackReason='';
 if(device&&engine&&typeof engine.createParticleGPUBackend==='function'){
  try{gpu=await engine.createParticleGPUBackend(device,e.particles.map(p=>({position:e.origin,velocity:p.velocity,age:-p.delay,life:p.life})));}
  catch(error){fallbackReason=error?.message||String(error);gpu=null;}
 }else if(device)fallbackReason='Engine Phase 4 GPU particle backend is not loaded.';
 return Object.freeze({
  get backend(){return gpu?'webgpu':'cpu';},
  get fallbackReason(){return fallbackReason;},
  step(dt){
   const delta=clamp(dt,0,.1);elapsed=Math.min(e.duration,elapsed+delta);
   if(gpu){try{gpu.step(delta,{gravity:e.forces.gravity,ground:-1e9});return true;}catch(error){fallbackReason=error?.message||String(error);try{gpu.destroy();}catch(_){}gpu=null;}}
   return true;
  },
  async sample(){
   if(!gpu)return sample(e,elapsed);
   const state=await gpu.read();
   return state.filter(p=>p.active&&p.age>=0&&p.age<=p.life).map((p,i)=>{const source=e.particles[p.id]||e.particles[i],u=clamp(p.age/p.life,0,1);return{id:source.id,position:p.position,size:Math.max(.001,source.size*(1+e.forces.growth*u)),color:source.color,alpha:(1-u)**2,age:p.age,life:p.life};});
  },
  frames(fps=e.fps){return frames(e,fps);},
  destroy(){if(gpu){gpu.destroy();gpu=null;}}
 });
}
function validate(e){const errors=[];if(e?.schema!=='trozal-effects-7x-v1')errors.push('Invalid schema');if(!Array.isArray(e?.particles)||e.particles.length<1||e.particles.length>1000)errors.push('Particle budget exceeded');(e?.particles||[]).forEach(p=>{if(!p.id||p.velocity.length!==3||p.velocity.some(v=>!Number.isFinite(v))||!Number.isFinite(p.life)||p.life<=0)errors.push('Invalid particle');});return{valid:!errors.length,errors,particleCount:e?.particles?.length||0};}
return Object.freeze({version:1,types:Object.keys(cfg),createEmitter,sample,frames,validate,createRuntime,limits:{maxParticles:1000,maxDuration:20,maxFPS:60}});});