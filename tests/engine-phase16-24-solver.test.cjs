'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const phase=require('../canvas-3d-engine-phase16-24-full-body-constraints.js');
test('full-body solver executes ordered foot-lock, balance and reach constraints on pose bodies',()=>{
 const config={body:{skeletonId:'test-rig'},pose:{bodies:[{id:'pelvis',position:[0,1,0],mass:4},{id:'foot',position:[0,.2,0],contact:true},{id:'hand',position:[1.5,1.4,0]}]},constraints:[
  {id:'foot',type:'foot-lock',bodyId:'foot',targetPosition:[0,.08,0],weight:1,priority:1},
  {id:'balance',type:'balance',bodyId:'pelvis',targetPosition:[0,1.1,0],weight:1,priority:2,dependencies:['foot']},
  {id:'reach',type:'reach',a:'pelvis',b:'hand',restLength:1.1,weight:1,priority:3,dependencies:['balance']}
 ]};
 const solver=phase.createOrchestrator({constraintSet:config});
 const result=solver.solve(1/60,{pose:config.pose});
 assert.equal(result.executed,true);
 assert.deepEqual(result.order,['foot','balance','reach']);
 assert.ok(result.changedBodies.includes('foot'));
 assert.ok(result.changedBodies.includes('pelvis'));
 assert.ok(result.changedBodies.includes('hand'));
 assert.deepEqual(result.pose.bodies.find(b=>b.id==='foot').position,[0,.08,0]);
 assert.ok(Math.abs(Math.hypot(...result.pose.bodies[0].position.map((v,i)=>v-result.pose.bodies[2].position[i]))-1.1)<.001);
});
test('solver rejects invalid dependency graphs before execution',()=>{
 assert.throws(()=>phase.createOrchestrator({constraintSet:{constraints:[{id:'a',type:'balance',dependencies:['missing']}]}}),/invalid-full-body-constraint-set/);
});
test('pose execution is deterministic for the same input and time',()=>{
 const config={pose:{bodies:[{id:'root',position:[0,1,0]},{id:'tip',position:[1.5,1,0]}]},constraints:[{id:'joint',type:'joint-limit',a:'root',b:'tip',minDistance:.5,maxDistance:1,weight:1}]};
 const run=()=>phase.createOrchestrator({constraintSet:config}).solve(.1,{pose:config.pose}).pose;
 assert.deepEqual(run(),run());
});

