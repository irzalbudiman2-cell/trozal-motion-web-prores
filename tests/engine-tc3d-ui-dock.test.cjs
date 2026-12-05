const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const dockStart = html.indexOf('TROZAL Engine/TC3D control dock');
const dockEnd = html.indexOf('</script>', dockStart);
assert.ok(dockStart >= 0 && dockEnd > dockStart, 'inline control-dock installer exists');
const dock = html.slice(dockStart, dockEnd);

assert.match(dock, /document\.querySelector\('\.stageinfo'\)/, 'preview status row is the insertion anchor');
assert.match(dock, /previewInfo\.insertAdjacentElement\('afterend',host\)/, 'dock is inserted immediately below the preview');
assert.match(dock, /host\.id='trozal3DStageDock'/, 'dock uses a unique ID and avoids Canvas 3D overlay collisions');
assert.match(dock, /if\(!previewInfo\|\|document\.getElementById\('trozal3DStageDock'\)\)return;/, 'dock installer only guards against a duplicate dock, not the Canvas 3D overlay');
assert.match(dock, /#trozal3DStageDock\.trozal-engine-tc3d-dock/, 'dock layout CSS targets the actual unique dock host');
assert.doesNotMatch(dock, /#trozal3DLeft|document\.getElementById\('trozal3DLeft'\)/, 'dock installer and styles do not collide with Canvas 3D overlay IDs');
assert.doesNotMatch(dock, /host\.id='trozal3DLeft'/, 'dock must not duplicate Canvas 3D overlay sidebar IDs');
assert.match(dock, /data-ted-group="engine"/, 'Engine Phase group exists');
assert.match(dock, /data-ted-group="tc3d"/, 'TC3D group exists');
assert.match(dock, /new MutationObserver/, 'late-mounted stage panels are collected');
assert.ok(dock.includes('panel.parentElement!==host') && dock.includes("!panel.classList.contains('panel')"), 'observer ignores nested accordion wrappers');
assert.match(dock, /details\.ted-stage\[open\]/, 'opening one stage collapses the other stage panels');
assert.match(dock, /@media\(max-width:760px\)/, 'dock has a responsive mobile layout');
assert.match(dock, /install\(\);\s*\}\)\(\);/, 'dock installs synchronously before deferred stage scripts');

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
console.log('Engine/TC3D below-preview dock integration: PASS');
