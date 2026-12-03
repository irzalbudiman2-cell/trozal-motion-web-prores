'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const viewports=[[844,390],[915,412],[390,844],[768,1024],[1024,600],[1920,1080],[2560,1440]];
const ratios=['1:1','4:3','3:2','16:9','21:9','9:16','4:5','3:4','2:3','custom'];
const expected={'1:1':1,'4:3':4/3,'3:2':1.5,'16:9':16/9,'21:9':21/9,'9:16':9/16,'4:5':.8,'3:4':.75,'2:3':2/3,'custom':16/9};
const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
function intersects(a,b){return a&&b&&a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#trozalGlobalPreviewRatio',{timeout:15000});
  const globalSelector=page.locator('#trozalGlobalPreviewRatio');
  let stageChecks=0;
  for(const [width,height] of viewports){
   await page.setViewportSize({width,height});
   for(const ratio of ratios){
    await globalSelector.selectOption(ratio);
    if(ratio==='custom'){
      await page.locator('#trozalGlobalRatioWidth').fill('1920');
      await page.locator('#trozalGlobalRatioHeight').fill('1080');
    }
    await page.waitForTimeout(80);
    const box=await page.locator('#stage').boundingBox();
    assert.ok(box&&box.width>0&&box.height>0,'Main preview must be visible at '+width+'x'+height+' '+ratio);
    const stageState=await page.evaluate(()=>{const e=document.querySelector('#stage'),c=e&&getComputedStyle(e);return{inlineWidth:e?.style.width,inlineHeight:e?.style.height,computedWidth:c?.width,computedHeight:c?.height,aspect:c?.aspectRatio,selected:document.querySelector('#trozalGlobalPreviewRatio')?.value,contract:!!window.TROZAL_GLOBAL_RATIO_CONTRACT,status:document.querySelector('#trozalGlobalRatioStatus')?.textContent};});
    if(width===844&&height===390&&ratio==='1:1')console.log('OLLAMA_STAGE_RATIO_DIAGNOSTIC',JSON.stringify({box,stageState}));
    if(width===390&&height===844&&ratio==='1:1'){const mobile=await page.evaluate(()=>{const rect=s=>{const e=document.querySelector(s),r=e?.getBoundingClientRect();return r?{x:r.x,right:r.right,width:r.width,top:r.top,bottom:r.bottom}:null;};return{viewport:{width:innerWidth,height:innerHeight},doc:{width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth},main:rect('.app .main'),stagewrap:rect('.stagewrap'),stage:rect('#stage'),dock:rect('#trozalGlobalRatioDock')};});console.log('OLLAMA_MOBILE_STAGE_DIAGNOSTIC',JSON.stringify(mobile));}
    if(width===915&&height===412&&ratio==='21:9'){const fit=await page.evaluate(()=>window.TROZAL_GLOBAL_RATIO_CONTRACT.fit(608,279,21/9,608));console.log('OLLAMA_WIDE_RATIO_DIAGNOSTIC',JSON.stringify({box,stageState,fit}));}
    assert.ok(box.x>=-1&&box.x+box.width<=width+2,'Main preview must fit editor width at '+width+'x'+height+' '+ratio+' '+JSON.stringify(box));
    assert.ok(Math.abs(box.width/box.height-expected[ratio])<Math.max(.025,expected[ratio]*.025),
      'Main preview ratio must be preserved at '+width+'x'+height+' '+ratio+' '+JSON.stringify(box));
    stageChecks++;
   }
  }
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozal3DViewport',{timeout:10000});
  let canvasChecks=0;
  for(const [width,height] of viewports){
   await page.setViewportSize({width,height});
   for(const ratio of ratios){
    await globalSelector.selectOption(ratio);
    if(ratio==='custom'){
      await page.locator('#trozalGlobalRatioWidth').fill('1920');
      await page.locator('#trozalGlobalRatioHeight').fill('1080');
    }
    await page.waitForTimeout(80);
    const layout=await page.evaluate(()=>{
      const rect=id=>{const e=document.getElementById(id),r=e?.getBoundingClientRect();return r?{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null;};
      return{viewport:rect('trozal3DViewport'),header:rect('trozal3DHeader'),timeline:rect('trozal3DTimeline'),left:rect('trozal3DLeft'),right:rect('trozal3DRight')};
    });
    if(width===390&&height===844&&ratio==='1:1'){const detail=await page.evaluate(()=>{const rect=id=>{const e=document.getElementById(id),r=e?.getBoundingClientRect();return r?{x:r.x,right:r.right,width:r.width,top:r.top,bottom:r.bottom}:null;};return{window:{width:innerWidth,height:innerHeight},app:rect('trozalCanvas3DApp'),main:rect('trozal3DMain'),viewport:rect('trozal3DViewport'),header:rect('trozal3DHeader'),timeline:rect('trozal3DTimeline'),ratio:document.querySelector('#trozalGlobalPreviewRatio')?.value};});console.log('OLLAMA_CANVAS_MOBILE_DIAGNOSTIC',JSON.stringify({layout,detail}));}
    if(width===844&&height===390&&ratio==='1:1'){const detail=await page.evaluate(()=>{const rect=id=>{const e=document.getElementById(id),r=e?.getBoundingClientRect();return r?{x:r.x,right:r.right,width:r.width,top:r.top,bottom:r.bottom}:null;};const main=document.getElementById('trozal3DMain');return{viewport:rect('trozal3DViewport'),header:rect('trozal3DHeader'),main:rect('trozal3DMain'),left:rect('trozal3DLeft'),right:rect('trozal3DRight'),timeline:rect('trozal3DTimeline'),grid:main?getComputedStyle(main).gridTemplateColumns:null};});console.log('OLLAMA_CANVAS_LANDSCAPE_DIAGNOSTIC',JSON.stringify({layout,detail}));}
    if(width===768&&height===1024&&ratio==='1:1'){const detail=await page.evaluate(()=>{const e=document.getElementById('trozal3DViewport'),m=document.getElementById('trozal3DMain'),c=e&&getComputedStyle(e);return{viewport:e?.getBoundingClientRect().toJSON(),inline:{width:e?.style.width,height:e?.style.height,position:e?.style.position,top:e?.style.top},computed:{width:c?.width,height:c?.height,aspect:c?.aspectRatio,position:c?.position,top:c?.top,gridRow:c?.gridRow},main:m?.getBoundingClientRect().toJSON(),grid:m?getComputedStyle(m).gridTemplateColumns+' / '+getComputedStyle(m).gridTemplateRows:null,selected:document.querySelector('#trozalGlobalPreviewRatio')?.value,internal:document.getElementById('trozal3DPreviewRatio')?.value};});console.log('OLLAMA_TABLET_PORTRAIT_DIAGNOSTIC',JSON.stringify({layout,detail}));}
    const box=layout.viewport;
    assert.ok(box&&box.width>0&&box.height>0,'Canvas 3D preview must be visible at '+width+'x'+height+' '+ratio);
    assert.ok(box.left>=-1&&box.right<=width+2,'Canvas 3D preview must stay inside viewport width at '+width+'x'+height+' '+ratio+' '+JSON.stringify(box));
    assert.ok(Math.abs(box.width/box.height-expected[ratio])<Math.max(.035,expected[ratio]*.035),
      'Canvas 3D preview must preserve global ratio at '+width+'x'+height+' '+ratio+' '+JSON.stringify(box));
    if(layout.header)assert.ok(box.top>=layout.header.bottom-1,'Canvas 3D preview must start below header at '+width+'x'+height);
    for(const panel of [layout.left,layout.right,layout.timeline]){
      assert.ok(!intersects(box,panel),'Canvas 3D preview must not overlap header/timeline/panels at '+width+'x'+height+' '+ratio);
    }
    canvasChecks++;
   }
  }
  assert.deepEqual(errors,[],'No page errors during ratio matrix: '+errors.join('; '));
  console.log(JSON.stringify({result:'PASS',viewports:viewports.length,ratios:ratios.length,mainPreviewChecks:stageChecks,canvas3DChecks:canvasChecks,globalContract:'PASS',pageErrors:0}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
