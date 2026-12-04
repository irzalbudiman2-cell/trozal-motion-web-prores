const test=require('node:test'),assert=require('node:assert/strict'),api=require('../canvas-3d-engine-phase16-13-locomotion-retarget.js');
test('normalizes clip weights and blends joint vectors',()=>{const p=api.blendPoses({walk:{hip:[0,2,0]},run:{hip:[10,4,0]}},{walk:3,run:1});assert.deepEqual(p.hip,[2.5,2.5,0]);});
test('rejects empty and negative weights',()=>{assert.throws(()=>api.normalizeWeights({walk:0}));assert.throws(()=>api.normalizeWeights({walk:-1}));});
test('retargets scale, joint names and root offset',()=>{const r=api.createLocomotionRetargeter({sourceScale:1,targetScale:2,rootOffset:[1,0,0],jointMap:{hip:'pelvis'}}).retarget({root:[1,0,0],hip:[0,1,0]});assert.deepEqual(r.root,[3,0,0]);assert.deepEqual(r.pelvis,[0,2,0]);});
test('process preserves bilateral contact flags',()=>{const r=api.createLocomotionRetargeter().process({clips:{walk:{root:[0,0,0]}},weights:{walk:1},contacts:{left:true}});assert.equal(r.contacts.left,true);assert.equal(r.diagnostics.contactPreserved,true);});
test('rejects invalid vectors and missing clips',()=>{assert.throws(()=>api.createLocomotionRetargeter().retarget({root:[NaN]}));assert.throws(()=>api.blendPoses({}, {walk:1}));});
