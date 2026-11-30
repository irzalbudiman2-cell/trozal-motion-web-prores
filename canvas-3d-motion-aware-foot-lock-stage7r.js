/* TROZAL MOTION · STAGE 7R — motion-aware IK and foot locking */
(function(root,factory){
 const ik=root?.TROZAL_CANVAS3D_IK_CONTACT;const api=factory(ik);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_FOOT_LOCK=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(IK){
 'use strict';
 const LIMITS={maxSamples:240,maxDuration:60,maxChains:4,maxChannels:128,maxAnimations:64};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const vec=(v,n,label)=>{if(!Array.isArray(v)||v.length!==n||v.some(x=>!Number.isFinite(Number(x))))throw new TypeError((label||'Vector')+' must contain '+n+' finite values.');return v.map(Number);};
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a);
 const qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l);};
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const qinv=q=>[-q[0],-q[1],-q[2],q[3]];
 const qrotate=(q,v)=>{const r=qmul(qmul(q,[v[0],v[1],v[2],0]),qinv(q));return r.slice(0,3);};
 const qfrom=(from,to)=>{const la=len(from),lb=len(to);if(la<1e-8||lb<1e-8)return [0,0,0,1];const a=mul(from,1/la),b=mul(to,1/lb),d=clamp(dot(a,b),-1,1);if(d>.999999)return [0,0,0,1];if(d<-.999999){let axis=[a[1],-a[0],0];if(len(axis)<1e-6)axis=[0,a[2],-a[1]];const l=len(axis)||1;return [...mul(axis,1/l),0];}const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return qnorm([...c,1+d]);};
 const qslerp=(a,b,t)=>{let bb=b.slice(),d=dot(a,bb);if(d<0){bb=bb.map(v=>-v);d=-d;}if(d>.9995)return qnorm(a.map((v,i)=>v+(bb[i]-v)*t));const th=Math.acos(clamp(d,-1,1)),s=Math.sin(th);return qnorm(a.map((v,i)=>v*Math.sin((1-t)*th)/s+bb[i]*Math.sin(t*th)/s));};
 function sampleSampler(sampler,time,path){
  const times=sampler?.times,out=sampler?.output,size=sampler?.outputSize;
  if(!Array.isArray(times)||!times.length||!Array.isArray(out)||!Number.isInteger(size))throw new Error('Source animation sampler is invalid.');
  const n=times.length,cubic=sampler.interpolation==='CUBICSPLINE',stride=cubic?3:1;
  const read=i=>out.slice((i*stride+(cubic?1:0))*size,(i*stride+(cubic?1:0)+1)*size);
  if(time<=times[0])return read(0);if(time>=times[n-1])return read(n-1);
  let hi=1;while(hi<n-1&&times[hi]<time)hi++;const lo=hi-1,dt=Math.max(1e-8,times[hi]-times[lo]),u=clamp((time-times[lo])/dt,0,1);
  if(sampler.interpolation==='STEP')return read(lo);
  const a=read(lo),b=read(hi);
  if(cubic){const outT=out.slice((lo*3+2)*size,(lo*3+3)*size),inT=out.slice((hi*3)*size,(hi*3+1)*size),h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u,value=a.map((v,i)=>h00*v+h10*dt*outT[i]+h01*b[i]+h11*dt*inT[i]);return path==='rotation'?qnorm(value):value;}
  return path==='rotation'?qslerp(a,b,u):a.map((v,i)=>v+(b[i]-v)*u);
 }
 function samplePose(asset,clip,time){
  const trs=asset.nodes.map(n=>({translation:vec(n.translation||[0,0,0],3,'Node translation'),rotation:qnorm(vec(n.rotation||[0,0,0,1],4,'Node rotation')),scale:vec(n.scale||[1,1,1],3,'Node scale')}));
  if(!clip)return trs;const t=Number(clip.start||0)+clamp(Number(time)||0,0,Number(clip.duration)||0);
  for(const ch of clip.channels||[]){if(!Number.isInteger(ch.node)||!trs[ch.node]||!['translation','rotation','scale'].includes(ch.path))continue;const s=clip.samplers?.[ch.sampler];if(!s)continue;const value=sampleSampler(s,t,ch.path);trs[ch.node][ch.path]=ch.path==='rotation'?qnorm(value):value;}
  return trs;
 }
 function worldTransforms(nodes,trs){
  const out=new Array(nodes.length),visiting=new Set();
  function at(i){if(out[i])return out[i];if(visiting.has(i))throw new Error('Rig hierarchy contains a cycle.');visiting.add(i);const n=nodes[i],local=trs[i],parent=Number.isInteger(n.parent)?at(n.parent):null;
   if(parent){const scaled=local.translation.map((v,k)=>v*parent.scale[k]);out[i]={position:add(parent.position,qrotate(parent.rotation,scaled)),rotation:qnorm(qmul(parent.rotation,local.rotation)),scale:local.scale.map((v,k)=>v*parent.scale[k])};}
   else out[i]={position:local.translation.slice(),rotation:local.rotation.slice(),scale:local.scale.slice()};visiting.delete(i);return out[i];}
  nodes.forEach((_,i)=>at(i));return out;
 }
 function setWorldRotation(nodes,trs,world,index,desired){const parent=nodes[index].parent,parentRotation=Number.isInteger(parent)?world[parent].rotation:[0,0,0,1];trs[index].rotation=qnorm(qmul(qinv(parentRotation),desired));}
 function detectContacts(positions,times,groundY,heightThreshold,speedThreshold,minDuration){
  const flags=positions.map((p,i)=>{const prev=positions[Math.max(0,i-1)],next=positions[Math.min(positions.length-1,i+1)],dt=Math.max(1e-6,times[Math.min(times.length-1,i+1)]-times[Math.max(0,i-1)]),speed=Math.hypot(next[0]-prev[0],next[2]-prev[2])/dt;return p[1]<=groundY+heightThreshold&&speed<=speedThreshold;});
  const intervals=[];let start=-1;for(let i=0;i<=flags.length;i++){if(i<flags.length&&flags[i]){if(start<0)start=i;}else if(start>=0){const end=i-1;if(end>start&&times[end]-times[start]>=minDuration)intervals.push({startIndex:start,endIndex:end,start:times[start],end:times[end]});start=-1;}}return intervals;
 }
 function buildClip(asset,options={}){
  if(!IK||typeof IK.solveTwoBone!=='function')throw new Error('Stage 7Q IK solver must be loaded before Stage 7R.');
  if(!asset||!Array.isArray(asset.nodes)||!asset.nodes.length||!Array.isArray(asset.animations))throw new TypeError('A rigged skeletal asset with animations is required.');
  const clipIndex=Number.isInteger(options.clipIndex)?options.clipIndex:Number(asset.activeClip)||0,sourceClip=asset.animations[clipIndex];if(!sourceClip)throw new RangeError('Choose a valid source animation clip.');
  const sourceDuration=Number(sourceClip.duration)||1,start=clamp(Number(options.start)||0,0,Math.max(0,sourceDuration-.001)),end=clamp(Number.isFinite(Number(options.end))?Number(options.end):sourceDuration,.1,sourceDuration),span=Math.max(.1,end-start);
  const quality=['low','balanced','high'].includes(options.quality)?options.quality:'balanced',rate={low:8,balanced:15,high:24}[quality],count=Math.min(LIMITS.maxSamples,Math.max(2,Math.ceil(span*rate)+1)),times=Array.from({length:count},(_,i)=>span*i/(count-1));
  const groundY=Number.isFinite(Number(options.groundY))?Number(options.groundY):0,heightThreshold=clamp(Number(options.heightThreshold)||.14,.01,1),speedThreshold=clamp(Number(options.speedThreshold)||.18,.01,5),minContactDuration=clamp(Number(options.minContactDuration)||.08,.02,2),mode=options.contactMode==='manual'?'manual':'auto',chains=Array.isArray(options.chains)&&options.chains.length?options.chains:IK.findLimbChains(asset);
  if(!chains.length)throw new Error('No supported leg chains found. Expected left/right thigh → shin → foot/paw joints.');if(chains.length>LIMITS.maxChains)throw new Error('At most four limb chains can be processed per pass.');
  const poses=times.map(t=>samplePose(asset,sourceClip,start+t)),worlds=poses.map(p=>worldTransforms(asset.nodes,p)),correctedPoses=poses.map(p=>p.map(n=>({translation:n.translation.slice(),rotation:n.rotation.slice(),scale:n.scale.slice()}))),trackKeys=new Set(),reports=[];
  for(const channel of sourceClip.channels||[])if(Number.isInteger(channel.node)&&['translation','rotation','scale'].includes(channel.path))trackKeys.add(channel.node+':'+channel.path);
  for(const chain of chains){
   const ids=[chain.root,chain.middle,chain.end];if(ids.some(i=>!Number.isInteger(i)||!asset.nodes[i]))throw new Error('A limb chain references a missing joint.');
   for(const id of ids){let ancestor=id;while(Number.isInteger(ancestor)){if(asset.nodes[ancestor]?.matrix)throw new Error('IK chain ancestors must use editable TRS transforms, not fixed matrices.');ancestor=asset.nodes[ancestor].parent;}}
   const footPositions=worlds.map(w=>w[chain.end].position);
   let intervals;
   if(mode==='manual'){const cs=clamp(Number(options.contactStart)||0,0,span),ce=clamp(Number.isFinite(Number(options.contactEnd))?Number(options.contactEnd):span,0,span),first=Math.max(0,times.findIndex(t=>t>=cs)),last=Math.max(0,times.findIndex(t=>t>=ce));intervals=last>first?[{startIndex:first,endIndex:last,start:times[first],end:times[last]}]:[];}
   else intervals=detectContacts(footPositions,times,groundY,heightThreshold,speedThreshold,minContactDuration);
   if(!intervals.length){reports.push({side:chain.side||'custom',intervals:[],lockedFrames:0,reason:'No contact interval detected'});continue;}
   const locked=new Map(),unreachable=[];
   for(const interval of intervals){const p=footPositions[interval.startIndex],anchor=[p[0],groundY,p[2]];for(let i=interval.startIndex;i<=interval.endIndex;i++)locked.set(i,anchor);}
   for(let i=0;i<count;i++){
    const pose=correctedPoses[i],w=worldTransforms(asset.nodes,pose),anchor=locked.get(i);
    if(anchor){const rootPos=w[chain.root].position,midPos=w[chain.middle].position,endPos=w[chain.end].position,solved=IK.solveTwoBone({root:rootPos,middle:midPos,end:endPos,target:anchor,pole:sub(midPos,rootPos)});
     if(solved.error>.015)unreachable.push({time:times[i],error:solved.error});
     const deltaRoot=qfrom(sub(midPos,rootPos),sub(solved.middle,solved.root)),desiredRoot=qnorm(qmul(deltaRoot,w[chain.root].rotation));setWorldRotation(asset.nodes,pose,w,chain.root,desiredRoot);
     const afterRoot=worldTransforms(asset.nodes,pose),midNow=afterRoot[chain.middle],endNow=afterRoot[chain.end],deltaMid=qfrom(sub(endNow.position,midNow.position),sub(solved.end,solved.middle)),desiredMid=qnorm(qmul(deltaMid,midNow.rotation));setWorldRotation(asset.nodes,pose,afterRoot,chain.middle,desiredMid);
    }
   }
   trackKeys.add(chain.root+':rotation');trackKeys.add(chain.middle+':rotation');
   reports.push({side:chain.side||'custom',intervals:intervals.map(v=>({start:v.start,end:v.end,frames:v.endIndex-v.startIndex+1})),lockedFrames:locked.size,unreachableSamples:unreachable.length,maxReachError:unreachable.reduce((m,v)=>Math.max(m,v.error),0),joints:ids});
  }
  if(!reports.some(r=>r.lockedFrames>0))throw new Error(mode==='auto'?'No stance contacts detected. Lower the thresholds or switch to manual contact interval.':'The manual contact interval did not overlap the sampled clip.');
  const tracks=new Map();
  for(const key of trackKeys){const [nodeText,path]=key.split(':'),node=Number(nodeText),size=path==='rotation'?4:3,output=[];for(let i=0;i<count;i++)output.push(...correctedPoses[i][node][path]);tracks.set(key,{node,path,size,output});}
  const samplers=[],channels=[];for(const track of tracks.values()){const sampler=samplers.length;samplers.push({times:times.slice(),output:track.output,outputSize:track.size,interpolation:'LINEAR'});channels.push({node:track.node,path:track.path,sampler});}
  if(!channels.length)throw new Error('No IK rotation tracks were generated. Increase contact thresholds or choose a manual contact interval.');if(channels.length>LIMITS.maxChannels)throw new Error('Generated channel limit exceeded.');
  const clip={name:String(options.name||'7R · Motion-Aware Foot Lock').slice(0,72),start:0,duration:span,samplers,channels,extras:{stage:'7R',sourceClipIndex:clipIndex,contactMode:mode,groundY,quality,sampleCount:count,sourceStart:start,sourceEnd:start+span,report:reports}};
  return {clip,report:{sourceClip:sourceClip.name||('Clip '+(clipIndex+1)),clipIndex,duration:span,sourceStart:start,sourceEnd:start+span,quality,contactMode:mode,sampleCount:count,chainCount:chains.length,channelCount:channels.length,chains:reports,notes:['Samples source animation pose at each frame','Locks detected/manual stance foot targets in world space','Bakes corrected joint rotations into a new editable clip','Original source animation remains unchanged']}};
 }
 function appendClip(asset,options={}){if(!Array.isArray(asset?.animations))throw new TypeError('Skeletal animations array is required.');if(asset.animations.length>=LIMITS.maxAnimations)throw new RangeError('Animation clip limit reached (64).');const result=buildClip(asset,options),index=asset.animations.length;asset.animations.push(result.clip);asset.activeClip=index;asset.blendClip=-1;asset.blendWeight=0;asset.animationSequence=[];asset.transition=null;return {...result,clipIndex:index};}
 return Object.freeze({version:1,buildClip,appendClip,samplePose,worldTransforms,detectContacts,limits:{...LIMITS}});
});
