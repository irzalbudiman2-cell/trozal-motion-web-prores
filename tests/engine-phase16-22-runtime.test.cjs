'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const runtimeApi=require('../canvas-3d-engine-phase16-22-live-runtime.js');
test('live graph runtime invokes clip, output, event and frame adapters on each tick',()=>{
 const calls=[];
 const adapters={
  attach:()=>calls.push('attach'),
  applyClip:v=>calls.push('clip:'+v.clipId),
  applyOutput:v=>calls.push('output:'+v.kind),
  emitEvent:v=>calls.push('event:'+v.event),
  afterFrame:r=>calls.push('frame:'+r.time),
  detach:()=>calls.push('detach')
 };
 const graph={nodes:[{id:'walk',type:'clip',clipId:'Walk Cycle'},{id:'out',type:'output'},{id:'impact',type:'event',eventName:'impact'}],edges:[{from:'walk',to:'out'}]};
 const runtime=runtimeApi.createRuntime({graph,adapters});
 runtime.attach();
 const result=runtime.tick(1,{events:['impact']});
 assert.equal(result.time,1);
 assert.ok(calls.includes('attach'));
 assert.ok(calls.includes('clip:Walk Cycle'));
 assert.ok(calls.includes('output:clip'));
 assert.ok(calls.includes('event:impact'));
 assert.ok(calls.includes('frame:1'));
 assert.equal(runtime.getState().frameCount,1);
 assert.equal(runtime.detach(),true);
 assert.ok(calls.includes('detach'));
});
test('live runtime seek re-evaluates graph deterministically at requested time',()=>{
 const graph={nodes:[{id:'walk',type:'clip',clipId:'Walk Cycle'},{id:'out',type:'output'}],edges:[{from:'walk',to:'out'}]};
 const runtime=runtimeApi.createRuntime({graph,adapters:{}});
 const first=runtime.tick(.75),second=runtime.seek(.75);
 assert.deepEqual(first,second);
 assert.equal(runtime.getState().time,.75);
});
