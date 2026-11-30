'use strict';
const assert=require('node:assert/strict');
const S=require('../canvas-3d-skeletal.js');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const nodes=[
 {name:'Root',parent:null,children:[1,4],mesh:0,skin:0,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]},
 {name:'Spine',parent:0,children:[2,3],translation:[0,1,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]},
 {name:'Wing_L',parent:1,children:[],translation:[-1,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]},
 {name:'Wing_R',parent:1,children:[],translation:[1,0,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]},
 {name:'Tail_01',parent:0,children:[],translation:[0,-1,0],rotation:[0,0,0,1],scale:[1,1,1],matrix:null,morphWeights:[]}
];
const raw={version:1,id:'rig-diagnostics-fixture',nodes,skins:[{name:'DragonRig',joints:[0,1,2,3,4],skeleton:0,inverseBindMatrices:[...I,...I,...I,...I,...I]}],primitives:[{name:'Body',nodeIndex:0,skinIndex:0,sourceMesh:0,sourcePrimitive:0,material:null,positions:[0,0,0,1,0,0,0,1,0],normals:[0,0,1,0,0,1,0,0,1],uvs:[0,0,1,0,0,1],joints:[0,0,0,0,0,0,0,0,0,0,0,0],weights:[1,0,0,0,1,0,0,0,1,0,0,0],morphTargets:[],vertexCount:3}],animations:[],activeClip:0};
const asset=S.sanitizeAsset(raw),report=S.analyzeRig(asset);
assert.equal(report.profile,'winged-creature');
assert.equal(report.jointCount,5);
assert.equal(report.rootJointCount,1);
assert.equal(report.weightedVertices,3);
assert.equal(report.unusedJoints,4);
assert.equal(report.quality,'needs-review');
assert.ok(report.warnings.some(w=>w.includes('no weighted vertices')));
const biped=S.analyzeRig({...asset,nodes:asset.nodes.map((n,i)=>({...n,name:['Root','Spine','LeftArm','RightArm','Pelvis'][i]}))});
assert.equal(biped.profile,'biped');
console.log('PASS: Stage 7G rig diagnostics, semantic profile inference, joint usage, and warnings.');
