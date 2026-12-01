'use strict';
const assert=require('node:assert/strict');
const IK=require('../canvas-3d-full-body-ik-stage7s.js');
const T=require('../canvas-3d-stage7t-skeletal-bake.js');
const chains=[{name:'leftLeg',points:[[0,1,0],[0,0,0]],target:[.2,0,0]}];
{
 const c=T.applyContactPriorities(chains,[
  {chainName:'leftLeg',start:0,end:2,target:[1,0,0],priority:1},
  {chainName:'leftLeg',start:0,end:2,target:[2,0,0],priority:5}
 ],1);
 assert.deepEqual(c.chains[0].target,[2,0,0]);
 assert.equal(c.chains[0].contact.priority,5);
}
{
 const low=T.applyContactPriorities(chains,[{chainName:'leftLeg',start:0,end:2,target:[2,0,0],priority:1,weight:.25}],3);
 assert.deepEqual(low.chains[0].target,[.2,0,0]);
}
{
 const samples=[0,1].map(time=>({time,result:{chains:[{name:'leftLeg',points:[[0,0,0],[0,1,0]]}]}}));
 const clip=T.bakeSkeletalTracks({samples,bindings:[{chainName:'leftLeg',jointNodes:['hip','knee']}]});
 assert.equal(clip.tracks.length,1);
 assert.equal(clip.tracks[0].node,'hip');
 assert.equal(clip.tracks[0].path,'rotation');
 assert.equal(clip.tracks[0].values.length,2);
 assert.ok(clip.tracks[0].values.every(q=>q.length===4&&q.every(Number.isFinite)));
}
{
 const q=T.fromToQuaternion([1,0,0],[-1,0,0]);
 assert.equal(q.length,4);assert.ok(q.every(Number.isFinite));
 assert.throws(()=>T.bakeSkeletalTracks({samples:[],bindings:[]}),/1–240/);
 assert.throws(()=>T.bakeSkeletalTracks({samples:[{time:0,result:{chains:[]}}],bindings:[{chainName:'x',jointNodes:['a','b']}]}),/Missing|mismatch|match/);
}
console.log('Stage 7T skeletal bake and contact-priority tests passed.');
