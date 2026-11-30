const assert=require('node:assert/strict');
const fs=require('node:fs');
const D=require('../canvas-3d-deformation-stage7o.js');
function asset(names){return {nodes:names.map((name,i)=>({name,parent:i?0:null,children:[],translation:[0,i*.1,0],rotation:[0,0,0,1],scale:[1,1,1],morphWeights:[]})),animations:[]};}
const winged=asset(['Root','Spine','Chest','Neck','Head','Wing_Root_L','Wing_Elbow_L','Wing_Tip_L','Tail']);
assert.equal(D.inferProfile(winged),'winged-creature');
const built=D.buildClip(winged,{profile:'auto',intensity:.8,duration:3,cycles:1.5});
assert.equal(built.duration,3);assert.equal(built.extras.profile,'winged-creature');assert.ok(built.channels.length>=6);assert.ok(built.report.matched.some(x=>x.role==='wing-root'));assert.ok(built.report.matched.some(x=>x.role==='tail'));
for(const sampler of built.samplers){assert.equal(sampler.times.length,sampler.output.length/sampler.outputSize);assert.ok(sampler.times.every((t,i)=>i===0||t>sampler.times[i-1]));assert.ok(sampler.output.every(Number.isFinite));}
const result=D.appendClip(winged,{profile:'winged-creature',intensity:1.1});
assert.equal(result.clipIndex,0);assert.equal(winged.animations.length,1);assert.equal(winged.activeClip,0);
assert.throws(()=>D.buildClip(asset(['Root','Unmapped']),{profile:'serpentine'}),/No compatible joints/);
assert.throws(()=>D.buildClip(winged,{profile:'unknown'}),/Unsupported/);
assert.equal(D.buildClip(winged,{intensity:NaN}).report.intensity,.7);
const mech=asset(['Root','Chassis','Shoulder_Servo','Elbow_Hinge','Wheel']);
assert.equal(D.inferProfile(mech),'mechanical');
assert.ok(D.buildClip(mech,{profile:'auto'}).report.matched.length>=3);
const full=asset(['Root']);full.animations=Array(64).fill({});
assert.throws(()=>D.appendClip(full,{profile:'biped'}),/limit is 64/);
const studio=fs.readFileSync(require('node:path').join(__dirname,'..','canvas-3d-studio.js'),'utf8');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const build=fs.readFileSync(require('node:path').join(__dirname,'..','.github/workflows/build-prores-pages.yml'),'utf8');
assert.ok(studio.includes('trozal3DDeformationGenerate'),'Canvas 3D studio must expose the Stage 7O generator control.');
assert.ok(studio.includes('D.appendClip(asset'),'Canvas 3D studio must append generated clips to imported skeletal assets.');
assert.ok(html.includes('canvas-3d-deformation-stage7o.js'),'Stage 7O engine must be loaded by the app.');
assert.ok(build.includes('cp canvas-3d-deformation-stage7o.js site/canvas-3d-deformation-stage7o.js'),'ProRes site build must copy the Stage 7O runtime.');
console.log('Stage 7O advanced deformation profile tests passed.');
