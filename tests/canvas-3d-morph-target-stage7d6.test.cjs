'use strict';
const assert=require('node:assert/strict');
const skeletal=require('../canvas-3d-skeletal.js');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function baseAsset(){
 const zeros=Array(9).fill(0);
 return {
  version:1,name:'Morph fixture',
  nodes:[
   {name:'Face',parent:null,children:[1],mesh:0,skin:0,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[0,0]},
   {name:'Joint',parent:0,children:[],mesh:null,skin:null,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]}
  ],
  skins:[{name:'Face rig',joints:[1],skeleton:1,inverseBindMatrices:I}],
  primitives:[{name:'Face primitive',nodeIndex:0,skinIndex:0,sourceMesh:0,sourcePrimitive:0,material:null,
   positions:[0,0,0,1,0,0,0,1,0],normals:[0,0,1,0,0,1,0,0,1],uvs:[0,0,1,0,0,1],
   joints:[0,0,0,0,0,0,0,0,0,0,0,0],weights:[1,0,0,0,1,0,0,0,1,0,0,0],
   morphTargets:[{positions:[1,0,0,1,0,0,1,0,0],normals:zeros},{positions:[0,1,0,0,1,0,0,1,0],normals:zeros}],vertexCount:3}],
  animations:[
   {name:'Smile',start:0,duration:1,samplers:[{times:[0,1],outputSize:2,interpolation:'LINEAR',output:[0,0,1,0]}],channels:[{node:0,path:'weights',sampler:0}]},
   {name:'Blink',start:0,duration:1,samplers:[{times:[0,1],outputSize:2,interpolation:'STEP',output:[0,0,0,1]}],channels:[{node:0,path:'weights',sampler:0}]},
   {name:'Cubic smile',start:0,duration:1,samplers:[{times:[0,1],outputSize:2,interpolation:'CUBICSPLINE',output:[0,0,0,0,1,0,1,0,1,0,0,0]}],channels:[{node:0,path:'weights',sampler:0}]}
  ]
 };
}
const asset=skeletal.sanitizeAsset(baseAsset());
assert.equal(asset.primitives[0].morphTargets.length,2,'two morph targets survive asset sanitization');
assert.equal(asset.primitives[0].morphTargets[0].positions.length,9,'expanded morph POSITION deltas are retained');
assert.deepEqual(asset.nodes[0].morphWeights,[0,0],'node default weights survive sanitization');
assert.deepEqual(skeletal.computePose(asset,0,0.5).morphWeightsByNode[0],[0.5,0],'LINEAR morph weights interpolate');
assert.deepEqual(skeletal.computePose(asset,1,0.75).morphWeightsByNode[0],[0,0],'STEP morph weights hold the prior key');
assert.deepEqual(skeletal.computePose(asset,1,1).morphWeightsByNode[0],[0,1],'STEP morph weights reach the final key');
assert.deepEqual(skeletal.computePose(asset,2,0.5).morphWeightsByNode[0],[0.5,0],'CUBICSPLINE morph weights evaluate Hermite tangents');
assert.deepEqual(skeletal.computeBlendedPose(asset,0,1,1,1,0.5).morphWeightsByNode[0],[0.5,0.5],'clip blending interpolates morph weights');
const transition=skeletal.computeTransitionPose(asset,0,1,0.5,0,1,'linear');
assert.deepEqual(transition.morphWeightsByNode[0],[0.25,0],'transition blending interpolates sampled source/target morph weights at the transition midpoint');
const malformed=baseAsset();malformed.primitives[0].morphTargets[0].positions.pop();
assert.throws(()=>skeletal.sanitizeAsset(malformed),/morph target.*attribute lengths invalid/i,'malformed morph delta lengths are rejected');
const badWeights=baseAsset();badWeights.nodes[0].morphWeights=[0];
assert.throws(()=>skeletal.sanitizeAsset(badWeights),/morph target count does not match/i,'node defaults cannot silently disagree with primitive target count');
const matrixAsset=baseAsset();matrixAsset.nodes[0].matrix=I.slice();const matrixSanitized=skeletal.sanitizeAsset(matrixAsset);assert.deepEqual(skeletal.computePose(matrixSanitized,0,0.5).morphWeightsByNode[0],[0.5,0],'morph-weight animation remains valid on matrix-authored nodes');
console.log('Stage 7D.6 morph-target parsing/pose foundation contracts passed.');
