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
  ['bindGroupLayouts:[bindLayout,textureLayout,environmentLayout]', 'pipeline environment layout'],
  ["addressModeU:'repeat',addressModeV:'clamp-to-edge'", 'equirectangular sampler addressing'],
  ['function gpuEnvironmentBindGroup()', 'environment texture cache'],
  ['copyExternalImageToTexture({source:image},{texture:entry.texture}', 'HDRI GPU upload'],
  ['pass.setBindGroup(2,gpuEnvironmentBindGroup())', 'environment bind group in render pass'],
  ['d[79]=state.hdriDataUrl?clamp(state.hdriIntensity,0,3):0', 'HDRI intensity uniform update'],
  ['environmentCache:new Map()', 'environment cache initialization']
]) assert.ok(source.includes(needle), 'Missing '+label+'.');
for (const [needle, label] of [
  ['trozal3DHdriFile', 'HDRI image upload control'],
  ['trozal3DHdriIntensity', 'HDRI intensity control'],
  ['trozal3DHdriRemove', 'HDRI remove control']
]) assert.ok(source.includes(needle), 'Missing '+label+'.');
console.log('OLLAMA CANVAS 3D WebGPU HDRI environment guards passed.');
