const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const dockStart = html.indexOf('TROZAL MOTION · Independent Engine Phase');
const dockEnd = html.indexOf('</script>', dockStart);
assert.ok(dockStart >= 0 && dockEnd > dockStart, 'independent Canvas 3D dock installer exists');
const dock = html.slice(dockStart, dockEnd);

assert.match(dock, /getElementById\('trozalCanvas3DOverlay'\)/, 'installer requires Canvas 3D overlay');
assert.match(dock, /getElementById\('trozal3DMain'\)/, 'installer targets Canvas 3D main workspace');
assert.match(dock, /getElementById\('trozal3DViewport'\)/, 'installer anchors to center preview');
assert.match(dock, /viewport\.insertAdjacentElement\('afterend',host\)/, 'dock is inserted directly after center preview');
assert.match(dock, /host\.id='trozal3DStageDock'/, 'dock has a unique host ID');
assert.match(dock, /#trozal3DStageDock\{grid-column:2;grid-row:2/, 'desktop dock is below preview in center column');
assert.match(dock, /#trozal3DStageDock\{grid-column:1!important;grid-row:2!important/, 'mobile dock remains directly below preview');
assert.match(dock, /class="ted-panels"/, 'dock uses a flat list of independent panels');
assert.doesNotMatch(dock, /data-ted-group|ted-groups|ted-group-body/, 'Engine and TC3D are not wrapped in outer groups');
assert.match(dock, /document\.createElement\('details'\)/, 'each runtime panel receives its own disclosure control');
assert.match(dock, /item\.appendChild\(panel\);list\.appendChild\(item\)/, 'each original panel is placed in its own disclosure');
assert.doesNotMatch(dock, /details\.ted-stage\[open\]|other\.open=false/, 'opening one panel does not close another panel');
assert.match(dock, /observe\(left,\{childList:true,subtree:true\}\)/, 'late panels in left sidebar are collected');
assert.match(dock, /observe\(right,\{childList:true,subtree:true\}\)/, 'late panels in right sidebar are collected');
assert.match(dock, /observe\(host,\{childList:true,subtree:true\}\)/, 'late panels appended to the dock are collected');
assert.ok(dock.includes(String.raw`phase\s*16`), 'Engine Phase headings are recognized');
assert.match(dock, /tc3d|stage\.\?2/i, 'TC3D Stage headings are recognized');
assert.match(dock, /panel\.dataset\.tedWrapped='1'/, 'panels are moved once without duplicate wrappers');
assert.match(dock, /boot\(\);/, 'dock exists before deferred feature modules run');
assert.match(dock, /new MutationObserver/, 'installer observes dynamically mounted panels');
for (const slot of ['engine-16-25', 'engine-16-26', 'tc3d-stage-31', 'tc3d-stage-32']) {
  assert.ok(dock.includes('data-ted-placeholder="' + slot + '"'), slot + ' has an independent placeholder panel');
}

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
  'canvas-3d-engine-phase16-24-full-body-constraints.js',
  'canvas-3d-engine-phase16-25-multi-character-choreography.js',
  'canvas-3d-engine-phase16-26-quality-bake.js',
  'tc3d-stage21-renderer-interchange.js',
  'tc3d-stage22-universal-import.js',
  'tc3d-stage23-animation-validation-recovery.js',
  'tc3d-stage24-cinematic-scene-interchange.js',
  'tc3d-stage25-universal-animation-package.js',
  'tc3d-stage26-cinematic-sequence-interchange.js',
  'tc3d-stage27-complex-motion-graph.js',
  'tc3d-stage28-motion-graph-runtime.js',
  'tc3d-stage29-animation-portability.js',
  'tc3d-stage30-multi-character-choreography.js',
  'tc3d-stage31-multi-character-runtime-interchange.js',
  'tc3d-stage32-universal-interchange.js'
];
for (const asset of expected) {
  assert.ok(html.includes(asset), 'index loads ' + asset);
  const source = fs.readFileSync(asset, 'utf8');
  assert.match(source, /mountPanel|trozal3DStageDock/, asset + ' provides a Canvas 3D panel mount');
}
assert.match(dock, /mountRegisteredPanels\(\)/, 'lazy Canvas 3D startup remounts feature panels after the dock appears');
for (const globalName of ['TROZAL_ENGINE_PHASE16_25', 'TROZAL_ENGINE_PHASE16_26', 'TROZAL_TC3D_STAGE31', 'TROZAL_TC3D_STAGE32']) {
  assert.ok(dock.includes('window.' + globalName), globalName + ' is mounted through the explicit feature registry');
}
assert.match(dock, /host\\.dataset\\.featureMountStatus=JSON\\.stringify\\(mountStatus\\)/, 'dock records actual feature mount results');
console.log('Independent Engine/TC3D panels below Canvas 3D preview: PASS');
