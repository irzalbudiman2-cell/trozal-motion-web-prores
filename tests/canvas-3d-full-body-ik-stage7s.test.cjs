'use strict';
const assert=require('node:assert/strict');
const IK=require('../canvas-3d-full-body-ik-stage7s.js');
const close=(a,b,t=.015)=>assert.ok(Math.abs(a-b)<=t,'expected '+a+' ≈ '+b);
{
 const r=IK.solveChain({points:[[0,0,0],[0,1,0],[0,2,0]],target:[1,1,0],pole:[0,0,1],iterations:40});
 assert.equal(r.points.length,3);close(Math.hypot(...r.points[1].map((v,i)=>v-r.points[0][i])),1);close(Math.hypot(...r.points[2].map((v,i)=>v-r.points[1][i])),1);assert.ok(r.endError<.02);
}
{
 const r=IK.solveChain({points:[[0,0,0],[0,1,0],[0,2,0]],target:[5,0,0]});
 assert.equal(r.reachable,false);close(r.endError,3);close(r.points[2][0],2);
}
{
 const r=IK.coordinateChains({bodyShiftWeight:.25,chains:[
  {name:'leftLeg',points:[[-1,1,0],[-1,0,0]],target:[-.8,-.1,0]},
  {name:'rightWing',points:[[1,1,0],[1,2,0]],target:[1.3,2.1,0]},
  {name:'dragonTail',points:[[0,1,-1],[0,1,-2]],target:[0,1,-2.3]}
 ]});
 assert.equal(r.summary.chainCount,3);assert.deepEqual(r.summary.roles.sort(),['leg','tail','wing']);assert.ok(r.bodyShiftMagnitude<=IK.limits.maxBodyShift);assert.ok(r.chains.every(c=>c.points.every(p=>p.every(Number.isFinite))));
}
{
 assert.deepEqual(IK.classifyChain('LeftWing'),{role:'wing',side:'left'});
 assert.deepEqual(IK.classifyChain('dragon_tail'),{role:'tail',side:'center'});
 assert.throws(()=>IK.solveChain({points:[[0,0,0]],target:[1,0,0]}),/2–32/);
 assert.throws(()=>IK.coordinateChains({chains:[]}),/1–16/);
 assert.throws(()=>IK.solveChain({points:[[0,0,0],[0,0,0]],target:[1,0,0]}),/zero-length/);
}
console.log('Stage 7S full-body IK coordination tests passed.');
