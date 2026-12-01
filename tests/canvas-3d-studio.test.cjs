'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert.ok(html.includes('./canvas-3d-studio.js'), 'CANVAS 3D script must be loaded by the main application.');
for (const id of [
  'trozalCanvas3DOpen','trozalCanvas3DOverlay','trozal3DCanvas','trozal3DObjectList',
  'trozal3DNewType','trozal3DAdd','trozal3DDuplicate','trozal3DDelete','trozal3DReset',
  'trozal3DX','trozal3DY','trozal3DZ','trozal3DRX','trozal3DRY','trozal3DRZ',
  'trozal3DSX','trozal3DSY','trozal3DSZ','trozal3DMetal','trozal3DRough','trozal3DMaterialPreset','trozal3DEmission',
  'trozal3DAnimation','trozal3DSpeed','trozal3DAmount','trozal3DPlay','trozal3DPause',
  'trozal3DStop','trozal3DTime','trozal3DLoop','trozal3DDuration','trozal3DFps',
  'trozal3DSave','trozal3DExportJson','trozal3DExportPng','trozal3DParent','trozal3DAddKeyframe','trozal3DKeyframeInfo','trozal3DLightingControls','trozal3DRenderer','trozal3DCanvas2D','trozal3DCanvasGL1','trozal3DCanvasGPU','trozal3DImport','trozal3DImportFile',
  'trozal3DCameraTools','trozal3DCameraProjection','trozal3DCameraFocus','trozal3DCameraFront','trozal3DCameraSide','trozal3DCameraTop','trozal3DOrthoScale',
  'trozal3DTransformSnap','trozal3DSnapEnabled','trozal3DSnapMove','trozal3DSnapRotate','trozal3DSnapScale','trozal3DEnvironment',
  'trozal3DUndo','trozal3DRedo','trozal3DHistoryCount','trozal3DHdriFile','trozal3DHdriIntensity','trozal3DHdriRemove','trozal3DHdriInfo','trozal3DObjectInterpolation','trozal3DPathInterpolation','trozal3DPathClosed','trozal3DAddPathPoint','trozal3DClearPath'
]) assert.ok(source.includes('id=\''+id+'\'') || source.includes('id="'+id+'"') || source.includes(".id='"+id+"'"), 'Missing CANVAS 3D control: '+id);
for (const token of [
  "getContext('webgl2'", 'uniform mat3 uNormalMatrix', 'normalize(uNormalMatrix*aNormal)', 'function normalMatrix(m)', 'uniformMatrix3fv(l.normalMatrix,false,normalMatrix(m))', 'drawArrays(gl.TRIANGLES', 'drawArrays(gl.LINES',
  'function geometry(type,custom)', "type==='cube'", "type==='sphere'", "type==='torus'",
  "type==='cylinder'", "type==='cone'", "type==='plane'", 'function localModel(o,t)', 'function model(o,t,seen=new Set())',
  "o.animation==='spin'", "o.animation==='orbit'", "o.animation==='bounce'",
  "o.animation==='pulse'", 'function camera(w,h)', 'function orthographic(scale,aspect,n,far)', 'function lookAt(eye,target)',
  'uMetallic','uRoughness','uEmission','emission:1.35','function renderLights()','uLightPos[3]','uLightColor[3]','uLightPower[3]','function renderLights()','data-light-field','function exportPng()', 'function save()', 'function keyedValues(o,t)', 'function model(o,t,seen=new Set())',
  'pointerdown','pointermove','addEventListener(\'wheel\'', 'function snapValue(value,step)', 'function historyUndo()', 'function historyRedo()', 'function historyRecord(label,key)', 'historySnapshot()', 'historyRestore(snapshot)', 'Ctrl+Z', 'Ctrl+Y', 'transformSnap:{...state.transformSnap}', 'state.transformSnap.enabled?snapValue(value,state.transformSnap.move)', 'state.transformSnap.enabled?snapValue(value,state.transformSnap.rotate)', 'state.transformSnap.enabled?snapValue(value,state.transformSnap.scale)'
]) assert.ok(source.includes(token), 'Missing 3D renderer feature: '+token);
assert.ok(source.includes("Object.defineProperty(window,'TROZAL_CANVAS_3D'"), 'CANVAS 3D must expose its public scene API.');
assert.ok(source.includes('Math.round(v*255*shade)'), 'Canvas 2D CPU must convert normalized RGB channels to 0–255 before CSS rgb() output.');
assert.ok(source.includes("normalAttr:gl.getAttribLocation(p,'aNormal')") && source.includes("normalMatrix:gl.getUniformLocation(p,'uNormalMatrix')") && source.includes('attr(g.n,l.normalAttr)'), 'WebGL2 normal vertex attribute and normal-matrix uniform must use distinct locations.');
assert.ok(source.includes('function sanitizeMeshData(raw)') && source.includes("type==='mesh'") && (source.includes("if(raw.type==='mesh')item.meshData=sanitizeMeshData(raw.meshData)") || source.includes('meshData:sanitizeMeshData(raw.meshData)')), 'Imported custom mesh geometry must be validated and preserved in Scene JSON.');
assert.ok(source.includes('mesh(gl,o.meshData?') && source.includes('mesh1(gl,o.meshData?') && source.includes('gpuMesh(o.meshData?') && source.includes('geometry(o.type,o.meshData)'), 'Imported custom mesh data must reach all renderer backends.');
assert.ok(source.includes('in vec2 aUv') && source.includes('out vec2 vUv') && source.includes('uniform sampler2D uTexture') && source.includes('texture(uTexture,vUv)'), 'WebGL2 must map image textures through mesh UV coordinates.');
assert.ok(source.includes('attribute vec2 aUv') && source.includes('texture2D(uTexture,vUv)'), 'WebGL1 compatibility renderer must support image textures.');
assert.ok(source.includes('id="trozal3DTextureFile"') && source.includes('id="trozal3DTextureRemove"') && source.includes('2*1024*1024'), 'Object inspector must expose safe image texture upload and removal.');
assert.ok(source.includes('imageTexture(gl,o.textureDataUrl)') && source.includes('textureDataUrl.length<=2800000'), 'Image textures must upload to GPU and persist safely in Scene JSON.');
assert.ok(source.includes('uniform sampler2D uEnvironmentMap') && source.includes('texture(uEnvironmentMap,envUv)') && source.includes('texture2D(uEnvironmentMap,envUv)'), 'WebGL1/WebGL2 must sample an equirectangular HDRI for image-based reflections.');
assert.ok(source.includes('id="trozal3DHdriFile"') && source.includes('hdriDataUrl') && source.includes('hdriIntensity'), 'HDRI upload, intensity and Scene JSON persistence must be wired.');
assert.ok(source.includes('ENVIRONMENTS={studio:') && source.includes('daylight:') && source.includes('warm:') && source.includes('neon:') && source.includes('dark:'), 'Canvas 3D must provide five preview environment presets.');
assert.ok(source.includes('environment:state.environment') && source.includes("data.environment)?data.environment:'studio'"), 'Preview environment must persist through Scene JSON export and import.');
assert.ok(source.includes('base*(.28+.16*uLight)*uAmbientEnabled') && source.includes('base*(0.28+0.16*uLight)*uAmbientEnabled') && source.includes('u.color.rgb*(0.28+0.16*max(u.viewPos.w,0.0))*step(0.0,u.viewPos.w)'), 'WebGL2, WebGL1 and WebGPU must use the shared toggleable ambient baseline with optional texture color.');
assert.ok(source.includes('let diffuse=.28;') && source.includes('diffuse+state.light*.16'), 'Canvas2D software 3D fallback must use the brighter ambient baseline.');
assert.match(source, /WebGL2 tidak tersedia/);
assert.doesNotMatch(source, /three\.min\.js|cdnjs\.cloudflare\.com\/ajax\/libs\/three/i,
  'CANVAS 3D must not depend on an external Three.js CDN.');
