const test=require('node:test'),assert=require('node:assert/strict'),G=require('../canvas-3d-engine-phase9-gpu-skinning.js');
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('CPU reference preserves identity skinning',()=>{const x={positions:[1,2,3],joints:[0,0,0,0],weights:[1,0,0,0],boneMatrices:[identity()]};assert.deepEqual(G.skinCPU(x),[1,2,3]);});
test('rejects palette above WebGL2 contract limit',()=>{const x={positions:[0,0,0],joints:[0,0,0,0],weights:[1,0,0,0],boneMatrices:Array.from({length:129},identity)};assert.throws(()=>G.validate(x),/128/);});
test('plans deterministic palette batches',()=>{assert.deepEqual(G.planBatches([0,1,2,3,4],2),[[0,1],[2,3],[4]]);});
test('CPU fallback is explicit and shader contract available',()=>{const x={positions:[0,0,0],joints:[0,0,0,0],weights:[1,0,0,0],boneMatrices:[identity()]};assert.equal(G.execute(x).gpuExecuted,false);assert.match(G.shader(),/#version 300 es/);});