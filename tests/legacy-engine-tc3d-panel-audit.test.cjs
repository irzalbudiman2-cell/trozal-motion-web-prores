const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const panels=[
'canvas-3d-engine-phase7.js','canvas-3d-engine-phase16-2-rig-editor.js',
'canvas-3d-engine-phase16-10-foot-contact-ik.js','canvas-3d-engine-phase16-11-gait-cycle.js',
'canvas-3d-engine-phase16-12-gait-stabilization.js','canvas-3d-engine-phase16-13-locomotion-retarget.js',
'canvas-3d-engine-phase16-14-full-body-dynamics.js','canvas-3d-engine-phase16-14-motion-blending.js',
'tc3d-stage8h-package-ui.js','tc3d-stage9-editor-ui.js','tc3d-stage10-asset-ui.js',
'tc3d-stage13-visual-hierarchy.js','tc3d-stage14-interchange.js',
'tc3d-stage18-gait-interchange.js','tc3d-stage19-motion-clip.js',
'tc3d-stage20-full-scene-interchange.js','tc3d-stage20-physics-simulation-interchange.js'
];
test('legacy Engine and TC3D feature panels are loaded and expose interactive UI',()=>{
 for(const asset of panels){assert.ok(html.includes(asset),'index loads '+asset);const source=fs.readFileSync(asset,'utf8');assert.match(source,/createElement|innerHTML|insertAdjacentHTML/,asset+' creates UI');assert.match(source,/addEventListener|onclick|onchange/,asset+' binds controls');}
});
test('Engine Phase 10 deformation runtime is loaded and testable',()=>{
 assert.ok(html.includes('canvas-3d-engine-phase10-deformation.js'),'Phase 10 runtime script is loaded');
 const D=require('../canvas-3d-engine-phase10-deformation.js');
 const result=D.evaluate({positions:[0,0,0],targets:[[2,0,0]],weights:[0.5]});
 assert.deepEqual(result.positions,[1,0,0]);assert.equal(result.stats.finite,true);
 assert.deepEqual(D.evaluateCorrectives([0,0,0],[{driver:'jaw',range:[0,1],deltas:[0,0,2]}],{jaw:.5}),[0,0,1]);
});

test('legacy Engine/TC3D panel roots are explicitly routed into the preview dock',()=>{
 const roots=[
  '#trozal3DTC3DPanel','#trozal3DFootContact','#trozal3DGaitPanel','#trozal3DGaitStabilization',
  '#trozal3DLocomotionRetarget16_13','#trozal3DFullBodyDynamics16_14','#trozal3DMotionBlend1614',
  '#trozal3DStage13Outliner','#trozal3DStage14Interchange','#trozal3DStage9Editor','#trozal3DStage10Assets',
  '#trozal3DTC3DGait18','#trozal3DTC3DMotion19','#trozal3DTC3DScene20','#trozal3DPhysicsInterchange20'
 ];
 for(const selector of roots)assert.ok(html.includes(selector),'dock discovers '+selector);
 assert.match(html,/\.trozal-advanced-rig-editor/,'Phase 16.2 editor is explicitly mounted');
 assert.match(html,/TROZAL_ENGINE_PHASE16_2/,'Phase 16.2 API is connected');
 assert.match(html,/classList\.add\('panel','workspace-panel'\)/,'custom Phase 16.2 panel joins the dock scanner');
 assert.match(html,/querySelectorAll\('\.panel,\.workspace-panel,'\+legacyRootSelector\)/,'dock scans legacy roots even without generic panel classes');
});
test('legacy script sources are not loaded more than once',()=>{
 const sources=[...html.matchAll(/<script\\b[^>]*\\bsrc=(["'])([^"']+)\\1[^>]*>\\s*<\\/script>/gi)].map(m=>m[2]);
 const duplicates=sources.filter((src,i)=>sources.indexOf(src)!==i);
 assert.deepEqual(duplicates,[],'duplicate script loads: '+duplicates.join(', '));
});
