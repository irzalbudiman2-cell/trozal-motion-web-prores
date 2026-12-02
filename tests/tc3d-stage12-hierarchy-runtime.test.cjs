const test=require('node:test');const assert=require('node:assert/strict');const S=require('../tc3d-stage12-hierarchy-runtime.js');
const doc={format:'TC3D',scene:{objects:[{id:'root',transform:{position:[2,0,0]}},{id:'child',parentId:'root',transform:{position:[0,3,0]}},{id:'leaf',parentId:'child',transform:{position:[0,0,4]}}]}};
test('propagates parent transforms deterministically',()=>{const r=S.evaluate(doc);assert.deepEqual(r.nodes.map(n=>n.worldPosition),[[2,0,0],[2,3,0],[2,3,4]]);assert.equal(r.schema,'TC3D-WORLD-12');});
test('reports descendants in parent-first order',()=>assert.deepEqual(S.descendants(doc,'root'),['child','leaf']));
test('reparents without allowing cycles',()=>{const d=S.reparent(doc,'leaf','root');assert.equal(d.scene.objects.find(o=>o.id==='leaf').parentId,'root');assert.throws(()=>S.reparent(doc,'root','leaf'),/cycle/);});
test('rejects duplicate IDs and singular transforms',()=>{assert.throws(()=>S.evaluate({format:'TC3D',scene:{objects:[{id:'x'},{id:'x'}]}}),/duplicate/);assert.throws(()=>S.evaluate({format:'TC3D',scene:{objects:[{id:'x',transform:{scale:[1,0,1]}}]}}),/zero/);});

test('computes depth correctly when children precede parents in document order',()=>{const d={format:'TC3D',scene:{objects:[{id:'leaf',parentId:'child'},{id:'child',parentId:'root'},{id:'root'}]}};const r=S.evaluate(d);assert.deepEqual(r.nodes.map(n=>n.depth),[2,1,0]);});
