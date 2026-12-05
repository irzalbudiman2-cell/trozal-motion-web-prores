'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bridge=require('../canvas-3d-functional-action-bridge.js');
const phase17=require('../canvas-3d-engine-phase16-17-advanced-character-motion.js');

test('resolves expressive feature names to actual humanoid rig bone ids',()=>{
 const rig=[{id:'pelvis'},{id:'spine'},{id:'head'},{id:'upperArmL'},{id:'forearmL'},{id:'upperArmR'},{id:'forearmR'},{id:'lowerLegL'}];
 assert.equal(bridge.resolveBoneTarget('leftUpperArm',rig),'upperArmL');
 assert.equal(bridge.resolveBoneTarget('leftForearm',rig),'forearmL');
 assert.equal(bridge.resolveBoneTarget('leftHand',rig),null);
 assert.equal(bridge.resolveBoneTarget('chest',rig),'spine');
 assert.equal(bridge.resolveBoneTarget('leftLowerLeg',rig),'lowerLegL');
});


test('Phase 16.17 reads rig bone ids and creates retargetable expressive transforms',()=>{
 const engine=phase17.createCharacterMotion({rig:{bones:[{id:'head'},{id:'spine'},{id:'forearmL'},{id:'forearmR'}]}});
 const result=engine.evaluate({leftGesture:'wave',rightGesture:'open',headTilt:.1},.5);
 assert.deepEqual(Object.keys(result.bones),['head','chest','leftForearm','rightForearm']);
 assert.deepEqual(result.diagnostics.unknownRigBones,[]);
});

test('converts Euler angles to a normalized quaternion',()=>{
 assert.deepEqual(bridge.eulerQuaternion([0,0,0]),[0,0,0,1]);
 const q=bridge.eulerQuaternion([0,0,Math.PI/2]);
 assert.ok(Math.abs(q[2]-Math.SQRT1_2)<1e-10);
 assert.ok(Math.abs(q[3]-Math.SQRT1_2)<1e-10);
});

test('samples keyframes deterministically and interpolates vectors',()=>{
 const keys=[{time:1,value:[2,4,6]},{time:0,value:[0,0,0]}];
 assert.deepEqual(bridge.sampleKeyframes(keys,.5,'value'),[1,2,3]);
 assert.deepEqual(bridge.sampleKeyframes(keys,-1,'value'),[0,0,0]);
 assert.deepEqual(bridge.sampleKeyframes(keys,2,'value'),[2,4,6]);
});

test('maps Phase 16.17 expressive poses to the live rig and publishes them',()=>{
 const bones=[{id:'head'},{id:'forearmL'}],pose={head:{translation:[0,0,0],rotation:[0,0,0,1]},forearmL:{translation:[0,0,0],rotation:[0,0,0,1]}};
 const calls=[];const workspace={getState:()=>({rig:{bones}}),updateBoneTransform:(id,patch)=>{pose[id]={...pose[id],...patch};calls.push([id,patch]);},getPoseOverrides:()=>JSON.parse(JSON.stringify(pose))};
 let published=null;const result=bridge.applyBonePoseToWorkspace({head:[0,0,.2],leftForearm:[0,0,.4],leftHand:[0,0,.1]},workspace,{setPhase16RigPose:(id,p)=>{published={id,p};}},'demo');
 assert.deepEqual(result.applied,['head','forearmL']);assert.deepEqual(result.missing,['leftHand']);assert.equal(calls.length,2);assert.equal(published.id,'demo');assert.deepEqual(published.p,pose);
});

test('applies reconstructed clip keyframes to a bone transform',()=>{
 const bones=[{id:'pelvis'}],pose={pelvis:{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]}};
 const workspace={getState:()=>({rig:{bones}}),updateBoneTransform:(id,patch)=>{pose[id]={...pose[id],...patch};},getPoseOverrides:()=>JSON.parse(JSON.stringify(pose))};
 let pushed=false;const result=bridge.applyClipToWorkspace({tracks:[{targetType:'bone',target:'pelvis',property:'position',keyframes:[{time:0,value:[0,0,0]},{time:1,value:[2,0,0]}]}]},.5,workspace,{setPhase16RigPose:()=>{pushed=true;}},'demo',(track,time)=>bridge.sampleKeyframes(track.keyframes,time,'value'));
 assert.deepEqual(result.applied,['pelvis']);assert.deepEqual(pose.pelvis.translation,[1,0,0]);assert.equal(pushed,true);
});

test('interaction placements move actors toward contact as event progress advances',()=>{
 const start=bridge.makeActorTransforms({actorIds:['hero','partner'],distance:1,contactPoint:[0,1,0],progress:0});
 const finish=bridge.makeActorTransforms({actorIds:['hero','partner'],distance:1,contactPoint:[0,1,0],progress:1});
 assert.deepEqual(start.map(x=>x.transform.x),[-1.5,1.5]);assert.deepEqual(finish.map(x=>x.transform.x),[-1,1]);assert.equal(finish[0].transform.y,1);
});

test('executes graph through Phase 16.22 and always detaches runtime',()=>{
 const calls=[];globalThis.TROZAL_ENGINE_PHASE16_22={createRuntime:()=>({attach(){calls.push('attach');},tick(time,context){calls.push(['tick',time,context.events]);return{time,outputs:{out:true}};},getStatus(){return{frameCount:1,adapterStatus:{lastStatus:'pose-applied'}};},detach(){calls.push('detach');}})};
 try{const result=bridge.executeGraph({nodes:[{id:'walk',type:'clip',clipId:'walk-cycle'},{id:'out',type:'output'}],edges:[{from:'walk',to:'out'}]},1,['impact']);assert.equal(result.adapter,'pose-applied');assert.deepEqual(calls.map(x=>Array.isArray(x)?x[0]:x),['attach','tick','detach']);}
 finally{delete globalThis.TROZAL_ENGINE_PHASE16_22;}
});
