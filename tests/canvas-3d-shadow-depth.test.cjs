const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync('canvas-3d-studio.js', 'utf8');
const checks = [
  ['function contactShadowVertices(m)', 'shared directional contact shadow geometry'],
  ['Math.min(height*.28,1.25)', 'height-based light-direction offset'],
  ['Math.exp(-height*.34)', 'height-aware shadow fade'],
  ['state.lights?.[0]', 'shadow direction follows primary light'],
  ['function drawContactShadowsGL(', 'WebGL shadow render path'],
  ['function drawGPU(', 'WebGPU render path'],
  ['state.contactShadows.softness', 'existing softness control retained'],
  ['state.contactShadows.intensity', 'existing intensity control retained']
];
for (const [needle, label] of checks) assert.ok(source.includes(needle), 'Missing ' + label);
const glPath = source.slice(source.indexOf('function drawContactShadowsGL('), source.indexOf('function ', source.indexOf('function drawContactShadowsGL(') + 10));
const gpuPath = source.slice(source.indexOf('function drawGPU('), source.indexOf('function ', source.indexOf('function drawGPU(') + 10));
assert.ok(glPath.includes('contactShadowVertices(m)'), 'WebGL path must use shared shadow geometry.');
assert.ok(gpuPath.includes('contactShadowVertices(m)'), 'WebGPU path must use shared shadow geometry.');
console.log('CANVAS 3D Stage 7C directional shadow guards passed.');
