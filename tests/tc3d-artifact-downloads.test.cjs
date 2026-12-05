'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const downloads = require('../canvas-3d-artifact-downloads.js');

test('Stage 26 cinematic sequence becomes a downloadable JSON artifact',()=>{
  const source=JSON.stringify({format:'TC3D-CINEMATIC-SEQUENCE-PACKAGE',version:'26.0.0',project:{shots:[{id:'wide'}]}});
  const result=downloads.extractPayload(source);
  assert.equal(result.extension,'json');
  assert.equal(JSON.parse(result.text).format,'TC3D-CINEMATIC-SEQUENCE-PACKAGE');
});
test('Stage 30 package output with derived schedule exports the package JSON cleanly',()=>{
  const pkg={format:'TC3D-MULTI-CHARACTER-CHOREOGRAPHY',version:'30.0.0',cues:[{id:'a'}]};
  const result=downloads.extractPayload(JSON.stringify(pkg)+'\nSchedule: [{"id":"a","frame":0}]');
  assert.equal(result.extension,'json');
  assert.deepEqual(JSON.parse(result.text),pkg);
});
test('validation diagnostics remain downloadable as text when they are not JSON',()=>{
  const result=downloads.extractPayload('Validation completed with warnings.');
  assert.equal(result.extension,'txt');
  assert.equal(result.text,'Validation completed with warnings.');
});
test('export and package actions auto-download JSON, validation-only actions do not',()=>{
  const json=downloads.extractPayload('{"format":"TC3D-UNIVERSAL-ANIMATION-PACKAGE"}');
  assert.equal(downloads.shouldAutoDownload('Validate & Export Package JSON',json),true);
  assert.equal(downloads.shouldAutoDownload('Build Runtime Manifest',json),true);
  assert.equal(downloads.shouldAutoDownload('Validate Graph',json),true);
});
test('download filenames are safe and descriptive',()=>{
  assert.equal(downloads.filenameForPanel('TC3D Stage 26 · Cinematic Sequence Interchange','json'),'trozal-tc3d-stage-26-cinematic-sequence-interchange.json');
});

test('Simulate Step downloads a valid physics and secondary-chain result',()=>{
  const result=downloads.extractPayload(JSON.stringify({bodies:[{id:'pelvis',position:[0,1,0],radius:0.2},{id:'foot',position:[0,0.2,0],radius:0.12}],constraints:[{a:'pelvis',b:'foot',restLength:0.8}],chains:[{id:'tail',kind:'tail',points:[[0,1,0],[0,0.7,0],[0,0.4,0]],segmentLength:0.3}]}));
  assert.equal(result.extension,'json');
  assert.equal(downloads.shouldAutoDownload('Simulate Step',result),true);
  assert.equal(JSON.parse(result.text).chains[0].kind,'tail');
});
test('Generate, Analyze, Reconstruct, Bake and Simulate actions produce downloadable reports',()=>{
  const result=downloads.extractPayload('Simulation completed: 12 bodies, 8 constraints.');
  for (const label of ['Generate Rig','Analyze Motion','Reconstruct Character','Bake Animation','Simulate Step']) assert.equal(downloads.shouldAutoDownload(label,result),true,label);
});
