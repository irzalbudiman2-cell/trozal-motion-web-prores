'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Engine25 = require('../canvas-3d-engine-phase16-25-multi-character-choreography.js');
const Engine26 = require('../canvas-3d-engine-phase16-26-quality-bake.js');
const Stage31 = require('../tc3d-stage31-multi-character-runtime-interchange.js');
const Stage32 = require('../tc3d-stage32-universal-interchange.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('Engine Phase 16.25 validates, compiles and dispatches deterministic multi-actor choreography', () => {
  const scene = {
    id: 'recovery-1625',
    name: 'Recovery choreography',
    fps: 30,
    duration: 6,
    characters: [
      { id: 'hero', rigRef: 'rig://hero', role: 'lead' },
      { id: 'partner', rigRef: 'rig://partner', role: 'support' }
    ],
    syncMarkers: [{ id: 'start', time: 0 }, { id: 'reaction', time: 2.5 }],
    formations: [
      { id: 'opening', time: 0, members: ['hero', 'partner'], positions: [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] }
    ],
    cues: [
      { id: 'hero-enter', characterId: 'hero', time: 0, action: 'enter' },
      { id: 'partner-react', characterId: 'partner', time: 2.5, action: 'react' },
      { id: 'hero-turn', characterId: 'hero', time: 3, action: 'turn' }
    ]
  };
  const validation = Engine25.validateScene(scene);
  assert.equal(validation.valid, true, JSON.stringify(validation.issues));
  const compiled = Engine25.compileChoreography(scene);
  assert.equal(compiled.manifest.actorCount, 2);
  assert.equal(compiled.manifest.eventCount, 4, 'one formation plus three actor cues');
  const dispatched = [];
  const runtime = Engine25.createRuntime(compiled, { adapters: { onEvent: event => dispatched.push(event.id) } });
  runtime.start();
  const state = runtime.advanceTo(3);
  assert.equal(state.deterministic, true);
  assert.equal(state.eventsDispatched, 4);
  assert.deepEqual(dispatched.sort(), ['hero-enter', 'opening', 'partner-react', 'hero-turn'].sort());
});

test('Engine Phase 16.26 analyzes, bakes and steps deterministic animation frames', () => {
  const source = {
    fps: 30,
    duration: 1,
    samples: [
      { time: 0, values: { root: [0, 0, 0] } },
      { time: 0.5, values: { root: [0, 1, 0] } },
      { time: 1, values: { root: [0, 2, 0] } }
    ]
  };
  const report = Engine26.analyze(source);
  assert.equal(report.valid, true);
  assert.ok(report.qualityScore >= 90, 'linear samples should receive a high quality score');
  const baked = Engine26.bake(source);
  assert.equal(baked.format, 'TROZAL-ENGINE-16.26-BAKE');
  assert.equal(baked.manifest.deterministic, true);
  assert.equal(baked.frames.length, 31);
  const playback = Engine26.createPlayback(baked);
  assert.equal(playback.current().frame.frame, 0);
  assert.equal(playback.step().frame, 1);
  assert.equal(playback.seek(30).frame, 30);
});

test('TC3D Stage 31 builds a valid renderer-targeted runtime package and frame plan', () => {
  const source = {
    id: 'recovery-stage31',
    name: 'Recovery runtime package',
    fps: 30,
    duration: 5,
    characters: [
      { id: 'hero', rigRef: 'rig://hero' },
      { id: 'partner', rigRef: 'rig://partner' }
    ],
    formations: [
      { id: 'opening', time: 0, members: ['hero', 'partner'], positions: [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] }
    ],
    syncMarkers: [{ id: 'start', time: 0 }, { id: 'impact', time: 2 }],
    cues: [
      { id: 'hero-enter', characterId: 'hero', time: 0, action: 'enter' },
      { id: 'partner-react', characterId: 'partner', time: 2, action: 'react' }
    ]
  };
  const pkg = Stage31.createPackage(source, { backend: 'webgl2' });
  const report = Stage31.validatePackage(pkg, { backend: 'webgl2' });
  assert.equal(report.valid, true, JSON.stringify(report.issues));
  assert.equal(report.stats.actors, 2);
  assert.equal(report.stats.events, 2);
  const plan = Stage31.buildFramePlan(pkg, { backend: 'webgl2' });
  assert.equal(plan.deterministic, true);
  assert.equal(plan.frameCount, 151);
  assert.ok(plan.frames.some(frame => frame.frame === 60 && frame.events.length === 1));
  assert.equal(Stage31.importPackage(Stage31.exportPackage(pkg)).version, '31.0.0');
});

test('TC3D Stage 32 validates, exports and creates a complete render handoff', () => {
  const source = {
    id: 'recovery-stage32',
    name: 'Universal recovery scene',
    duration: 5,
    fps: 30,
    objects: [{ id: 'hero' }],
    materials: [{ id: 'hero-material' }],
    lights: [{ id: 'key-light' }],
    cameras: [{ id: 'main-camera' }],
    rigs: [{ id: 'hero-rig' }],
    animations: [{ id: 'hero-walk' }]
  };
  const pkg = Stage32.createPackage(source, { backend: 'webgl2' });
  const report = Stage32.validate(pkg, { backend: 'webgl2' });
  assert.equal(report.valid, true, JSON.stringify(report.issues));
  const handoff = Stage32.buildRenderHandoff(pkg, { backend: 'webgl2' });
  assert.equal(handoff.backend, 'webgl2');
  assert.equal(handoff.frameCount, 151);
  assert.equal(handoff.collections.objects, 1);
  assert.equal(Stage32.importPackage(Stage32.exportPackage(pkg)).version, '32.0.0');
});

test('recovery modules and their independent UI panels are loaded exactly once', () => {
  const modules = [
    ['canvas-3d-engine-phase16-25-multi-character-choreography.js', 'TROZAL_ENGINE_PHASE16_25'],
    ['canvas-3d-engine-phase16-26-quality-bake.js', 'TROZAL_ENGINE_PHASE16_26'],
    ['tc3d-stage31-multi-character-runtime-interchange.js', 'TROZAL_TC3D_STAGE31'],
    ['tc3d-stage32-universal-interchange.js', 'TROZAL_TC3D_STAGE32']
  ];
  for (const [filename, globalName] of modules) {
    assert.equal(html.split(filename).length - 1, 1, filename + ' must be included once');
    assert.ok(html.includes(globalName), globalName + ' must be registered by the dock');
    const api = require(path.join('..', filename));
    assert.equal(typeof api.mountPanel, 'function', filename + ' must expose a panel mount function');
  }
});
