const test=require('node:test'),a=require('node:assert/strict');
const p=require('../canvas-3d-engine-phase7.js');
const e=require('../canvas-3d-engine-phase6.js');
test('creates a valid editable scene sequence',()=>{const s=p.createSequence();assert.equal(p.validate(s,e).valid,true);});
test('adds, updates and removes scenes without losing the final scene',()=>{let s=p.createSequence();s=p.addScene(s);assert.equal(s.scenes.length,3);const id=s.scenes[2].id;s=p.updateScene(s,id,{name:'Close-up',start:9,duration:2});assert.equal(s.scenes[2].name,'Close-up');s=p.removeScene(s,id);assert.equal(s.scenes.length,2);assert.throws(()=>p.removeScene({...s,scenes:[s.scenes[0]]},s.scenes[0].id),/At least one scene/);});
test('serializes and parses only valid sequence data',()=>{const s=p.createSequence(),text=p.serialize(s,e);assert.deepEqual(p.parse(text,e),s);assert.throws(()=>p.parse('{"scenes":[]}',e),/Invalid sequence/);});
test('samples active scene at playhead through Phase 6 runtime',()=>{const s=p.createSequence();const f=p.sample(s,2,e);assert.equal(f.frames.length,1);assert.equal(f.frames[0].sceneId,'scene-1');assert.equal(f.frames[0].localTime,2);});
