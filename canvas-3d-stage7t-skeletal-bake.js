/* TROZAL MOTION · STAGE 7T — skeletal animation bake & contact priorities */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_STAGE7T=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const EPS=1e-8, MAX_SAMPLES=240, MAX_TRACKS=512;
 const finite=(n,label)=>{n=Number(n);if(!Number.isFinite(n))throw new TypeError((label||'Value')+' must be finite.');return n;};
 const vec=(v,label)=>{if(!Array.isArray(v)||v.length!==3)return (()=>{throw new TypeError((label||'Vector')+' must be a 3D vector.');})();return v.map((n)=>finite(n,label));};
 const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const scale=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const norm=a=>Math.hypot(...a), unit=(a,fallback=[1,0,0])=>{const n=norm(a);return n>EPS?scale(a,1/n):fallback.slice();};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const qnorm=q=>{const n=Math.hypot(...q);return n>EPS?q.map(v=>v/n):[0,0,0,1];};
 const qmul=(a,b)=>qnorm([
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
 ]);
 function fromToQuaternion(from,to){
  const a=unit(vec(from,'Rest direction')),b=unit(vec(to,'Solved direction'));
  const d=clamp(dot(a,b),-1,1);
  if(d>1-1e-7)return [0,0,0,1];
  if(d< -1+1e-7){
   let axis=Math.abs(a[0])<.8?[1,0,0]:[0,1,0];
   axis=unit([a[1]*axis[2]-a[2]*axis[1],a[2]*axis[0]-a[0]*axis[2],a[0]*axis[1]-a[1]*axis[0]]);
   return [axis[0],axis[1],axis[2],0];
  }
  const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  return qnorm([c[0],c[1],c[2],1+d]);
 }
 function activeContacts(contacts,time){
  return (contacts||[]).filter(c=>time>=(c.start===undefined?-Infinity:finite(c.start,'Contact start'))&&time<=(c.end===undefined?Infinity:finite(c.end,'Contact end')));
 }
 function applyContactPriorities(chains,contacts,time){
  if(!Array.isArray(chains))throw new TypeError('chains must be an array.');
  const active=activeContacts(contacts,time);
  const adjusted=chains.map(chain=>{
   const candidates=active.filter(c=>String(c.chainName)===String(chain.name));
   if(!candidates.length)return {...chain,points:chain.points.map(p=>p.slice()),target:chain.target.slice()};
   const highest=Math.max(...candidates.map(c=>finite(c.priority??0,'Contact priority')));
   const winners=candidates.filter(c=>Number(c.priority??0)===highest);
   const total=winners.reduce((s,c)=>s+clamp(finite(c.weight??1,'Contact weight'),0,1),0)||1;
   const target=winners.reduce((sum,c)=>add(sum,scale(vec(c.target,'Contact target'),clamp(Number(c.weight??1),0,1)/total)),[0,0,0]);
   return {...chain,points:chain.points.map(p=>p.slice()),target,contact:{active:true,priority:highest,count:winners.length}};
  });
  return {chains:adjusted,activeCount:active.length};
 }
 function coordinateAtTime(IK,input){
  if(!IK||typeof IK.coordinateChains!=='function')throw new TypeError('Stage 7S coordinateChains API is required.');
  const constrained=applyContactPriorities(input.chains,input.contacts,input.time);
  const result=IK.coordinateChains({...input,chains:constrained.chains});
  return {...result,contactSummary:{activeCount:constrained.activeCount,lockedChains:result.chains.filter(c=>c.contact?.active).map(c=>c.name)}};
 }
 function bakeSkeletalTracks(input){
  if(!input||!Array.isArray(input.samples)||!input.samples.length||input.samples.length>MAX_SAMPLES)throw new TypeError('Provide 1–240 animation samples.');
  if(!Array.isArray(input.bindings)||!input.bindings.length)throw new TypeError('Provide at least one skeletal binding.');
  const samples=input.samples.map(s=>({time:finite(s.time,'Sample time'),result:s.result})).sort((a,b)=>a.time-b.time);
  for(let i=1;i<samples.length;i++)if(samples[i].time<=samples[i-1].time)throw new Error('Sample times must be unique and strictly increasing.');
  const tracks=[];
  for(const binding of input.bindings){
   if(!binding||!binding.chainName||!Array.isArray(binding.jointNodes)||binding.jointNodes.length<2)throw new TypeError('Each binding needs chainName and at least two jointNodes.');
   const chainAt=(sample)=>sample.result?.chains?.find(c=>String(c.name)===String(binding.chainName));
   const first=chainAt(samples[0]);
   if(!first||first.points.length!==binding.jointNodes.length)throw new Error('Binding joint count must match the solved chain: '+binding.chainName);
   for(let j=0;j<binding.jointNodes.length-1;j++){
    const node=binding.jointNodes[j];
    if(!node)throw new TypeError('Joint node names must be non-empty.');
    const rest=binding.restDirections?.[j]?vec(binding.restDirections[j],'Rest direction'):unit(sub(first.points[j+1],first.points[j]));
    const restQ=binding.restQuaternions?.[j]?qnorm(binding.restQuaternions[j].map(v=>finite(v,'Rest quaternion'))):[0,0,0,1];
    const values=[];
    for(const sample of samples){
     const chain=chainAt(sample);
     if(!chain||chain.points.length!==binding.jointNodes.length)throw new Error('Missing or mismatched solved chain in sample: '+binding.chainName);
     const direction=unit(sub(chain.points[j+1],chain.points[j]));
     values.push(qmul(fromToQuaternion(rest,direction),restQ));
    }
    tracks.push({node:String(node),path:'rotation',interpolation:'LINEAR',times:samples.map(s=>s.time),values});
   }
   const rootNode=binding.jointNodes[0];
   if(binding.includeRootTranslation){
    tracks.push({node:String(rootNode),path:'translation',interpolation:'LINEAR',times:samples.map(s=>s.time),values:samples.map(s=>chainAt(s).points[0].map((v,i)=>v-finite(binding.rootOffset?.[i]??0,'Root offset')))});
   }
  }
  if(tracks.length>MAX_TRACKS)throw new RangeError('Generated track count exceeds safety limit.');
  return {name:String(input.name||'TROZAL Stage 7T Bake'),duration:samples[samples.length-1].time-samples[0].time,startTime:samples[0].time,tracks,metadata:{stage:'7T',sampleCount:samples.length,trackCount:tracks.length,source:'Stage 7S coordinated IK',contactsBaked:!!input.contactsBaked}};
 }
 return {fromToQuaternion,applyContactPriorities,coordinateAtTime,bakeSkeletalTracks,limits:{maxSamples:MAX_SAMPLES,maxTracks:MAX_TRACKS}};
});
