'use strict';
const assert=require('node:assert/strict');
const IK=require('../canvas-3d-ik-contact-stage7q.js');
global.TROZAL_CANVAS3D_IK_CONTACT=IK;
const Stage7R=require('../canvas-3d-motion-aware-foot-lock-stage7r.js');
function fixture(){
 const nodes=[
  {name:'Root',parent:null,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'Pelvis',parent:0,translation:[0,1,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'LeftThigh',parent:1,translation:[-.2,0,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'LeftShin',parent:2,translation:[0,-.5,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'LeftFoot',parent:3,translation:[0,-.5,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'RightThigh',parent:1,translation:[.2,0,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'RightShin',parent:5,translation:[0,-.5,0],rotation:[0,0,0,1],scale:[1,1,1]},
  {name:'RightFoot',parent:6,translation:[0,-.5,0],rotation:[0,0,0,1],scale:[1,1,1]}
 ];
 const times=[0,1],samplers=[{times,output:[0,1,0,.2,1,0],outputSize:3,interpolation:'LINEAR'}];
 return {nodes,skins:[{joints:[2,3,4,5,6,7]}],animations:[{name:'Walk',start:0,duration:1,samplers,channels:[{node:1,path:'translation',sampler:0}]}],activeClip:0};
}
{
 const asset=fixture(),before=JSON.stringify(asset.animations[0]);
 const result=Stage7R.appendClip(asset,{clipIndex:0,start:0,end:1,contactMode:'manual',contactStart:.125,contactEnd:.875,groundY:0,quality:'low'});
 assert.equal(asset.animations.length,2);assert.equal(asset.animations[0].name,'Walk');assert.equal(JSON.stringify(asset.animations[0]),before);
 assert.equal(result.clipIndex,1);assert.equal(result.report.chainCount,2);assert.equal(result.report.channelCount,5);
 assert.ok(result.clip.samplers.every(s=>s.times.length===9));assert.ok(result.clip.samplers.every(s=>s.output.every(Number.isFinite)));
}
{
 const asset=fixture(),result=Stage7R.buildClip(asset,{clipIndex:0,contactMode:'manual',contactStart:0,contactEnd:1,quality:'low'});
 const pose=Stage7R.samplePose(asset,result.clip,.5),world=Stage7R.worldTransforms(asset.nodes,pose);
 assert.ok(Math.abs(world[4].position[1])<.04);assert.ok(Math.abs(world[7].position[1])<.04);assert.ok(Math.abs(world[4].position[0]+.2)<.04);assert.ok(Math.abs(world[7].position[0]-.2)<.04);assert.ok(result.clip.channels.some(c=>c.node===1&&c.path==='translation'),'root motion track must be preserved');
}
{
 const asset=fixture();assert.throws(()=>Stage7R.buildClip(asset,{clipIndex:99}),/valid source animation/);assert.throws(()=>Stage7R.buildClip({...asset,skins:[]},{clipIndex:0}),/No supported leg chains/);
}
{
 const positions=[[0,0,0],[0,0,0],[.5,0,0],[1,0,0]],times=[0,.1,.2,.3],intervals=Stage7R.detectContacts(positions,times,0,.1,.1,.05);
 assert.equal(intervals.length,1);assert.equal(intervals[0].start,0);assert.equal(intervals[0].end,.1);
}
console.log('Stage 7R motion-aware foot-lock tests passed.');
