const a=require('node:assert/strict'),E=require('../canvas-3d-engine-phase3-4.js');
const rig=[{translation:[0,0,0]},{translation:[1,0,0]}],b=E.buildWeights([0,0,0,.5,0,0,1,0,0],rig);a.equal(E.validateWeights(b,2).valid,true);
const id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],shift=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,0,1];const sk=E.skinCPU([0,0,0],{vertexCount:1,jointIndices:[0,0,0,0],jointWeights:[1,0,0,0]},[id]);a.deepEqual(Array.from(sk),[0,0,0]);
a.deepEqual(Array.from(E.blendMorph([0,0,0],[[1,2,3]],[.5])),[.5,1,1.5]);
const graph={schema:'trozal-motion-graph-v1',tracks:[{semanticRole:'root',keys:[{time:0,translation:[0,0,0],rotation:[0,0,0]},{time:1,translation:[1,0,0],rotation:[0,1,0]}]}]};a.deepEqual(E.sampleMotionGraph(graph,.5)[0].translation,[.5,0,0]);a.equal(E.blendPoses(E.sampleMotionGraph(graph,0),E.sampleMotionGraph(graph,1),.5).length,1);a.equal(E.retargetPose(E.sampleMotionGraph(graph,1),['root','wing']).length,2);
a.deepEqual(E.simulateParticles({count:10,seed:'x'},.5),E.simulateParticles({count:10,seed:'x'},.5));a.ok(E.simulateParticles({count:10,seed:'x'},.5).every(p=>p.position.every(Number.isFinite)));a.equal(E.selectSimulationBackend(null),'cpu');
console.log('Engine Phase 3-4 tests passed');
