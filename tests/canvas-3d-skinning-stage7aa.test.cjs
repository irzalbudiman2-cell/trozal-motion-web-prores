const assert=require('node:assert/strict');
const S=require('../canvas-3d-skinning-stage7aa.js');
const id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const invChild=[1,0,0,0,0,1,0,0,0,0,1,0,-1,0,0,1];
const rig={schema:'trozal-rig-7v-v1',joints:[
 {name:'Root',semanticId:'root',parent:-1,translation:[0,0,0],rotation:[0,0,0,1]},
 {name:'Arm',semanticId:'arm',parent:0,translation:[1,0,0],rotation:[0,0,0,1]}
],skins:[{inverseBindMatrices:id.concat(invChild)}],bindings:[{objectId:'mesh',vertexCount:3,jointIndices:[1,0,0,0, 1,0,0,0, 1,0,0,0],jointWeights:[1,0,0,0, .5,.5,0,0, 1,0,0,0]}]};
const mesh={positions:[2,0,0, 0,0,0, 2,0,0],normals:[1,0,0, 0,1,0, 1,0,0],indices:[0,1,2]};
assert.equal(S.validateRig(rig).valid,true);
const rest=S.deformMesh(mesh,rig.bindings[0],S.buildSkinMatrices(rig));
assert.deepEqual(rest.positions,mesh.positions,'bind pose must preserve original vertices');
const moved=S.deformMesh(mesh,rig.bindings[0],S.buildSkinMatrices(rig,[{jointIndex:1,translation:[2,0,0]}]));
assert.ok(Math.abs(moved.positions[0]-3)<1e-6,'child-weighted vertex follows translated joint');
assert.ok(Math.abs(moved.positions[3]-.5)<1e-6,'two-influence vertex blends parent and child transforms');
const rotated=S.deformMesh(mesh,rig.bindings[0],S.buildSkinMatrices(rig,[{jointIndex:1,rotation:[0,0,Math.SQRT1_2,Math.SQRT1_2]}]));
assert.ok(Math.abs(rotated.positions[6]-1)<1e-6&&Math.abs(rotated.positions[7]-1)<1e-6,'joint rotation occurs around its bind pivot');
assert.ok(Math.abs(rotated.normals[6])<1e-6&&Math.abs(rotated.normals[7]-1)<1e-6,'normals follow the joint rotation');
const scene={version:2,objects:[{id:'mesh',type:'mesh',meshData:mesh}]};
const applied=S.deformScene(scene,rig,[{jointIndex:1,translation:[2,0,0]}]);
assert.equal(applied.report.deformedObjects,1);assert.equal(scene.objects[0].meshData.positions[0],2,'source scene must remain immutable');assert.equal(applied.project.objects[0].meshData.positions[0],3);
const bad={...rig,bindings:[{...rig.bindings[0],jointWeights:[1,0,0,0,0,0,0,0,1,0,0,0]}]};
assert.equal(S.validateRig(bad).valid,false,'non-normalized skin weights must be rejected');
assert.throws(()=>S.deformMesh(mesh,{...rig.bindings[0],vertexCount:2},S.buildSkinMatrices(rig)),/vertexCount/);
assert.throws(()=>S.buildSkinMatrices(rig,[{jointIndex:9}]),/jointIndex/);
console.log('Stage 7AA CPU skinning tests passed');
