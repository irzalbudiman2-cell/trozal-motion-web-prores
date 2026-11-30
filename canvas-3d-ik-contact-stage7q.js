/* TROZAL MOTION · STAGE 7Q — deterministic IK and ground-contact foundation */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_CANVAS3D_IK_CONTACT=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const LIMITS={maxIterations:24,maxSamples:240,maxDuration:120,maxChannels:128};
const finite=(v,n)=>{if(!Array.isArray(v)||v.length!==n||v.some(x=>!Number.isFinite(Number(x))))throw new Error('Invalid '+n+'D vector.');return v.map(Number);};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=(a,fallback=[1,0,0])=>{const l=len(a);return l>1e-9?mul(a,1/l):fallback.slice();};
function solveTwoBone(input){
 const root=finite(input.root,3),middle=finite(input.middle,3),end=finite(input.end,3),target=finite(input.target,3);
 const l1=Number.isFinite(input.length1)?Math.max(1e-6,input.length1):len(sub(middle,root)),l2=Number.isFinite(input.length2)?Math.max(1e-6,input.length2):len(sub(end,middle));
 if(l1<1e-6||l2<1e-6)throw new Error('IK bone lengths must be greater than zero.');
 const delta=sub(target,root),rawDistance=len(delta),direction=unit(delta,unit(sub(end,root)));
 const minReach=Math.abs(l1-l2)+1e-6,maxReach=l1+l2-1e-6,distance=Math.max(minReach,Math.min(maxReach,rawDistance));
 let pole=finite(input.pole||[0,0,1],3),perp=sub(pole,mul(direction,dot(pole,direction)));
 if(len(perp)<1e-7){const axis=Math.abs(direction[0])<.75?[1,0,0]:Math.abs(direction[1])<.75?[0,1,0]:[0,0,1];perp=sub(axis,mul(direction,dot(axis,direction)));}
 perp=unit(perp,[0,0,1]);
 const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const clampedTarget=add(root,mul(direction,distance)),joint=add(add(root,mul(direction,along)),mul(perp,height));
 return {root,middle:joint,end:clampedTarget,target,reachable:rawDistance<=maxReach&&rawDistance>=Math.abs(l1-l2),rawDistance,solvedDistance:distance,reach:{min:minReach,max:maxReach},error:len(sub(target,clampedTarget)),poleFallback:len(sub(finite(input.pole||[0,0,1],3),mul(direction,dot(finite(input.pole||[0,0,1],3),direction))))<1e-7};
}
function quatFromTo(from,to){const a=unit(from),b=unit(to),d=Math.max(-1,Math.min(1,dot(a,b)));if(d>.999999)return [0,0,0,1];if(d<-.999999){let axis=cross(a,[1,0,0]);if(len(axis)<1e-6)axis=cross(a,[0,1,0]);axis=unit(axis);return [axis[0],axis[1],axis[2],0];}const c=cross(a,b),q=[c[0],c[1],c[2],1+d],l=Math.hypot(...q);return q.map(v=>v/l);}
function quatMul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
function worldPositions(nodes){const cache=new Array(nodes.length),visiting=new Set();function at(i){if(cache[i])return cache[i];if(visiting.has(i))throw new Error('Rig hierarchy contains a cycle.');visiting.add(i);const n=nodes[i],local=finite(n.translation||[0,0,0],3),p=Number.isInteger(n.parent)?at(n.parent):[0,0,0];cache[i]=add(p,local);visiting.delete(i);return cache[i];}nodes.forEach((_,i)=>at(i));return cache;}
function findLimbChains(asset){const nodes=asset.nodes||[],skins=asset.skins||[],joints=new Set(skins.flatMap(s=>s.joints||[]));const entries=[...joints].map(i=>({i,name:String(nodes[i]?.name||'').toLowerCase().replace(/[^a-z0-9]/g,'')}));const sides=['left','right'];const chains=[];for(const side of sides){const find=(patterns)=>entries.find(e=>patterns.some(p=>e.name.includes(side+p)||e.name.includes(p+side)));const upper=find(['thigh','upperleg','femur','hip']),lower=find(['shin','calf','lowerleg','tibia']),foot=find(['foot','ankle','paw','toe']);if(upper&&lower&&foot&&nodes[lower.i]?.parent===upper.i&&nodes[foot.i]?.parent===lower.i)chains.push({side,root:upper.i,middle:lower.i,end:foot.i});}return chains;}
function buildContactClip(asset,options={}){
 if(!asset||!Array.isArray(asset.nodes)||!Array.isArray(asset.animations))throw new Error('A sanitized skeletal asset is required.');
 const chains=Array.isArray(options.chains)&&options.chains.length?options.chains:findLimbChains(asset);if(!chains.length)throw new Error('No named leg/foot chains detected. Use left/right thigh → shin → foot (or supply explicit chains).');
 const groundY=Number.isFinite(Number(options.groundY))?Number(options.groundY):0,start=Math.max(0,Number(options.start)||0),duration=Math.max(.1,Math.min(LIMITS.maxDuration,Number(options.duration)||2)),quality=['low','balanced','high'].includes(options.quality)?options.quality:'balanced';
 const sampleRate={low:8,balanced:15,high:24}[quality],count=Math.min(LIMITS.maxSamples,Math.max(2,Math.ceil(duration*sampleRate)+1)),times=Array.from({length:count},(_,i)=>duration*i/(count-1)),nodes=asset.nodes,positions=worldPositions(nodes),samplers=[],channels=[],reports=[];
 for(const chain of chains.slice(0,4)){
  const ids=[chain.root,chain.middle,chain.end];if(ids.some(i=>!Number.isInteger(i)||!nodes[i]))throw new Error('IK chain references a missing joint.');
  const p0=positions[ids[0]],p1=positions[ids[1]],p2=positions[ids[2]],solved=solveTwoBone({root:p0,middle:p1,end:p2,target:[p2[0],groundY,p2[2]],pole:[0,0,1]});
  const q1=quatFromTo(sub(p1,p0),sub(solved.middle,solved.root)),q2=quatFromTo(sub(p2,p1),sub(solved.end,solved.middle));
  [[ids[0],q1],[ids[1],q2]].forEach(([node,q])=>{const base=finite(nodes[node].rotation||[0,0,0,1],4),rot=quatMul(q,base),sampler=samplers.length;samplers.push({times:times.slice(),output:times.flatMap(()=>rot),outputSize:4,interpolation:'LINEAR'});channels.push({node,path:'rotation',sampler});});
  reports.push({side:chain.side||'custom',joints:ids,reachable:solved.reachable,groundError:Math.abs(solved.end[1]-groundY),reachError:solved.error});
 }
 if(channels.length>LIMITS.maxChannels)throw new Error('Generated channel limit exceeded.');
 const clip={name:String(options.name||'IK Ground Contact').slice(0,80),start,duration:Math.max(.1,duration),samplers,channels,stage7q:{source:'ik-ground-contact',groundY,start,quality,sampleCount:count,report:reports}};
 return {clip,report:{chains:reports,channelCount:channels.length,sampleCount:count,quality,groundY,start,duration,notes:['CPU deterministic two-bone solve','Source clips remain unchanged','Contact solve is baked as editable rotation channels']}};
}
function appendContactClip(asset,options={}){const result=buildContactClip(asset,options);if(asset.animations.length>=64)throw new Error('Animation clip limit reached (64).');asset.animations.push(result.clip);asset.activeClip=asset.animations.length-1;asset.blendClip=-1;asset.blendWeight=0;asset.animationSequence=[];asset.transition=null;return {...result,clipIndex:asset.animations.length-1};}
return {solveTwoBone,findLimbChains,buildContactClip,appendContactClip,limits:{...LIMITS}};
});
