'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','canvas-3d-studio.js'),'utf8');

assert.match(source,/uniform sampler2D uMorphPositionTexture;uniform int uMorphTargetCount;uniform float uMorphWeights\[32\]/,'WebGL2 depth shader samples animated morph positions');
assert.match(source,/texelFetch\(uMorphPositionTexture,ivec2\(gl_VertexID,i\),0\)/,'WebGL2 shadow depth uses the same expanded vertex index as the color pass');
const shadow=source.slice(source.indexOf('function renderShadowMap('),source.indexOf('function makeShadowProgram('));
assert.match(shadow,/morphPositionTexture=gl\.getUniformLocation/,'WebGL2 shadow pass resolves morph uniforms');
assert.match(shadow,/gl\.activeTexture\(gl\.TEXTURE3\);gl\.bindTexture\(gl\.TEXTURE_2D,morph\.positions\)/,'WebGL2 shadow pass binds the cached morph position texture');
assert.match(shadow,/pose\.morphWeightsByNode\?\.\[o\.skeletal\.nodeIndex\]/,'WebGL2 shadow pass uses the current node morph weights');
assert.match(source,/morphDummyTexture=gl\.createTexture\(\)/,'WebGL2 shadow pass allocates a valid dummy sampler texture for non-morph primitives');
assert.match(shadow,/gl\.bindTexture\(gl\.TEXTURE_2D,sm\.morphDummyTexture\)/,'WebGL2 shadow pass binds the dummy texture whenever a primitive has no morph targets');

assert.match(source,/struct MorphData \{ values: array<vec4<f32>> \}/,'WebGPU morph deltas use a read-only storage buffer');
assert.match(source,/struct MorphWeights \{ values: array<vec4<f32>,8>, counts: vec4<u32> \}/,'WebGPU morph uniform uses a WGSL-safe non-reserved metadata field');
assert.doesNotMatch(source,/morphWeights\.meta/,'WGSL reserved identifiers must not appear in the morph shader');
assert.match(source,/@group\(0\) @binding\(2\) var<storage,read> morphData/,'WebGPU morph storage shares the portable material bind group');
assert.match(source,/@group\(0\) @binding\(3\) var<uniform> morphWeights/,'WebGPU morph weights and vertex metadata are uniform-bound');
assert.match(source,/@builtin\(vertex_index\) vertexIndex:u32/,'WebGPU vertex and shadow shaders index expanded morph data by vertex');
assert.match(source,/morphData\.values\[offset\+1u\]\.xyz\*w/,'WebGPU color pass applies normal deltas as well as position deltas');
assert.match(source,/function gpuMorphBind\(sk\)/,'WebGPU morph resources are packed and cached per primitive');
assert.match(source,/GPUBufferUsage\.STORAGE\|GPUBufferUsage\.COPY_DST/,'WebGPU morph payload is uploaded to a GPU storage buffer');
assert.match(source,/maxStorageBufferBindingSize/,'WebGPU morph storage allocation is checked against device limits');
assert.match(source,/pendingMorphResources=gpuMorphBind\(sk\);let bind;try\{bind=gpuWrite\('__shadow_'/,'WebGPU shadow depth pass receives the same animated morph pose');
assert.match(source,/pendingMorphResources=gpuMorphBind\(sk\);let bind;try\{bind=gpuWrite\(o\.id/,'WebGPU color pass receives the same animated morph pose');
assert.match(source,/return r\.bindFor\(skinBuffer,g\.pendingMorphResources\?\.buffer,g\.pendingMorphResources\?\.params\)/,'WebGPU bind groups pair skin and morph data for each draw');
console.log('Stage 7D.8 WebGPU morph deformation and WebGL2/WebGPU morph-aware shadow contracts passed.');
