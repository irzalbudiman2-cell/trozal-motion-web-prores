'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Organic=require('../canvas-3d-organic.js');
const source=fs.readFileSync(path.join(__dirname,'..','canvas-3d-organic.js'),'utf8');
assert.equal(typeof Organic.generate,'function','Organic generator must expose a pure generate API.');
assert.ok(!/fetch\s*\(|XMLHttpRequest|WebSocket/.test(source),'Procedural mesh generation must not require network access.');
for(const species of ['dragon','fire-goat']){
 const result=Organic.generate(species,'medium');
 assert.ok(result.partCount>=20,species+' should generate a multi-part creature anatomy.');
 assert.equal(result.objects.length,result.partCount);
 assert.ok(result.vertexCount>1000,'Creature should contain a detailed triangle mesh.');
 assert.ok(result.vertexCount<=Organic.limits.maxVertices,'Creature must stay within the total mesh budget.');
 assert.equal(new Set(result.objects.map(o=>o.id)).size,result.objects.length,'Part IDs must be unique.');
 assert.ok(result.objects.every(o=>o.type==='mesh'&&o.generatorTag==='organic-creature-v1:'+species),'Every anatomy part must remain a separate tagged mesh.');
 for(const object of result.objects){
  const m=object.meshData;
  assert.ok(m.positions.length>0&&m.positions.length%9===0,object.name+' positions must be triangle-aligned.');
  assert.equal(m.normals.length,m.positions.length,object.name+' normals must match positions.');
  assert.equal(m.uvs.length,m.positions.length/3*2,object.name+' UVs must match vertices.');
  assert.ok(m.positions.length<=270000,object.name+' must fit the Studio per-mesh limit.');
  assert.ok([...m.positions,...m.normals,...m.uvs].every(Number.isFinite),object.name+' must not contain NaN or Infinity.');
 }
 const repeat=Organic.generate(species,'medium');
 assert.deepEqual(repeat.objects[0].meshData.positions,result.objects[0].meshData.positions,'Procedural geometry must be reproducible for the same preset and detail.');
}
const dragonHigh=Organic.generate('dragon','high'),goatLow=Organic.generate('fire-goat','low');
assert.ok(dragonHigh.vertexCount>Organic.generate('dragon','low').vertexCount,'High detail must increase mesh density.');
for(const motion of ['idle','flight','walk','attack']){const animated=Organic.generate('dragon','low',motion);assert.equal(animated.motion,motion);assert.ok(animated.objects.some(o=>o.creatureMotion===motion&&o.keyframes.length>=3),motion+' should create editable transform tracks');assert.ok(animated.objects.every(o=>Array.isArray(o.keyframes)));}
assert.throws(()=>Organic.generate('unknown-creature','medium'),/Unsupported organic creature preset/);
console.log(JSON.stringify({result:'PASS',presets:['Golden Dragon','Fire Goat 2027'],separateEditableParts:true,meshValidation:'PASS',detailLevels:Organic.limits.detailLevels,highDetailVertices:dragonHigh.vertexCount,fireGoatLowVertices:goatLow.vertexCount},null,2));
