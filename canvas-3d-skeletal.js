/* TROZAL MOTION · CANVAS 3D SKELETAL FOUNDATION
 * glTF 2.0 skin/animation parser and deterministic pose evaluator.
 * No network access, third-party runtime, or renderer side effects.
 */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TROZAL_CANVAS3D_SKELETAL=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const MAX_FILE_BYTES=40*1024*1024,MAX_NODES=512,MAX_SKINS=64,MAX_JOINTS=256,MAX_PRIMITIVES=128,MAX_VERTICES=450000,MAX_ANIMATIONS=64;
const TYPES={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
const COMPONENTS={
  5120:{bytes:1,get:'getInt8',signed:true,max:127},
  5121:{bytes:1,get:'getUint8',max:255},
  5122:{bytes:2,get:'getInt16',signed:true,max:32767},
  5123:{bytes:2,get:'getUint16',max:65535},
  5125:{bytes:4,get:'getUint32',max:4294967295},
  5126:{bytes:4,get:'getFloat32'}
};
function fail(message){throw new Error('GLTF skeletal import: '+message);}
function finiteArray(values,name,limit){if(!Array.isArray(values)||values.length>limit||values.some(v=>!Number.isFinite(Number(v))))fail(name+' array invalid or exceeds limit.');}
function identity(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}
function multiply(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function invert(a){
 const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
 const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
 let det=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!Number.isFinite(det)||Math.abs(det)<1e-12)fail('node transform is singular and cannot be inverted.');det=1/det;
 return [(a11*b11-a12*b10+a13*b09)*det,(a02*b10-a01*b11-a03*b09)*det,(a31*b05-a32*b04+a33*b03)*det,(a22*b04-a21*b05-a23*b03)*det,(a12*b08-a10*b11-a13*b07)*det,(a00*b11-a02*b08+a03*b07)*det,(a32*b02-a30*b05-a33*b01)*det,(a20*b05-a22*b02+a23*b01)*det,(a10*b10-a11*b08+a13*b06)*det,(a01*b08-a00*b10-a03*b06)*det,(a30*b04-a31*b02+a33*b00)*det,(a21*b02-a20*b04-a23*b00)*det,(a11*b07-a10*b09-a12*b06)*det,(a00*b09-a01*b07+a02*b06)*det,(a31*b01-a30*b03-a32*b00)*det,(a20*b03-a21*b01+a22*b00)*det];
}
function normalizeQuat(q){const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return q.map(v=>v/l);}
function quatSlerp(a,b,t){let dot=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],bb=b;if(dot<0){dot=-dot;bb=b.map(v=>-v);}if(dot>.9995)return normalizeQuat(a.map((v,i)=>v+(bb[i]-v)*t));const theta=Math.acos(Math.max(-1,Math.min(1,dot))),sin=Math.sin(theta);if(Math.abs(sin)<1e-7)return a.slice();const x=Math.sin((1-t)*theta)/sin,y=Math.sin(t*theta)/sin;return normalizeQuat(a.map((v,i)=>v*x+bb[i]*y));}
function composeTRS(translation,rotation,scale){
 const q=normalizeQuat(rotation),x=q[0],y=q[1],z=q[2],w=q[3],x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2,sx=scale[0],sy=scale[1],sz=scale[2];
 return [(1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,translation[0],translation[1],translation[2],1];
}
function localNodeMatrix(node,trs){
 if(node.matrix&&!trs)return node.matrix.slice();
 return composeTRS(trs?.translation||node.translation,trs?.rotation||node.rotation,trs?.scale||node.scale);
}
function worldMatrices(nodes,locals){
 const worlds=new Array(nodes.length),visiting=new Uint8Array(nodes.length);
 function visit(index){
  if(worlds[index])return worlds[index];
  if(visiting[index])fail('node hierarchy contains a cycle.');
  visiting[index]=1;const parent=nodes[index].parent;
  worlds[index]=parent==null?locals[index]:multiply(visit(parent),locals[index]);
  visiting[index]=0;return worlds[index];
 }
 for(let i=0;i<nodes.length;i++)visit(i);
 return worlds;
}
function decodeBase64(value){
 const raw=value.replace(/\s/g,'');
 if(typeof atob==='function'){const binary=atob(raw),out=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)out[i]=binary.charCodeAt(i);return out.buffer;}
 if(typeof Buffer!=='undefined')return Uint8Array.from(Buffer.from(raw,'base64')).buffer;
 fail('base64 decoder is not available.');
}
function dataUri(uri){
 const comma=uri.indexOf(',');if(comma<0)fail('malformed embedded buffer URI.');
 const meta=uri.slice(0,comma),body=uri.slice(comma+1);
 if(/;base64/i.test(meta))return decodeBase64(body);
 const decoded=decodeURIComponent(body);return new TextEncoder().encode(decoded).buffer;
}
async function readContainer(files,rootFile){
 if(!rootFile)fail('select a .glb or .gltf file.');
 const list=Array.from(files||[]),totalBytes=list.reduce((sum,file)=>sum+(Number(file.size)||0),0);if(totalBytes>MAX_FILE_BYTES)fail('combined GLB/glTF and external buffer files exceed 40 MB.');
 const map=new Map(list.map(f=>[String(f.name).toLowerCase(),f]));
 let json=null,binaryChunks=[];
 const rootBytes=await rootFile.arrayBuffer();if(rootBytes.byteLength>MAX_FILE_BYTES)fail('file exceeds 40 MB limit.');
 const ext=String(rootFile.name).split('.').pop().toLowerCase();
 if(ext==='glb'){
  if(rootBytes.byteLength<20)fail('GLB header is truncated.');
  const view=new DataView(rootBytes);if(view.getUint32(0,true)!==0x46546c67)fail('invalid GLB magic.');
  if(view.getUint32(4,true)!==2)fail('only glTF 2.0 GLB is supported.');
  const declared=view.getUint32(8,true);if(declared>rootBytes.byteLength||declared<20)fail('GLB declared length is invalid.');
  let offset=12;while(offset+8<=declared){const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true),start=offset+8,end=start+length;if(end>declared)fail('GLB chunk exceeds file length.');
   const chunk=rootBytes.slice(start,end);if(type===0x4e4f534a){json=JSON.parse(new TextDecoder().decode(chunk).replace(/\0+$/,'').trim());}
   else if(type===0x004e4942)binaryChunks.push(chunk);
   offset=end;
  }
  if(!json)fail('GLB JSON chunk is missing.');
 }else if(ext==='gltf'){json=JSON.parse(new TextDecoder().decode(rootBytes));}
 else fail('supported skeletal files: GLB and glTF 2.0.');
 if(!json.asset||String(json.asset.version)!=='2.0')fail('asset.version must be 2.0.');
 if(!Array.isArray(json.skins)||!json.skins.length)return {json,buffers:[]};
 for(let i=0;i<(json.nodes||[]).length;i++){const node=json.nodes[i];if(node.skin!==undefined&&(!Number.isInteger(node.skin)||node.skin<0||node.skin>=json.skins.length))fail('node '+i+' references a missing skin.');}
 const buffers=[];
 for(let i=0;i<(json.buffers||[]).length;i++){
  const def=json.buffers[i];let bytes;
  if(def.uri&&def.uri.startsWith('data:'))bytes=dataUri(def.uri);
  else if(def.uri){const decoded=decodeURIComponent(def.uri.split(/[?#]/)[0]),name=decoded.split('/').pop().toLowerCase(),file=map.get(name);if(!file)fail('external buffer "'+name+'" is missing. Select the .gltf and its .bin file together.');if(Number(file.size)>MAX_FILE_BYTES)fail('external buffer exceeds 40 MB.');bytes=await file.arrayBuffer();}
  else if(binaryChunks[i])bytes=binaryChunks[i];
  else if(binaryChunks.length===1)bytes=binaryChunks[0];
  else fail('buffer '+i+' has no embedded data.');
  if(bytes.byteLength<Number(def.byteLength||0))fail('buffer '+i+' is shorter than byteLength.');
  buffers.push(bytes);
 }
 return {json,buffers};
}
function accessorReader(json,buffers){
 return function(index){
  const a=json.accessors?.[index];if(!a)fail('accessor '+index+' is missing.');
  if(a.sparse)fail('sparse accessors are not supported in this first release.');
  const size=TYPES[a.type],component=COMPONENTS[a.componentType],viewDef=json.bufferViews?.[a.bufferView],buffer=buffers[viewDef?.buffer];
  if(!size||!component||!viewDef||!buffer)fail('accessor '+index+' has unsupported type or bufferView.');
  const count=Number(a.count),offset=Number(viewDef.byteOffset||0)+Number(a.byteOffset||0),stride=Number(viewDef.byteStride||size*component.bytes);
  if(!Number.isInteger(count)||count<1||count>MAX_VERTICES*4)fail('accessor '+index+' count is invalid or too large.');
  if(stride<size*component.bytes||stride%component.bytes!==0)fail('accessor '+index+' byteStride is invalid.');
  const end=offset+(count-1)*stride+size*component.bytes;if(offset<0||end>buffer.byteLength||end>Number(viewDef.byteOffset||0)+Number(viewDef.byteLength||buffer.byteLength))fail('accessor '+index+' exceeds its bufferView.');
  const data=new DataView(buffer),out=new Array(count*size);let p=0;
  for(let i=0;i<count;i++)for(let j=0;j<size;j++){
   let v=data[component.get](offset+i*stride+j*component.bytes,component.bytes>1);
   if(a.normalized&&a.componentType!==5126){if(component.signed)v=Math.max(v/component.max,-1);else v=v/component.max;}
   out[p++]=v;
  }
  return {data:out,count,size,componentType:a.componentType,normalized:!!a.normalized,type:a.type};
 };
}
function triangleIndices(indices,mode){
 const out=[];
 if(mode===4){if(indices.length%3!==0)fail('TRIANGLES index count must be divisible by 3.');for(let i=0;i<indices.length;i+=3)out.push(indices[i],indices[i+1],indices[i+2]);}
 else if(mode===5){for(let i=0;i+2<indices.length;i++){if(i%2===0)out.push(indices[i],indices[i+1],indices[i+2]);else out.push(indices[i+1],indices[i],indices[i+2]);}}
 else if(mode===6){for(let i=1;i+1<indices.length;i++)out.push(indices[0],indices[i],indices[i+1]);}
 else fail('mesh primitive mode '+mode+' is unsupported; use triangle meshes.');
 return out;
}
function crossNormal(a,b,c){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(v=>v/l);}
function buildNodes(json){
 const raw=json.nodes||[];if(!raw.length||raw.length>MAX_NODES)fail('node count must be 1–'+MAX_NODES+'.');
 const parents=new Array(raw.length).fill(null);
 raw.forEach((node,i)=>{for(const child of node.children||[]){if(!Number.isInteger(child)||child<0||child>=raw.length)fail('node '+i+' references an invalid child.');if(parents[child]!=null)fail('node '+child+' has more than one parent.');parents[child]=i;}});
 const nodes=raw.map((node,i)=>{
  const translation=(node.translation||[0,0,0]).map(Number),rotation=(node.rotation||[0,0,0,1]).map(Number),scale=(node.scale||[1,1,1]).map(Number);if(translation.length!==3||rotation.length!==4||scale.length!==3)fail('node '+i+' TRS values must have 3/4/3 components.');
  const meshDef=node.mesh==null?null:json.meshes?.[node.mesh],targetCount=meshDef?.primitives?.[0]?.targets?.length||0;
  if(targetCount>32)fail('node '+i+' exceeds the 32 morph-target limit.');
  if(meshDef?.primitives?.some(p=>(p.targets||[]).length!==targetCount))fail('mesh '+node.mesh+' primitives must use a consistent morph-target count.');
  const defaults=Array.isArray(node.weights)?node.weights:(Array.isArray(meshDef?.weights)?meshDef.weights:new Array(targetCount).fill(0));
  if(defaults.length!==targetCount||defaults.some(v=>!Number.isFinite(Number(v))))fail('node '+i+' morph weights do not match its mesh targets.');
  const n={name:String(node.name||('Node '+(i+1))).slice(0,72),parent:parents[i],children:(node.children||[]).slice(),mesh:node.mesh==null?null:Number(node.mesh),skin:node.skin==null?null:Number(node.skin),translation,rotation:normalizeQuat(rotation),scale,matrix:node.matrix?node.matrix.map(Number):null,morphWeights:defaults.map(Number)};
  if(n.matrix&&n.matrix.length!==16)fail('node '+i+' matrix must contain 16 values.');
  if(!n.matrix&&([...n.translation,...n.rotation,...n.scale].some(v=>!Number.isFinite(v))))fail('node '+i+' transform contains invalid values.');
  if(n.mesh!=null&&(!json.meshes||!json.meshes[n.mesh]))fail('node '+i+' references a missing mesh.');
  if(n.skin!=null&&(!json.skins||!json.skins[n.skin]))fail('node '+i+' references a missing skin.');
  return n;
 });
 worldMatrices(nodes,nodes.map(n=>n.matrix?n.matrix:composeTRS(n.translation,n.rotation,n.scale)));
 return nodes;
}
function buildSkins(json,read){
 const raw=json.skins||[];if(!raw.length||raw.length>MAX_SKINS)fail('skin count must be 1–'+MAX_SKINS+'.');
 return raw.map((skin,index)=>{
  const joints=(skin.joints||[]).map(Number);if(!joints.length||joints.length>MAX_JOINTS)fail('skin '+index+' must have 1–'+MAX_JOINTS+' joints.');
  if(new Set(joints).size!==joints.length)fail('skin '+index+' has duplicate joint indices.');
  let inverseBindMatrices=[];
  if(skin.inverseBindMatrices!=null){const a=read(skin.inverseBindMatrices);if(a.size!==16||a.count!==joints.length)fail('skin '+index+' inverseBindMatrices must contain one MAT4 per joint.');inverseBindMatrices=a.data;}
  else for(let i=0;i<joints.length;i++)inverseBindMatrices.push(...identity());
  return {name:String(skin.name||('Skin '+(index+1))).slice(0,72),joints,skeleton:skin.skeleton==null?null:Number(skin.skeleton),inverseBindMatrices};
 });
}
function buildPrimitives(json,read,nodes,skins){
 const result=[];let totalVertices=0;const meshes=json.meshes||[];
 nodes.forEach((node,nodeIndex)=>{
  if(node.mesh==null)return;
  const meshDef=meshes[node.mesh];
  (meshDef.primitives||[]).forEach((primitive,primitiveIndex)=>{
   if(result.length>=MAX_PRIMITIVES)fail('model exceeds '+MAX_PRIMITIVES+' mesh primitives.');
   const attrs=primitive.attributes||{};if(attrs.POSITION==null)fail('mesh '+node.mesh+' primitive '+primitiveIndex+' is missing POSITION.');
   const pos=read(attrs.POSITION);if(pos.size!==3)fail('POSITION must be VEC3.');
   const normal=attrs.NORMAL==null?null:read(attrs.NORMAL);if(normal&&normal.size!==3)fail('NORMAL must be VEC3.');
   const uv=attrs.TEXCOORD_0==null?null:read(attrs.TEXCOORD_0);if(uv&&uv.size!==2)fail('TEXCOORD_0 must be VEC2.');
   const hasJoints=attrs.JOINTS_0!=null,hasWeights=attrs.WEIGHTS_0!=null;if(hasJoints!==hasWeights)fail('JOINTS_0 and WEIGHTS_0 must be supplied together.');
   if(node.skin!=null&&!hasJoints)fail('node '+nodeIndex+' uses a skin but its primitive has no JOINTS_0 / WEIGHTS_0.');
   if(hasJoints&&node.skin==null)fail('primitive has joint attributes but node '+nodeIndex+' does not reference a skin.');
   const joints=hasJoints?read(attrs.JOINTS_0):null,weights=hasWeights?read(attrs.WEIGHTS_0):null;
   if(joints&&(joints.size!==4||weights.size!==4||![5121,5123].includes(joints.componentType)))fail('JOINTS_0 must be VEC4 unsigned byte/short and WEIGHTS_0 must be VEC4.');
   if(joints&&joints.count!==pos.count||weights&&weights.count!==pos.count)fail('skin attribute counts must match POSITION.');
   const indices=primitive.indices==null?Array.from({length:pos.count},(_,i)=>i):read(primitive.indices).data.map(Number);
   const tris=triangleIndices(indices,primitive.mode==null?4:Number(primitive.mode));
   const p=[],n=[],uvs=[],jointData=[],weightData=[],morphTargets=(primitive.targets||[]).map((target,targetIndex)=>{
    const delta={positions:new Array(pos.count*3).fill(0),normals:new Array(pos.count*3).fill(0)};
    if(target.POSITION!=null){const a=read(target.POSITION);if(a.size!==3||a.count!==pos.count)fail('morph target '+targetIndex+' POSITION must be VEC3 and match POSITION count.');delta.positions=a.data.map(Number);}
    if(target.NORMAL!=null){const a=read(target.NORMAL);if(a.size!==3||a.count!==pos.count)fail('morph target '+targetIndex+' NORMAL must be VEC3 and match POSITION count.');delta.normals=a.data.map(Number);}
    if([...delta.positions,...delta.normals].some(v=>!Number.isFinite(v)))fail('morph target '+targetIndex+' contains non-finite deltas.');
    return delta;
   });
   morphTargets.forEach((target,targetIndex)=>{target.name=String(meshDef.extras?.targetNames?.[targetIndex]||primitive.extras?.targetNames?.[targetIndex]||primitive.targets?.[targetIndex]?.name||('Morph '+(targetIndex+1))).slice(0,72);});
   for(let t=0;t<tris.length;t+=3){
    const ids=tris.slice(t,t+3);if(ids.some(i=>!Number.isInteger(i)||i<0||i>=pos.count))fail('triangle index is outside POSITION accessor.');
    const a=ids.map(i=>pos.data.slice(i*3,i*3+3));
    const face=normal?null:crossNormal(a[0],a[1],a[2]);
    for(let k=0;k<3;k++){
     const vi=ids[k];p.push(...a[k]);n.push(...(normal?normal.data.slice(vi*3,vi*3+3):face));uvs.push(...(uv?uv.data.slice(vi*2,vi*2+2):[0,0]));
     for(const target of morphTargets){target.positionsExpanded||(target.positionsExpanded=[]);target.normalsExpanded||(target.normalsExpanded=[]);target.positionsExpanded.push(...target.positions.slice(vi*3,vi*3+3));target.normalsExpanded.push(...target.normals.slice(vi*3,vi*3+3));}
     if(joints){
      const ji=joints.data.slice(vi*4,vi*4+4).map(Number),ww=weights.data.slice(vi*4,vi*4+4).map(Number);
      if(ji.some(v=>!Number.isInteger(v)||v<0||v>=skins[node.skin].joints.length))fail('vertex joint index exceeds the node skin joint list.');
      const sum=ww.reduce((a,b)=>a+b,0);if(ww.some(v=>!Number.isFinite(v)||v<0)||sum<=1e-8)fail('vertex skin weights must be finite, non-negative and non-zero.');
      jointData.push(...ji);weightData.push(...ww.map(v=>v/sum));
     }else{jointData.push(0,0,0,0);weightData.push(1,0,0,0);}
    }
   }
   totalVertices+=p.length/3;if(totalVertices>MAX_VERTICES)fail('model exceeds '+MAX_VERTICES+' expanded vertices.');
   result.push({name:String(meshDef.name||node.name||('Mesh '+(result.length+1))).slice(0,72),nodeIndex,skinIndex:node.skin,sourceMesh:node.mesh,sourcePrimitive:primitiveIndex,material:primitive.material==null?null:Number(primitive.material),positions:p,normals:n,uvs,joints:jointData,weights:weightData,morphTargets:morphTargets.map(t=>({name:t.name,positions:t.positionsExpanded,normals:t.normalsExpanded})),vertexCount:p.length/3});
  });
 });
 if(!result.length)fail('scene has no mesh primitives.');
 return result;
}
function buildAnimations(json,read,nodes){
 const raw=json.animations||[];if(raw.length>MAX_ANIMATIONS)fail('animation count exceeds '+MAX_ANIMATIONS+'.');
 return raw.map((animation,index)=>{
  const samplers=(animation.samplers||[]).map((sampler,si)=>{
   const input=read(sampler.input),output=read(sampler.output),times=input.data;
   if(input.size!==1||input.componentType!==5126)fail('animation sampler '+si+' input must be FLOAT SCALAR.');
   for(let i=0;i<times.length;i++)if(!Number.isFinite(times[i])||times[i]<0||(i&&times[i]<times[i-1]))fail('animation sampler '+si+' timestamps must be ascending and non-negative.');
   return {times,output:output.data,outputSize:output.size,interpolation:['STEP','CUBICSPLINE'].includes(sampler.interpolation)?sampler.interpolation:'LINEAR'};
  });
  const channels=[];
  (animation.channels||[]).forEach((channel,ci)=>{
   const node=Number(channel.target?.node),path=String(channel.target?.path||'');
   if(!Number.isInteger(node)||node<0||node>=nodes.length)fail('animation '+index+' channel '+ci+' has an invalid target node.');
   if(!['translation','rotation','scale','weights'].includes(path))fail('animation '+index+' has unsupported target path '+path+'.');
   const sampler=samplers[channel.sampler];if(!sampler)fail('animation '+index+' channel '+ci+' has a missing sampler.');
   const expected=path==='weights'?nodes[node].morphWeights.length:(path==='rotation'?4:3),expectedCount=sampler.times.length*(sampler.interpolation==='CUBICSPLINE'?3:1);
   if(path==='weights'){
    if(expected<1||expected>32||sampler.outputSize!==1||sampler.output.length!==expectedCount*expected)fail('animation '+index+' channel '+ci+' morph-weight output does not match target count.');
    const cloned={...sampler,outputSize:expected};samplers.push(cloned);channels.push({node,path,sampler:samplers.length-1});
   }else{
    if(nodes[node].matrix)fail('animated node '+node+' must use TRS properties, not a fixed matrix.');
    if(sampler.outputSize!==expected||sampler.output.length!==expectedCount*expected)fail('animation '+index+' channel '+ci+' output size does not match '+path+'.');
    channels.push({node,path,sampler:channel.sampler});
   }
  });
  if(!channels.length)return null;
  if(!samplers.length)fail('animation '+index+' contains channels but no samplers.');
  const start=Math.min(...samplers.map(s=>s.times[0]||0)),end=Math.max(...samplers.map(s=>s.times[s.times.length-1]||0));
  return {name:String(animation.name||('Animation '+(index+1))).slice(0,72),samplers,channels,start,duration:Math.max(.001,end-start)};
 }).filter(Boolean);
}
function quatLerp(a,b,t){return quatSlerp(a,b,t);}
function sampleSampler(sampler,time,path){
 const times=sampler.times,last=times.length-1;if(time<=times[0]){const k=0;return sampler.interpolation==='CUBICSPLINE'?sampler.output.slice((k*3+1)*sampler.outputSize,(k*3+2)*sampler.outputSize):sampler.output.slice(k*sampler.outputSize,(k+1)*sampler.outputSize);}
 if(time>=times[last]){const k=last;return sampler.interpolation==='CUBICSPLINE'?sampler.output.slice((k*3+1)*sampler.outputSize,(k*3+2)*sampler.outputSize):sampler.output.slice(k*sampler.outputSize,(k+1)*sampler.outputSize);}
 let i=0;while(i<last-1&&time>times[i+1])i++;
 const dt=Math.max(1e-8,times[i+1]-times[i]),u=Math.max(0,Math.min(1,(time-times[i])/dt));
 if(sampler.interpolation==='STEP')return sampler.output.slice(i*sampler.outputSize,(i+1)*sampler.outputSize);
 if(sampler.interpolation==='CUBICSPLINE'){
  const sz=sampler.outputSize,o=sampler.output,p0=o.slice((i*3+1)*sz,(i*3+2)*sz),m0=o.slice((i*3+2)*sz,(i*3+3)*sz),p1=o.slice(((i+1)*3+1)*sz,((i+1)*3+2)*sz),m1=o.slice(((i+1)*3)*sz,((i+1)*3+1)*sz);
  const t2=u*u,t3=t2*u,h00=2*t3-3*t2+1,h10=t3-2*t2+u,h01=-2*t3+3*t2,h11=t3-t2;
  const value=p0.map((v,k)=>h00*v+h10*dt*m0[k]+h01*p1[k]+h11*dt*m1[k]);return path==='rotation'?normalizeQuat(value):value;
 }
 const sz=sampler.outputSize,a=sampler.output.slice(i*sz,(i+1)*sz),b=sampler.output.slice((i+1)*sz,(i+2)*sz);
 return path==='rotation'?quatLerp(a,b,u):a.map((v,k)=>v+(b[k]-v)*u);
}
function sampleClipTRS(asset,clipIndex,time){
 const trs=asset.nodes.map(n=>({translation:n.translation.slice(),rotation:n.rotation.slice(),scale:n.scale.slice()})),clip=asset.animations?.[clipIndex]||null;
 if(!clip)return trs;
 const t=clip.start+Math.max(0,Math.min(clip.duration,Number(time)||0));
 for(const channel of clip.channels){if(channel.path==='weights')continue;const value=sampleSampler(clip.samplers[channel.sampler],t,channel.path);trs[channel.node][channel.path]=channel.path==='rotation'?normalizeQuat(value):value;}
 return trs;
}
function sampleClipMorphWeights(asset,clipIndex,time){
 const weights=asset.nodes.map(n=>(n.morphWeights||[]).slice()),clip=asset.animations?.[clipIndex]||null;
 if(!clip)return weights;
 const t=clip.start+Math.max(0,Math.min(clip.duration,Number(time)||0));
 for(const channel of clip.channels){if(channel.path!=='weights')continue;weights[channel.node]=sampleSampler(clip.samplers[channel.sampler],t,'weights');}
 return weights;
}
const FACIAL_EXPRESSIONS={"neutral":{},"smile":{"mouthSmileLeft":0.9,"mouthSmileRight":0.9,"mouthDimpleLeft":0.25,"mouthDimpleRight":0.25,"cheekSquintLeft":0.25,"cheekSquintRight":0.25},"laugh":{"mouthSmileLeft":1,"mouthSmileRight":1,"jawOpen":0.38,"cheekSquintLeft":0.7,"cheekSquintRight":0.7,"noseSneerLeft":0.15,"noseSneerRight":0.15},"sad":{"browInnerUp":0.8,"mouthFrownLeft":0.75,"mouthFrownRight":0.75,"eyeSquintLeft":0.2,"eyeSquintRight":0.2},"angry":{"browDownLeft":0.8,"browDownRight":0.8,"noseSneerLeft":0.55,"noseSneerRight":0.55,"mouthPressLeft":0.35,"mouthPressRight":0.35},"surprised":{"jawOpen":0.85,"eyeWideLeft":0.9,"eyeWideRight":0.9,"browInnerUp":0.8,"browOuterUpLeft":0.75,"browOuterUpRight":0.75},"blink":{"eyeBlinkLeft":1,"eyeBlinkRight":1},"blink-left":{"eyeBlinkLeft":1},"blink-right":{"eyeBlinkRight":1},"jaw-open":{"jawOpen":1},"viseme-a":{"jawOpen":0.62,"mouthFunnel":0.12},"viseme-e":{"mouthSmileLeft":0.35,"mouthSmileRight":0.35,"jawOpen":0.18},"viseme-o":{"mouthFunnel":0.85,"jawOpen":0.28},"viseme-u":{"mouthPucker":0.8},"viseme-m":{"mouthClose":1}};
function normalizedMorphName(value){const name=String(value||'').toLowerCase().replace(/^(blendshape|morph)[_\s-]*/,'').replace(/[^a-z0-9]/g,'');return name.replace(/(eyeblink|mouthsmile|mouthdimple|cheeksquint|nosesneer|browdown|browouterup|mouthpress|eyewide)l$/,'$1left').replace(/(eyeblink|mouthsmile|mouthdimple|cheeksquint|nosesneer|browdown|browouterup|mouthpress|eyewide)r$/,'$1right');}
function facialExpressionWeights(asset,nodeIndex,expression,intensity,baseWeights){
 const preset=FACIAL_EXPRESSIONS[expression]||FACIAL_EXPRESSIONS.neutral,amount=Math.max(0,Math.min(1,Number(intensity)||0)),values=(baseWeights||asset.nodes[nodeIndex].morphWeights||[]).slice();
 const primitives=asset.primitives.filter(p=>p.nodeIndex===nodeIndex);
 for(const primitive of primitives)primitive.morphTargets.forEach((target,index)=>{
  const name=normalizedMorphName(target.name),key=Object.keys(preset).find(k=>normalizedMorphName(k)===name);
  if(key&&index<values.length)values[index]=Math.max(Number(values[index])||0,(Number(preset[key])||0)*amount);
 });
 return values;
}
function easeFacialProgress(value,easing){
 let p=Math.max(0,Math.min(1,Number(value)||0));
 if(easing==='ease-in')p=p*p;
 else if(easing==='ease-out')p=1-(1-p)*(1-p);
 else if(easing==='ease-in-out')p=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
 else if(easing==='smoothstep')p=p*p*(3-2*p);
 return p;
}
function sampleFacialTrack(asset,time,baseWeights){
 const track=asset.facialKeyframes||[];
 if(!track.length)return baseWeights.map((weights,nodeIndex)=>facialExpressionWeights(asset,nodeIndex,asset.facialExpression,asset.facialIntensity,weights));
 const now=Math.max(0,Number(time)||0);
 let left=track[0],right=track[track.length-1],progress=0;
 if(now<=track[0].time)right=left;
 else if(now>=track[track.length-1].time)left=right;
 else{
  for(let i=0;i<track.length-1;i++)if(now>=track[i].time&&now<=track[i+1].time){left=track[i];right=track[i+1];break;}
  progress=easeFacialProgress((now-left.time)/Math.max(1e-6,right.time-left.time),right.easing||'linear');
 }
 return baseWeights.map((weights,nodeIndex)=>{
  const a=facialExpressionWeights(asset,nodeIndex,left.expression,left.intensity,weights);
  if(left===right)return a;
  const b=facialExpressionWeights(asset,nodeIndex,right.expression,right.intensity,weights);
  return a.map((value,index)=>value+((b[index]??value)-value)*progress);
 });
}
function upsertFacialKeyframe(asset,time,expression,intensity,easing='linear'){
 if(!asset||!Array.isArray(asset.nodes))throw new Error('A valid skeletal asset is required.');
 const validExpression=Object.prototype.hasOwnProperty.call(FACIAL_EXPRESSIONS,String(expression))?String(expression):'neutral';
 const key={time:Math.max(0,Math.min(120,Number(time)||0)),expression:validExpression,intensity:Math.max(0,Math.min(1,Number(intensity)||0)),easing:['linear','ease-in','ease-out','ease-in-out','smoothstep'].includes(easing)?easing:'linear'};
 const track=Array.isArray(asset.facialKeyframes)?asset.facialKeyframes.slice():[];
 const index=track.findIndex(item=>Math.abs(Number(item.time)-key.time)<0.0005);
 if(index>=0)track[index]=key;else track.push(key);
 track.sort((a,b)=>a.time-b.time);
 asset.facialKeyframes=track.slice(0,512);
 return key;
}
function withFacialExpression(asset,pose,time){
 if(!asset||!pose)return pose;
 const base=pose.morphWeightsByNode||asset.nodes.map(n=>(n.morphWeights||[]).slice());
 if(Array.isArray(asset.facialKeyframes)&&asset.facialKeyframes.length)pose.morphWeightsByNode=sampleFacialTrack(asset,time,base);
 else if(asset.facialExpression&&asset.facialExpression!=='neutral'&&asset.facialIntensity>0)pose.morphWeightsByNode=base.map((weights,nodeIndex)=>facialExpressionWeights(asset,nodeIndex,asset.facialExpression,asset.facialIntensity,weights));
 return pose;
}
function poseFromTRS(asset,trs,morphWeightsByNode,time){
 const locals=asset.nodes.map((n,i)=>n.matrix?n.matrix.slice():localNodeMatrix(n,trs[i])),worlds=worldMatrices(asset.nodes,locals),skinsByNode={};
 asset.nodes.forEach((node,nodeIndex)=>{
  if(node.skin==null)return;const skin=asset.skins[node.skin],inverseMesh=invert(worlds[nodeIndex]),matrices=[];
  skin.joints.forEach((jointIndex,j)=>{const m=multiply(multiply(inverseMesh,worlds[jointIndex]),skin.inverseBindMatrices.slice(j*16,(j+1)*16));matrices.push(...m);});
  skinsByNode[nodeIndex]=matrices;
 });
 return withFacialExpression(asset,{nodeWorld:worlds,skinsByNode,morphWeightsByNode:morphWeightsByNode||asset.nodes.map(n=>(n.morphWeights||[]).slice())},time);
}
function computePose(asset,clipIndex,time){return poseFromTRS(asset,sampleClipTRS(asset,clipIndex,time),sampleClipMorphWeights(asset,clipIndex,time),time);}
function computeBlendedPose(asset,clipA,timeA,clipB,timeB,weight){
 const a=sampleClipTRS(asset,clipA,timeA),b=sampleClipTRS(asset,clipB,timeB),ma=sampleClipMorphWeights(asset,clipA,timeA),mb=sampleClipMorphWeights(asset,clipB,timeB),w=Math.max(0,Math.min(1,Number(weight)||0));
 if(w<=0)return poseFromTRS(asset,a,ma,timeA);if(w>=1)return poseFromTRS(asset,b,mb,timeA);
 const blended=a.map((trs,index)=>({translation:trs.translation.map((v,k)=>v+(b[index].translation[k]-v)*w),scale:trs.scale.map((v,k)=>v+(b[index].scale[k]-v)*w),rotation:quatSlerp(trs.rotation,b[index].rotation,w)}));
 const morph=ma.map((values,index)=>values.map((v,k)=>v+((mb[index]?.[k]??v)-v)*w));
 return poseFromTRS(asset,blended,morph,timeA);
}
function computeTransitionPose(asset,fromClip,toClip,time,startTime,duration,easing='smoothstep'){
 const start=Math.max(0,Number(startTime)||0),span=Math.max(0,Number(duration)||0),now=Math.max(0,Number(time)||0);
 if(now<start)return computePose(asset,fromClip,now);
 if(span<=1e-6||now>=start+span)return computePose(asset,toClip,now);
 let p=Math.max(0,Math.min(1,(now-start)/span));
 if(easing==='ease-in')p=p*p;
 else if(easing==='ease-out')p=1-(1-p)*(1-p);
 else if(easing==='ease-in-out')p=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
 else if(easing==='smoothstep')p=p*p*(3-2*p);
 return computeBlendedPose(asset,fromClip,now,toClip,now,p);
}
function upsertAnimationSequenceEntry(asset,clip,start,duration,blendIn=.35,easing='smoothstep',loop=false){
 if(!asset||!Array.isArray(asset.animations)||!Number.isInteger(clip)||clip<0||clip>=asset.animations.length)throw new Error('Choose a valid animation clip.');
 const entry={clip,start:Math.max(0,Math.min(120,Number(start)||0)),duration:Math.max(.05,Math.min(120,Number(duration)||asset.animations[clip].duration)),blendIn:Math.max(0,Math.min(10,Number(blendIn)||0)),easing:['linear','ease-in','ease-out','ease-in-out','smoothstep'].includes(easing)?easing:'smoothstep',loop:!!loop};
 const list=Array.isArray(asset.animationSequence)?asset.animationSequence.slice():[],index=list.findIndex(item=>item.clip===clip&&Math.abs(item.start-entry.start)<.0005);
 if(index>=0)list[index]=entry;else list.push(entry);list.sort((a,b)=>a.start-b.start);asset.animationSequence=list.slice(0,128);return entry;
}
function sequenceLocalTime(asset,entry,time){const clip=asset.animations[entry.clip],elapsed=Math.max(0,time-entry.start)*clip.duration/Math.max(.05,entry.duration);return entry.loop?elapsed%clip.duration:Math.min(clip.duration,elapsed);}
function computeSequencePose(asset,time){
 const sequence=asset.animationSequence||[];if(!sequence.length)return computePose(asset,Number(asset.activeClip)||0,time);
 const now=Math.max(0,Number(time)||0);let currentIndex=-1;
 for(let i=0;i<sequence.length;i++){if(sequence[i].start<=now)currentIndex=i;else break;}
 if(currentIndex<0)return computePose(asset,Number(asset.activeClip)||0,now);
 const current=sequence[currentIndex],previous=currentIndex>0?sequence[currentIndex-1]:null;
 if(previous&&now<previous.start+previous.duration&&current.blendIn>1e-6){
  const fade=Math.min(current.blendIn,Math.max(0,previous.start+previous.duration-current.start));
  if(fade>1e-6&&now<current.start+fade){const p=easeFacialProgress((now-current.start)/fade,current.easing);return computeBlendedPose(asset,previous.clip,sequenceLocalTime(asset,previous,now),current.clip,sequenceLocalTime(asset,current,now),p);}
 }
 return computePose(asset,current.clip,sequenceLocalTime(asset,current,now));
}

function analyzeRig(asset){
 if(!asset||!Array.isArray(asset.nodes)||!Array.isArray(asset.skins)||!Array.isArray(asset.primitives))throw new Error('A sanitized skeletal asset is required for rig diagnostics.');
 const nodes=asset.nodes,skins=asset.skins,primitives=asset.primitives,allJoints=new Set(skins.flatMap(s=>s.joints||[])),names=[...allJoints].map(i=>String(nodes[i]?.name||'')).join(' ').toLowerCase();
 const count=(pattern)=>[...allJoints].filter(i=>pattern.test(String(nodes[i]?.name||''))).length;
 const wing=count(/wing|feather/i)>0,tail=count(/tail/i)>0,spine=count(/spine|vertebra/i);
 const legs=count(/leg|foot|paw|hoof/i),arms=count(/arm|hand|shoulder|elbow/i);
 let profile='generic';
 if(wing&&tail)profile='winged-creature';
 else if(tail||spine>=3)profile='serpentine';
 else if(legs>=4)profile='quadruped';
 else if(arms>=2||/hip|pelvis|spine|neck/i.test(names))profile='biped';
 else if(/gear|hinge|servo|piston|mechanical/i.test(names))profile='mechanical';
 const depthOf=index=>{let depth=0,cursor=index,seen=new Set();while(cursor!=null&&Number.isInteger(cursor)&&cursor>=0&&cursor<nodes.length&&!seen.has(cursor)){seen.add(cursor);cursor=nodes[cursor].parent; if(cursor!=null)depth++;}return depth;};
 let rootJointCount=0,maxDepth=0,unusedJoints=0,weightedVertices=0,weightWarningVertices=0;
 const warnings=[],skinReports=[];
 skins.forEach((skin,skinIndex)=>{
  const jointSet=new Set(skin.joints),usage=new Array(skin.joints.length).fill(0);
  const roots=skin.joints.filter(nodeIndex=>!jointSet.has(nodes[nodeIndex]?.parent));
  rootJointCount+=roots.length;
  skin.joints.forEach(index=>{maxDepth=Math.max(maxDepth,depthOf(index));});
  let skinVertices=0,skinWeightWarnings=0;
  primitives.filter(p=>p.skinIndex===skinIndex).forEach(p=>{
   for(let v=0;v<p.positions.length/3;v++){
    let sum=0,active=0;
    for(let k=0;k<4;k++){const at=v*4+k,j=Number(p.joints[at]),w=Number(p.weights[at]);sum+=w;if(w>1e-5){active++;if(j>=0&&j<usage.length)usage[j]++;}}
    if(sum>1e-8){skinVertices++;weightedVertices++;if(Math.abs(sum-1)>.02){skinWeightWarnings++;weightWarningVertices++;}}
    if(active===0){skinWeightWarnings++;weightWarningVertices++;}
   }
  });
  const unused=usage.map((n,i)=>n===0?i:-1).filter(i=>i>=0);unusedJoints+=unused.length;
  if(roots.length!==1)warnings.push('Skin '+(skinIndex+1)+' has '+roots.length+' root joints; verify its skeleton hierarchy.');
  if(unused.length)warnings.push('Skin '+(skinIndex+1)+' has '+unused.length+' joint(s) with no weighted vertices.');
  if(skinWeightWarnings)warnings.push('Skin '+(skinIndex+1)+' has '+skinWeightWarnings+' vertex weight issue(s).');
  skinReports.push({name:skin.name||('Skin '+(skinIndex+1)),jointCount:skin.joints.length,rootJointCount:roots.length,weightedVertices:skinVertices,unusedJointIndices:unused});
 });
 if(!skins.length)warnings.push('No skin is attached to this asset.');
 if(!asset.primitives.some(p=>p.skinIndex!=null))warnings.push('No skinned mesh primitive is bound to a skin.');
 return {profile,profileLabel:({generic:'Generic / unclassified',biped:'Biped',quadruped:'Quadruped',serpentine:'Serpentine / long-body', 'winged-creature':'Winged creature',mechanical:'Mechanical'})[profile],skinCount:skins.length,jointCount:allJoints.size,rootJointCount,maxDepth,weightedVertices,unusedJoints,weightWarningVertices,quality:warnings.length?'needs-review':'good',warnings,skins:skinReports};
}

function boundsAndRoot(asset){
 let low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity],count=0;
 const worlds=worldMatrices(asset.nodes,asset.nodes.map(n=>n.matrix||composeTRS(n.translation,n.rotation,n.scale)));
 for(const primitive of asset.primitives){const m=worlds[primitive.nodeIndex],p=primitive.positions;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],q=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];for(let a=0;a<3;a++){low[a]=Math.min(low[a],q[a]);high[a]=Math.max(high[a],q[a]);}if(++count>MAX_VERTICES)break;}}
 if(!Number.isFinite(low[0])){low=[-.5,-.5,-.5];high=[.5,.5,.5];}
 const center=low.map((v,i)=>(v+high[i])*.5),max=Math.max(.001,...high.map((v,i)=>v-low[i])),scale=1.8/max;
 return {bounds:{min:low,max:high,center},rootTransform:[scale,0,0,0,0,scale,0,0,0,0,scale,0,-center[0]*scale,-center[1]*scale,-center[2]*scale,1]};
}
function sanitizeAsset(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.nodes)||!Array.isArray(raw.skins)||!Array.isArray(raw.primitives)||!Array.isArray(raw.animations))fail('skeletal asset structure/version is invalid.');
 if(raw.nodes.length<1||raw.nodes.length>MAX_NODES||raw.skins.length<1||raw.skins.length>MAX_SKINS||raw.primitives.length<1||raw.primitives.length>MAX_PRIMITIVES||raw.animations.length>MAX_ANIMATIONS)fail('skeletal asset count exceeds supported limits.');
 const nodes=raw.nodes.map((n,i)=>{
  if(!n||!Number.isInteger(n.parent===null?null:n.parent)&&n.parent!==null)fail('node '+i+' parent index invalid.');
  if(n.parent!==null&&(n.parent<0||n.parent>=raw.nodes.length||n.parent===i))fail('node '+i+' parent is out of range.');
  const translation=(n.translation||[0,0,0]).map(Number),rotation=(n.rotation||[0,0,0,1]).map(Number),scale=(n.scale||[1,1,1]).map(Number);if(translation.length!==3||rotation.length!==4||scale.length!==3)fail('node '+i+' TRS values must have 3/4/3 components.');const node={name:String(n.name||('Node '+(i+1))),parent:n.parent,children:Array.isArray(n.children)?n.children.slice():[],mesh:n.mesh==null?null:Number(n.mesh),skin:n.skin==null?null:Number(n.skin),translation,rotation:normalizeQuat(rotation),scale,matrix:n.matrix?n.matrix.map(Number):null,morphWeights:Array.isArray(n.morphWeights)?n.morphWeights.map(Number):[]};
  if(node.children.some(child=>!Number.isInteger(child)||child<0||child>=raw.nodes.length))fail('node '+i+' children array contains an invalid node index.');
  return node;
 });
 nodes.forEach((n,i)=>{if([...n.translation,...n.rotation,...n.scale,...n.morphWeights].some(v=>!Number.isFinite(v))||(n.matrix&&(n.matrix.length!==16||n.matrix.some(v=>!Number.isFinite(v)))))fail('node '+i+' transform/morph weights invalid.');if(n.morphWeights.length>32)fail('node '+i+' exceeds morph-target limit.');});
 const skins=raw.skins.map((s,i)=>{
  if(!Array.isArray(s.joints)||s.joints.length<1||s.joints.length>MAX_JOINTS||!Array.isArray(s.inverseBindMatrices)||s.inverseBindMatrices.length!==s.joints.length*16)fail('skin '+i+' data invalid.');
  if(s.joints.some(j=>!Number.isInteger(j)||j<0||j>=nodes.length))fail('skin '+i+' joint node out of range.');
  if(s.skeleton!=null&&(!Number.isInteger(Number(s.skeleton))||Number(s.skeleton)<0||Number(s.skeleton)>=nodes.length))fail('skin '+i+' skeleton node out of range.');
  finiteArray(s.inverseBindMatrices,'inverse bind matrices',MAX_JOINTS*16);
  return {name:String(s.name||('Skin '+(i+1))),joints:s.joints.slice(),skeleton:s.skeleton==null?null:Number(s.skeleton),inverseBindMatrices:s.inverseBindMatrices.map(Number)};
 });
 nodes.forEach((node,i)=>{if(node.skin!==null&&(!Number.isInteger(node.skin)||node.skin<0||node.skin>=skins.length))fail('node '+i+' references a missing skin.');});
 // Resolve every node once to reject cycles before any GPU resources are created.
 const restLocals=nodes.map(n=>n.matrix?n.matrix.slice():composeTRS(n.translation,n.rotation,n.scale));
 worldMatrices(nodes,restLocals);
 let vertexCount=0;
 const primitives=raw.primitives.map((p,i)=>{
  if(!Number.isInteger(p.nodeIndex)||p.nodeIndex<0||p.nodeIndex>=nodes.length||!Number.isInteger(p.skinIndex===null?null:p.skinIndex)&&p.skinIndex!==null)fail('primitive '+i+' node/skin reference invalid.');
  if(p.skinIndex!==null&&(p.skinIndex<0||p.skinIndex>=skins.length||nodes[p.nodeIndex].skin!==p.skinIndex))fail('primitive '+i+' skin binding invalid.');
  const n=p.positions?.length/3;
  if(!Number.isInteger(n)||n<3||!Array.isArray(p.normals)||p.normals.length!==n*3||!Array.isArray(p.uvs)||p.uvs.length!==n*2||!Array.isArray(p.joints)||p.joints.length!==n*4||!Array.isArray(p.weights)||p.weights.length!==n*4)fail('primitive '+i+' vertex attribute lengths invalid.');
  vertexCount+=n;if(vertexCount>MAX_VERTICES)fail('asset vertex count exceeds limit.');
  for(const [a,name] of [[p.positions,'positions'],[p.normals,'normals'],[p.uvs,'UV'],[p.joints,'joint indices'],[p.weights,'weights']])finiteArray(a,'primitive '+i+' '+name,MAX_VERTICES*4);
  if(p.skinIndex!==null){
   for(let k=0;k<p.joints.length;k++)if(!Number.isInteger(p.joints[k])||p.joints[k]<0||p.joints[k]>=skins[p.skinIndex].joints.length)fail('primitive '+i+' joint index invalid.');
   for(let k=0;k<p.weights.length;k+=4){const w=p.weights.slice(k,k+4);if(w.some(v=>v<0)||w.reduce((sum,v)=>sum+v,0)<=1e-8)fail('primitive '+i+' contains invalid skin weights.');}
  }
  const morphTargets=(p.morphTargets||[]).map((target,ti)=>{if(!Array.isArray(target.positions)||!Array.isArray(target.normals)||target.positions.length!==n*3||target.normals.length!==n*3)fail('primitive '+i+' morph target '+ti+' attribute lengths invalid.');finiteArray(target.positions,'morph POSITION deltas',MAX_VERTICES*3);finiteArray(target.normals,'morph NORMAL deltas',MAX_VERTICES*3);return {name:String(target.name||('Morph '+(ti+1))).slice(0,72),positions:target.positions.map(Number),normals:target.normals.map(Number)};});if(morphTargets.length>32)fail('primitive '+i+' exceeds morph-target limit.');if((nodes[p.nodeIndex].morphWeights||[]).length!==morphTargets.length)fail('primitive '+i+' morph target count does not match its node defaults.');return {name:String(p.name||('Primitive '+(i+1))),nodeIndex:p.nodeIndex,skinIndex:p.skinIndex,sourceMesh:Number(p.sourceMesh||0),sourcePrimitive:Number(p.sourcePrimitive||0),material:p.material==null?null:Number(p.material),positions:p.positions.map(Number),normals:p.normals.map(Number),uvs:p.uvs.map(Number),joints:p.joints.map(Number),weights:p.weights.map(Number),morphTargets,vertexCount:n};
 });
 const animations=raw.animations.map((a,i)=>{
  const samplers=a.samplers||[],channels=a.channels||[];if(channels.length>4096)fail('animation '+i+' channel count exceeds limit.');
  const normalizedSamplers=samplers.map((sampler,si)=>{
   if(!Array.isArray(sampler.times)||!Array.isArray(sampler.output)||!Number.isInteger(sampler.outputSize)||sampler.outputSize<1||sampler.outputSize>32)fail('animation '+i+' sampler '+si+' is invalid.');
   finiteArray(sampler.times,'animation '+i+' sampler timestamps',MAX_VERTICES);
   finiteArray(sampler.output,'animation '+i+' sampler outputs',MAX_VERTICES*12);
   if(!sampler.times.length||sampler.times.some((v,k)=>v<0||(k&&v<sampler.times[k-1])))fail('animation '+i+' sampler timestamps must be ascending and non-negative.');
   const interpolation=['STEP','LINEAR','CUBICSPLINE'].includes(sampler.interpolation)?sampler.interpolation:'LINEAR';
   const factor=interpolation==='CUBICSPLINE'?3:1;if(sampler.output.length!==sampler.times.length*sampler.outputSize*factor)fail('animation '+i+' sampler output length is invalid.');
   return {times:sampler.times.map(Number),output:sampler.output.map(Number),outputSize:sampler.outputSize,interpolation};
  });
  const normalizedChannels=channels.map(c=>({node:Number(c.node),path:String(c.path),sampler:Number(c.sampler)}));
  for(const c of normalizedChannels){if(!Number.isInteger(c.node)||c.node<0||c.node>=nodes.length||!['translation','rotation','scale','weights'].includes(c.path)||!Number.isInteger(c.sampler)||c.sampler<0||c.sampler>=normalizedSamplers.length)fail('animation '+i+' channel reference invalid.');if(c.path!=='weights'&&nodes[c.node].matrix)fail('animated node '+c.node+' must use TRS properties.');const expected=c.path==='weights'?nodes[c.node].morphWeights.length:(c.path==='rotation'?4:3);if(!expected||normalizedSamplers[c.sampler].outputSize!==expected)fail('animation '+i+' channel output size invalid.');}
  const start=Number(a.start)||0,duration=Number(a.duration);if(!Number.isFinite(start)||!Number.isFinite(duration)||duration<=0)fail('animation '+i+' duration is invalid.');
  return {name:String(a.name||('Animation '+(i+1))),start,duration,samplers:normalizedSamplers,channels:normalizedChannels};
 });
 const rootTransform=Array.isArray(raw.rootTransform)&&raw.rootTransform.length===16?raw.rootTransform.map(Number):identity();finiteArray(rootTransform,'root transform',16);
 return {version:1,id:String(raw.id||('skeletal-'+Math.random().toString(36).slice(2,10))),name:String(raw.name||'Imported Skeletal Model').slice(0,96),nodes,skins,primitives,animations,facialExpression:Object.prototype.hasOwnProperty.call(FACIAL_EXPRESSIONS,String(raw.facialExpression||'neutral'))?String(raw.facialExpression||'neutral'):'neutral',facialIntensity:Math.max(0,Math.min(1,Number.isFinite(Number(raw.facialIntensity))?Number(raw.facialIntensity):0)),facialKeyframes:(()=>{const source=Array.isArray(raw.facialKeyframes)?raw.facialKeyframes.slice(0,512):[],byTime=new Map();source.forEach(item=>{const time=Number(item?.time),expression=String(item?.expression||'neutral');if(!Number.isFinite(time)||time<0||time>120||!Object.prototype.hasOwnProperty.call(FACIAL_EXPRESSIONS,expression))return;byTime.set(Math.round(time*2000)/2000,{time:Math.round(time*2000)/2000,expression,intensity:Math.max(0,Math.min(1,Number(item.intensity)||0)),easing:['linear','ease-in','ease-out','ease-in-out','smoothstep'].includes(item.easing)?item.easing:'linear'});});return [...byTime.values()].sort((a,b)=>a.time-b.time);})(),activeClip:Number.isInteger(raw.activeClip)&&raw.activeClip>=0&&raw.activeClip<animations.length?raw.activeClip:0,blendClip:Number.isInteger(raw.blendClip)&&raw.blendClip>=0&&raw.blendClip<animations.length?raw.blendClip:-1,blendWeight:Math.max(0,Math.min(1,Number.isFinite(Number(raw.blendWeight))?Number(raw.blendWeight):0)),animationSequence:(()=>{const list=Array.isArray(raw.animationSequence)?raw.animationSequence.slice(0,128):[],byStart=new Map();list.forEach(item=>{const clip=Number(item?.clip),start=Number(item?.start),duration=Number(item?.duration),blendIn=Number(item?.blendIn);if(!Number.isInteger(clip)||clip<0||clip>=animations.length||!Number.isFinite(start)||start<0||start>120||!Number.isFinite(duration)||duration<=0||duration>120||!Number.isFinite(blendIn)||blendIn<0)return;byStart.set(Math.round(start*2000)/2000,{clip,start:Math.round(start*2000)/2000,duration,blendIn:Math.min(10,blendIn),easing:['linear','ease-in','ease-out','ease-in-out','smoothstep'].includes(item.easing)?item.easing:'smoothstep',loop:!!item.loop});});return [...byStart.values()].sort((a,b)=>a.start-b.start);})(),transition:(raw.transition&&Number.isInteger(raw.transition.fromClip)&&raw.transition.fromClip>=0&&raw.transition.fromClip<animations.length&&Number.isInteger(raw.transition.toClip)&&raw.transition.toClip>=0&&raw.transition.toClip<animations.length&&raw.transition.fromClip!==raw.transition.toClip&&Number.isFinite(Number(raw.transition.startTime))&&Number.isFinite(Number(raw.transition.duration))&&Number(raw.transition.startTime)>=0&&Number(raw.transition.duration)>=0)?{fromClip:raw.transition.fromClip,toClip:raw.transition.toClip,startTime:Number(raw.transition.startTime),duration:Math.min(30,Number(raw.transition.duration)),easing:['linear','ease-in','ease-out','ease-in-out','smoothstep'].includes(raw.transition.easing)?raw.transition.easing:'smoothstep'}:null,rootTransform,bounds:raw.bounds||null,warnings:Array.isArray(raw.warnings)?raw.warnings.map(String):[]};
}
async function parseFiles(files,rootFile){
 const {json,buffers}=await readContainer(files,rootFile);if(!Array.isArray(json.skins)||!json.skins.length)return null;const read=accessorReader(json,buffers),nodes=buildNodes(json),skins=buildSkins(json,read);
 skins.forEach((skin,index)=>skin.joints.forEach(joint=>{if(joint<0||joint>=nodes.length)fail('skin '+index+' references a joint node outside the node list.');}));
 const primitives=buildPrimitives(json,read,nodes,skins),animations=buildAnimations(json,read,nodes);
 if(!primitives.some(p=>p.skinIndex!==null))return null;
 const asset={version:1,id:'skeletal-'+Math.random().toString(36).slice(2,10),name:String(json.asset?.generator||rootFile.name||'GLTF Skeletal Asset').slice(0,96),nodes,skins,primitives,animations,warnings:[]};
 
 Object.assign(asset,boundsAndRoot(asset));
 return sanitizeAsset(asset);
}
return {parseFiles,computePose,computeBlendedPose,computeTransitionPose,computeSequencePose,upsertAnimationSequenceEntry,analyzeRig,sanitizeAsset,facialExpressions:Object.keys(FACIAL_EXPRESSIONS),facialExpressionWeights,upsertFacialKeyframe,sampleFacialTrack,limits:{maxFileBytes:MAX_FILE_BYTES,maxNodes:MAX_NODES,maxJoints:MAX_JOINTS,maxVertices:MAX_VERTICES}};
});