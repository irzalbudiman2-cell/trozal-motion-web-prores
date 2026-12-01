'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.TROZAL_TC3D_UNIVERSAL, { timeout: 15000 });
    const result = await page.evaluate(() => {
      const U = window.TROZAL_TC3D_UNIVERSAL;
      const TC = window.TROZAL_CANVAS3D_TC3D;
      if (!U || !TC) throw new Error('TC3D adapter or validator did not load');
      const svg = U.svgToTC3D('<svg viewBox="0 0 100 100"><rect id="body" x="10" y="10" width="60" height="35" fill="#e85d5d"/><circle id="eye" cx="40" cy="65" r="10" fill="#5577dd"/></svg>');
      const valid = TC.validate(svg.document);
      const pkg = U.packageScene(svg.document, [{ id: 'ref-asset', name: 'pixel.txt', mimeType: 'text/plain', data: 'data:text/plain;base64,aGVsbG8=' }]);
      const restored = U.unpackPackage(pkg);
      const image = U.compareImages(
        { width: 1, height: 1, data: new Uint8ClampedArray([10, 20, 30, 255]) },
        { width: 1, height: 1, data: new Uint8ClampedArray([10, 20, 30, 255]) }
      );
      const animation = U.mapAnimationTracks([{ name: 'body.position', times: [0, 1], values: [0, 0, 0, 1, 2, 3], getValueSize: () => 3 }]);
      return {
        svgObjects: svg.document.scene.objects.length,
        valid: valid.valid,
        packageAssets: restored.assets.length,
        packageBytes: pkg.manifest.totalBytes,
        exactSimilarity: image.similarity,
        animationTargets: animation.tracks.length
      };
    });
    assert.equal(result.svgObjects, 2);
    assert.equal(result.valid, true);
    assert.equal(result.packageAssets, 1);
    assert.equal(result.packageBytes, 5);
    assert.equal(result.exactSimilarity, 100);
    assert.equal(result.animationTargets, 1);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ result: 'PASS', ...result }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});