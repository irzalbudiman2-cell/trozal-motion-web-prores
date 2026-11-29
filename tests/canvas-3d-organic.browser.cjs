'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.TROZAL_CANVAS3D_ORGANIC&&!!window.TROZAL_CANVAS_3D,{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozal3DOrganicGenerate');
  await page.waitForFunction(()=>window.TROZAL_CANVAS_3D.status.webgl===true,{timeout:15000});
  await page.locator('#trozal3DOrganicPreset').selectOption('dragon');
  await page.locator('#trozal3DOrganicQuality').selectOption('medium');
  await page.locator('#trozal3DOrganicGenerate').click();
  await page.waitForFunction(()=>document.getElementById('trozal3DOrganicStatus').textContent.includes('separate parts'));
  const dragon=await page.evaluate(()=>{const p=TROZAL_CANVAS_3D.getProject();const parts=p.objects.filter(o=>o.generatorTag==='organic-creature-v1:dragon');return {parts:parts.length,total:p.objects.length,first:parts[0],status:document.getElementById('trozal3DOrganicStatus').textContent};});
  assert.ok(dragon.parts>=20,'Golden Dragon must be generated as separate anatomy meshes.');
  assert.ok(dragon.first.meshData.positions.length>0,'Generated anatomy must use editable static triangle meshes.');
  assert.ok(dragon.status.includes('vertices'));
  await page.locator('#trozal3DOrganicPreset').selectOption('fire-goat');
  await page.locator('#trozal3DOrganicQuality').selectOption('high');
  await page.locator('#trozal3DOrganicGenerate').click();
  await page.waitForFunction(()=>document.getElementById('trozal3DOrganicStatus').textContent.includes('separate parts'));
  const goat=await page.evaluate(()=>{const p=TROZAL_CANVAS_3D.getProject();return {goat:p.objects.filter(o=>o.generatorTag==='organic-creature-v1:fire-goat'),dragon:p.objects.filter(o=>o.generatorTag==='organic-creature-v1:dragon'),total:p.objects.length};});
  assert.ok(goat.goat.length>=20,'Fire Goat 2027 must generate its own separate anatomy.');
  assert.equal(goat.dragon.length,0,'Generating another preset must replace the previous generated creature, not stack duplicates.');
  const before=goat.goat[0].meshData.positions.length;
  const project=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject());
  await page.evaluate(data=>TROZAL_CANVAS_3D.applyProject(data),project);
  const restored=await page.evaluate(()=>{const p=TROZAL_CANVAS_3D.getProject();const parts=p.objects.filter(o=>o.generatorTag==='organic-creature-v1:fire-goat');return {count:parts.length,tag:parts[0]?.generatorTag,positions:parts[0]?.meshData?.positions?.length};});
  assert.equal(restored.count,goat.goat.length,'All separate parts must survive Scene JSON round-trip.');
  assert.equal(restored.tag,'organic-creature-v1:fire-goat');
  assert.equal(restored.positions,before,'Procedural mesh vertices must survive Scene JSON round-trip.');
  assert.deepEqual(errors,[],'Unexpected browser page errors.');
  console.log(JSON.stringify({result:'PASS',dragonParts:dragon.parts,fireGoatParts:goat.goat.length,replacePreviousCreature:'PASS',sceneJsonRoundTrip:'PASS',uncaughtErrors:errors.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
