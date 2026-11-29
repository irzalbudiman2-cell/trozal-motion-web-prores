const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync('canvas-3d-studio.js', 'utf8');
const checks = [
  ['function contactShadowVertices(m)', 'shared directional contact shadow geometry'],
  ['Math.min(height*.28,1.25)', 'height-based light-direction offset'],
  ['Math.exp(-height*.34)', 'height-aware shadow fade'],
  ['state.lights?.[0]', 'shadow direction follows primary light'],
  ['state.contactShadows.softness', 'existing softness control retained'],
  ['state.contactShadows.intensity', 'existing intensity control retained']
];
for (const [needle, label] of checks) assert.ok(source.includes(needle), 'Missing ' + label);
assert.ok((source.match(/contactShadowVertices\\(m\\)/g)||[]).length >= 3, 'Shared shadow geometry must be called by WebGPU and WebGL render paths.');
console.log('CANVAS 3D Stage 7C directional shadow guards passed.');
