/* TROZAL MOTION · Canvas 3D Stage 7L deterministic physics + secondary motion */
(function(root){
 'use strict';
 const VERSION=1, clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0)), finite=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
 const vec=(x=0,y=0,z=0)=>({x:finite(x),y:finite(y),z:finite(z)});
 const copy=v=>({x:v.x,y:v.y,z:v.z});
 function qualityProfile(level,hardware={}){
  const tier=['low','balanced','high'].includes(level)?level:'balanced';
  const cores=Math.max(1,finite(hardware.cores,4)),memory=Math.max(2,finite(hardware.memoryGB,8));
  const adaptive=hardware.adaptive!==false;
  let profile=tier==='high'?{substeps:4,chainIterations:8,maxBodies:48}:tier==='low'?{substeps:1,chainIterations:3,maxBodies:12}:{substeps:2,chainIterations:5,maxBodies:24};
  if(adaptive&&(cores<=4||memory<=8)){profile={substeps:Math.min(profile.substeps,2),chainIterations:Math.min(profile.chainIterations,4),maxBodies:Math.min(profile.maxBodies,16)};}
  return Object.freeze({...profile,tier,adaptive});
 }
 function normalizeBody(input={},config={}){
  const mass=clamp(input.mass??config.mass??1,.05,10000);
  return {position:vec(input.position?.x,input.position?.y,input.position?.z),velocity:vec(input.velocity?.x,input.velocity?.y,input.velocity?.z),mass, radius:clamp(input.radius??config.radius??.1,.001,100),restitution:clamp(input.restitution??config.restitution??.25,0,1),friction:clamp(input.friction??config.friction??.08,0,1),sleeping:false};
 }
 function stepBody(body,dt,config={}){
  const h=clamp(dt,0,1/15),gravity=finite(config.gravity,-9.81),force=vec(config.force?.x,config.force?.y,config.force?.z),damping=clamp(config.damping??.08,0,1);
  const bounds=config.bounds||{},floor=finite(bounds.floorY,0),ceil=finite(bounds.ceilingY,Infinity);
  body.velocity.x+=(finite(config.gravityX,0)+force.x/body.mass)*h;
  body.velocity.y+=(gravity+force.y/body.mass)*h;
  body.velocity.z+=(finite(config.gravityZ,0)+force.z/body.mass)*h;
  const drag=Math.exp(-damping*h);body.velocity.x*=drag;body.velocity.y*=drag;body.velocity.z*=drag;
  body.position.x+=body.velocity.x*h;body.position.y+=body.velocity.y*h;body.position.z+=body.velocity.z*h;
  const minX=finite(bounds.minX,-Infinity),maxX=finite(bounds.maxX,Infinity),minZ=finite(bounds.minZ,-Infinity),maxZ=finite(bounds.maxZ,Infinity);
  for(const [axis,min,max] of [['x',minX,maxX],['z',minZ,maxZ]]){if(body.position[axis]<min){body.position[axis]=min;body.velocity[axis]=Math.abs(body.velocity[axis])*body.restitution;}if(body.position[axis]>max){body.position[axis]=max;body.velocity[axis]=-Math.abs(body.velocity[axis])*body.restitution;}}
  if(body.position.y-body.radius<floor){body.position.y=floor+body.radius;if(body.velocity.y<0)body.velocity.y=-body.velocity.y*body.restitution;body.velocity.x*=1-body.friction;body.velocity.z*=1-body.friction;if(Math.abs(body.velocity.y)<.08)body.velocity.y=0;}
  if(body.position.y+body.radius>ceil){body.position.y=ceil-body.radius;if(body.velocity.y>0)body.velocity.y=-body.velocity.y*body.restitution;}
  body.sleeping=Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z)<.008&&Math.abs(body.position.y-floor-body.radius)<.01;
  return body;
 }
 function simulateBody(input={},options={}){
  const duration=clamp(options.duration??3,.1,30),fps=clamp(options.fps??24,4,60),profile=qualityProfile(options.quality,options.hardware),steps=Math.min(1800,Math.ceil(duration*fps)),dt=1/fps,body=normalizeBody(input,options);
  const frames=[{time:0,position:copy(body.position),velocity:copy(body.velocity)}];
  for(let i=1;i<=steps;i++){for(let s=0;s<profile.substeps;s++)stepBody(body,dt/profile.substeps,options);frames.push({time:i*dt,position:copy(body.position),velocity:copy(body.velocity)});}
  return {version:VERSION,kind:'rigid-body',duration,fps,profile,frames,metadata:{mass:body.mass,gravity:finite(options.gravity,-9.81),samples:frames.length}};
 }
 function createChain(options={}){
  const count=Math.round(clamp(options.count??8,2,64)),length=clamp(options.length??1,.01,100),origin=vec(options.origin?.x,options.origin?.y,options.origin?.z),points=[];
  for(let i=0;i<count;i++){const p={x:origin.x,y:origin.y-i*length/(count-1),z:origin.z};points.push({position:copy(p),previous:copy(p),pinned:i===0});}
  return {version:VERSION,count,segmentLength:length/(count-1),points,origin:copy(origin)};
 }
 function stepChain(chain,dt,options={}){
  const profile=qualityProfile(options.quality,options.hardware),h=clamp(dt,0,1/15),gravity=finite(options.gravity,-9.81),damping=clamp(options.damping??.12,0,1),wind=vec(options.wind?.x,options.wind?.y,options.wind?.z),floor=finite(options.floorY,0);
  for(let i=1;i<chain.points.length;i++){const p=chain.points[i],old=copy(p.position),vx=(p.position.x-p.previous.x)*(1-damping),vy=(p.position.y-p.previous.y)*(1-damping),vz=(p.position.z-p.previous.z)*(1-damping);p.position.x+=vx+wind.x*h*h;p.position.y+=vy+(gravity+wind.y)*h*h;p.position.z+=vz+wind.z*h*h;p.previous=old;}
  for(let iteration=0;iteration<profile.chainIterations;iteration++){
   chain.points[0].position=copy(chain.origin);
   for(let i=0;i<chain.points.length-1;i++){const a=chain.points[i].position,b=chain.points[i+1].position,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1,error=(d-chain.segmentLength)/d;if(i===0){b.x-=dx*error;b.y-=dy*error;b.z-=dz*error;}else{a.x+=dx*error*.5;a.y+=dy*error*.5;a.z+=dz*error*.5;b.x-=dx*error*.5;b.y-=dy*error*.5;b.z-=dz*error*.5;}}
   for(let i=1;i<chain.points.length;i++)if(chain.points[i].position.y<floor)chain.points[i].position.y=floor;
  }
  return chain;
 }
 function simulateChain(options={}){
  const duration=clamp(options.duration??3,.1,30),fps=clamp(options.fps??24,4,60),chain=createChain(options),frames=[{time:0,points:chain.points.map(p=>copy(p.position))}],dt=1/fps,profile=qualityProfile(options.quality,options.hardware);
  for(let i=1;i<=Math.ceil(duration*fps);i++){for(let s=0;s<profile.substeps;s++)stepChain(chain,dt/profile.substeps,options);frames.push({time:i*dt,points:chain.points.map(p=>copy(p.position))});}
  return {version:VERSION,kind:'flexible-chain',duration,fps,profile,frames,metadata:{segments:chain.count-1,segmentLength:chain.segmentLength}};
 }
 function applyBodyToObject(object,simulation,options={}){
  if(!object||!Array.isArray(simulation?.frames))throw new TypeError('A target object and physics frames are required.');
  const start=clamp(options.startTime??0,0,3600),scale=clamp(options.scale??1,0,100),replace=!!options.replace;
  const base={x:finite(object.x),y:finite(object.y),z:finite(object.z)},keys=replace?[]:(Array.isArray(object.keyframes)?object.keyframes.slice():[]);
  const generated=simulation.frames.map(frame=>({time:Number((start+frame.time).toFixed(5)),values:{x:base.x+(frame.position.x-base.x)*scale,y:base.y+(frame.position.y-base.y)*scale,z:base.z+(frame.position.z-base.z)*scale}}));
  const byTime=new Map(keys.map(k=>[Number(k.time),k]));for(const key of generated)byTime.set(key.time,key);
  object.keyframes=Array.from(byTime.values()).sort((a,b)=>a.time-b.time);
  object.motionPhysics={version:VERSION,kind:simulation.kind||'rigid-body',mass:simulation.metadata?.mass??null,gravity:simulation.metadata?.gravity??null,profile:simulation.profile?.tier||'balanced',startTime:start,duration:simulation.duration};
  return {added:generated.length,total:object.keyframes.length,range:{start:generated[0]?.time??start,end:generated.at(-1)?.time??start}};
 }
 const api={version:VERSION,qualityProfile,normalizeBody,stepBody,simulateBody,createChain,stepChain,simulateChain,applyBodyToObject};
 root.TROZAL_CANVAS3D_PHYSICS=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);

