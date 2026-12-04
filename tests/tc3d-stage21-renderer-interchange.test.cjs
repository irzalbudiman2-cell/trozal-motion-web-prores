const test=require('node:test');const assert=require('node:assert/strict');const T=require('../tc3d-stage21-renderer-interchange.js');
test('normalizes renderer profile and clamps pixel ratio',()=>{assert.equal(T.normalizeProfile({renderer:'webgpu',pixelRatio:9}).pixelRatio,4);assert.equal(T.normalizeProfile({renderer:'unknown'}).renderer,'canvas2d');});
test('round trips a renderer package',()=>{const p=T.createPackage({actors:[]},{renderer:'webgl2'});assert.deepEqual(T.parse(T.serialize(p)),p);});
test('negotiates graceful fallback and invokes adapter',()=>{assert.deepEqual(T.negotiate({renderer:'webgpu'},{webgpu:false,webgl2:true}).renderer,'webgl2');const p=T.createPackage({frame:1},{renderer:'canvas2d'});assert.equal(T.renderWith({canvas2d:scene=>scene.frame},p).result,1);});
