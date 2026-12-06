const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const definition = html.match(/const targetModule=\/(.*?)\/i;/);

test('Canvas 3D mount registry includes Engine 16.25–16.26 and TC3D Stage 31–32', () => {
  assert.ok(definition, 'module mount registry regex must exist in index.html');
  const registry = new RegExp(definition[1], 'i');
  const modules = [
    {
      globalName: 'TROZAL_ENGINE_PHASE16_25',
      placeholder: 'engine-16-25',
      script: 'canvas-3d-engine-phase16-25-multi-character-choreography.js'
    },
    {
      globalName: 'TROZAL_ENGINE_PHASE16_26',
      placeholder: 'engine-16-26',
      script: 'canvas-3d-engine-phase16-26-quality-bake.js'
    },
    {
      globalName: 'TROZAL_TC3D_STAGE31',
      placeholder: 'tc3d-stage-31',
      script: 'tc3d-stage31-multi-character-runtime-interchange.js'
    },
    {
      globalName: 'TROZAL_TC3D_STAGE32',
      placeholder: 'tc3d-stage-32',
      script: 'tc3d-stage32-universal-interchange.js'
    }
  ];

  for (const module of modules) {
    assert.match(module.globalName, registry, module.globalName + ' must be selected by the mount registry');
    assert.ok(html.includes('data-ted-placeholder="' + module.placeholder + '"'),
      module.placeholder + ' panel placeholder must exist');
    assert.ok(html.includes(module.script), module.script + ' must be loaded by index.html');
  }

  const hostInsert = html.indexOf("viewport.insertAdjacentElement('afterend',host)");
  const mountCall = html.indexOf('mountRegisteredPanels();', hostInsert);
  assert.ok(hostInsert >= 0 && mountCall > hostInsert,
    'registered feature modules must be mounted after the Canvas 3D dock is inserted');
});