assert.ok(source.includes('function easingProgress(u,mode)'), 'Keyframe easing evaluator must be present.');
assert.ok(source.includes('function motionPathPosition(o,t)') && source.includes("path.interpolation==='catmull-rom'"), '3D motion path must support linear and Catmull-Rom interpolation.');
assert.ok(source.includes("o.animation==='orbit3d'") && source.includes('Math.sin(phase*2)') && source.includes('Math.cos(phase)'), '3-axis orbit must animate X, Y and Z.');
assert.ok(source.includes("o.interpolation||'linear'") && source.includes('trozal3DObjectInterpolation'), 'Each object must retain its own default interpolation.');
assert.ok(source.includes('item.motionPath=') && source.includes('easing:[\'linear\''), 'Motion paths and per-keyframe easing must survive Scene JSON validation.');
assert.ok(source.includes('evaluateObjectTransform(id,time)'), 'Browser regression tests must be able to evaluate the object transform deterministically.');
assert.ok(source.includes("case 'ease-in'" ) && source.includes("case 'ease-out'") && source.includes("case 'ease-in-out'") && source.includes("case 'smoothstep'") && source.includes("case 'hold'"), 'All supported interpolation modes must be implemented.');
assert.ok(source.includes('trozal3DKeyframeEasing') && source.includes("o.interpolation||'ease-in-out'") && source.includes('key={time:at,values,easing:'), 'Keyframe easing must be selectable and use the per-object default.');
assert.ok(source.includes("b.easing||a.easing||o.interpolation||'linear'"), 'Each keyframe segment must apply stored easing, then object interpolation, then legacy linear fallback.');
assert.ok(source.includes('function setRenderer(choice)') && source.includes("const order=['webgpu','webgl2','webgl1','canvas2d']"), 'OLLAMA must expose selectable WebGPU, WebGL2, WebGL1 and Canvas2D CPU backends.');
assert.ok(source.includes('function drawCanvas2D(time,force)') && source.includes('function drawWebGL1(time,force)') && source.includes('function drawGPU(time,force)'), 'Every advertised 3D backend must have a real draw implementation.');
assert.ok(html.includes('./browser-render-engine-groups.js'), 'OLLAMA must load the 3D and 2D render engine groups panel.');
console.log('PASS: OLLAMA Canvas 3D renderer choices, 2D/3D engine groups, snap and history controls.');
console.log('PASS: CANVAS 3D WebGL2 scene, geometry, transform, materials, three-point lighting, per-object motion, camera, timeline and exports are wired.');

assert.ok(html.includes('./canvas-3d-ai-theme-studio.js'), 'AI Theme Studio script must load.');
assert.ok(source.includes('applyProject(data)'), 'Canvas 3D exposes validated scene application.');
const aiStudio = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-ai-theme-studio.js'), 'utf8');
for (const token of ['TROZAL_AI_THEMES','TROZAL_THEME_RULES','TROZAL_THEME_RULES_EXTRA','trozalGetThemeDomainProfile','Detail Tambahan','Generate 3 Concepts','/api/chat','/api/generate','applyProject']) assert.ok(aiStudio.includes(token), 'Missing AI Theme Studio feature: '+token);
console.log('PASS: CANVAS 3D AI Theme Studio catalogue, theme intelligence, Ollama concepts and scene apply.');
