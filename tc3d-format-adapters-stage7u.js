/* TC3D Adapter Expansion Stage 7U — bounded structural adapters.
 * Parses source as data only. Never evaluates imported JavaScript or WebGL shaders.
 */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TROZAL_TC3D_FORMAT_ADAPTERS=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const MAX_BYTES=50*1024*1024, MAX_NODES=2000, MAX_VERTICES=2000000, MAX_TOTAL_VERTICES=5000000;
const TYPES={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const COMPONENTS={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const COMPONENT_BYTES={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
function fail(message){throw new Error(message);}
function toBytes(input){
  if(input instanceof Uint8Array)return input;
  if(input instanceof ArrayBuffer)return new Uint8Array(input);
  if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
  fail('Input binary harus berupa ArrayBuffer atau typed array.');
}
function parseGLB(input){
  const bytes=toBytes(input);
  if(bytes.byteLength>MAX_BYTES)fail('GLB melebihi batas 50 MB.');
  if(bytes.byteLength<20)fail('Header GLB terlalu pendek.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(0,true)!==0x46546c67)fail('Magic GLB tidak valid.');
  if(view.getUint32(4,true)!==2)fail('Hanya GLB versi 2 yang didukung.');
  if(view.getUint32(8,true)!==bytes.byteLength)fail('Panjang GLB tidak cocok dengan header.');
  let offset=12,json=null,binary=null,chunkIndex=0;
  while(offset<bytes.byteLength){
    if(offset+8>bytes.byteLength)fail('Header chunk GLB terpotong.');
    const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);
    offset+=8;
    if(length%4!==0)fail('Panjang chunk GLB harus kelipatan 4 byte.');
    if(length>bytes.byteLength-offset)fail('Chunk GLB terpotong.');
    const chunk=bytes.subarray(offset,offset+length);
    if(chunkIndex===0&&type!==0x4e4f534a)fail('Chunk pertama GLB harus JSON.');
    if(type===0x4e4f534a){
      if(json)fail('Chunk JSON GLB duplikat.');
      try{
        const source=new TextDecoder('utf-8',{fatal:true}).decode(chunk).replace(/[\u0000\s]+$/g,'');
        json=JSON.parse(source);
      }catch(e){fail('Chunk JSON GLB tidak valid: '+e.message);}
    }else if(type===0x004e4942){
      if(binary)fail('Chunk BIN GLB duplikat.');
      binary=chunk;
    }
    offset+=length;
    chunkIndex++;
  }
  if(!json)fail('Chunk JSON GLB tidak ditemukan.');
  return {json,binary};
}
function decodeBase64(value){
  let raw;
  if(typeof atob==='function')raw=atob(value);
  else if(typeof Buffer!=='undefined')raw=Buffer.from(value,'base64').toString('binary');
  else fail('Decoder Base64 tidak tersedia pada runtime ini.');
  const out=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
  return out;
}
function dataUri(uri){
  const m=/^data:([^;,]+)?(;base64)?,([\s\S]*)$/i.exec(uri||'');
  if(!m)fail('Buffer GLTF eksternal belum tersedia: '+uri);
  if(m[2])return decodeBase64(m[3]);
  let decoded;
  try{decoded=decodeURIComponent(m[3]);}catch(e){fail('Data URI GLTF tidak valid: '+e.message);}
  return new TextEncoder().encode(decoded);
}
function makeBuffers(gltf,glbBinary,externalBuffers,externalResolver){
  const defs=gltf.buffers||[];
  let total=0;
  return defs.map((b,i)=>{
    if(!Number.isInteger(b.byteLength)||b.byteLength<0||b.byteLength>MAX_BYTES)fail('byteLength buffer '+i+' tidak valid.');
    let bytes;
    if(externalBuffers&&externalBuffers[i]!==undefined)bytes=toBytes(externalBuffers[i]);
    else if(b.uri&&/^data:/i.test(b.uri))bytes=dataUri(b.uri);
    else if(b.uri){
      const uri=String(b.uri);
      if(/^(?:[a-z]+:|\/\/|\\\\)/i.test(uri)||uri.split(/[?#]/)[0].split('/').includes('..'))fail('URI buffer eksternal ditolak; gunakan resolver terkontrol untuk path relatif yang aman.');
      let resolved;
      if(typeof externalResolver==='function')resolved=externalResolver(uri,i);
      else if(externalResolver&&typeof externalResolver==='object')resolved=externalResolver[uri];
      if(resolved===undefined||resolved===null)fail('Buffer eksternal '+i+' belum disediakan oleh externalResolver.');
      bytes=toBytes(resolved);
    }else if(i===0&&glbBinary)bytes=glbBinary;
    else fail('Buffer '+i+' tidak tersedia. Sertakan GLB, data URI, externalBuffers, atau externalResolver.');
    if(bytes.byteLength<b.byteLength)fail('Buffer '+i+' lebih pendek dari byteLength yang dideklarasikan.');
    total+=bytes.byteLength;
    if(total>MAX_BYTES)fail('Total buffer GLTF melebihi batas 50 MB.');
    return bytes;
  });
}
function normalizeValues(values,componentType){
  const signedMax={5120:127,5122:32767};
  const unsignedMax={5121:255,5123:65535,5125:4294967295};
  const signed=signedMax[componentType],unsigned=unsignedMax[componentType];
  if(signed===undefined&&unsigned===undefined)fail('Accessor float tidak boleh memakai normalized=true.');
  const out=new Float32Array(values.length);
  for(let i=0;i<values.length;i++)out[i]=signed!==undefined?Math.max(values[i]/signed,-1):values[i]/unsigned;
  return out;
}
function readBufferView(gltf,buffers,viewIndex,byteOffset,count,componentType){
  const bv=gltf.bufferViews&&gltf.bufferViews[viewIndex];
  if(!bv)fail('BufferView '+viewIndex+' tidak ditemukan.');
  const bytes=buffers[bv.buffer],size=COMPONENT_BYTES[componentType],C=COMPONENTS[componentType];
  if(!bytes||!size||!C)fail('Buffer atau componentType sparse tidak valid.');
  const viewStart=bv.byteOffset||0,viewLength=bv.byteLength,offset=byteOffset||0;
  if(!Number.isInteger(viewLength)||viewLength<0||viewStart+viewLength>bytes.byteLength||!Number.isInteger(offset)||offset<0||offset%size!==0)fail('Rentang bufferView sparse tidak valid.');
  const byteLength=count*size;
  if(offset+byteLength>viewLength)fail('Data sparse melewati batas bufferView.');
  const out=new C(count),dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const getter={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[componentType];
  for(let i=0;i<count;i++){const at=viewStart+offset+i*size;out[i]=size===1?dv[getter](at):dv[getter](at,true);}
  return out;
}
function accessor(gltf,buffers,index){
  const a=gltf.accessors&&gltf.accessors[index];
  if(!a)fail('Accessor '+index+' tidak ditemukan.');
  const C=COMPONENTS[a.componentType],components=TYPES[a.type],size=COMPONENT_BYTES[a.componentType];
  if(!C||!components)fail('Tipe accessor GLTF tidak didukung: '+a.componentType+'/'+a.type);
  if(!Number.isInteger(a.count)||a.count<0||a.count*components>MAX_VERTICES*16)fail('Jumlah elemen accessor tidak valid atau terlalu besar.');
  let out=new C(a.count*components);
  if(a.bufferView!==undefined){
    const bv=gltf.bufferViews&&gltf.bufferViews[a.bufferView];
    if(!bv)fail('BufferView '+a.bufferView+' tidak ditemukan.');
    const bytes=buffers[bv.buffer];
    if(!bytes)fail('Buffer '+bv.buffer+' untuk accessor tidak ditemukan.');
    const viewStart=bv.byteOffset||0,viewLength=bv.byteLength;
    if(!Number.isInteger(viewLength)||viewLength<0||viewStart+viewLength>bytes.byteLength)fail('Rentang bufferView tidak valid.');
    const elementBytes=components*size,stride=bv.byteStride||elementBytes;
    if(stride<elementBytes||stride%size!==0||(bv.byteStride!==undefined&&(stride%4!==0||stride>252)))fail('byteStride bufferView tidak valid.');
    const accessorOffset=a.byteOffset||0;
    if(!Number.isInteger(accessorOffset)||accessorOffset<0||accessorOffset%size!==0)fail('byteOffset accessor tidak selaras.');
    const start=viewStart+accessorOffset,viewEnd=viewStart+viewLength;
    const dataView=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const getter={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
    for(let i=0;i<a.count;i++)for(let c=0;c<components;c++){
      const at=start+i*stride+c*size;
      if(at+size>viewEnd||at+size>bytes.byteLength)fail('Accessor membaca melewati batas bufferView.');
      out[i*components+c]=size===1?dataView[getter](at):dataView[getter](at,true);
    }
  }
  if(a.sparse){
    const sp=a.sparse;
    if(!Number.isInteger(sp.count)||sp.count<0||sp.count>a.count)fail('Jumlah elemen sparse tidak valid.');
    const indexType=sp.indices&&sp.indices.componentType;
    if(![5121,5123,5125].includes(indexType))fail('Sparse indices harus unsigned byte, short, atau int.');
    const sparseIndices=readBufferView(gltf,buffers,sp.indices.bufferView,sp.indices.byteOffset,sp.count,indexType);
    const sparseValues=readBufferView(gltf,buffers,sp.values.bufferView,sp.values.byteOffset,sp.count*components,a.componentType);
    let previous=-1;
    for(let i=0;i<sp.count;i++){
      const target=sparseIndices[i];
      if(target>=a.count||target<=previous)fail('Sparse indices harus berurutan naik dan berada dalam rentang accessor.');
      previous=target;
      for(let c=0;c<components;c++)out[target*components+c]=sparseValues[i*components+c];
    }
  }
  return a.normalized?normalizeValues(out,a.componentType):out;
}
function parseGLTF(gltf,glbBinary,externalBuffers,externalResolver){
  if(!gltf||!gltf.asset||String(gltf.asset.version||'').split('.')[0]!=='2')fail('GLTF 2.0 diperlukan.');
  const buffers=makeBuffers(gltf,glbBinary,externalBuffers,externalResolver);
  const meshes=gltf.meshes||[],nodes=gltf.nodes||[],materials=gltf.materials||[];
  if(nodes.length>MAX_NODES)fail('Jumlah node melebihi batas aman.');
  const outputMeshes=[],warnings=[];
  let totalVertices=0;
  function addMesh(meshIndex,nodeIndex){
    const mesh=meshes[meshIndex];
    if(!mesh)fail('Mesh '+meshIndex+' pada node '+nodeIndex+' tidak ditemukan.');
    (mesh.primitives||[]).forEach((p,pi)=>{
      if(p.mode!==undefined&&p.mode!==4){warnings.push('Primitive '+meshIndex+':'+pi+' bukan TRIANGLES dan dilewati.');return;}
      if(p.extensions)warnings.push('Primitive '+meshIndex+':'+pi+' memiliki extension yang belum dipetakan.');
      const attrs=p.attributes||{};
      if(attrs.POSITION===undefined){warnings.push('Primitive '+meshIndex+':'+pi+' tanpa POSITION dilewati.');return;}
      const positionDef=gltf.accessors&&gltf.accessors[attrs.POSITION];
      if(!positionDef||positionDef.type!=='VEC3')fail('POSITION harus menggunakan accessor VEC3.');
      const positions=accessor(gltf,buffers,attrs.POSITION);
      const vertexCount=positions.length/3;
      if(vertexCount>MAX_VERTICES)fail('Mesh melebihi batas vertex per primitive.');
      totalVertices+=vertexCount;
      if(totalVertices>MAX_TOTAL_VERTICES)fail('Scene melebihi batas total vertex.');
      const normals=attrs.NORMAL===undefined?null:accessor(gltf,buffers,attrs.NORMAL);
      const uv=attrs.TEXCOORD_0===undefined?null:accessor(gltf,buffers,attrs.TEXCOORD_0);\n      const morphTargets=(p.targets||[]).map((target,ti)=>{\n        const decoded={index:ti,name:(mesh.extras&&mesh.extras.targetNames&&mesh.extras.targetNames[ti])||('Morph Target '+(ti+1)),attributes:{}};\n        ['POSITION','NORMAL','TANGENT'].forEach(semantic=>{if(target[semantic]!==undefined){const values=accessor(gltf,buffers,target[semantic]);const expected=vertexCount*(semantic==='TANGENT'?3:3);if(values.length!==expected)fail('Jumlah '+semantic+' morph target tidak cocok dengan POSITION.');decoded.attributes[semantic.toLowerCase()]=Array.from(values);}});\n        return decoded;\n      });
      if(normals&&normals.length!==vertexCount*3)fail('Jumlah NORMAL tidak cocok dengan POSITION.');
      if(uv&&uv.length!==vertexCount*2)fail('Jumlah TEXCOORD_0 tidak cocok dengan POSITION.');
      let indices=null;
      if(p.indices!==undefined){
        const def=gltf.accessors&&gltf.accessors[p.indices];
        if(!def||def.type!=='SCALAR'||![5121,5123,5125].includes(def.componentType))fail('Accessor indices harus berupa SCALAR unsigned integer.');
        indices=accessor(gltf,buffers,p.indices);
        if(indices.length>MAX_VERTICES*6)fail('Jumlah index terlalu besar.');
        for(let k=0;k<indices.length;k++)if(indices[k]>=vertexCount)fail('Index primitive menunjuk vertex di luar rentang.');
      }
      const materialIndex=p.material;
      if(materialIndex!==undefined&&!materials[materialIndex])fail('Material '+materialIndex+' tidak ditemukan.');
      const mat=materialIndex===undefined?{}:materials[materialIndex];
      const pbr=mat.pbrMetallicRoughness||{};
      outputMeshes.push({
        id:'gltf-n'+nodeIndex+'-m'+meshIndex+'-p'+pi,
        name:(mesh.name||'GLTF Mesh')+' / primitive '+(pi+1),
        type:'mesh',
        geometry:{mode:'triangles',positions:Array.from(positions),normals:normals?Array.from(normals):null,uv:uv?Array.from(uv):null,indices:indices?Array.from(indices):null},\n        morphTargets,\n        morphWeights:(nodes[nodeIndex]&&nodes[nodeIndex].weights)||(mesh.weights)||[],
        material:{name:mat.name||'Material '+(materialIndex===undefined?0:materialIndex),baseColorFactor:pbr.baseColorFactor||[1,1,1,1],metallicFactor:pbr.metallicFactor===undefined?1:pbr.metallicFactor,roughnessFactor:pbr.roughnessFactor===undefined?1:pbr.roughnessFactor,alphaMode:mat.alphaMode||'OPAQUE',doubleSided:!!mat.doubleSided,emissiveFactor:mat.emissiveFactor||[0,0,0],baseColorTexture:pbr.baseColorTexture||null,normalTexture:mat.normalTexture||null},
        source:{mesh:meshIndex,node:nodeIndex,primitive:pi,material:materialIndex===undefined?null:materialIndex,attributes:Object.keys(attrs)}
      });
    });
  }
  const hierarchy=[],visited=new Set(),visiting=new Set(),parents=new Map();
  function walk(nodeIndex,parent,depth){
    if(!Number.isInteger(nodeIndex)||nodeIndex<0||nodeIndex>=nodes.length)fail('Referensi node GLTF tidak valid: '+nodeIndex);
    if(depth>128)fail('Node hierarchy terlalu dalam.');
    if(visiting.has(nodeIndex))fail('Siklus terdeteksi pada node hierarchy GLTF.');
    if(visited.has(nodeIndex)){
      if(parents.get(nodeIndex)!==parent)fail('Node GLTF memiliki lebih dari satu parent.');
      return;
    }
    const node=nodes[nodeIndex];
    if(!node||typeof node!=='object')fail('Node '+nodeIndex+' tidak valid.');
    parents.set(nodeIndex,parent);
    visited.add(nodeIndex);
    visiting.add(nodeIndex);
    if(node.mesh!==undefined){
      if(!Number.isInteger(node.mesh)||node.mesh<0||node.mesh>=meshes.length)fail('Referensi mesh pada node '+nodeIndex+' tidak valid.');
      addMesh(node.mesh,nodeIndex);
    }
    if(node.skin!==undefined&&(!Number.isInteger(node.skin)||!gltf.skins||!gltf.skins[node.skin]))fail('Referensi skin pada node '+nodeIndex+' tidak valid.');
    const children=node.children||[];
    if(!Array.isArray(children))fail('Daftar children pada node '+nodeIndex+' tidak valid.');
    hierarchy.push({index:nodeIndex,name:node.name||'Node '+nodeIndex,parent,children:children.slice(),translation:node.translation||[0,0,0],rotation:node.rotation||[0,0,0,1],scale:node.scale||[1,1,1],matrix:node.matrix||null,mesh:node.mesh===undefined?null:node.mesh,skin:node.skin===undefined?null:node.skin});
    children.forEach(child=>walk(child,nodeIndex,depth+1));
    visiting.delete(nodeIndex);
  }
  let roots=[];
  if(Array.isArray(gltf.scenes)&&gltf.scenes.length){
    const sceneIndex=gltf.scene===undefined?0:gltf.scene;
    const scene=gltf.scenes[sceneIndex];
    if(!scene)fail('Scene GLTF yang dipilih tidak ditemukan.');
    roots=scene.nodes||[];
  }else{
    const childSet=new Set();
    nodes.forEach(n=>(n.children||[]).forEach(c=>childSet.add(c)));
    roots=nodes.map((n,i)=>i).filter(i=>!childSet.has(i));
  }
  roots.forEach(i=>walk(i,null,0));
  const skins=(gltf.skins||[]).map((s,i)=>{
    if(!Array.isArray(s.joints))fail('Skin '+i+' tidak memiliki daftar joints yang valid.');
    s.joints.forEach(j=>{if(!Number.isInteger(j)||j<0||j>=nodes.length)fail('Skin '+i+' memiliki joint node yang tidak valid.');});
    if(s.inverseBindMatrices!==undefined&&!gltf.accessors[s.inverseBindMatrices])fail('Accessor inverseBindMatrices pada skin '+i+' tidak ditemukan.');
    return {index:i,name:s.name||'Skin '+i,joints:s.joints.slice(),skeleton:s.skeleton===undefined?null:s.skeleton,inverseBindMatrices:s.inverseBindMatrices===undefined?null:s.inverseBindMatrices};
  });
  const animations=(gltf.animations||[]).map((a,i)=>({index:i,name:a.name||'Animation '+i,samplers:a.samplers||[],channels:a.channels||[]}));
  return {format:'TC3D-GLTF-INTERCHANGE',version:'1.0',meshes:outputMeshes,hierarchy,skins,animations,materials,warnings,metadata:{asset:gltf.asset,generator:gltf.asset.generator||null,scene:gltf.scene===undefined?0:gltf.scene,extensionsUsed:gltf.extensionsUsed||[],extensionsRequired:gltf.extensionsRequired||[]}};
}
function parseCanvas2D(source){
  const commands=[],warnings=[];
  const re=/\b(ctx|context)\.(fillRect|strokeRect|clearRect|arc|moveTo|lineTo|bezierCurveTo|quadraticCurveTo|closePath|fill|stroke|translate|rotate|scale)\s*\(([^)]*)\)/g;
  let match;
  while((match=re.exec(String(source||'')))&&commands.length<1000){
    const args=match[3].split(',').map(x=>x.trim());
    if(args.some(x=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(x))){
      warnings.push('Argumen dinamis pada Canvas '+match[2]+' tidak dievaluasi.');
      continue;
    }
    commands.push({method:match[2],args:args.map(Number)});
  }
  if(!commands.length)fail('Tidak ditemukan perintah Canvas 2D statis yang dikenali.');
  return {format:'canvas2d-commands',commands,warnings,editable:true};
}
function parseWebGL(source){
  const calls=[],patterns=[
    /\bgl\.(createBuffer|bindBuffer|bufferData|drawArrays|drawElements|enableVertexAttribArray|vertexAttribPointer|useProgram|uniformMatrix4fv|uniform4f|uniform3f)\s*\(([^)]*)\)/g,
    /\bgl\.(enable|disable)\s*\(([^)]*)\)/g
  ];
  patterns.forEach(re=>{
    let match;
    while((match=re.exec(String(source||'')))&&calls.length<1000)calls.push({method:match[1],arguments:match[2].split(',').map(x=>x.trim())});
  });
  if(!calls.length)fail('Tidak ditemukan API WebGL statis yang dikenali.');
  return {format:'webgl-command-analysis',calls,warnings:['Shader dan perintah GPU tidak dieksekusi; hasil ini adalah rencana impor struktural yang dapat ditinjau.']};
}
return {parseGLB,parseGLTF,parseCanvas2D,parseWebGL,limits:{maxBytes:MAX_BYTES,maxNodes:MAX_NODES,maxVertices:MAX_VERTICES,maxTotalVertices:MAX_TOTAL_VERTICES}};
});
