'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
    await page.locator('#trozalCanvas3DOpen').click();
    await page.waitForSelector('#trozal3DShadowMapControls',{timeout:10000});
    for(const id of ['trozal3DShadowMapEnabled','trozal3DShadowMapResolution','trozal3DShadowMapBias','trozal3DShadowMapSoftness']){
      assert.equal(await page.locator('#'+id).count(),1,'Expected visible shadow control #'+id);
    }
    await page.locator('#trozal3DShadowMapResolution').selectOption('512');
    await page.locator('#trozal3DShadowMapBias').evaluate(el=>{el.value='0.004';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#trozal3DShadowMapSoftness').evaluate(el=>{el.value='1.7';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#trozal3DShadowMapEnabled').uncheck();
    let settings=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject().shadowMap);
    assert.deepEqual(settings,{enabled:false,resolution:512,bias:0.004,softness:1.7},'UI controls must update renderer settings and Scene JSON');
    await page.evaluate(()=>{const p=window.TROZAL_CANVAS_3D.getProject();window.TROZAL_CANVAS_3D.applyProject(p);});
    settings=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject().shadowMap);
    assert.deepEqual(settings,{enabled:false,resolution:512,bias:0.004,softness:1.7},'Shadow-map settings must survive Scene JSON round-trip');
    assert.equal(await page.locator('#trozal3DShadowMapEnabled').isChecked(),false,'Imported disabled state must be reflected in UI');
    assert.equal(await page.locator('#trozal3DShadowMapResolution').evaluate(el=>el.value),'512','Imported resolution must be reflected in UI');
    assert.deepEqual(errors,[],'Unexpected page errors while exercising shadow-map controls');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
