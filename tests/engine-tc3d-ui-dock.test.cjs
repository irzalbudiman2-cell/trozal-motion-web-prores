const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const dockStart = html.indexOf('TROZAL Engine/TC3D dock');
const dockEnd = html.indexOf('</script>', dockStart);
assert.ok(dockStart >= 0 && dockEnd > dockStart, 'Canvas 3D dock installer exists');
const dock = html.slice(dockStart, dockEnd);

assert.match(dock, /getElementById\('trozalCanvas3DOverlay'\)/, 'installer requires Canvas 3D overlay');
assert.match(dock, /getElementById\('trozal3DMain'\)/, 'installer targets Canvas 3D main workspace');
assert.match(dock, /getElementById\('trozal3DViewport'\)/, 'installer anchors to Canvas 3D viewport');
assert.match(dock, /viewport\.insertAdjacentElement\('afterend',host\)/, 'dock is inserted immediately below Canvas 3D preview');
assert.doesNotMatch(dock, /querySelector\('\.stageinfo'\)|previewInfo/, 'dock is not attached to Professional preview');
assert.match(dock, /host\.id='trozal3DStageDock'/, 'dock has a unique host ID');
assert.match(dock, /#trozal3DStageDock\{grid-column:3;grid-row:3/, 'desktop dock occupies Canvas 3D center column below preview');
assert.match(dock, /#trozal3DStageDock\{grid-column:1!important;grid-row:5!important/, 'mobile dock stays in Canvas 3D vertical layout');
assert.match(dock, /data-ted-group="engine"/, 'Engine Phase accordion exists');
assert.match(dock, /data-ted-group="tc3d"/, 'TC3D accordion exists');
assert.match(dock, /observe\(left,\{childList:true,subtree:true\}\)/, 'late Engine/TC3D panels mounted in left sidebar are collected');
assert.match(dock, /observe\(right,\{childList:true,subtree:true\}\)/, 'late Engine/TC3D panels mounted in right sidebar are collected');
assert.match(dock, /phase\.?16\|phase16\|engine\.?phase\|tc3d/, 'Phase 16 and TC3D panel IDs/headings are recognized');
assert.match(dock, /panel\.dataset\.tedWrapped='1'/, 'panels are moved once without duplicate wrappers');
assert.match(dock, /details\.ted-stage\[open\]/, 'only one stage accordion remains expanded');
assert.match(dock, /DOMContentLoaded/, 'installer waits for deferred Canvas 3D studio to mount');
assert.match(dock, /new MutationObserver/, 'installer waits for Canvas 3D overlay and observes dynamically mounted panels');

const expected = [
  'canvas-3d-engine-phase16-15-animation-controller.js',
  'canvas-3d-engine-phase16-16-physics-completion.js',
  'canvas-3d-engine-phase16-17-advanced-character-motion.js',
  'canvas-3d-engine-phase16-18-ai-motion-reconstruction.js',
  'canvas-3d-engine-phase16-19-multi-character-interaction.js',
  'canvas-3d-engine-phase16-20-cinematic-animation.js',
  'canvas-3d-engine-phase16-21-complex-motion-graph.js',
  'canvas-3d-engine-phase16-22-live-runtime.js',
  'canvas-3d-engine-phase16-23-adaptive-motion.js',
  'tc3d-stage21-renderer-interchange.js',
  'tc3d-stage22-universal-import.js',
  'tc3d-stage23-animation-validation-recovery.js',
  'tc3d-stage24-cinematic-scene-interchange.js',
  'tc3d-stage25-universal-animation-package.js',
  'tc3d-stage26-cinematic-sequence-interchange.js',
  'tc3d-stage27-complex-motion-graph.js',
  'tc3d-stage28-motion-graph-runtime.js',
  'tc3d-stage29-animation-portability.js'
];
for (const asset of expected) assert.ok(html.includes(asset), 'index loads ' + asset);
console.log('Engine/TC3D Canvas 3D dock integration: PASS');
