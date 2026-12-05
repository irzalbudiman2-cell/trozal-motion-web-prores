'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.TROZAL_CANVAS3D_DRAGON_ANATOMY_STAGE7U&&!!window.TROZAL_CANVAS_3D,{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozalCanvas3DOverlay[style*="display: block"]',{timeout:15000});
  await page.locator('#trozal3DClose').click();
  await page.waitForFunction(()=>{const overlay=document.getElementById('trozalCanvas3DOverlay');return !overlay||getComputedStyle(overlay).display==='none';},{timeout:10000});
  await page.waitForSelector('#trozal3DDragonAnatomy7UPanel',{timeout:15000});
  await page.locator('#trozal3DDragon7UQuality').selectOption('medium');
  await page.locator('#trozal3DDragon7USeed').fill('browser-smoke-dragon');
  await page.locator('#trozal3DDragon7UGenerate').click();
  await page.waitForFunction(()=>document.getElementById('trozal3DDragon7UStatus').textContent.includes('Berhasil'),{timeout:15000});
  const generated=await page.evaluate(()=>{
   const p=TROZAL_CANVAS_3D.getProject();
   const objects=p.objects.filter(o=>o.generatorTag==='dragon-anatomy-stage7u-v1');
   return {count:objects.length,selected:p.selected,first:objects[0],semantics:objects.map(o=>o.semanticPartId)};
  });
  assert.ok(generated.count>=65&&generated.count<=80);
  assert.equal(generated.selected,generated.first.id);
  assert.ok(generated.semantics.includes('head.jaw'));
  assert.ok(generated.semantics.includes('wing.membrane.left'));
  assert.ok(generated.semantics.includes('limb.hindleg.right.claw.1'));
  assert.ok(generated.semantics.includes('tail.segment.5'));
  const snapshot=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject());
  await page.evaluate(data=>TROZAL_CANVAS_3D.applyProject(data),snapshot);
  const restored=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject().objects.filter(o=>o.generatorTag==='dragon-anatomy-stage7u-v1').length);
  assert.equal(restored,generated.count,'Scene JSON v2 round-trip must preserve every anatomy mesh.');
  assert.deepEqual(errors,[],'Unexpected browser page errors: '+errors.join(' | '));
  console.log(JSON.stringify({result:'PASS',editableMeshes:generated.count,jaw:'PASS',wings:'PASS',claws:'PASS',segmentedTail:'PASS',sceneJsonRoundTrip:'PASS',pageErrors:errors.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
