const test=require('node:test'),a=require('node:assert/strict');
const p=require('../canvas-3d-engine-phase7.js');
const e=require('../canvas-3d-engine-phase6.js');
test('creates a valid editable scene sequence',()=>{const s=p.createSequence();a.equal(p.validate(s,e).valid,true);});
test('adds, updates and removes scenes without losing the final scene',()=>{let s=p.createSequence();s=p.addScene(s);a.equal(s.scenes.length,3);const id=s.scenes[2].id;s=p.updateScene(s,id,{name:'Close-up',start:9,duration:2});a.equal(s.scenes[2].name,'Close-up');s=p.removeScene(s,id);a.equal(s.scenes.length,2);a.throws(()=>p.removeScene({...s,scenes:[s.scenes[0]]},s.scenes[0].id),/At least one scene/);});
test('serializes and parses only valid sequence data',()=>{const s=p.createSequence(),text=p.serialize(s,e);a.deepEqual(p.parse(text,e),s);a.throws(()=>p.parse('{"scenes":[]}',e),/Invalid sequence/);});
test('samples active scene at playhead through Phase 6 runtime',()=>{const s=p.createSequence();const f=p.sample(s,2,e);a.equal(f.frames.length,1);a.equal(f.frames[0].sceneId,'scene-1');a.equal(f.frames[0].localTime,2);});
