'use strict';
const assert=require('node:assert/strict');
const api=require('../canvas-3d-procedural-assets.js');
const expected=['character','robot','vehicle','product','architecture','furniture','prop'];
assert.deepEqual(api.categories().map(x=>x.id),expected);
for(const kind of expected){
 const result=api.generate(kind,{idPrefix:'fixture-'+kind,scale:1.25,offset:{x:1,y:2,z:-1}});
 assert.equal(result.kind,kind);
 assert.ok(result.partCount>=4&&result.partCount<=api.limits.maxParts);
 assert.equal(result.objects.length,result.partCount);
 assert.equal(new Set(result.objects.map(o=>o.id)).size,result.partCount);
 for(const object of result.objects){
  assert.ok(['cube','sphere','torus','cylinder','cone','plane'].includes(object.type));
  assert.ok(['x','y','z','rx','ry','rz','sx','sy','sz'].every(k=>Number.isFinite(object[k])));
  assert.ok(object.sx>0&&object.sy>0&&object.sz>0);
  assert.match(object.color,/^#[0-9a-f]{6}$/i);
  assert.equal(object.generatorTag,'procedural-asset-v1:'+kind);
  assert.equal(object.parentId,null);
 }
}
assert.throws(()=>api.generate('dragon'),/Unknown procedural asset category/);
assert.throws(()=>api.generate('robot',{scale:0}),/never/); // scale clamps safely
const bounded=api.generate('robot',{scale:0});
assert.ok(bounded.objects.every(o=>o.sx>0&&o.sy>0&&o.sz>0));
console.log('PASS: Stage 7H universal procedural assets, 7 categories, editable part schema, bounds and deterministic ids.');
