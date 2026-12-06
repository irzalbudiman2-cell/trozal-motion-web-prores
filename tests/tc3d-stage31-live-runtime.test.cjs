const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../tc3d-stage31-multi-character-runtime-interchange.js');

test('TC3D Stage 31 converts portable tracks and formations into Engine 16.25 live runtime',async()=>{
 const previous=globalThis.TROZAL_ENGINE_PHASE16_25;let received=null;
 globalThis.TROZAL_ENGINE_PHASE16_25={
  compileChoreography:source=>{received=source;return{format:'compiled',source};},
  createCanvasRuntime:async(compiled,options)=>({compiled,options,runtime:{start(){},advanceTo(){}},dispose(){},getStatus(){return{actors:compiled.source.characters.length};}})
 };
 try{
  const source={id:'scene31',fps:24,duration:3,characters:[{id:'hero',rigRef:'rig:hero'}],formations:[{id:'f',time:1,members:['hero'],positions:[[2,0,0]]}],syncMarkers:[{id:'s',time:0}],cues:[{id:'walk',characterId:'hero',time:1.25,action:'walk'}]};
  const pkg=api.createPackage(source);
  const live=await api.createCanvasRuntime(pkg);
  assert.equal(received.characters[0].id,'hero');
  assert.equal(received.formations[0].time,1);
  assert.equal(received.cues[0].time,1.25);
  assert.equal(received.cues[0].characterId,'hero');
  assert.equal(live.getStatus().actors,1);
  live.dispose();
 }finally{
  if(previous===undefined)delete globalThis.TROZAL_ENGINE_PHASE16_25;else globalThis.TROZAL_ENGINE_PHASE16_25=previous;
 }
});
