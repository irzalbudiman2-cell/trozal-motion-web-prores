const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('Canvas 3D installer explicitly mounts Engine 16.25–16.26 and TC3D Stage 31–32', () => {
  const modules = [
    ['TROZAL_ENGINE_PHASE16_25', 'trozalEnginePhase1625Panel', 'engine-16-25', 'canvas-3d-engine-phase16-25-multi-character-choreography.js'],
    ['TROZAL_ENGINE_PHASE16_26', 'trozalEnginePhase1626Panel', 'engine-16-26', 'canvas-3d-engine-phase16-26-quality-bake.js'],
    ['TROZAL_TC3D_STAGE31', 'tc3dStage31RuntimePanel', 'tc3d-stage-31', 'tc3d-stage31-multi-character-runtime-interchange.js'],
    ['TROZAL_TC3D_STAGE32', 'tc3dStage32InterchangePanel', 'tc3d-stage-32', 'tc3d-stage32-universal-interchange.js']
  ];

  for (const [globalName, panelId, placeholder, script] of modules) {
    assert.ok(html.includes('window.' + globalName), globalName + ' must be mounted explicitly');
    assert.ok(html.includes("panelId:'" + panelId + "'"), panelId + ' must be verified after mounting');
    assert.ok(html.includes('data-ted-placeholder="' + placeholder + '"'), placeholder + ' placeholder must exist');
    assert.ok(html.includes(script), script + ' must be loaded by index.html');
  }

  const hostInsert = html.indexOf("viewport.insertAdjacentElement('afterend',host)");
  const mountFunction = html.indexOf('function mountRegisteredPanels()', hostInsert);
  const mountCall = html.indexOf('mountRegisteredPanels();', mountFunction);
  assert.ok(hostInsert >= 0 && mountFunction > hostInsert && mountCall > mountFunction,
    'explicit module mount must run after Canvas 3D dock insertion');
  assert.ok(html.includes('host.dataset.featureMountStatus=JSON.stringify(mountStatus)'),
    'installer must expose actual per-module mount results for diagnostics');
});
