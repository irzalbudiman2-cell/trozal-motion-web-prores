/* TROZAL MOTION Engine Phase 6 · Stage 7AA — deterministic CPU reference skinning.
 * Applies Stage 7V four-influence rig bindings to editable Scene-v2 mesh data.
 * Pure data transforms: no renderer side effects, network, or source execution.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_SKINNING_7AA=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const MAX_JOINTS=512,MAX_VERTICES=1000000,EPS=1e-10;
 const finite=Number.isFinite;
 const vec=(v,n,label)=>{if(!Array.isArray(v)||v.length!==n||v.some(x=>!finite(Number(x))))throw Error(label+' must contain '+n+' finite values');return v.map(Number);};
 function multiply(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
 function normalizeQuat(q){const n=Math.hypot(...q);if(!(n>EPS))throw Error('Joint quaternion cannot be zero');return q.map(v=>v/n);}
 function composeTRS(t,q,s){
  q=normalizeQuat(q);const x=q[0],y=q[1],z=q[2],w=q[3],x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  return [(1-(yy+zz))*s[0],(xy+wz)*s[0],(xz-wy)*s[0],0,(xy-wz)*s[1],(1-(xx+zz))*s[1],(yz+wx)*s[1],0,(xz+wy)*s[2],(yz-wx)*s[2],(1-(xx+yy))*s[2],0,t[0],t[1],t[2],1];
 }
 function validateRig(rig){
  const errors=[],j=rig?.joints,bindings=rig?.bindings,ibm=rig?.skins?.[0]?.inverseBindMatrices;
  if(rig?.schema!=='trozal-rig-7v-v1')errors.push('Expected trozal-rig-7v-v1');
  if(!Array.isArray(j)||!j.length||j.length>MAX_JOINTS)errors.push('Joint list missing or exceeds budget');
  if(!Array.isArray(ibm)||ibm.length!==(j?.length||0)*16||ibm.some(v=>!finite(Number(v))))errors.push('Inverse bind matrices must contain 16 finite values per joint');
  if(!Array.isArray(bindings)||!bindings.length)errors.push('Rig requires at least one mesh binding');
  if(Array.isArray(j))j.forEach((joint,i)=>{if(!joint||!Number.isInteger(joint.parent)||(i===0?joint.parent!==-1:joint.parent<0||joint.parent>=i))errors.push('Invalid parent order at joint '+i);try{vec(joint.translation,3,'Joint '+i+' translation');vec(joint.rotation,4,'Joint '+i+' rotation');}catch(e){errors.push(e.message);}});
  const objectIds=new Set();
  if(Array.isArray(bindings))bindings.forEach((b,i)=>{
   if(!b||typeof b.objectId!=='string'||!b.objectId||objectIds.has(b.objectId))errors.push('Binding '+i+' has missing or duplicate objectId');else objectIds.add(b.objectId);
   const count=Number(b.vertexCount),ji=b.jointIndices,jw=b.jointWeights;
   if(!Number.isInteger(count)||count<1||count>MAX_VERTICES)errors.push('Binding '+i+' vertexCount is invalid');
   if(!Array.isArray(ji)||!Array.isArray(jw)||ji.length!==count*4||jw.length!==count*4)errors.push('Binding '+i+' must contain four joint indices and weights per vertex');
   if(Array.isArray(ji)&&Array.isArray(jw)&&Array.isArray(j)){
    for(let v=0;v<count;v++){let sum=0;for(let k=0;k<4;k++){const at=v*4+k,index=ji[at],weight=jw[at];if(!Number.isInteger(index)||index<0||index>=j.length)errors.push('Binding '+i+' has invalid joint index');if(!finite(Number(weight))||weight<0)errors.push('Binding '+i+' has invalid weight');sum+=Number(weight)||0;}if(Math.abs(sum-1)>1e-3)errors.push('Binding '+i+' vertex '+v+' weights must sum to one');}
   }
  });
  return{valid:errors.length===0,errors,jointCount:Array.isArray(j)?j.length:0,bindingCount:Array.isArray(bindings)?bindings.length:0};
 }
 function buildSkinMatrices(rig,pose){
  const check=validateRig(rig);if(!check.valid)throw Error('Invalid Stage 7V rig: '+check.errors.join('; '));
  const overrides=Array.isArray(pose)?pose:(Array.isArray(pose?.joints)?pose.joints:[]),byIndex=new Map();
  overrides.forEach(p=>{if(!p||!Number.isInteger(p.jointIndex)||p.jointIndex<0||p.jointIndex>=rig.joints.length)throw Error('Pose contains an invalid jointIndex');if(byIndex.has(p.jointIndex))throw Error('Pose contains duplicate joint overrides');byIndex.set(p.jointIndex,p);});
  const world=[];
  rig.joints.forEach((joint,i)=>{
   const p=byIndex.get(i)||{},t=p.translation===undefined?joint.translation:vec(p.translation,3,'Pose translation'),q=p.rotation===undefined?joint.rotation:vec(p.rotation,4,'Pose rotation'),s=p.scale===undefined?(joint.scale||[1,1,1]):vec(p.scale,3,'Pose scale');
   const local=composeTRS(vec(t,3,'Joint translation'),vec(q,4,'Joint rotation'),vec(s,3,'Joint scale'));
   world[i]=joint.parent<0?local:multiply(world[joint.parent],local);
  });
  const ibm=rig.skins[0].inverseBindMatrices,matrices=[];
  for(let i=0;i<rig.joints.length;i++)matrices.push(multiply(world[i],ibm.slice(i*16,(i+1)*16)));
  return matrices;
 }
 function transformPoint(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
 function normalMatrix(m){
  const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10];
  const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=c*h-b*i,E=a*i-c*g,F=b*g-a*h,G=b*f-c*e,H=c*d-a*f,I=a*e-b*d;
  const det=a*A+b*B+c*C;if(!finite(det)||Math.abs(det)<EPS)throw Error('Skin matrix has a singular normal transform');
  const k=1/det;return[A*k,B*k,C*k,D*k,E*k,F*k,G*k,H*k,I*k];
 }
 function transformNormal(nm,n){const v=[nm[0]*n[0]+nm[1]*n[1]+nm[2]*n[2],nm[3]*n[0]+nm[4]*n[1]+nm[5]*n[2],nm[6]*n[0]+nm[7]*n[1]+nm[8]*n[2]],l=Math.hypot(...v);if(!(l>EPS))throw Error('Deformed normal has zero length');return v.map(x=>x/l);}
 function deformMesh(meshData,binding,skinMatrices){
  const positions=Array.from(meshData?.positions||[]),normals=Array.from(meshData?.normals||[]),indices=Array.from(meshData?.indices||[]);
  if(!positions.length||positions.length%3||positions.length/3>MAX_VERTICES||positions.some(v=>!finite(Number(v))))throw Error('Mesh positions are invalid or exceed the vertex budget');
  const count=positions.length/3;if(binding.vertexCount!==count)throw Error('Rig binding vertexCount does not match mesh positions');
  if(normals.length&& (normals.length!==positions.length||normals.some(v=>!finite(Number(v)))))throw Error('Mesh normals must match positions and be finite');
  if(indices.length&&(indices.length%3||indices.some(v=>!Number.isInteger(v)||v<0||v>=count)))throw Error('Mesh triangle indices are invalid');
  if(!Array.isArray(binding.jointIndices)||!Array.isArray(binding.jointWeights)||binding.jointIndices.length!==count*4||binding.jointWeights.length!==count*4)throw Error('Mesh binding must have four influences per vertex');
  const nms=skinMatrices.map(normalMatrix),outP=new Array(positions.length),outN=normals.length?new Array(normals.length):null;
  for(let v=0;v<count;v++){
   const p=positions.slice(v*3,v*3+3),normal=normals.length?normals.slice(v*3,v*3+3):null,acc=[0,0,0],nacc=[0,0,0];let sum=0;
   for(let k=0;k<4;k++){const at=v*4+k,j=binding.jointIndices[at],w=Number(binding.jointWeights[at]);if(!Number.isInteger(j)||j<0||j>=skinMatrices.length||!finite(w)||w<0)throw Error('Invalid skin influence at vertex '+v);if(w<=0)continue;sum+=w;const tp=transformPoint(skinMatrices[j],p);for(let q=0;q<3;q++)acc[q]+=tp[q]*w;if(normal){const tn=transformNormal(nms[j],normal);for(let q=0;q<3;q++)nacc[q]+=tn[q]*w;}}
   if(Math.abs(sum-1)>1e-3)throw Error('Skin weights at vertex '+v+' must sum to one');
   for(let q=0;q<3;q++)outP[v*3+q]=acc[q];
   if(normal){const l=Math.hypot(...nacc);if(!(l>EPS))throw Error('Blended normal at vertex '+v+' has zero length');for(let q=0;q<3;q++)outN[v*3+q]=nacc[q]/l;}
  }
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<outP.length;i+=3)for(let q=0;q<3;q++){min[q]=Math.min(min[q],outP[i+q]);max[q]=Math.max(max[q],outP[i+q]);}
  return{positions:outP,normals:outN,indices,vertexCount:count,bounds:{min,max}};
 }
 function deformScene(project,rig,pose){
  if(!project||project.version!==2||!Array.isArray(project.objects))throw Error('A Scene v2 project is required');
  const check=validateRig(rig);if(!check.valid)throw Error('Invalid Stage 7V rig: '+check.errors.join('; '));
  const matrices=buildSkinMatrices(rig,pose),byId=new Map(project.objects.map(o=>[String(o.id),o])),next=JSON.parse(JSON.stringify(project)),objects=new Map(next.objects.map(o=>[String(o.id),o])),report=[];
  for(const binding of rig.bindings){const source=byId.get(binding.objectId),target=objects.get(binding.objectId);if(!source||!target)throw Error('Rig binding references missing Scene object '+binding.objectId);if(!source.meshData)throw Error('Scene object '+binding.objectId+' has no editable meshData');const deformed=deformMesh(source.meshData,binding,matrices);target.meshData={...target.meshData,positions:deformed.positions,...(deformed.normals?{normals:deformed.normals}:{}),indices:deformed.indices.length?deformed.indices:target.meshData.indices};report.push({objectId:binding.objectId,vertexCount:deformed.vertexCount,bounds:deformed.bounds});}
  return{project:next,report:{valid:true,deformedObjects:report.length,vertices:report.reduce((n,x)=>n+x.vertexCount,0),objects:report}};
 }
 return Object.freeze({version:1,validateRig,buildSkinMatrices,deformMesh,deformScene,limits:{maxJoints:MAX_JOINTS,maxVertices:MAX_VERTICES}});
});
