'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const physics=require('../canvas-3d-engine-phase16-16-physics-completion.js');
test('Simulate Step advances persistent rigid-body state and elapsed time',()=>{
 const sim=physics.createSimulation({gravity:[0,-9.81,0]});
 sim.setState({bodies:[{id:'pelvis',position:[0,1,0],fixed:true},{id:'foot',position:[0,.2,0],radius:.12}],constraints:[{a:'pelvis',b:'foot',restLength:.8}]});
 const before=sim.snapshot().bodies.find(x=>x.id==='foot').position;
 const first=sim.step(1/60),second=sim.step(1/60);
 assert.equal(first.diagnostics.stable,true);
 assert.equal(second.state.elapsed>first.state.elapsed,true);
 assert.notDeepEqual(second.state.bodies.find(x=>x.id==='foot').position,before);
});
test('sphere collisions resolve overlap and report collision count',()=>{
 const sim=physics.createSimulation({gravity:[0,0,0]});
 sim.setState({bodies:[{id:'a',position:[0,1,0],radius:.5},{id:'b',position:[.2,1,0],radius:.5}]});
 const r=sim.step(1/60);
 const a=r.state.bodies[0],b=r.state.bodies[1];
 assert.ok(Math.hypot(...a.position.map((v,i)=>v-b.position[i]))>=.999);
 assert.ok(r.diagnostics.collisions>0);
});
test('tail, hair, cloth and wing secondary chains are simulated as independent Verlet chains',()=>{
 const sim=physics.createSimulation({gravity:[0,-9.81,0]});
 const kinds=['tail','hair','cloth','wing'];
 sim.setState({chains:kinds.map((kind,i)=>({id:kind,kind,points:[[i,2,0],[i,1.7,0],[i,1.4,0]],segmentLength:.3}))});
 const before=sim.snapshot().chains.map(c=>c.points);
 const result=sim.step(1/30);
 assert.deepEqual(result.state.chains.map(c=>c.kind),kinds);
 assert.ok(result.state.chains.some((c,i)=>JSON.stringify(c.points)!==JSON.stringify(before[i])));
});
test('reset restores initial body and secondary-chain pose',()=>{
 const sim=physics.createSimulation();
 sim.setState({bodies:[{id:'root',position:[0,2,0]}],chains:[{id:'tail',kind:'tail',points:[[0,2,0],[0,1.7,0]],segmentLength:.3}]});
 const initial=sim.snapshot();
 sim.step(1/30);sim.reset();
 assert.deepEqual(sim.snapshot().bodies[0].position,initial.bodies[0].position);
 assert.deepEqual(sim.snapshot().chains[0].points,initial.chains[0].points);
});
test('scene binding updates named objects with simulated transforms',()=>{
 const sim=physics.createSimulation({gravity:[0,0,0]});
 sim.setState({bodies:[{id:'pelvis',position:[1,2,3]}]});
 const object={name:'pelvis',position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}}};
 const scene={getObjectByName:name=>name==='pelvis'?object:null};
 const result=sim.bindScene(scene);
 assert.equal(result.bound,1);
 assert.deepEqual([object.position.x,object.position.y,object.position.z],[1,2,3]);
});
