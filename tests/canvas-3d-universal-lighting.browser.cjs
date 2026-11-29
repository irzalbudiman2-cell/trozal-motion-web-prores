'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozal3DAmbientEnabled',{timeout:10000});
  await page.waitForSelector('#trozal3DHdriEnabled');
  await page.locator('#trozal3DAmbientEnabled').uncheck();
  await page.locator('#trozal3DHdriEnabled').uncheck();
  let lighting=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject().lighting);
  assert.equal(lighting.ambientEnabled,false);
  assert.equal(lighting.hdriEnabled,false);
  await page.evaluate(()=>{const p=window.TROZAL_CANVAS_3D.getProject();window.TROZAL_CANVAS_3D.applyProject(p);});
  lighting=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject().lighting);
  assert.equal(lighting.ambientEnabled,false,'Ambient toggle must persist through Scene JSON');
  assert.equal(lighting.hdriEnabled,false,'HDRI toggle must persist through Scene JSON');
  assert.equal(await page.locator('#trozal3DAmbientEnabled').isChecked(),false);
  assert.equal(await page.locator('#trozal3DHdriEnabled').isChecked(),false);
  assert.deepEqual(errors,[],'Unexpected errors during universal lighting interaction');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
