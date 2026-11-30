'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync('canvas-3d-studio.js','utf8');
const checks=[
 ['WebGPU depth-only shadow shader','const GPU_SHADOW_DEPTH_WGSL='],
 ['WebGL2 vertex shader exports light-space coordinates','vShadowCoord=uShadowMatrix*world'],
 ['WebGL2 fragment shader samples shadow depth','uniform sampler2D uShadowMap'],
 ['WebGL2 fragment shader applies 3x3 PCF to direct light','visibility+=step(shadowCoord.z-uShadowBias,storedDepth)'],
 ['depth-only vertex entry point','@vertex fn vsDepth('],
 ['depth32float shadow texture',"format:'depth32float'"],
 ['shadow texture is renderable and sampleable','GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING'],
 ['comparison sampler',"compare:'less-equal'"],
 ['comparison depth texture binding','texture_depth_2d'],
 ['comparison sampler binding','sampler_comparison'],
 ['shadow uniform carries light-space matrix','struct Shadow { lightMvp: mat4x4<f32>, params: vec4<f32> };'],
 ['bounded 3x3 PCF comparison','textureSampleCompare(shadowDepth,shadowSampler'],
 ['PCF averages nine samples','return select(1.0,visibility/9.0,inside)'],
 ['PCF bounds are handled without divergent sampling control flow','let inside=uv.x>=0.0&&uv.x<=1.0&&uv.y>=0.0&&uv.y<=1.0&&depth>=0.0&&depth<=1.0'],
 ['shadowed direct lighting','shadowVisibility(i.world)'],
 ['WebGPU depth-only pass','colorAttachments:[],depthStencilAttachment:{view:g.shadowView'],
 ['WebGPU depth pipeline is used','shadowPass.setPipeline(g.shadowDepthPipeline)'],
 ['WebGPU depth pass maps OpenGL projection into 0..1 depth range','depthBias[10]=.5;depthBias[14]=.5;const lightDepthPV=mul(depthBias,lightPV)'],
 ['WebGPU shadow depth is drawn from scene meshes','shadowPass.draw(mesh.count)'],
 ['WebGPU shadow group is bound in material pass','pass.setBindGroup(3,g.shadowBindGroup)'],
 ['shadow quality settings reach WebGPU','state.shadowMapSettings.bias,1/Math.max(1,g.shadowSize),state.shadowMapSettings.softness'],
 ['resolution changes rebuild WebGPU shadow resources','if(state.gpu)gpuShadowMapResize(next)'],
 ['Scene JSON import restores WebGPU shadow resolution','if(state.gpu){gpuShadowMapResize(state.shadowMapSettings.resolution);}'],
 ['shadow resource replacement disposes old texture','if(previous)previous.destroy()'],
 ['Stage 7C contact shadow fallback preserved','state.contactShadows&&state.contactShadows.enabled'],
 ['WebGPU skin palette is now bound','@group(4) @binding(0) var<uniform> skin: Skin;'],
 ['WebGPU depth shader consumes joint indices and weights','@location(3) joints: vec4<f32>, @location(4) weights: vec4<f32>'],
 ['rigged assets may explicitly select WebGPU','choice!==\'webgl2\'&&choice!==\'webgpu\''],
 ['automatic renderer can try WebGPU before WebGL2','const order=[\'webgpu\',\'webgl2\',\'webgl1\',\'canvas2d\']']
];
for(const [label,needle] of checks)assert.ok(source.includes(needle),'Missing Stage 7D.3 contract: '+label);
const gpuDraw=source.slice(source.indexOf('function drawGPU(time,force){'),source.indexOf('function activeCanvas()'));
assert.ok(gpuDraw.includes('gpuShadowUniform(lightPV)'),'Shadow transform/settings must update each frame.');
assert.ok(!gpuDraw.includes('createTexture('),'Shadow texture must not be allocated every frame.');
console.log('Stage 7D.3 WebGPU depth shadow map contracts passed: '+checks.length+' checks.');
