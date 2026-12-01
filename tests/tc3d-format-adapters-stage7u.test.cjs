const assert=require('node:assert/strict');
const a=require('../tc3d-format-adapters-stage7u.js');

const canvas=a.parseCanvas2D('ctx.fillRect(10,20,30,40); ctx.arc(20,20,5,0,6.28);');
assert.equal(canvas.commands.length,2);
assert.equal(canvas.commands[0].method,'fillRect');
const dynamic=a.parseCanvas2D('ctx.fillRect(width,20,30,40); ctx.strokeRect(1,2,3,4);');
assert.equal(dynamic.commands.length,1);
assert.equal(dynamic.warnings.length,1);

const webgl=a.parseWebGL('gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.drawArrays(gl.TRIANGLES,0,3);');
assert.equal(webgl.calls.length,2);
assert.match(webgl.warnings[0],/tidak dieksekusi/);

const gltf={
  asset:{version:'2.0'},
  buffers:[{byteLength:36}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],
  accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],
  materials:[{name:'Red',pbrMetallicRoughness:{baseColorFactor:[1,0,0,1],metallicFactor:.2,roughnessFactor:.5}}],
  meshes:[{name:'Triangle',primitives:[{attributes:{POSITION:0},material:0}]}],
  nodes:[{name:'Root',mesh:0}],
  scenes:[{nodes:[0]}],
  scene:0
};
const raw=new Float32Array([0,0,0,1,0,0,0,1,0]);
const result=a.parseGLTF(gltf,null,[raw.buffer]);
assert.equal(result.meshes.length,1);
assert.equal(result.meshes[0].geometry.positions.length,9);
assert.equal(result.meshes[0].material.name,'Red');
assert.equal(result.hierarchy[0].name,'Root');

const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},buffers:[],nodes:[],scenes:[{nodes:[]}]}));
const pad=(4-json.length%4)%4;
const chunk=Buffer.concat([json,Buffer.alloc(pad,0x20)]);
const glb=Buffer.alloc(12+8+chunk.length);
glb.writeUInt32LE(0x46546c67,0);
glb.writeUInt32LE(2,4);
glb.writeUInt32LE(glb.length,8);
glb.writeUInt32LE(chunk.length,12);
glb.writeUInt32LE(0x4e4f534a,16);
chunk.copy(glb,20);
assert.equal(a.parseGLB(glb).json.asset.version,'2.0');
assert.throws(()=>a.parseGLB(Buffer.from('bad')),/Header GLB/);

const cyclic={asset:{version:'2.0'},buffers:[],nodes:[{children:[0]}],scenes:[{nodes:[0]}]};
assert.throws(()=>a.parseGLTF(cyclic,null,[]),/Siklus/);

const outOfBounds={
  asset:{version:'2.0'},buffers:[{byteLength:4}],bufferViews:[{buffer:0,byteLength:4}],
  accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}]
};
assert.throws(()=>a.parseGLTF(outOfBounds,null,[new ArrayBuffer(4)]),/melewati batas/);


const sparseBytes=Buffer.alloc(3+36);
sparseBytes[0]=1;sparseBytes[1]=2;sparseBytes[2]=0;
new Float32Array(sparseBytes.buffer,sparseBytes.byteOffset+4,9).set([0,0,0,2,0,0,0,2,0]);
const sparseGLTF={
 asset:{version:'2.0'},buffers:[{byteLength:sparseBytes.length,uri:'mesh.bin'}],
 bufferViews:[{buffer:0,byteOffset:0,byteLength:3},{buffer:0,byteOffset:4,byteLength:36}],
 accessors:[{componentType:5126,count:3,type:'VEC3',sparse:{count:3,indices:{bufferView:0,componentType:5121},values:{bufferView:1}}}],
 meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}]
};
assert.throws(()=>a.parseGLTF(sparseGLTF,null,[]),/externalResolver/);
const sparseResult=a.parseGLTF(sparseGLTF,null,[],()=>sparseBytes);
assert.deepEqual(sparseResult.meshes[0].geometry.positions,[0,0,0,2,0,0,0,2,0]);
assert.throws(()=>a.parseGLTF(sparseGLTF,null,[],()=>sparseBytes),/sparse/ , 'sparse data should be accepted');
const morphBuffer=new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]);
const morphGltf={
 asset:{version:'2.0'},buffers:[{byteLength:morphBuffer.byteLength}],
 bufferViews:[{buffer:0,byteOffset:0,byteLength:36},{buffer:0,byteOffset:36,byteLength:36}],
 accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'},{bufferView:1,componentType:5126,count:3,type:'VEC3'}],
 meshes:[{extras:{targetNames:['Smile']},weights:[0.25],primitives:[{attributes:{POSITION:0},targets:[{POSITION:1}]}]}],
 nodes:[{mesh:0}],scenes:[{nodes:[0]}]
};
const morphOut=a.parseGLTF(morphGltf,null,[morphBuffer.buffer]);
assert.equal(morphOut.meshes[0].morphTargets[0].name,'Smile');
assert.equal(morphOut.meshes[0].morphTargets[0].attributes.position.length,9);
assert.deepEqual(morphOut.meshes[0].morphWeights,[0.25]);
assert.throws(()=>a.parseGLTF({...sparseGLTF,buffers:[{byteLength:sparseBytes.length,uri:'https://evil.invalid/mesh.bin'}]},null,[],()=>sparseBytes),/ditolak/);
console.log('TC3D sparse, external resolver, morph target and baseline adapter tests passed.');

