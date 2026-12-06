'use strict';
const assert=require('node:assert/strict');
const contract=require('../trozal-global-aspect-ratio.js');
const presets=Object.keys(contract.presets);
const custom=contract.resolve('custom',1920,1080);
assert.equal(custom.valid,true);
assert.ok(Math.abs(custom.ratio-16/9)<1e-12);
assert.equal(contract.validateCustom(0,1080),false);
assert.equal(contract.validateCustom(1920,0),false);
assert.equal(contract.validateCustom(16385,1080),false);
assert.equal(contract.validateCustom(1920,1080),true);
let count=0;
for(const [vw,vh] of contract.viewports){
  // Reserve real UI chrome and panel space before fitting the preview.
  const availableWidth=Math.max(1,vw-24);
  const availableHeight=Math.max(1,vh-124);
  for(const key of presets.concat('custom')){
    const spec=key==='custom'?custom:contract.resolve(key);
    const fit=contract.fit(availableWidth,availableHeight,spec.ratio,910);
    assert.ok(fit.width>0&&fit.height>0, key+' must produce a non-empty preview at '+vw+'x'+vh);
    assert.ok(fit.withinBounds, key+' must fit the available viewport at '+vw+'x'+vh);
    assert.ok(fit.width<=availableWidth&&fit.height<=availableHeight, key+' must not overflow at '+vw+'x'+vh);
    assert.ok(Math.abs(fit.width/fit.height-spec.ratio)<Math.max(.015,spec.ratio*.015),
      key+' must preserve its ratio at '+vw+'x'+vh);
    count++;
  }
}
const invalid=contract.resolve('custom',0,1080);
assert.equal(invalid.valid,false);
assert.equal(invalid.value,'16:9');
console.log(JSON.stringify({result:'PASS',version:contract.version,viewports:contract.viewports.length,presets:presets.length,combinations:count,custom:'PASS',invalidCustom:'PASS'}));
