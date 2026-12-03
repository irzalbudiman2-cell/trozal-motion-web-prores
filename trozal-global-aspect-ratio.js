/* TROZAL MOTION · Global Aspect Ratio Contract v1
 * Single source of truth for preview ratios and viewport fitting.
 * Preview ratio is independent from export resolution.
 */
(function(root){
  'use strict';
  const PRESETS = Object.freeze({
    '1:1':[1,1], '4:3':[4,3], '3:2':[3,2], '16:9':[16,9], '21:9':[21,9],
    '9:16':[9,16], '4:5':[4,5], '3:4':[3,4], '2:3':[2,3],
    '5:4':[5,4], '5:3':[5,3], '16:10':[16,10], '18.7:9':[18.7,9],
    '9:19':[9,19], '9:19.5':[9,19.5], '9:20':[9,20], '1:2':[1,2],
    '2:1':[2,1], '2.35:1':[2.35,1], '2.39:1':[2.39,1], '32:9':[32,9]
  });
  const VIEWPORTS = Object.freeze([
    [844,390],[915,412],[390,844],[768,1024],[1024,600],[1920,1080],[2560,1440]
  ]);
  function resolve(value, customWidth, customHeight) {
    const pair = value === 'custom' ? [Number(customWidth),Number(customHeight)] : PRESETS[value];
    const valid = Array.isArray(pair) && pair.length === 2 &&
      pair.every(n => Number.isFinite(n) && n > 0 && n <= 16384);
    const dimensions = valid ? pair.slice() : [16,9];
    return { value: valid ? value : '16:9', width:dimensions[0], height:dimensions[1],
      ratio:dimensions[0]/dimensions[1], valid, label:valid ? (value==='custom'?dimensions[0]+':'+dimensions[1]:value) : '16:9' };
  }
  function fit(availableWidth, availableHeight, ratio, maxWidth) {
    const aw = Math.max(1, Number(availableWidth)||1);
    const ah = Math.max(1, Number(availableHeight)||1);
    const r = Number(ratio);
    const mr = Number.isFinite(Number(maxWidth)) && Number(maxWidth)>0 ? Number(maxWidth) : Infinity;
    if (!Number.isFinite(r) || r<=0) throw new TypeError('Aspect ratio must be a finite positive number.');
    let width = Math.min(aw, ah*r, mr);
    let height = width/r;
    if (height>ah) { height=ah; width=height*r; }
    width=Math.max(1,Math.floor(width));
    height=Math.max(1,Math.floor(width/r));
    if(height>ah){height=Math.max(1,Math.floor(ah));width=Math.max(1,Math.floor(height*r));}
    return {width,height,ratio:width/height,requestedRatio:r,
      withinBounds:width<=aw+1e-6 && height<=ah+1e-6 && width<=mr+1e-6};
  }
  function validateCustom(width,height) {
    const w=Number(width),h=Number(height);
    return Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0&&w<=16384&&h<=16384;
  }
  const api=Object.freeze({version:'1.0.0',presets:PRESETS,viewports:VIEWPORTS,resolve,fit,validateCustom});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.TROZAL_GLOBAL_RATIO_CONTRACT=api;
})(typeof window!=='undefined'?window:globalThis);
