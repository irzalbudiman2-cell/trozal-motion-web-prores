'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const stage27=require('../tc3d-stage27-complex-motion-graph.js');
const stage28=require('../tc3d-stage28-motion-graph-runtime.js');
test('Stage 28 manifest preserves executable graph and builds typed bindings',()=>{
 const pkg=stage27.createPackage({motionGraph:{nodes:[{id:'walk',type:'clip',clipId:'Walk Cycle'},{id:'out',type:'output'}],edges:[{from:'walk',to:'out'}]},clips:[{id:'Walk Cycle'}],renderSettings:{fps:30}});
 const manifest=stage28.createRuntimeManifest(pkg);
 assert.equal(manifest.source.graph.nodes.length,2);
 assert.equal(manifest.bindings.length,2);
 assert.equal(stage28.validateRuntimeManifest(manifest).valid,true);
});
test('Stage 28 runtime attaches, evaluates graph and dispatches output to renderer adapter',()=>{
 const pkg=stage27.createPackage({motionGraph:{nodes:[{id:'walk',type:'clip',clipId:'Walk Cycle'},{id:'out',type:'output'}],edges:[{from:'walk',to:'out'}]},clips:[{id:'Walk Cycle'}],renderSettings:{fps:30}});
 const manifest=stage28.createRuntimeManifest(pkg),calls=[];
 const runtime=stage28.createRuntime(manifest,{adapters:{attach:()=>calls.push('attach'),applyClip:v=>calls.push('clip:'+v.clipId),applyOutput:v=>calls.push('output:'+v.kind),afterFrame:r=>calls.push('frame:'+r.time)}});
 runtime.attach();const result=runtime.tick(1);
 assert.equal(result.time,1);
 assert.ok(calls.includes('attach'));
 assert.ok(calls.includes('clip:Walk Cycle'));
 assert.ok(calls.includes('output:clip'));
 assert.ok(calls.includes('frame:1'));
 assert.equal(runtime.getStatus().frameCount,1);
});
test('Stage 28 refuses a manifest with a missing executable graph',()=>{
 const bad={format:'TC3D-MOTION-GRAPH-RUNTIME',version:'28.0.0',source:{format:'TC3D-COMPLEX-MOTION-GRAPH'},bindings:[],playback:{fps:30}};
 assert.throws(()=>stage28.createRuntime(bad),/runtime-manifest-missing-executable-graph|invalid-tc3d-runtime-manifest/);
});
