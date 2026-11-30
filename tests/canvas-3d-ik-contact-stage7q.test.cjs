'use strict';
const assert=require('node:assert/strict');
const IK=require('../canvas-3d-ik-contact-stage7q.js');
{
 const r=IK.solveTwoBone({root:[0,0,0],middle:[0,1,0],end:[0,2,0],target:[1,1,0],pole:[0,0,1]});
 assert.ok(Math.abs(Math.hypot(...r.middle)-1)<1e-6);
 assert.ok(Math.abs(Math.hypot(...r.end.map((v,i)=>v-r.middle[i]))-1)<1e-6);
 assert.ok(r.reachable);
}
{
 const r=IK.solveTwoBone({root:[0,0,0],middle:[0,1,0],end:[0,2,0],target:[9,0,0],pole:[1,0,0]});
 assert.equal(r.reachable,false);assert.ok(r.error>0);assert.ok(r.middle.every(Number.isFinite));
}
{
 const input={root:[0,0,0],middle:[0,1,0],end:[0,2,0],target:[1,1,0],pole:[1,0,0]};
 const a=IK.solveTwoBone(input),b=IK.solveTwoBone(input);assert.deepEqual(a,b);
}
{
 const nodes=[{name:'Root',translation:[0,0,0],parent:null},{name:'LeftThigh',translation:[-.3,1,0],parent:0},{name:'LeftShin',translation:[0,-.5,0],parent:1},{name:'LeftFoot',translation:[0,-.5,.1],parent:2},{name:'RightThigh',translation:[.3,1,0],parent:0},{name:'RightShin',translation:[0,-.5,0],parent:4},{name:'RightFoot',translation:[0,-.5,.1],parent:5}];
 const asset={nodes,skins:[{joints:[1,2,3,4,5,6]}],animations:[{name:'Walk',start:0,duration:2,samplers:[],channels:[]}]};
 assert.equal(IK.findLimbChains(asset).length,2);
 const result=IK.appendContactClip(asset,{duration:1,quality:'low',groundY:0});
 assert.equal(result.clipIndex,1);assert.equal(asset.animations.length,2);assert.equal(result.report.channelCount,4);
 assert.equal(result.clip.samplers[0].times.length,9);
 assert.equal(asset.animations[0].name,'Walk');
}
console.log('Stage 7Q IK/contact tests passed.');
