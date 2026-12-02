const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const api=require('../canvas-3d-engine-phase6.js');

test('TC3D panel is guarded and exposes import/export/validate controls',()=>{
 const s=fs.readFileSync('canvas-3d-tc3d-panel.js','utf8');
 for(const id of ['trozal3DTC3DPanelImport','trozal3DTC3DPanelExport','trozal3DTC3DPanelValidate'])assert.ok(s.includes(id));
 assert.ok(s.includes('MutationObserver'));
});
test('validates sequence and rejects duplicate ids',()=>{
 const s={scenes:[{id:'a',start:0,duration:2},{id:'a',start:2,duration:2}]};
 assert.equal(api.validateSequence(s).valid,false);
});
test('samples group transforms deterministically',()=>{
 const t={groupId:'g',members:['a','b'],keyframes:[{time:0,value:{position:[0,0,0]}},{time:2,value:{position:[2,4,6]}}]};
 assert.deepEqual(api.sampleGroupTrack(t,1).transform.position,[1,2,3]);
});
test('samples camera track and sequence frame',()=>{
 const seq={scenes:[{id:'s1',start:0,duration:4,cameraTrack:{keyframes:[{time:0,value:{position:[0,0,0],target:[0,0,0],fov:50}},{time:4,value:{position:[4,0,0],target:[0,1,0],fov:70}}]}}]};
 const f=api.resolveFrame(seq,2)[0];assert.deepEqual(f.camera.position,[2,0,0]);assert.equal(f.camera.fov,60);
});
test('preview and render frame signatures agree within numeric precision',()=>{
 const f={time:1.23456789,position:[1,2,3]};
 assert.equal(api.comparePreviewRender(f,{time:1.23456788,position:[1,2,3]}).match,true);
});
