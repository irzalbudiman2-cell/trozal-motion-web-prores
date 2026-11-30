'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.TROZAL_CANVAS3D_PROCEDURAL_ASSETS&&!!window.TROZAL_CANVAS_3D,{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozal3DProceduralGenerate',{timeout:15000});
  const categories=await page.locator('#trozal3DProceduralKind option').count();
  assert.equal(categories,7,'Universal asset builder must expose all seven asset families.');
  const initial=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject().objects.map(o=>o.id));
  await page.locator('#trozal3DProceduralKind').selectOption('robot');
  await page.locator('#trozal3DProceduralScale').evaluate(el=>{el.value='1.25';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#trozal3DProceduralGenerate').click();
  await page.waitForFunction(()=>document.getElementById('trozal3DProceduralStatus').textContent.includes('editable parts'));
  const robot=await page.evaluate(()=>{
   const p=TROZAL_CANVAS_3D.getProject(),parts=p.objects.filter(o=>o.generatorTag==='procedural-asset-v1:robot');
   return {parts,total:p.objects.length,selected:p.selected,first:parts[0],names:parts.map(o=>o.name)};
  });
  assert.equal(robot.parts.length,10,'Robot assembly should contain ten editable parts.');
  assert.equal(robot.total,initial.length+10,'Generated parts must append to the current scene.');
  assert.equal(robot.selected,robot.first.id,'New asset should select its first part.');
  assert.ok(robot.first&&robot.first.name==='Core Chassis');
  assert.ok(robot.names.includes('Power Core'));
  const before=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject());
  await page.evaluate(data=>TROZAL_CANVAS_3D.applyProject(data),before);
  const restored=await page.evaluate(()=>{const p=TROZAL_CANVAS_3D.getProject();return p.objects.filter(o=>o.generatorTag==='procedural-asset-v1:robot').length;});
  assert.equal(restored,10,'All generated parts must survive Scene JSON v2 round-trip.');
  assert.deepEqual(errors,[],'Unexpected browser page errors: '+errors.join(' | '));
  console.log(JSON.stringify({result:'PASS',categories,robotParts:robot.parts.length,appendWithoutReplacing:'PASS',sceneJsonRoundTrip:'PASS',pageErrors:errors.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
