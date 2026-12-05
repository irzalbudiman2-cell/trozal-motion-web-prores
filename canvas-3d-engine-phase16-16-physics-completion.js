/* Engine Phase 16.16 completion — collisions, ragdoll constraints and secondary chains. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_16_COMPLETION=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw Error(n+' must be finite');return x;};
const vec=(v,n)=>{if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(Number(x))))throw Error(n+' must be a finite 3-vector');return v.map(Number);};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),length=a=>Math.hypot(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function createSimulation(options={}){
 const gravity=vec(options.gravity||[0,-9.81,0],'gravity'),groundY=finite(options.groundY??0,'groundY');
 let bodies=[],constraints=[],colliders=[],chains=[];
 function setState(input={}){
  const ids=new Set();
  bodies=(input.bodies||[]).map((b,i)=>{const id=String(b.id??'body-'+i);if(ids.has(id))throw Error('duplicate-body:'+id);ids.add(id);return{id,position:vec(b.position||[0,1,0],'position'),velocity:vec(b.velocity||[0,0,0],'velocity'),mass:Math.max(.0001,finite(b.mass??1,'mass')),radius:Math.max(.001,finite(b.radius??.1,'radius')),restitution:clamp(finite(b.restitution??.1,'restitution'),0,1),fixed:!!b.fixed};});
  constraints=(input.constraints||[]).map(c=>({a:String(c.a),b:String(c.b),restLength:Math.max(0,finite(c.restLength,'restLength')),stiffness:clamp(finite(c.stiffness??.9,'stiffness'),0,1)}));
  for(const c of constraints)if(!ids.has(c.a)||!ids.has(c.b))throw Error('constraint-reference-missing');
  colliders=(input.colliders||[]).map(c=>({id:String(c.id),type:c.type||'plane',center:vec(c.center||[0,0,0],'collider.center'),normal:vec(c.normal||[0,1,0],'collider.normal'),radius:Math.max(.001,finite(c.radius??1,'collider.radius'))}));
  for(const c of colliders)if(!['plane','sphere'].includes(c.type))throw Error('unsupported-collider:'+c.type);
  chains=(input.chains||[]).map((c,i)=>{const points=(c.points||[]).map(p=>vec(p,'chain.point'));if(points.length<2)throw Error('chain-needs-two-points');return{id:String(c.id??'chain-'+i),points,previous:points.map(p=>p.slice()),segmentLength:finite(c.segmentLength??length(sub(points[1],points[0])),'segmentLength'),stiffness:clamp(finite(c.stiffness??.9,'chain.stiffness'),0,1),kind:c.kind||'tail'};});
  return snapshot();
 }
 function snapshot(){return{bodies:bodies.map(b=>({...b,position:b.position.slice(),velocity:b.velocity.slice()})),constraints:constraints.map(c=>({...c})),colliders:colliders.map(c=>({...c})),chains:chains.map(c=>({...c,points:c.points.map(p=>p.slice()),previous:c.previous.map(p=>p.slice())}))};}
 function solveConstraints(iterations){for(let k=0;k<iterations;k++)for(const c of constraints){const a=bodies.find(b=>b.id===c.a),b=bodies.find(b=>b.id===c.b),delta=sub(b.position,a.position),d=length(delta);if(d<1e-8)continue;const correction=mul(delta,((d-c.restLength)/d)*c.stiffness),wa=a.fixed?0:1/a.mass,wb=b.fixed?0:1/b.mass,total=wa+wb;if(total){a.position=add(a.position,mul(correction,wa/total));b.position=sub(b.position,mul(correction,wb/total));}}}
 function collide(){let count=0;for(const b of bodies){if(b.fixed)continue;const floor=groundY+b.radius;if(b.position[1]<floor){b.position[1]=floor;if(b.velocity[1]<0)b.velocity[1]=-b.velocity[1]*b.restitution;count++;}
  for(const c of colliders){if(c.type==='plane'){const n=c.normal,dot=sub(b.position,c.center).reduce((s,v,i)=>s+v*n[i],0);if(dot<b.radius){b.position=add(b.position,mul(n,b.radius-dot));const vn=b.velocity.reduce((s,v,i)=>s+v*n[i],0);if(vn<0)b.velocity=sub(b.velocity,mul(n,(1+b.restitution)*vn));count++;}}
   else{const delta=sub(b.position,c.center),d=length(delta),min=b.radius+c.radius;if(d<min){const n=d>1e-8?mul(delta,1/d):[0,1,0];b.position=add(c.center,mul(n,min));const vn=b.velocity.reduce((s,v,i)=>s+v*n[i],0);if(vn<0)b.velocity=sub(b.velocity,mul(n,(1+b.restitution)*vn));count++;}}
  }
 }
 for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){const a=bodies[i],b=bodies[j];if(a.fixed&&b.fixed)continue;const delta=sub(b.position,a.position),distance=length(delta),minimum=a.radius+b.radius;if(distance<minimum){const n=distance>1e-8?mul(delta,1/distance):[0,1,0],penetration=minimum-distance,wa=a.fixed?0:1/a.mass,wb=b.fixed?0:1/b.mass,total=wa+wb;if(total){a.position=sub(a.position,mul(n,penetration*wa/total));b.position=add(b.position,mul(n,penetration*wb/total));}const relative=sub(b.velocity,a.velocity),vn=relative.reduce((s,v,k)=>s+v*n[k],0);if(vn<0&&total){const impulse=-(1+Math.min(a.restitution,b.restitution))*vn/total;a.velocity=sub(a.velocity,mul(n,impulse*wa));b.velocity=add(b.velocity,mul(n,impulse*wb));}count++;}}
 return count;
 }
 function step(delta=1/60,options={}){const dt=clamp(finite(delta,'delta'),1/240,1/20),iterations=Math.round(clamp(finite(options.iterations??8,'iterations'),1,24));
  for(const b of bodies)if(!b.fixed){b.velocity=add(b.velocity,mul(gravity,dt));b.position=add(b.position,mul(b.velocity,dt));}
  solveConstraints(iterations);const collisions=collide();
  for(const chain of chains){const next=chain.points.map((p,i)=>i===0?p.slice():add(p,add(sub(p,chain.previous[i]),mul(gravity,dt*dt))));chain.previous=chain.points.map(p=>p.slice());chain.points=next;for(let pass=0;pass<iterations;pass++)for(let i=1;i<chain.points.length;i++){const d=sub(chain.points[i],chain.points[i-1]),n=length(d);if(n>1e-8){const correction=mul(d,((n-chain.segmentLength)/n)*chain.stiffness);if(i===1)chain.points[i]=sub(chain.points[i],correction);else{chain.points[i-1]=add(chain.points[i-1],mul(correction,.5));chain.points[i]=sub(chain.points[i],mul(correction,.5));}}}for(let i=1;i<chain.points.length;i++)if(chain.points[i][1]<groundY)chain.points[i][1]=groundY;}
  return{state:snapshot(),diagnostics:{bodyCount:bodies.length,constraintCount:constraints.length,collisions,chainCount:chains.length,simulatedSeconds:dt,stable:bodies.every(b=>b.position.every(Number.isFinite))&&chains.every(c=>c.points.every(p=>p.every(Number.isFinite)))}};
 }
 return Object.freeze({setState,snapshot,step});
}
function createRagdollProfile(joints=[]){return joints.map((j,i)=>({id:String(j.id??'joint-'+i),a:String(j.a),b:String(j.b),restLength:finite(j.restLength,'restLength'),stiffness:clamp(finite(j.stiffness??.95,'stiffness'),0,1),limits:{min:finite(j.minAngle??-45,'minAngle'),max:finite(j.maxAngle??45,'maxAngle')}}));}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1616CompletionPanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1616CompletionPanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #f97316;border-radius:9px;background:#3b2418;color:#fff1e8';p.innerHTML='<h3>Engine Phase 16.16 · Physics Completion</h3><p>Collision · Ragdoll constraints · Cloth / hair / tail / wing secondary chains</p><textarea rows="4" style="width:100%" aria-label="Physics simulation JSON">{"bodies":[{"id":"pelvis","position":[0,1,0],"radius":0.2},{"id":"foot","position":[0,0.2,0],"radius":0.12}],"constraints":[{"a":"pelvis","b":"foot","restLength":0.8}],"chains":[{"id":"tail","kind":"tail","points":[[0,1,0],[0,0.7,0],[0,0.4,0]],"segmentLength":0.3}]}</textarea><button type="button">Simulate Step</button><output aria-live="polite"></output>';host.appendChild(p);p.querySelector('button').addEventListener('click',()=>{try{const sim=createSimulation();sim.setState(JSON.parse(p.querySelector('textarea').value));p.querySelector('output').textContent=JSON.stringify(sim.step(1/60).diagnostics);}catch(err){p.querySelector('output').textContent=err.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.16.1',createSimulation,createRagdollProfile,mountPanel});
});
