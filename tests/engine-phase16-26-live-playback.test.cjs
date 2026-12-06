const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../canvas-3d-engine-phase16-26-quality-bake.js');

const source={fps:10,duration:1,samples:[
 {time:0,values:{root:[0,0,0]}},
 {time:.5,values:{root:[0,1,0]}},
 {time:1,values:{root:[0,2,0]}}
]};

test('playback advances frames, emits updates, pauses and seeks deterministically',()=>{
 const baked=api.bake(source),seen=[];let completed=0;
 const player=api.createPlayback(baked,{onFrame:f=>seen.push(f.frame),onComplete:()=>completed++});
 player.play();player.update(.5);
 assert.equal(player.current().cursor,5);
 assert.ok(seen.includes(5));
 player.pause();assert.equal(player.current().playing,false);
 player.seek(10);assert.equal(player.current().cursor,10);
 assert.equal(completed,0);
 player.reset();assert.equal(player.current().cursor,0);
});

test('active-rig adapter applies baked bone channels to the live Canvas 3D rig',()=>{
 const calls=[];
 const workspace={
  getState:()=>({rig:{bones:[{id:'root',name:'root'}]}}),
  updateBoneTransform:(id,patch)=>calls.push({id,patch}),
  getPoseOverrides:()=>({root:{translation:[1,2,3]}})
 };
 const renderer={setPhase16RigPose:(id,pose)=>calls.push({rendererRig:id,pose}),render:()=>calls.push({render:true})};
 const result=api.applyFrameToActiveRig({frame:4,values:{root:[1,2,3]}},{workspace,renderer,rigId:'hero-rig'});
 assert.equal(result.applied,true);
 assert.equal(result.appliedBones,1);
 assert.deepEqual(calls[0],{id:'root',patch:{translation:[1,2,3]}});
 assert.equal(calls[1].rendererRig,'hero-rig');
 assert.deepEqual(calls[2],{render:true});
});

test('active-rig adapter reports missing live dependencies without claiming success',()=>{
 const result=api.applyFrameToActiveRig({values:{root:[0,0,0]}},{});
 assert.equal(result.applied,false);
 assert.equal(result.reason,'active-rig-renderer-unavailable');
});
