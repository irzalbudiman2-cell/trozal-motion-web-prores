const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../canvas-3d-engine-phase16-25-multi-character-choreography.js');

test('Engine Phase 16.25 attaches multiple actors and applies formation plus cue animation to Canvas 3D',async()=>{
 const previous={renderer:globalThis.TROZAL_CANVAS_3D,rig:globalThis.TROZAL_ENGINE_PHASE16_8,anim:globalThis.TROZAL_ENGINE_PHASE16_9};
 const registered=[],poses=[],transforms=[],seeks=[];
 const renderer={
  getPhase16RigStatus:()=>({rigs:registered.map(id=>({id}))}),
  registerPhase16Rig:async(id)=>{registered.push(id);},
  setPhase16RigTransform:(id,value)=>transforms.push({id,value}),
  setPhase16RigPose:(id,pose)=>poses.push({id,pose}),
  render:()=>{}
 };
 const rigApi={
  createHumanoidFixture:()=>({rig:{bones:[{id:'pelvis',name:'pelvis'}]},geometry:{positions:[0,0,0],influences:[[{boneId:'pelvis',weight:1}]]},color:[1,1,1,1],transform:{}}),
  createWorkspace:()=>({getPoseOverrides:()=>({pelvis:{translation:[0,0,0]}}),dispose(){}})
 };
 const animApi={
  createDemoClips:()=>[{name:'Idle',duration:2,tracks:[]},{name:'Walk Cycle',duration:1.2,tracks:[]}],
  createRigAnimator:()=>({select(name){seeks.push({select:name});},seek(time){seeks.push({time});return{time};}})
 };
 globalThis.TROZAL_CANVAS_3D=renderer;globalThis.TROZAL_ENGINE_PHASE16_8=rigApi;globalThis.TROZAL_ENGINE_PHASE16_9=animApi;
 try{
  const source={id:'scene',fps:30,duration:2,characters:[{id:'hero',rigRef:'rig:hero'},{id:'partner',rigRef:'rig:partner'}],formations:[{id:'opening',time:0,members:['hero','partner'],positions:[[-1,0,0],[1,0,0]]}],syncMarkers:[{id:'start',time:0}],cues:[{id:'walk',characterId:'hero',time:0,action:'walk'}]};
  const live=await api.createCanvasRuntime(api.compileChoreography(source));
  live.runtime.start();live.runtime.advanceTo(.5);
  assert.deepEqual(registered,['hero','partner']);
  assert.ok(transforms.some(x=>x.id==='hero'&&x.value.x===-1));
  assert.ok(seeks.some(x=>x.select==='Walk Cycle'));
  assert.ok(seeks.some(x=>x.time===.5));
  assert.ok(poses.length>=2);
  assert.equal(live.getStatus().actors,2);
  live.dispose();
 }finally{
  if(previous.renderer===undefined)delete globalThis.TROZAL_CANVAS_3D;else globalThis.TROZAL_CANVAS_3D=previous.renderer;
  if(previous.rig===undefined)delete globalThis.TROZAL_ENGINE_PHASE16_8;else globalThis.TROZAL_ENGINE_PHASE16_8=previous.rig;
  if(previous.anim===undefined)delete globalThis.TROZAL_ENGINE_PHASE16_9;else globalThis.TROZAL_ENGINE_PHASE16_9=previous.anim;
 }
});