const liveBridge=require('../canvas-3d-engine-phase16-24-full-body-constraints.js')&&globalThis.TROZAL_CANVAS3D_FUNCTIONAL_BRIDGES;
test('live bridge applies expressive joint rotations to the registered rig pose',()=>{
 const state={rig:{bones:[{id:'head',parentId:null,translation:[0,1,0],rotation:[0,0,0,1]},{id:'spine',parentId:null,translation:[0,.5,0],rotation:[0,0,0,1]},{id:'upperArmL',parentId:'spine',translation:[-.2,0,0],rotation:[0,0,0,1]},{id:'forearmL',parentId:'upperArmL',translation:[-.2,0,0],rotation:[0,0,0,1]}]}};
 const workspace={getState:()=>state,updateBoneTransform:(id,patch)=>{Object.assign(state.rig.bones.find(b=>b.id===id),patch);},getPoseOverrides:()=>Object.fromEntries(state.rig.bones.map(b=>[b.id,{translation:b.translation,rotation:b.rotation,scale:[1,1,1]}]))};
 let applied=null;const renderer={setPhase16RigPose:(id,pose)=>{applied={id,pose};}};
 const result=liveBridge.applyCharacterMotion({bones:{head:{rotation:[0,0,.2]},chest:{rotation:[0,.1,0]},leftHand:{rotation:[0,0,.3]}},morphs:{smile:1}},{shared:{workspace,rigId:'rig-1'},renderer});
 assert.equal(result.applied.length,3);assert.equal(applied.id,'rig-1');assert.notDeepEqual(state.rig.bones[0].rotation,[0,0,0,1]);
});
test('live bridge retargets sampled reconstruction points into local rig transforms',()=>{
 const state={rig:{bones:[{id:'pelvis',parentId:null,translation:[0,1,0],rotation:[0,0,0,1]},{id:'spine',parentId:'pelvis',translation:[0,.5,0],rotation:[0,0,0,1]},{id:'upperArmL',parentId:'spine',translation:[-.2,0,0],rotation:[0,0,0,1]}]}};
 const workspace={getState:()=>state,updateBoneTransform:(id,patch)=>{Object.assign(state.rig.bones.find(b=>b.id===id),patch);},getPoseOverrides:()=>({updated:true})};
 let count=0;const renderer={setPhase16RigPose:()=>count++};
 const result=liveBridge.applyReconstructionFrame({tracks:[{targetType:'bone',target:'upperArmL',keyframes:[{time:0,value:{x:-.3,y:.2,z:0}},{time:1,value:{x:-.5,y:.4,z:0}}]}]},.5,{shared:{workspace,rigId:'rig-2'},renderer});
 assert.deepEqual(result.applied,['upperArmL']);assert.equal(count,1);assert.ok(Number.isFinite(state.rig.bones[2].translation[1]));
});
test('live bridge converts cinematic camera positions into active Canvas 3D orbit camera values',()=>{
 let project={version:2,objects:[{id:'o',type:'cube'}],camera:{yaw:0,pitch:0,distance:7,target:[0,0,0]}};
 const renderer={getProject:()=>project,applyProject:value=>{project=value;}};
 const result=liveBridge.applyCameraPosition([3,4,5],renderer);
 assert.ok(Math.abs(result.camera.yaw-Math.atan2(3,5))<1e-9);assert.ok(Math.abs(project.camera.distance-Math.sqrt(50))<1e-9);
});
test('live bridge applies seeded adaptive values to a live rig transform',()=>{
 let transform={x:0,y:0,z:0,rx:0,ry:0,rz:0},calls=0;
 const renderer={getPhase16RigStatus:()=>({rigs:[{id:'rig-3',transform}]}),setPhase16RigTransform:(id,v)=>{assert.equal(id,'rig-3');transform={...transform,...v};calls++;}};
 const result=liveBridge.applyAdaptiveVariation({values:{x:.2,y:.3,z:0,rx:1,ry:2,rz:3},deterministic:true},{shared:{rigId:'rig-3'},renderer});
 assert.equal(calls,1);assert.equal(result.deterministic,true);assert.equal(transform.x,.2);
});
test('live bridge activates requested renderer and reports actual fallback',async()=>{
 let active='webgl2';const renderer={setRenderer:async name=>{active=name==='webgpu'?'webgl2':name;},get status(){return{renderer:active};}};
 const result=await liveBridge.activateRenderer('webgpu',renderer);
 assert.equal(result.active,'webgl2');assert.equal(result.fallback,true);
});

test('live bridge imports static HTML conversion into active Canvas 3D project',async()=>{
 let applied=null;
 const html={analyze:(source)=>({document:{format:'TC3D',version:'1.0.0'},report:{objects:2,animatedObjects:1,warnings:[]},confidence:96})};
 const tc={toProject:()=>({version:2,objects:[{id:'a',type:'cube'},{id:'b',type:'plane'}]}),validate:()=>({valid:true})};
 const renderer={applyProjectAsync:async value=>{applied=value;}};
 const result=await liveBridge.applyHTMLScene('<div>Demo</div>',{html,tc3d:tc,renderer});
 assert.equal(applied.objects.length,2);assert.equal(result.animated,1);assert.equal(result.confidence,96);
});
test('Stage 26 camera application samples keys on the global cinematic timeline',()=>{
 const stage26=require('../tc3d-stage26-cinematic-sequence-interchange.js');
 const source={cameras:[{id:'cam'}],shots:[{id:'shot',start:2,end:6,cameraId:'cam'}],cameraTracks:[{cameraId:'cam',keys:[{time:0,position:[0,2,8]},{time:4,position:[4,0,0]}]}]};
 const project=stage26.createPackage(source).project;
 let applied=null;
 const renderer={getProject:()=>({version:2,objects:[{id:'o',type:'cube'}],camera:{yaw:0,pitch:0,distance:7,target:[0,0,0]}}),applyProject:value=>{applied=value;}};
 const result=liveBridge.applyStage26Camera(project,3,renderer);
 assert.equal(result.shotId,'shot');assert.ok(Math.abs(applied.camera.yaw-Math.atan2(3,5))<1e-9);
});
