'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync('canvas-3d-studio.js','utf8');
const checks=[
 ['ambient toggle state','ambientEnabled:true'],
 ['HDRI toggle state','hdriEnabled:true'],
 ['visible ambient control','id="trozal3DAmbientEnabled"'],
 ['visible HDRI control','id="trozal3DHdriEnabled"'],
 ['WebGL2 ambient uniform','uAmbientEnabled'],
 ['WebGL1 ambient uniform','uniform float uAmbientEnabled'],
 ['WebGPU ambient intensity gate','step(0.0,u.viewPos.w)'],
 ['WebGPU direct lighting independent from ambient','*col*power*att;}'],
 ['WebGPU HDRI enable gate','!state.hdriEnabled||!state.hdriDataUrl'],
 ['Scene JSON canonical lighting','lighting:{ambientEnabled:state.ambientEnabled,ambientIntensity:state.light,hdriEnabled:state.hdriEnabled,hdriIntensity:state.hdriIntensity}'],
 ['Scene JSON restores canonical lighting','state.ambientEnabled=lighting.ambientEnabled!==false'],
 ['ambient UI event wiring',"$('trozal3DAmbientEnabled').addEventListener('change'"],
 ['HDRI UI event wiring',"$('trozal3DHdriEnabled').addEventListener('change'"],
 ['HDRI WebGL enable gate','state.hdriEnabled&&envTex&&envTex.ready']
];
for(const [label,needle] of checks)assert.ok(source.includes(needle),'Missing universal lighting contract: '+label);
console.log('Universal Ambient/HDRI lighting contracts passed: '+checks.length+' checks.');
