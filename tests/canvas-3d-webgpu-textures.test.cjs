'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');
const shaderStart = source.indexOf('const GPU_WGSL=[');
const shaderEnd = source.indexOf("].join('\\n');", shaderStart);
assert.ok(shaderStart >= 0 && shaderEnd > shaderStart, 'WebGPU material shader array must be present.');
const shader = source.slice(shaderStart, shaderEnd);
const shaderChecks = [
  ['@group(1) @binding(0) var colorTexture: texture_2d<f32>', 'WGSL texture binding'],
  ['@group(1) @binding(1) var colorSampler: sampler', 'WGSL sampler binding'],
  ['@location(2) uv: vec2<f32>', 'WGSL UV input/output'],
  ['textureSample(colorTexture,colorSampler,i.uv)', 'fragment texture sampling'],
  ['let ambient=u.color.rgb*(0.28+0.16*max(u.viewPos.w,0.0))*step(0.0,u.viewPos.w)', 'ambient light baseline']
];
for (const [needle, label] of shaderChecks) assert.ok(shader.includes(needle), 'Missing '+label+'.');

const sourceChecks = [
  ['arrayStride:64', '64-byte interleaved GPU vertex stride with skeletal influences'],
  ['shaderLocation:2,offset:24,format:\'float32x2\'', 'UV vertex attribute at byte offset 24'],
  ['shaderLocation:3,offset:32,format:\'float32x4\'', 'joint indices vertex attribute'],
  ["shaderLocation:4,offset:48,format:'float32x4'", 'joint weights vertex attribute'],
  ['textureLayout=device.createBindGroupLayout({entries:', 'material texture bind-group layout'],
  ['binding:0,visibility:GPUShaderStage.FRAGMENT,texture:', 'fragment-visible texture binding'],
  ['binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:', 'fragment-visible sampler binding'],
  ['createPipelineLayout({bindGroupLayouts:[bindLayout,textureLayout,environmentLayout,shadowLayout,skinLayout]})', 'pipeline texture + environment layout']
];
for (const [needle, label] of sourceChecks) assert.ok(source.includes(needle), 'Missing '+label+'.');

const uploadStart = source.indexOf('function gpuTextureBind(dataUrl)');
const uploadEnd = source.indexOf('function drawGPU(', uploadStart);
assert.ok(uploadStart >= 0 && uploadEnd > uploadStart, 'GPU image texture cache/upload helper must exist.');
const upload = source.slice(uploadStart, uploadEnd);
const uploadChecks = [
  ['if(!dataUrl)return g.whiteTextureBindGroup', 'white fallback for missing images'],
  ['size:[1,1,1]', 'placeholder texture while decoding'],
  ['image.naturalWidth,image.naturalHeight,1', 'intrinsic GPU texture dimensions'],
  ['copyExternalImageToTexture({source:image},{texture:entry.texture},{width:image.naturalWidth,height:image.naturalHeight})', 'decoded image GPU upload'],
  ['entry.bindGroup=g.device.createBindGroup', 'post-upload bind-group refresh'],
  ['entry.ready=true', 'upload-ready state'],
  ['return entry.ready?entry.bindGroup:g.whiteTextureBindGroup', 'white fallback while pending'],
  ['image.onerror=', 'image decode error handler'],
  ['if(state.gpu===g)draw(state.time,true)', 'frame refresh after successful upload']
];
for (const [needle, label] of uploadChecks) assert.ok(upload.includes(needle), 'Missing '+label+'.');

const drawStart = source.indexOf('function drawGPU(');
const drawEnd = source.indexOf('function activeCanvas(', drawStart);
assert.ok(drawStart >= 0 && drawEnd > drawStart, 'WebGPU draw loop must exist.');
const draw = source.slice(drawStart, drawEnd);
assert.ok(draw.includes('pass.setBindGroup(1,gpuTextureBind(o.textureDataUrl))'), 'Each WebGPU object must bind its own material texture.');
console.log('CANVAS 3D WebGPU image texture pipeline guards passed.');
