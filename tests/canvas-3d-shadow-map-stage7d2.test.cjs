const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync('canvas-3d-studio.js', 'utf8');
const required = [
  ['function createShadowMap(gl,resolution)', 'resolution-aware depth map allocation'],
  ['function rebuildShadowMap(gl,resolution)', 'reusable shadow map resize path'],
  ['shadowMapSettings:{enabled:true,resolution:1024,bias:.0025,softness:1}', 'default quality settings'],
  ['id="trozal3DShadowMapEnabled"', 'visible cast-shadow toggle'],
  ['id="trozal3DShadowMapResolution"', 'visible resolution selector'],
  ['id="trozal3DShadowMapBias"', 'visible depth-bias control'],
  ['id="trozal3DShadowMapSoftness"', 'visible PCF softness control'],
  ['uShadowTexel', 'resolution-aware PCF texel size'],
  ['uShadowSoftness', 'PCF kernel softness uniform'],
  ['shadowMap:{...state.shadowMapSettings}', 'Scene JSON persistence'],
  ["$('trozal3DShadowMapControls').addEventListener('input'", 'live quality-control event wiring'],
  ["$('trozal3DShadowMapResolution').addEventListener('change'", 'resolution change event wiring']
];
for (const [needle, label] of required) assert.ok(source.includes(needle), 'Missing ' + label);
assert.ok(source.includes('gl.deleteFramebuffer(previous.framebuffer)'), 'Old framebuffer must be released after successful resize.');
assert.ok(source.includes('gl.deleteTexture(previous.texture)'), 'Old depth texture must be released after successful resize.');
assert.ok(source.includes('gl.uniform2f(l.shadowTexel,1/(state.shadowDepth?state.shadowDepth.size:state.shadowMapSettings.resolution)'), 'Shader must receive actual shadow-map texel size.');
assert.ok(source.includes('state.shadowMapSettings={enabled:shadowMap.enabled!==false'), 'Imported scenes must restore shadow-map settings.');
console.log('CANVAS 3D Stage 7D.2 visible shadow controls and persistence guards passed.');
