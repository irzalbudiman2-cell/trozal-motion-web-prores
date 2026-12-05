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
  assert.equal(downloads.shouldAutoDownload('Validate Graph',json),false);
});
test('download filenames are safe and descriptive',()=>{
  assert.equal(downloads.filenameForPanel('TC3D Stage 26 · Cinematic Sequence Interchange','json'),'trozal-tc3d-stage-26-cinematic-sequence-interchange.json');
});
