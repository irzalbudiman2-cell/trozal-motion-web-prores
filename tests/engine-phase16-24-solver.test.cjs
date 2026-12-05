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
 assert.ok(Math.abs(result.camera.yaw-Math.atan2(3,2))<1e-9);assert.ok(Math.abs(project.camera.distance-Math.sqrt(50))<1e-9);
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

test('Stage 18 gait profile configures a live gait controller and stabilizer',()=>{
 const api=require('../tc3d-stage18-gait-interchange.js'),profile=api.createGaitProfile({cycleDuration:1,strideLength:1,speed:1.5});
 const gaitApi={createGaitController:opts=>({opts,setSpeed(v){this.speed=v;},seek(v){this.time=v;},update(){return{};},reset(){}})};
 const stabilizerApi={createGaitStabilizer:opts=>({configure(v){this.config=v;},process(){return{};},reset(){}})};
 const runtime=liveBridge.createStage18GaitRuntime(profile,{profileApi:api,gaitApi,stabilizerApi});
 assert.equal(runtime.applied.applied,true);assert.equal(runtime.gait.speed,1.5);assert.equal(runtime.stabilizer.config.footLock,profile.stabilization.footLock);
});
test('Stage 19 motion clip frame applies vector tracks to matching active rig joints',()=>{
 const api=require('../tc3d-stage19-motion-clip.js'),clip=api.createMotionClip({duration:1,tracks:{pelvis:[{time:0,value:[0,0,0]},{time:1,value:[.3,0,0]}],upperArmL:[{time:0,value:[0,0,0]}]}});
 const state={rig:{bones:[{id:'pelvis',translation:[0,0,0]},{id:'upperArmL',translation:[0,0,0]}]}},workspace={getState:()=>state,updateBoneTransform:(id,p)=>Object.assign(state.rig.bones.find(b=>b.id===id),p),getPoseOverrides:()=>({})};
 let count=0;const result=liveBridge.applyMotionClipFrame({clip,api},1,{shared:{workspace,rigId:'r'},renderer:{setPhase16RigPose(){count++;}}});
 assert.equal(result.applied.length,2);assert.equal(state.rig.bones[0].translation[0],.3);assert.equal(count,1);
});
test('Stage 20 scene samples apply actor transform to active rig',()=>{
 const api=require('../tc3d-stage20-full-scene-interchange.js'),pkg=api.createScenePackage({duration:2,actors:[{id:'hero'}],clips:[],tracks:{hero:[{time:0,transform:{position:[0,0,0],rotation:[0,0,0]}},{time:2,transform:{position:[1,0,0],rotation:[0,20,0]}}]},cameras:[],lights:[],assets:[],markers:[],constraints:[]});
 let value=null;const result=liveBridge.applyStage20Frame(pkg,1,{sceneApi:api,shared:{rigId:'r'},renderer:{getPhase16RigStatus:()=>({rigs:[{id:'r',transform:{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}}]}),setPhase16RigTransform:(id,v)=>{value=v;}}});
 assert.equal(result.actorId,'hero');assert.equal(value.x,.5);assert.equal(value.ry,10);
});
test('Stage 20 physics package executes Engine 16.16 and adds live Canvas 3D preview objects',async()=>{
 const packageApi={parsePhysicsPackage:input=>input},engine={createSimulation:()=>{let state={bodies:[],chains:[],constraints:[],elapsed:0};return{setState(input){state={...input,elapsed:0};return state;},step(dt){state.elapsed+=dt;return{state,diagnostics:{collisions:0}};},snapshot(){return state;}};}};
 let applied=null;const project={version:2,objects:[{id:'base',type:'cube',generatorTag:null}],selected:'base',fps:30,duration:2};
 const result=await liveBridge.runStage20Physics({rigidBodies:[{id:'root',mass:1,mode:'dynamic',position:[0,1,0],radius:.2}],colliders:[],joints:[],softBodies:[],cloth:[],hair:[],caches:[],settings:{gravity:[0,-9.81,0]},timing:{fps:30,duration:1,frameCount:30}},{packageApi,engine,renderer:{getProject:()=>project,applyProjectAsync:async p=>{applied=p;}}});
 assert.equal(result.bodies,1);assert.ok(applied.objects.some(o=>o.generatorTag==='tc3d-stage20-physics'));assert.ok(result.steps>0);
});

test('Stage 18 gait runtime drives rig legs without cumulative root drift and restores base pose',()=>{
 const api=require('../tc3d-stage18-gait-interchange.js'),profile=api.createGaitProfile({cycleDuration:1,strideLength:1,speed:1});
 const gaitApi={createGaitController:opts=>({opts,time:0,setSpeed(v){this.speed=v;},seek(v){this.time=v;},update(dt){this.time+=dt;return{time:this.time,cyclePhase:this.time, sides:{left:{phase:.2,contact:false,swingProgress:.5,foot:{x:.1,y:.1,z:0}},right:{phase:.7,contact:true,swingProgress:0,foot:{x:.6,y:0,z:0}}}};},reset(){this.time=0;}})};
 const stabilizerApi={createGaitStabilizer:opts=>({configure(v){this.config=v;},process(v){return{root:{position:[v.root[0]+.1,v.root[1],v.root[2]]},pelvis:{verticalOffset:0},supportCount:1};},reset(){}})};
 const bones=['pelvis','upperLegL','lowerLegL','upperLegR','lowerLegR'].map(id=>({id,translation:[0,0,0],rotation:[0,0,0,1]})),state={rig:{bones}},workspace={getState:()=>state,updateBoneTransform:(id,patch)=>Object.assign(bones.find(b=>b.id===id),patch),getPoseOverrides:()=>({pose:true}),resetPose(){for(const b of bones)b.rotation=[0,0,0,1];}};
 const transform={x:1,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1};let lastTransform=null,poses=0;
 const renderer={getPhase16RigStatus:()=>({rigs:[{id:'rig',transform:lastTransform||transform}]}),setPhase16RigTransform:(id,v)=>{lastTransform={...v};},setPhase16RigPose:()=>{poses++;}};
 const runtime=liveBridge.createStage18GaitRuntime(profile,{profileApi:api,gaitApi,stabilizerApi,shared:{rigId:'rig',workspace},renderer});
 const a=liveBridge.applyStage18GaitFrame(runtime,.1),firstX=lastTransform.x,b=liveBridge.applyStage18GaitFrame(runtime,.1);
 assert.equal(a.poseApplied,true);assert.equal(b.poseApplied,true);assert.equal(firstX,1.1);assert.equal(lastTransform.x,1.1);assert.ok(poses>=2);
 runtime.dispose();assert.equal(lastTransform.x,1);assert.deepEqual(bones.find(x=>x.id==='upperLegL').rotation,[0,0,0,1]);
});
