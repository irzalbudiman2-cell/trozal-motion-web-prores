'use strict';
const assert=require('node:assert/strict');
const api=require('../canvas-3d-universal-anatomy-stage7u2.js');
assert.equal(api.version,1);
const expected=['humanoid','quadruped','fantasy','mechanical','vehicle'];
assert.deepEqual(api.archetypes().map(x=>x.id),expected);
for(const kind of expected){
 const a=api.generate(kind,{seed:'fixed-seed',idPrefix:'test-'+kind});
 const b=api.generate(kind,{seed:'fixed-seed',idPrefix:'test-'+kind});
 assert.equal(a.valid,true,kind+' should validate');
 assert.ok(a.partCount>=9,kind+' should have real semantic subparts');
 assert.deepEqual(a.objects,b.objects,kind+' must be deterministic');
 assert.equal(new Set(a.objects.map(o=>o.semanticPartId)).size,a.partCount);
 assert.equal(new Set(a.objects.map(o=>o.id)).size,a.partCount);
 for(const o of a.objects){
  assert.ok(o.meshData.positions.length>0);
  assert.equal(o.meshData.positions.length%9,0);
  assert.equal(o.meshData.normals.length,o.meshData.positions.length);
  assert.equal(o.meshData.uvs.length,o.meshData.positions.length/3*2);
  assert.ok(o.rigRole&&o.anatomyRegion&&o.materialSlot);
  if(o.parentId)assert.ok(a.objects.some(p=>p.id===o.parentId),kind+' parent must resolve');
 }
}
assert.throws(()=>api.generate('dragon'),/Unknown anatomy archetype/);
assert.throws(()=>api.generate('humanoid',{quality:'ultra'}),/Quality/);
const sample=api.generate('humanoid',{seed:'stable'});
assert.equal(api.validate(sample.objects).valid,true);
const low=api.generate('humanoid',{seed:'quality-check',quality:'low'});
const high=api.generate('humanoid',{seed:'quality-check',quality:'high'});
assert.ok(high.vertexCount>low.vertexCount,'high quality must generate denser geometry');
assert.deepEqual(low.objects.map(o=>[o.x,o.y,o.z]),high.objects.map(o=>[o.x,o.y,o.z]),'quality must not change anatomy proportions');
console.log('Stage 7U2 universal anatomy: '+expected.length+' archetypes passed.');
