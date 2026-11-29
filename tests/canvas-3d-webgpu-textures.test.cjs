'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');

// GPU_WGSL is intentionally authored as a string-array joined at runtime.
const shaderStart = source.indexOf('const GPU_WGSL=[');
const shaderEnd = source.indexOf("].join('\\n');", shaderStart);
assert.ok(shaderStart >= 0 && shaderEnd > shaderStart, 'WebGPU material shader array must be present.');
const shader = source.slice(shaderStart, shaderEnd);

for (const [pattern, message] of [
  [/@group\\(1\\) @binding\\(0\\) var colorTexture: texture_2d<f32>/, 'WGSL must declare the material image texture at group 1 binding 0.'],
  [/@group\\(1\\) @binding\\(1\\) var colorSampler: sampler/, 'WGSL must declare the material sampler at group 1 binding 1.'],
  [/@location\\(2\\) uv: vec2<f32>/, 'WGSL vertex input/output must carry UV coordinates.'],
  [/textureSample\\(colorTexture,colorSampler,i\\.uv\\)/, 'Fragment shader must sample the image using interpolated UV coordinates.'],
  [/let ambient=u\\.color\\.rgb\\(0\\.28\\+0\\.16\\*u\\.viewPos\\.w\\)/, 'Textured shader must preserve ambient light modulation.']
]) assert.match(shader, pattern, message);

// CPU-side interleaved vertex layout is position + normal + UV (8 float32 values).
assert.match(source, /arrayStride:32[\\s\\S]*shaderLocation:2,offset:24,format:'float32x2'/, 'GPU vertex layout must expose UVs at byte offset 24.');
assert.match(source, /textureLayout=device\\.createBindGroupLayout\\(\\{entries:/, 'WebGPU must create a material texture bind-group layout.');
assert.match(source, /binding:0,visibility:GPUShaderStage\\.FRAGMENT,texture:/, 'Texture binding must be visible to fragment shader.');
assert.match(source, /binding:1,visibility:GPUShaderStage\\.FRAGMENT,sampler:/, 'Sampler binding must be visible to fragment shader.');
assert.match(source, /createPipelineLayout\\(\\{bindGroupLayouts:\\[bindLayout,textureLayout\\]\\}\\)/, 'Render pipeline must include material texture bindings.');

// Decoded images are uploaded at their intrinsic dimensions; loading and failure paths are guarded.
const uploadStart = source.indexOf('function gpuTextureBind(dataUrl)');
const uploadEnd = source.indexOf('function drawGPU(', uploadStart);
assert.ok(uploadStart >= 0 && uploadEnd > uploadStart, 'GPU image texture cache/upload helper must exist.');
const upload = source.slice(uploadStart, uploadEnd);
for (const [pattern, message] of [
  [/if\\(!dataUrl\\)return g\\.whiteTextureBindGroup/, 'Missing image must use the white fallback texture.'],
  [/size:\\[1,1,1\\]/, 'A valid placeholder texture must exist while decoding.'],
  [/image\\.naturalWidth,image\\.naturalHeight,1/, 'GPU texture must use decoded image dimensions.'],
  [/copyExternalImageToTexture\\(\\{source:image\\},\\{texture:entry\\.texture\\},\\{width:image\\.naturalWidth,height:image\\.naturalHeight\\}\\)/, 'Decoded image must be copied into the GPU texture.'],
  [/entry\\.bindGroup=g\\.device\\.createBindGroup/, 'Texture bind group must be rebuilt after upload.'],
  [/entry\\.ready=true/, 'Texture cache must mark upload success.'],
  [/return entry\\.ready\\?entry\\.bindGroup:g\\.whiteTextureBindGroup/, 'Pending images must use the white fallback.'],
  [/image\\.onerror=/, 'Image decode errors must be handled.'],
  [/if\\(state\\.gpu===g\\)draw\\(state\\.time,true\\)/, 'Successful upload must refresh the active GPU frame.']
]) assert.match(upload, pattern, message);

const drawStart = source.indexOf('function drawGPU(');
const drawEnd = source.indexOf('function activeCanvas(', drawStart);
assert.ok(drawStart >= 0 && drawEnd > drawStart, 'WebGPU draw loop must exist.');
const draw = source.slice(drawStart, drawEnd);
assert.match(draw, /pass\\.setBindGroup\\(1,gpuTextureBind\\(o\\.textureDataUrl\\)\\)/, 'Each object must bind its own material texture.');
console.log('CANVAS 3D WebGPU image texture pipeline guards passed.');
