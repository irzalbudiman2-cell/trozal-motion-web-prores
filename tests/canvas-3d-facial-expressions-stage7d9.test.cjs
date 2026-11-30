'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Skeletal=require('../canvas-3d-skeletal.js');
const studio=fs.readFileSync(path.join(__dirname,'..','canvas-3d-studio.js'),'utf8');
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const raw={
 version:1,id:'facial-fixture',name:'Facial Fixture',
 nodes:[{name:'Face',parent:null,children:[],mesh:0,skin:0,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[0,0,0]}],
 skins:[{name:'Face Rig',joints:[0],skeleton:0,inverseBindMatrices:identity}],
 primitives:[{name:'Face Mesh',nodeIndex:0,skinIndex:0,sourceMesh:0,sourcePrimitive:0,material:null,positions:[0,0,0,1,0,0,0,1,0],normals:[0,0,1,0,0,1,0,0,1],uvs:[0,0,1,0,0,1],joints:[0,0,0,0,0,0,0,0,0,0,0,0],weights:[1,0,0,0,1,0,0,0,1,0,0,0],morphTargets:[
  {name:'mouthSmileLeft',positions:[0,0,0,0,0,0,0,0,0],normals:[0,0,0,0,0,0,0,0,0]},
  {name:'mouthSmileRight',positions:[0,0,0,0,0,0,0,0,0],normals:[0,0,0,0,0,0,0,0,0]},
  {name:'eyeBlink_L',positions:[0,0,0,0,0,0,0,0,0],normals:[0,0,0,0,0,0,0,0,0]}
 ],vertexCount:3}],
 animations:[],facialExpression:'smile',facialIntensity:.8
};
const asset=Skeletal.sanitizeAsset(raw);
assert.deepEqual(asset.primitives[0].morphTargets.map(t=>t.name),['mouthSmileLeft','mouthSmileRight','eyeBlink_L']);
let pose=Skeletal.computePose(asset,0,0);
assert.ok(Math.abs(pose.morphWeightsByNode[0][0]-.72)<1e-6,'Smile preset should drive left smile blendshape at requested intensity.');
assert.ok(Math.abs(pose.morphWeightsByNode[0][1]-.72)<1e-6,'Smile preset should drive right smile blendshape at requested intensity.');
assert.equal(pose.morphWeightsByNode[0][2],0,'Unrelated facial targets must remain untouched.');
asset.facialExpression='blink-left';asset.facialIntensity=.65;
pose=Skeletal.computePose(asset,0,0);
assert.ok(Math.abs(pose.morphWeightsByNode[0][2]-.65)<1e-6,'Left blink preset must support common _L target naming.');
asset.facialExpression='neutral';pose=Skeletal.computePose(asset,0,0);
assert.deepEqual(pose.morphWeightsByNode[0],[0,0,0],'Neutral preset must preserve base animation weights.');
const saved=Skeletal.sanitizeAsset({...asset,facialExpression:'surprised',facialIntensity:.4});
assert.equal(saved.facialExpression,'surprised');
assert.equal(saved.facialIntensity,.4);
assert.ok(Skeletal.facialExpressions.includes('viseme-o'));
assert.equal(typeof Skeletal.facialExpressionWeights,'function');
for(const id of ['trozal3DFacialExpression','trozal3DFacialIntensity','trozal3DFacialInfo'])assert.ok(studio.includes('id="'+id+'"'),'Missing facial expression UI control '+id);
assert.ok(studio.includes("asset.facialExpression=e.target.value"),'Facial preset control must update the selected skeletal asset.');
assert.ok(studio.includes("asset.facialIntensity=Math.max(0,Math.min(1,Number(e.target.value)||0))"),'Facial intensity must be clamped and applied.');
console.log('PASS: Stage 7D.9 named facial blendshapes, presets, intensity, asset persistence, and studio controls.');
