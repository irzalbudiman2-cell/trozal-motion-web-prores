'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');
const shaderStart = source.indexOf('const GPU_WGSL=[');
const shaderEnd = source.indexOf("].join('\\n');", shaderStart);
assert.ok(shaderStart >= 0 && shaderEnd > shaderStart, 'WebGPU shader array must be present.');
const shader = source.slice(shaderStart, shaderEnd);
for (const [needle, label] of [
  ['@group(2) @binding(0) var environmentTexture: texture_2d<f32>', 'environment texture binding'],
  ['@group(2) @binding(1) var environmentSampler: sampler', 'environment sampler binding'],
  ['textureSample(environmentTexture,environmentSampler,normalUv)', 'diffuse environment sampling'],
  ['reflect(-v,n)', 'view-space reflection vector'],
  ['textureSample(environmentTexture,environmentSampler,envUv)', 'reflected environment sampling'],
  ['diffuseEnv*base*0.22*(1.0-u.material.x)', 'diffuse environment contribution'],
  ['reflectionEnv*base*mix(0.12,0.72,u.material.x)', 'metallic environment reflection'],
  ['u.power.w', 'HDRI intensity uniform']
]) assert.ok(shader.includes(needle), 'Missing '+label+'.');
for (const [needle, label] of [
  ['environmentLayout=device.createBindGroupLayout(', 'environment bind group layout'],
  ['bindGroupLayouts:[bindLayout,textureLayout,environmentLayout,shadowLayout]', 'pipeline environment layout'],
  ["addressModeU:'repeat',addressModeV:'clamp-to-edge'", 'equirectangular sampler addressing'],
  ['function gpuEnvironmentBindGroup()', 'environment texture cache'],
  ['copyExternalImageToTexture({source:image},{texture:entry.texture}', 'HDRI GPU upload'],
  ['pass.setBindGroup(2,gpuEnvironmentBindGroup())', 'environment bind group in render pass'],
  ['function gpuWrite(key,m,mvp,cam,o,flat,skinBuffer)', 'per-object WebGPU uniform writer'],
  ['environmentCache:new Map()', 'environment cache initialization']
]) assert.ok(source.includes(needle), 'Missing '+label+'.');
for (const [needle, label] of [
  ['trozal3DHdriFile', 'HDRI image upload control'],
  ['trozal3DHdriIntensity', 'HDRI intensity control'],
  ['trozal3DHdriRemove', 'HDRI remove control']
]) assert.ok(source.includes(needle), 'Missing '+label+'.');
const objectUniformStart = source.indexOf('function gpuWrite(key,m,mvp,cam,o,flat,skinBuffer)');
const objectUniformEnd = source.indexOf('function gpuMesh(', objectUniformStart);
assert.ok(objectUniformStart >= 0 && objectUniformEnd > objectUniformStart, 'Per-object GPU uniform writer must exist.');
const objectUniformWriter = source.slice(objectUniformStart, objectUniformEnd);
assert.ok(objectUniformWriter.includes('d[79]=state.hdriEnabled&&state.hdriDataUrl?clamp(state.hdriIntensity,0,3):0'), 'HDRI intensity must be written to the per-object uniform consumed by the material shader.');
console.log('OLLAMA CANVAS 3D WebGPU HDRI environment guards passed.');
