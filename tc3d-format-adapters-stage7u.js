/* TC3D Adapter Expansion Stage 7U — safe structural adapters.
 * No source JavaScript is evaluated. GLTF JSON and GLB v2 are parsed as data.
 */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TROZAL_TC3D_FORMAT_ADAPTERS=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const MAX_BYTES=50*1024*1024, MAX_NODES=2000, MAX_VERTICES=2000000;
const TYPES={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
const COMPONENTS={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const COMPONENT_BYTES={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
function fail(message){throw new Error(message);}
function parseGLB(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes.byteLength>MAX_BYTES)fail('GLB melebihi batas 50 MB.');
 if(bytes.byteLength<20)fail('Header GLB terlalu pendek.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==0x46546c67)fail('Magic GLB tidak valid.');
 if(view.getUint32(4,true)!==2)fail('Hanya GLB versi 2 yang didukung.');
 const declared=view.getUint32(8,true);if(declared!==bytes.byteLength)fail('Panjang GLB tidak cocok dengan header.');
 let offset=12,json=null,binary=null;
 while(offset+8<=bytes.length){
  const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;
  if(length>bytes.length-offset)fail('Chunk GLB terpotong.');
  const chunk=bytes.subarray(offset,offset+length);
  if(type===0x4e4f534a){try{json=JSON.parse(new TextDecoder().decode(chunk).replace(/\\0+$/,''));}catch(e){fail('Chunk JSON GLB tidak valid: '+e.message);}}
  else if(type===0x004e4942)binary=chunk;
  offset+=length;
 }
 if(!json)fail('Chunk JSON GLB tidak ditemukan.');
 return {json,binary};
}
function dataUri(uri){
 const m=/^data:([^;,]+)?(;base64)?,(.*)$/s.exec(uri||'');if(!m)fail('Buffer eksternal GLTF tidak tersedia: '+uri);
 if(m[2]){const raw=atob(m[3]);const out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out;}
 return new TextEncoder().encode(decodeURIComponent(m[3]));
}
function makeBuffers(gltf,glbBinary,externalBuffers){
 return (gltf.buffers||[]).map((b,i)=>{
  let bytes;
  if(b.uri)bytes=externalBuffers&&externalBuffers[i]?new Uint8Array(externalBuffers[i]):dataUri(b.uri);
  else if(i===0&&glbBinary)bytes=glbBinary;
  else fail('Buffer '+i+' tidak tersedia. Sertakan GLB atau data URI.');
  if(b.byteLength>bytes.byteLength)fail('Buffer '+i+' lebih pendek dari byteLength yang dideklarasikan.');
  return bytes;
 });
}
function accessor(gltf,buffers,index){
 const a=gltf.accessors&&gltf.accessors[index];if(!a)fail('Accessor '+index+' tidak ditemukan.');
 if(a.sparse)fail('Accessor sparse belum didukung; diperlukan ekspansi sparse sebelum impor.');
 const C=COMPONENTS[a.componentType],count=TYPES[a.type],size=COMPONENT_BYTES[a.componentType];
 if(!C||!count)fail('Tipe accessor GLTF tidak didukung: '+a.componentType+'/'+a.type);
 const n=a.count*count;if(n>MAX_VERTICES*16)fail('Accessor terlalu besar.');
 const out=new C(n);
 if(a.bufferView===undefined)return out;
 const bv=gltf.bufferViews[a.bufferView],bytes=buffers[bv.buffer],stride=bv.byteStride||count*size;
 const start=(bv.byteOffset||0)+(a.byteOffset||0);
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const getter=({5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'})[a.componentType];
 for(let i=0;i<a.count;i++)for(let c=0;c<count;c++){
  const at=start+i*stride+c*size;if(at+size>bytes.byteLength)fail('Accessor đọc vượt giới hạn buffer.');
  out[i*count+c]=size===1?view[getter](at):view[getter](at,true);
 }
 return out;
}
function parseGLTF(gltf,glbBinary,externalBuffers){
 if(!gltf||gltf.asset?.version?.split('.')[0]!=='2')fail('GLTF 2.0 diperlukan.');
 const buffers=makeBuffers(gltf,glbBinary,externalBuffers),meshes=gltf.meshes||[],nodes=gltf.nodes||[];
 if(nodes.length>MAX_NODES)fail('Jumlah node melebihi batas aman.');
 const materials=gltf.materials||[],out=[],warnings=[];
 const addMesh=(meshIndex,nodeIndex)=>{
  const mesh=meshes[meshIndex];if(!mesh)return;
  (mesh.primitives||[]).forEach((p,pi)=>{
   if(p.mode!==undefined&&p.mode!==4){warnings.push('Primitive '+meshIndex+':'+pi+' bukan TRIANGLES dan belum dikonversi.');return;}
   if(p.extensions||p.targets){warnings.push('Morph/extension primitive '+meshIndex+':'+pi+' disimpan sebagai metadata, belum dibake.');}
   const attrs=p.attributes||{},pos=attrs.POSITION===undefined?null:accessor(gltf,buffers,attrs.POSITION);
   if(!pos){warnings.push('Primitive tanpa POSITION dilewati.');return;}
   if(pos.length/3>MAX_VERTICES)fail('Mesh melebihi batas vertex.');
   const normals=attrs.NORMAL===undefined?null:accessor(gltf,buffers,attrs.NORMAL);
   const uv=attrs.TEXCOORD_0===undefined?null:accessor(gltf,buffers,attrs.TEXCOORD_0);
   const indices=p.indices===undefined?null:accessor(gltf,buffers,p.indices);
   const mat=materials[p.material]||{};
   const pbr=mat.pbrMetallicRoughness||{};
   out.push({id:'gltf-n'+nodeIndex+'-m'+meshIndex+'-p'+pi,name:(mesh.name||'GLTF Mesh')+' / primitive '+(pi+1),type:'mesh',
    geometry:{mode:'triangles',positions:Array.from(pos),normals:normals?Array.from(normals):null,uv:uv?Array.from(uv):null,indices:indices?Array.from(indices):null},
    material:{name:mat.name||'Material '+(p.material??0),baseColorFactor:pbr.baseColorFactor||[1,1,1,1],metallicFactor:pbr.metallicFactor??1,roughnessFactor:pbr.roughnessFactor??1,alphaMode:mat.alphaMode||'OPAQUE',doubleSided:!!mat.doubleSided,emissiveFactor:mat.emissiveFactor||[0,0,0],baseColorTexture:pbr.baseColorTexture??null,normalTexture:mat.normalTexture??null},
    source:{mesh:meshIndex,node:nodeIndex,primitive:pi,material:p.material??null,attributes:Object.keys(attrs)}});
  });
 };
 const visit=(nodeIndex,parent,depth)=>{
  if(depth>128)fail('Node hierarchy terlalu dalam.');
  const n=nodes[nodeIndex];if(!n)return;
  const transform={translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1],matrix:n.matrix||null};
  const record={nodeIndex,name:n.name||'Node '+nodeIndex,transform,parent,children:n.children||[],mesh:n.mesh??null,skin:n.skin??null};
  if(n.mesh!==undefined)addMesh(n.mesh,nodeIndex);
  (n.children||[]).forEach(child=>visit(child,nodeIndex,depth+1));
  return record;
 };
 const roots=(gltf.scenes||[])[gltf.scene||0]?.nodes||nodes.map((n,i)=>i).filter(i=>!nodes.some(x=>(x.children||[]).includes(i)));
 const hierarchy=[];const walk=(i,parent,d)=>{const n=nodes[i];if(!n)return;hierarchy.push({index:i,name:n.name||'Node '+i,parent,children:n.children||[],translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1],matrix:n.matrix||null,mesh:n.mesh??null,skin:n.skin??null});(n.children||[]).forEach(c=>walk(c,i,d+1));if(d>128)fail('Node hierarchy terlalu dalam.');};
 roots.forEach(i=>walk(i,null,0));
 nodes.forEach((n,i)=>{if(n.mesh!==undefined&&!hierarchy.some(h=>h.index===i))walk(i,null,0);});
 const skins=(gltf.skins||[]).map((s,i)=>({index:i,name:s.name||'Skin '+i,joints:s.joints||[],skeleton:s.skeleton??null,inverseBindMatrices:s.inverseBindMatrices??null}));
 const animations=(gltf.animations||[]).map((a,i)=>({index:i,name:a.name||'Animation '+i,samplers:a.samplers||[],channels:a.channels||[]}));
 return {format:'TC3D-GLTF-INTERCHANGE',version:'1.0',meshes:out,hierarchy,skins,animations,materials,warnings,metadata:{asset:gltf.asset,generator:gltf.asset?.generator,scene:gltf.scene,extensionsUsed:gltf.extensionsUsed||[],extensionsRequired:gltf.extensionsRequired||[]}};
}
function parseCanvas2D(source){
 const s=String(source||''),commands=[],warnings=[];
 const re=/\\b(ctx|context)\\.(fillRect|strokeRect|clearRect|arc|moveTo|lineTo|bezierCurveTo|quadraticCurveTo|closePath|fill|stroke|translate|rotate|scale)\\s*\\(([^)]*)\\)/g;let m;
 while((m=re.exec(s))&&commands.length<1000){const args=m[3].split(',').map(x=>x.trim());if(args.some(x=>!/^[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?$/i.test(x))) {warnings.push('Dynamic Canvas argument pada '+m[2]+' tidak dievaluasi.');continue;}commands.push({method:m[2],args:args.map(Number)});}
 if(!commands.length)fail('Tidak ditemukan perintah Canvas 2D statis yang dikenali.');
 return {format:'canvas2d-commands',commands,warnings,editable:true};
}
function parseWebGL(source){
 const s=String(source||''),calls=[],patterns=[/\\bgl\\.(createBuffer|bindBuffer|bufferData|drawArrays|drawElements|enableVertexAttribArray|vertexAttribPointer|useProgram|uniformMatrix4fv|uniform4f|uniform3f)\\s*\\(([^)]*)\\)/g,/\\bgl\\.(enable|disable)\\s*\\(([^)]*)\\)/g];
 patterns.forEach(re=>{let m;while((m=re.exec(s))&&calls.length<1000)calls.push({method:m[1],arguments:m[2].split(',').map(x=>x.trim())});});
 if(!calls.length)fail('Tidak ditemukan API WebGL statis yang dikenali.');
 return {format:'webgl-command-analysis',calls,warnings:['WebGL shader/program execution is not replayed. GPU resource setup and draw calls are reported as an editable import plan.']};
}
return {parseGLB,parseGLTF,parseCanvas2D,parseWebGL,limits:{maxBytes:MAX_BYTES,maxNodes:MAX_NODES,maxVertices:MAX_VERTICES}};
});