(() => {
 'use strict';
 if(typeof window==='undefined'||window.__TROZAL_CANVAS3D_PHYSICS_UI__)return;
 window.__TROZAL_CANVAS3D_PHYSICS_UI__=true;
 const $=id=>document.getElementById(id);
 function mount(){
  const host=$('trozal3DLeft');if(!host||$('trozal3DPhysicsPanel')||!window.TROZAL_CANVAS3D_PHYSICS)return;
  const panel=document.createElement('section');panel.id='trozal3DPhysicsPanel';
  panel.innerHTML='<h4>PHYSICS & SECONDARY MOTION · 7L</h4><p>Simulasi rigid-body deterministik, batas lantai/dinding, dan rantai fleksibel untuk ekor/sayap/appendage. Hasil diterapkan sebagai keyframe Scene v2.</p><div class="t7l-grid"><label>Mass <input id="t7lMass" type="number" min=".05" max="10000" step=".1" value="1"></label><label>Gravity <input id="t7lGravity" type="number" min="-50" max="50" step=".1" value="-9.81"></label><label>Duration (s) <input id="t7lDuration" type="number" min=".1" max="15" step=".1" value="3"></label><label>Damping <input id="t7lDamping" type="range" min="0" max="1" step=".01" value=".12"></label><label>Initial Y velocity <input id="t7lVelocity" type="number" min="-30" max="30" step=".1" value="2"></label><label>Quality <select id="t7lQuality"><option value="low">Low</option><option value="balanced" selected>Balanced</option><option value="high">High</option></select></label></div><label class="t7l-check"><input id="t7lChain" type="checkbox" checked> Generate flexible secondary chain (8 segments)</label><button type="button" id="t7lSimulate" class="primary">Simulate & Apply to Selected Object</button><div id="t7lStatus" role="status">Physics preview is deterministic and local. It creates editable keyframes; it does not alter the renderer or claim full soft-body simulation.</div>';
  const style=document.createElement('style');style.id='trozal3DPhysicsStyles';style.textContent='#trozal3DPhysicsPanel{margin:10px 0;padding:10px;border:1px solid #b17b42;border-radius:9px;background:linear-gradient(145deg,#392512,#241c19);color:#fff0dc}#trozal3DPhysicsPanel h4{margin:0 0 7px;color:#ffd08b;font-size:10px;letter-spacing:.07em}#trozal3DPhysicsPanel p,#t7lStatus{font-size:9px;line-height:1.5;color:#e0c5a4}#trozal3DPhysicsPanel label{display:block;font-size:10px;color:#ffe0b8;margin:7px 0}#trozal3DPhysicsPanel input,#trozal3DPhysicsPanel select{width:100%;box-sizing:border-box;margin-top:3px}#trozal3DPhysicsPanel input[type=checkbox]{width:auto}#trozal3DPhysicsPanel .t7l-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}#trozal3DPhysicsPanel button{width:100%;margin:8px 0;padding:8px;border:1px solid #d59b56;border-radius:6px;background:#805022;color:#fff;font-weight:800;cursor:pointer}';
  document.head.appendChild(style);host.insertBefore(panel,host.firstChild);
  $('t7lSimulate').addEventListener('click',()=>{
   const status=$('t7lStatus');try{
    const studio=window.TROZAL_CANVAS_3D;if(!studio)throw new Error('Canvas 3D Studio is not ready.');
    const project=studio.getProject(),object=project.objects.find(o=>o.id===project.selected);if(!object)throw new Error('Select a target object first.');
    const mass=Math.max(.05,Number($('t7lMass').value)||1),duration=Math.max(.1,Math.min(15,Number($('t7lDuration').value)||3)),gravity=Number($('t7lGravity').value),damping=Number($('t7lDamping').value),velocity=Number($('t7lVelocity').value)||0,quality=$('t7lQuality').value;
    const sim=window.TROZAL_CANVAS3D_PHYSICS.simulateBody({position:{x:Number(object.x)||0,y:Number(object.y)||0,z:Number(object.z)||0},velocity:{x:0,y:velocity,z:0},mass,radius:.12,restitution:.32},{duration,fps:24,gravity,damping,quality,bounds:{floorY:0,minX:-25,maxX:25,minZ:-25,maxZ:25}});
    const result=window.TROZAL_CANVAS3D_PHYSICS.applyBodyToObject(object,sim,{startTime:0,scale:1,replace:false});
    let chainNote='';if($('t7lChain').checked){const chain=window.TROZAL_CANVAS3D_PHYSICS.simulateChain({duration,fps:12,count:8,length:1,origin:{x:Number(object.x)||0,y:(Number(object.y)||0)+.6,z:Number(object.z)||0},gravity,damping,quality});object.motionPhysics.secondaryChain={segments:chain.metadata.segments,samples:chain.frames.length,profile:chain.profile.tier};chainNote=' Flexible chain: '+chain.metadata.segments+' segments simulated and stored as motion metadata (not skeletal bone deformation).';}
    studio.applyProject(project);status.textContent='Applied '+result.added+' physics keys to '+(object.name||object.id)+' · '+result.total+' total · '+sim.profile.tier+' quality · '+sim.frames.length+' samples.'+chainNote;
   }catch(error){status.textContent='Physics failed · '+(error?.message||String(error));}
  });
 }
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});mount();
})();
