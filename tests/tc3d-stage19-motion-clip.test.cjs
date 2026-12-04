const test=require('node:test'),assert=require('node:assert/strict'),api=require('../tc3d-stage19-motion-clip.js');
const clip=()=>api.createMotionClip({name:'walk',fps:30,duration:1,tracks:{root:[{time:0,value:[0,0,0]},{time:1,value:[2,0,0]}]},events:[{time:.5,type:'contact'}]});
test('creates and validates portable motion clip',()=>{const p=clip();assert.equal(p.version,'1.9.0');assert.equal(api.validateMotionClip(p).valid,true);assert.equal(p.timing.frameCount,30);});
test('round trips serialized clips',()=>{const p=clip();assert.deepEqual(api.parseMotionClip(api.serializeMotionClip(p)),p);});
test('samples keyframes deterministically with interpolation',()=>{const s=api.sampleMotionClip(clip(),.25);assert.equal(s.frame,8);assert.deepEqual(s.pose.root,[.5,0,0]);});
test('rejects unordered keys and invalid timing',()=>{const p=clip();p.tracks.root.reverse();assert.equal(api.validateMotionClip(p).valid,false);assert.throws(()=>api.createMotionClip({fps:0}));});
test('rejects unsupported package and malformed key values',()=>{const p=clip();p.version='9';assert.equal(api.validateMotionClip(p).valid,false);const q=clip();q.tracks.root[0].value=[Infinity];assert.equal(api.validateMotionClip(q).valid,false);});
