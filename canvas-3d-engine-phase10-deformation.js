/* Engine Phase 10 — advanced deformation composition and bounded evaluation. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE10=api;})(globalThis,function(){
'use strict';
const LIMITS={vertices:500000,targets:128,correctives:64};
const finiteArray=(a,n,label)=>{if(!Array.isArray(a)||a.length!==n||a.some(v=>!Number.isFinite(+v)))throw Error(label+' invalid');return a.map(Number);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function smoothstep(a,b,x){if(!(b>a))throw Error('smoothstep range invalid');const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function applyDeltas(base,targets=[],weights=[]){
 if(!Array.isArray(base)||base.length%3||base.length/3>LIMITS.vertices||base.some(v=>!Number.isFinite(+v)))throw Error('base positions invalid');
 if(!Array.isArray(targets)||targets.length>LIMITS.targets||!Array.isArray(weights)||targets.length!==weights.length)throw Error('target count mismatch');
 const out=base.map(Number);
 targets.forEach((t,i)=>{const d=t&&t.deltas||t,w=clamp(Number(weights[i])||0,-2,2);if(!Array.isArray(d)||d.length!==out.length||d.some(v=>!Number.isFinite(+v)))throw Error('deformation delta invalid');for(let k=0;k<out.length;k++)out[k]+=Number(d[k])*w;});
 return out;
}
function evaluateCorrectives(base,correctives=[],pose={}){
 if(!Array.isArray(correctives)||correctives.length>LIMITS.correctives)throw Error('corrective count invalid');
 const targets=[],weights=[];
 for(const c of correctives){const v=Number(pose[c.driver]??0);if(!Number.isFinite(v))throw Error('corrective driver invalid');const w=c.range?smoothstep(Number(c.range[0]),Number(c.range[1]),v):clamp(v,0,1);targets.push(c.deltas);weights.push(w*clamp(Number(c.scale??1),-2,2));}
 return applyDeltas(base,targets,weights);
}
function bounds(positions){if(!Array.isArray(positions)||positions.length%3||!positions.length||positions.some(v=>!Number.isFinite(+v)))throw Error('positions invalid');const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i+=3)for(let k=0;k<3;k++){const v=Number(positions[i+k]);min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}return{min,max,vertexCount:positions.length/3};}
function evaluate(input){
 if(!input||!Array.isArray(input.positions))throw Error('deformation input required');
 const p=applyDeltas(input.positions,input.targets||[],input.weights||[]);
 const corrected=evaluateCorrectives(p,input.correctives||[],input.pose||{});
 const b=bounds(corrected);
 return{positions:corrected,bounds:b,stats:{vertices:b.vertexCount,targets:(input.targets||[]).length,correctives:(input.correctives||[]).length,finite:true}};
}
function cacheKey(input){const stable={positions:input.positions,targets:input.targets||[],weights:input.weights||[],correctives:input.correctives||[],pose:input.pose||{}};return JSON.stringify(stable);}
return Object.freeze({version:1,limits:LIMITS,smoothstep,applyDeltas,evaluateCorrectives,bounds,evaluate,cacheKey});
});