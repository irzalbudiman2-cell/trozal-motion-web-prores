/* TROZAL MOTION · STAGE 7S — universal full-body IK coordination foundation */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_FULL_BODY_IK=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const LIMITS={maxChains:16,maxJointsPerChain:32,maxIterations:48,maxBodyShift:0.35,epsilon:1e-7};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,label)=>{if(!Array.isArray(v)||v.length!==3||v.some(n=>!Number.isFinite(Number(n))))throw new TypeError((label||'Vector')+' must contain three finite numbers.');return v.map(Number);};
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),dist=(a,b)=>len(sub(a,b));
 const unit=(v,fallback=[1,0,0])=>{const l=len(v);return l>LIMITS.epsilon?mul(v,1/l):fallback.slice();};
 function classifyChain(name){
  const n=String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const side=/left|_l$|^l/.test(n)?'left':/right|_r$|^r/.test(n)?'right':'center';
  const role=/wing|feather/.test(n)?'wing':/tail/.test(n)?'tail':/neck|spine|vertebra/.test(n)?'spine':/leg|thigh|shin|calf|foot|paw/.test(n)?'leg':/arm|shoulder|elbow|wrist|hand/.test(n)?'arm':/tentacle|appendage/.test(n)?'appendage':/antenna|horn/.test(n)?'antenna':'other';
  return {role,side};
 }
 function solveChain(input){
  if(!input||!Array.isArray(input.points)||input.points.length<2||input.points.length>LIMITS.maxJointsPerChain)throw new TypeError('A chain must contain 2–32 joint positions.');
  const points=input.points.map((p,i)=>finite(p,'Joint '+i)),target=finite(input.target,'Target'),lengths=points.slice(1).map((p,i)=>dist(points[i],p));
  if(lengths.some(v=>v<LIMITS.epsilon))throw new Error('Chain contains a zero-length segment.');
  const root=points[0].slice(),total=lengths.reduce((a,b)=>a+b,0),rootDistance=dist(root,target),iterations=Math.round(clamp(Number(input.iterations)||24,1,LIMITS.maxIterations));
  const tolerance=clamp(Number(input.tolerance)||.001,.00001,.05),reachable=rootDistance<=total-LIMITS.epsilon;
  let solved=points.map(p=>p.slice()),effectiveTarget=target.slice();
  if(!reachable){
   const direction=unit(sub(target,root),unit(sub(points[points.length-1],root)));
   effectiveTarget=add(root,mul(direction,total));
   solved=[root.slice()];
   for(const segmentLength of lengths)solved.push(add(solved[solved.length-1],mul(direction,segmentLength)));
  }
  else{
   for(let pass=0;pass<iterations;pass++){
    solved[solved.length-1]=effectiveTarget.slice();
    for(let i=solved.length-2;i>=0;i--)solved[i]=add(solved[i+1],mul(unit(sub(solved[i],solved[i+1]),[-1,0,0]),lengths[i]));
    solved[0]=root.slice();
    for(let i=1;i<solved.length;i++)solved[i]=add(solved[i-1],mul(unit(sub(solved[i],solved[i-1]),[1,0,0]),lengths[i-1]));
    if(dist(solved[solved.length-1],effectiveTarget)<=tolerance)break;
   }
  }
  if(Array.isArray(input.pole)&&solved.length>2){
   const pole=finite(input.pole,'Pole'),axis=unit(sub(solved[solved.length-1],root));
   for(let i=1;i<solved.length-1;i++){
    const fromRoot=sub(solved[i],root),projection=add(root,mul(axis,dot(fromRoot,axis))),radial=sub(solved[i],projection),poleRadial=sub(pole,add(root,mul(axis,dot(sub(pole,root),axis))));
    if(len(radial)>LIMITS.epsilon&&len(poleRadial)>LIMITS.epsilon){const direction=unit(add(mul(unit(radial),.65),mul(unit(poleRadial),.35)));solved[i]=add(projection,mul(direction,len(radial)));}
   }
   for(let i=1;i<solved.length;i++)solved[i]=add(solved[i-1],mul(unit(sub(solved[i],solved[i-1])),lengths[i-1]));
   for(let pass=0;pass<iterations;pass++){
    solved[solved.length-1]=effectiveTarget.slice();
    for(let i=solved.length-2;i>=0;i--)solved[i]=add(solved[i+1],mul(unit(sub(solved[i],solved[i+1]),[-1,0,0]),lengths[i]));
    solved[0]=root.slice();
    for(let i=1;i<solved.length;i++)solved[i]=add(solved[i-1],mul(unit(sub(solved[i],solved[i-1]),[1,0,0]),lengths[i-1]));
    if(dist(solved[solved.length-1],effectiveTarget)<=tolerance)break;
   }
  }
  const endError=dist(solved[solved.length-1],target),segmentErrors=lengths.map((v,i)=>Math.abs(dist(solved[i],solved[i+1])-v));
  return {points:solved,target:target.slice(),effectiveTarget,reachable,endError,segmentErrors,maxSegmentError:Math.max(0,...segmentErrors),iterations,segmentLengths:lengths};
 }
 function coordinateChains(input){
  if(!input||!Array.isArray(input.chains)||!input.chains.length||input.chains.length>LIMITS.maxChains)throw new TypeError('Provide 1–16 limb or appendage chains.');
  const chains=input.chains.map((chain,index)=>{
   const meta=classifyChain(chain.name||chain.role);
   return {...chain,...meta,_index:index};
  });
  const weighted=chains.map(c=>({delta:sub(finite(c.target,'Chain target'),finite(c.points?.[c.points.length-1],'Chain end')),weight:clamp(Number(c.weight)||1,0,1)}));
  const sum=weighted.reduce((s,v)=>s+v.weight,0)||1;
  const average=weighted.reduce((s,v)=>add(s,mul(v.delta,v.weight/sum)),[0,0,0]);
  const bodyWeight=clamp(Number(input.bodyShiftWeight)||0,0,1),maxShift=clamp(Number(input.maxBodyShift)||LIMITS.maxBodyShift,.01,LIMITS.maxBodyShift);
  const bodyCorrection=mul(average,bodyWeight),bodyLength=len(bodyCorrection);
  const boundedBodyCorrection=bodyLength>maxShift?mul(bodyCorrection,maxShift/bodyLength):bodyCorrection;
  const results=chains.map((chain)=>{
   const target=finite(chain.target,'Chain target'),adjustedTarget=sub(target,boundedBodyCorrection);
   const result=solveChain({points:chain.points,target:adjustedTarget,pole:chain.pole,iterations:input.iterations,tolerance:input.tolerance});
   return {name:String(chain.name||'Chain '+(chain._index+1)),role:chain.role||chain.roleHint||chain.roleName||chain.role||chain.role,side:chain.side||chain.sideHint||chain.side||'center',classification:{role:chain.role,side:chain.side},weight:weighted[chain._index].weight,...result};
  });
  return {chains:results,bodyCorrection:boundedBodyCorrection,bodyShiftMagnitude:len(boundedBodyCorrection),summary:{chainCount:results.length,reachableCount:results.filter(c=>c.reachable).length,unreachableCount:results.filter(c=>!c.reachable).length,maxEndError:Math.max(0,...results.map(c=>c.endError)),maxSegmentError:Math.max(0,...results.map(c=>c.maxSegmentError)),roles:[...new Set(results.map(c=>c.classification.role))]}};
 }
 return {solveChain,coordinateChains,classifyChain,limits:{...LIMITS}};
});
