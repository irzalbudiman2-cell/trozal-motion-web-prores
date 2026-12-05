'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../canvas-3d-engine-phase16-15-animation-controller.js');
test('controller keeps state across steps and transitions when its parameter changes',()=>{
 const graph={initialState:'idle',states:[{id:'idle',clip:'idle'},{id:'walk',clip:'walk'}],transitions:[{from:'idle',to:'walk',condition:'move'}]};
 const controller=api.createController(graph);
 const first=controller.update(1/30);
 assert.equal(first.state,'idle');
 controller.setParameter('move',true);
 const second=controller.update(1/30);
 assert.equal(second.state,'walk');
 assert.equal(controller.snapshot().history.length,1);
});
test('controller reset is deterministic when recreated from the same graph',()=>{
 const graph={initialState:'idle',states:[{id:'idle'},{id:'run'}],transitions:[{from:'idle',to:'run',after:.05}]};
 const a=api.createController(graph),b=api.createController(graph);
 assert.deepEqual(a.update(1/30),b.update(1/30));
 assert.deepEqual(a.update(1/30),b.update(1/30));
});
