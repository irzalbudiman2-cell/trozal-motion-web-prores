const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync('canvas-3d-studio.js', 'utf8');
const required = [
  ['function createShadowMap(gl,resolution)', 'reusable WebGL2 shadow-map resources'],
  ['gl.DEPTH_COMPONENT24', 'depth texture allocation'],
  ['gl.DEPTH_ATTACHMENT', 'depth-only framebuffer attachment'],
  ['gl.checkFramebufferStatus(gl.FRAMEBUFFER)', 'framebuffer completeness validation'],
  ['function renderShadowMap(gl,time)', 'light-space depth render pass'],
  ['gl.drawBuffers([gl.NONE])', 'depth-only draw buffer configuration'],
  ['gl.uniformMatrix4fv(mvp,false,mul(lightPV,m))', 'per-object light-space transform'],
  ['uShadowMatrix', 'shadow coordinate shader uniform'],
  ['uShadowMap', 'depth texture sampling uniform'],
  ['for(int x=-1;x<=1;x++)', '3x3 PCF horizontal kernel'],
  ['for(int y=-1;y<=1;y++)', '3x3 PCF vertical kernel'],
  ['visibility/=9.0', 'normalized PCF visibility'],
  ['renderShadowMap(gl,time)', 'shadow pass invoked during WebGL2 frame'],
  ['if(o.skeletal)return', 'skeletal objects excluded until skin-aware depth pass']
];
for (const [needle, label] of required) assert.ok(source.includes(needle), 'Missing ' + label);
const start = source.indexOf('function renderShadowMap(');
const end = source.indexOf('function makeShadowProgram(', start);
const depthPass = source.slice(start, end);
assert.ok(depthPass.includes('gl.bindFramebuffer(gl.FRAMEBUFFER,sm.framebuffer)'), 'Depth pass must bind its shadow framebuffer.');
assert.ok(depthPass.includes('gl.bindFramebuffer(gl.FRAMEBUFFER,null)'), 'Depth pass must restore the default framebuffer.');
assert.ok(depthPass.includes('gl.colorMask(true,true,true,true)'), 'Depth pass must restore color writes.');
console.log('CANVAS 3D Stage 7D.1 WebGL2 depth-map and PCF guards passed.');
