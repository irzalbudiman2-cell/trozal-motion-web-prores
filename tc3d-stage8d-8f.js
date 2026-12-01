/* TC3D Stages 8D-8F: bounded skin/morph, coordinate/material and package integrity primitives.
 * Data-only interchange. Never executes imported code or performs implicit fetches.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE8D_F=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_JOINTS=4096,MAX_VERTICES=2000000,MAX_TARGETS=256,MAX_PACKAGE_BYTES=100*1024*1024;
const finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function validateSkin(skin,vertexCount,jointCount){
 const errors=[],n=Number(vertexCount),j=Number(jointCount);
 if(!Number.isInteger(n)||n<0||n>MAX_VERTICES)errors.push('vertexCount exceeds limits');
 if(!Number.isInteger(j)||j<1||j>MAX_JOINTS)errors.push('jointCount exceeds limits');
 const ix=skin?.jointIndices,wt=skin?.jointWeights;
 if(!Array.isArray(ix)&&!ArrayBuffer.isView(ix))errors.push('jointIndices missing');
 if(!Array.isArray(wt)&&!ArrayBuffer.isView(wt))errors.push('jointWeights missing');
 if(ix?.length!==n*4||wt?.length!==n*4)errors.push('skin influence arrays must contain four slots per vertex');
 if(errors.length)return{valid:false,errors,normalized:null};
 const indices=Array.from(ix),weights=Array.from(wt),normalized=new Array(n*4);
 for(let v=0;v<n;v++){
  let sum=0;for(let k=0;k<4;k++){const p=v*4+k,w=Number(weights[p]),id=Number(indices[p]);if(!Number.isInteger(id)||id<0||id>=j)errors.push('joint index out of range at vertex '+v);if(!finite(w)||w<0)errors.push('invalid joint weight at vertex '+v);sum+=finite(w)&&w>0?w:0;}
  if(!(sum>1e-12)){normalized[v*4]=0;normalized[v*4+1]=0;normalized[v*4+2]=0;normalized[v*4+3]=0;errors.push('zero total influence at vertex '+v);}
  else for(let k=0;k<4;k++){const p=v*4+k;normalized[p]=(finite(Number(weights[p]))&&Number(weights[p])>0?Number(weights[p]):0)/sum;}
 }
 return{valid:errors.length===0,errors,normalized:errors.length?null:{jointIndices:indices,jointWeights:normalized}};
}
function validateMorphTargets(targets,vertexCount){
 const errors=[];if(!Array.isArray(targets)||targets.length>MAX_TARGETS)return{valid:false,errors:['invalid morph target count']};
 const out=targets.map((t,i)=>{const attrs={};for(const key of ['POSITION','NORMAL','TANGENT'])if(t?.[key]!=null){const a=t[key];if((!Array.isArray(a)&&!ArrayBuffer.isView(a))||a.length!==vertexCount*(key==='TANGENT'?3:3)||Array.from(a).some(x=>!finite(Number(x))))errors.push('invalid '+key+' morph data at target '+i);else attrs[key]=Array.from(a,Number);}return{name:String(t?.name||'target-'+i),attributes:attrs,weight:clamp(Number(t?.weight)||0,0,1)};});
 return{valid:!errors.length,errors,targets:errors.length?[]:out};
}
function coordinateTransform(meta={}){
 const up=['Y','Z','X'].includes(meta.upAxis)?meta.upAxis:'Y',hand=meta.handedness==='left'?'left':'right',unit=clamp(Number(meta.metersPerUnit)||1,1e-9,1e9);
 const map=up==='Y'?[1,0,0,0,1,0,0,0,1]:up==='Z'?[1,0,0,0,0,1,0,-1,0]:[0,-1,0,1,0,0,0,0,1];
 const sign=hand==='left'?-1:1;return{schema:'tc3d-coordinates-8e-v1',upAxis:up,handedness:hand,metersPerUnit:unit,matrix:[map[0]*unit,map[1]*unit,map[2]*unit,map[3]*unit,map[4]*unit,map[5]*unit,map[6]*unit*sign,map[7]*unit*sign,map[8]*unit*sign]};
}
function convertVector(v,t){if(!Array.isArray(v)||v.length!==3||v.some(x=>!finite(Number(x))))throw Error('vector must contain three finite numbers');const m=t?.matrix;if(!Array.isArray(m)||m.length!==9)throw Error('invalid coordinate transform');return[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];}
function normalizeMaterial(m={}){
 const p=m.pbrMetallicRoughness||m,base=Array.isArray(p.baseColorFactor)?p.baseColorFactor:[1,1,1,1],em=Array.isArray(m.emissiveFactor)?m.emissiveFactor:[0,0,0];
 if(base.length!==4||em.length!==3||[...base,...em].some(x=>!finite(Number(x))))throw Error('invalid material color factors');
 const alphaMode=['OPAQUE','MASK','BLEND'].includes(m.alphaMode)?m.alphaMode:'OPAQUE';
 return{schema:'tc3d-pbr-8e-v1',name:String(m.name||'Material'),baseColorFactor:base.map(x=>clamp(Number(x),0,1)),metallicFactor:clamp(Number(p.metallicFactor)||0,0,1),roughnessFactor:clamp(Number(p.roughnessFactor??1),0,1),emissiveFactor:em.map(x=>clamp(Number(x),0,1)),alphaMode,alphaCutoff:clamp(Number(m.alphaCutoff??.5),0,1),doubleSided:!!m.doubleSided,textures:{baseColor:m.baseColorTexture||null,metallicRoughness:m.metallicRoughnessTexture||null,normal:m.normalTexture||null,emissive:m.emissiveTexture||null}};
}
function safePath(p){const s=String(p||'');return !!s&&!s.startsWith('/')&&!s.includes('\\')&&!/^[a-z]+:/i.test(s)&&s.split('/').every(x=>x&&x!=='.'&&x!=='..');}
function buildPackage(entries,dependencies={}){
 if(!Array.isArray(entries)||entries.length>4096)throw Error('invalid package entry count');
 const seen=new Set(),hashes=new Set();let total=0;
 const files=entries.map((e,i)=>{if(!safePath(e?.path))throw Error('unsafe package path at '+i);if(seen.has(e.path))throw Error('duplicate package path '+e.path);seen.add(e.path);const size=Number(e.byteLength),offset=Number(e.offset),alignment=Number(e.alignment||4),hash=String(e.sha256||'').toLowerCase();if(!Number.isSafeInteger(size)||size<0||!Number.isSafeInteger(offset)||offset<0||!Number.isInteger(alignment)||alignment<1||alignment>4096||offset%alignment)throw Error('invalid package range/alignment '+e.path);if(!/^[a-f0-9]{64}$/.test(hash))throw Error('invalid SHA-256 '+e.path);if(hashes.has(hash))throw Error('duplicate content hash '+hash);hashes.add(hash);total+=size;if(total>MAX_PACKAGE_BYTES)throw Error('package byte budget exceeded');return{path:e.path,offset,byteLength:size,alignment,sha256:hash,mimeType:String(e.mimeType||'application/octet-stream')};});
 const known=new Set(files.map(x=>x.path)),deps={};for(const [path,list] of Object.entries(dependencies)){if(!known.has(path)||!Array.isArray(list))throw Error('invalid dependency owner '+path);deps[path]=list.map(String);for(const d of deps[path])if(!known.has(d))throw Error('missing dependency '+d);}
 const visiting=new Set(),done=new Set();function visit(p){if(visiting.has(p))throw Error('dependency cycle at '+p);if(done.has(p))return;visiting.add(p);for(const d of deps[p]||[])visit(d);visiting.delete(p);done.add(p);}for(const p of known)visit(p);
 files.sort((a,b)=>a.path.localeCompare(b.path));return{schema:'tc3d-package-8f-v1',files,totalBytes:total,dependencies:deps,valid:true,policy:{maxBytes:MAX_PACKAGE_BYTES,externalFetch:false,hash:'sha256'}};
}
return Object.freeze({version:1,limits:{maxJoints:MAX_JOINTS,maxVertices:MAX_VERTICES,maxMorphTargets:MAX_TARGETS,maxPackageBytes:MAX_PACKAGE_BYTES},validateSkin,validateMorphTargets,coordinateTransform,convertVector,normalizeMaterial,safePath,buildPackage});
});
