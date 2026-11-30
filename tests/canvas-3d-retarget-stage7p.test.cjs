const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const R=require('../canvas-3d-retarget-stage7p.js');
function rig(names,scale=1){return {id:'rig-'+scale,nodes:names.map((name,i)=>({name,parent:i?0:null,children:[],translation:[0,i?scale:0,0],rotation:[0,0,0,1],scale:[1,1,1]})),animations:[]};}
const source=rig(['Root','Hips','Spine','Chest','Neck','Head','LeftUpperArm','LeftElbow','RightUpperArm','RightElbow']);
source.animations=[{name:'Walk Cycle',duration:2,samplers:[{times:[0,1,2],output:[0,0,0,1,0,.2,0,.98,0,0,0,1],outputSize:4,interpolation:'LINEAR'},{times:[0,1,2],output:[0,0,0,0,.1,0,0,0,0],outputSize:3,interpolation:'LINEAR'}],channels:[{node:2,path:'rotation',sampler:0},{node:2,path:'translation',sampler:1},{node:3,path:'rotation',sampler:0},{node:6,path:'rotation',sampler:0},{node:7,path:'rotation',sampler:0},{node:8,path:'rotation',sampler:0},{node:9,path:'rotation',sampler:0}]}];
const target=rig(['Armature','Pelvis','Spine_01','Spine_02','Neck','Head','UpperArm_L','Forearm_L','UpperArm_R','Forearm_R'],1.5);
const map=R.buildMap(source,target);assert.ok(map.mapping.length>=8);assert.ok(map.mapping.some(x=>x.role==='spine'&&x.targetName==='Spine_02'));
const clip=R.buildClip(source,target,{clipIndex:0,duration:3,intensity:1});assert.equal(clip.duration,3);assert.ok(clip.channels.length>=6);assert.equal(clip.extras.stage,'7P');assert.ok(clip.report.matched.length>=8);for(const s of clip.samplers){assert.equal(s.times.length,s.output.length/s.outputSize);assert.ok(s.output.every(Number.isFinite));}
const appended=R.appendClip(source,target,{clipIndex:0,intensity:.8});assert.equal(appended.clipIndex,0);assert.equal(target.animations.length,1);assert.equal(target.activeClip,0);
assert.throws(()=>R.buildClip(source,rig(['Unmapped'])),/No semantic joints matched/);
assert.throws(()=>R.appendClip(source,{...target,animations:Array(64).fill({})}),/limit is 64/);
const studio=fs.readFileSync(path.join(__dirname,'..','canvas-3d-studio.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),build=fs.readFileSync(path.join(__dirname,'..','.github/workflows/build-prores-pages.yml'),'utf8');
assert.ok(studio.includes('trozal3DRetargetGenerate'));assert.ok(studio.includes('R.appendClip(sourceAsset,targetAsset'));assert.ok(html.includes('canvas-3d-retarget-stage7p.js'));assert.ok(build.includes('cp canvas-3d-retarget-stage7p.js site/canvas-3d-retarget-stage7p.js'));assert.ok(build.includes('tests/canvas-3d-retarget-stage7p.test.cjs'));
console.log('Stage 7P advanced motion retargeting tests passed.');
