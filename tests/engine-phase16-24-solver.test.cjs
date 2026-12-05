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
 assert.ok(Math.abs(Math.hypot(...result.pose.bodies[1].position.map((v,i)=>v-result.pose.bodies[2].position[i]))-1.1)<.001);
});
test('solver rejects invalid dependency graphs before execution',()=>{
 assert.throws(()=>phase.createOrchestrator({constraintSet:{constraints:[{id:'a',type:'balance',dependencies:['missing']}]}}),/invalid-full-body-constraint-set/);
});
test('pose execution is deterministic for the same input and time',()=>{
 const config={pose:{bodies:[{id:'root',position:[0,1,0]},{id:'tip',position:[1.5,1,0]}]},constraints:[{id:'joint',type:'joint-limit',a:'root',b:'tip',minDistance:.5,maxDistance:1,weight:1}]};
 const run=()=>phase.createOrchestrator({constraintSet:config}).solve(.1,{pose:config.pose}).pose;
 assert.deepEqual(run(),run());
});
