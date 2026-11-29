'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');
const shaderStart = source.indexOf('const GPU_WGSL=');
const shaderEnd = source.indexOf('const GPU_SHADOW_WGSL=', shaderStart);
assert.ok(shaderStart >= 0 && shaderEnd > shaderStart, 'WebGPU material shader must be present.');
const shader = source.slice(shaderStart, shaderEnd);

// Vertex UVs must be passed from the interleaved GPU vertex buffer to WGSL.
assert.match(shader, /@location\(2\) uv: vec2<f32>/, 'WGSL vertex output must carry UV coordinates.');
assert.match(shader, /@location\(2\) uv: vec2<f32>\) -> Out/, 'WGSL vertex input must accept UV coordinates.');
assert.match(shader, /@location\(2\) uv/, 'WGSL must expose the UV attribute location.');
assert.match(shader, /@group\(1\) @binding\(0\) var colorTexture: texture_2d<f32>/, 'Material texture must use texture binding 1:0.');
assert.match(shader, /@group\(1\) @binding\(1\) var colorSampler: sampler/, 'Material sampler must use texture binding 1:1.');
assert.match(shader, /textureSample\(colorTexture,colorSampler,i\.uv\)/, 'Fragment shader must sample the image using interpolated UV coordinates.');
assert.match(shader, /let ambient=u\.color\.rgb\*\(0\.28\+0\.16\*u\.viewPos\.w\)/, 'Textured material must retain the explicit ambient lighting baseline.');

// Pipeline layout and vertex memory layout must agree with the WGSL bindings.
assert.match(source, /arrayStride:32,attributes:\[\{shaderLocation:0,offset:0,format:'float32x3'\},\{shaderLocation:1,offset:12,format:'float32x3'\},\{shaderLocation:2,offset:24,format:'float32x2'\}\]/, 'GPU vertex layout must include UVs at byte offset 24.');
assert.match(source, /createBindGroupLayout\(\{entries:\[\{binding:0,visibility:GPUShaderStage\.FRAGMENT,texture:/, 'WebGPU texture bind-group layout must expose a fragment texture.');
assert.match(source, /createBindGroupLayout\(\{entries:\[\{binding:0,visibility:GPUShaderStage\.FRAGMENT,texture:[\s\S]*?\{binding:1,visibility:GPUShaderStage\.FRAGMENT,sampler:/, 'WebGPU texture bind-group layout must pair texture and sampler.');
assert.match(source, /createPipelineLayout\(\{bindGroupLayouts:\[bindLayout,textureLayout\]\}\)/, 'Render pipeline must include the material texture bind group.');

// Image uploads must use the decoded image's actual dimensions and refresh its bind group.
const uploadStart = source.indexOf('function gpuTextureBind(dataUrl)');
const uploadEnd = source.indexOf('function drawGPU(', uploadStart);
assert.ok(uploadStart >= 0 && uploadEnd > uploadStart, 'GPU image texture cache/upload helper must exist.');
const upload = source.slice(uploadStart, uploadEnd);
assert.match(upload, /if\(!dataUrl\)return g\.whiteTextureBindGroup/, 'Missing material images must use the white fallback texture.');
assert.match(upload, /size:\[1,1,1\]/, 'Texture cache must create a valid placeholder while image decoding is pending.');
assert.match(upload, /image\.naturalWidth,image\.naturalHeight,1/, 'Uploaded GPU texture must use the decoded image dimensions.');
assert.match(upload, /copyExternalImageToTexture\(\{source:image\},\{texture:entry\.texture\},\{width:image\.naturalWidth,height:image\.naturalHeight\}\)/, 'Decoded image must be copied into the GPU texture.');
assert.match(upload, /entry\.bindGroup=g\.device\.createBindGroup/, 'GPU texture bind group must be rebuilt after upload.');
assert.match(upload, /entry\.ready=true/, 'Texture cache must mark the image ready only after successful upload.');
assert.match(upload, /return entry\.ready\?entry\.bindGroup:g\.whiteTextureBindGroup/, 'Pending textures must retain the white fallback.');
assert.match(upload, /image\.onerror=/, 'Image decode failures must be handled.');
assert.match(upload, /if\(state\.gpu===g\)draw\(state\.time,true\)/, 'Successful upload must refresh the active WebGPU frame.');

// Every WebGPU mesh draw must bind the selected object's material texture.
const drawStart = source.indexOf('function drawGPU(');
const drawEnd = source.indexOf('function activeCanvas(', drawStart);
assert.ok(drawStart >= 0 && drawEnd > drawStart, 'WebGPU draw loop must exist.');
const draw = source.slice(drawStart, drawEnd);
assert.match(draw, /pass\.setBindGroup\(1,gpuTextureBind\(o\.textureDataUrl\)\)/, 'Each WebGPU object draw must bind its own image texture.');
assert.match(draw, /pass\.setBindGroup\(0,bind\)/, 'Each WebGPU object draw must bind its scene uniforms.');

console.log('CANVAS 3D WebGPU image texture pipeline guards passed.');
