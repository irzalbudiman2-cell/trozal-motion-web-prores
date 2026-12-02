const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#demoBtn').click();
    await page.waitForFunction(() => !!document.querySelector('#object')?.children.length);
    await page.locator('#format').selectOption('pngseq');
    await page.locator('#resolution').selectOption('1280x720');
    await page.locator('#fps').selectOption('24');
    await page.locator('#duration').fill('1');
    await page.locator('#bgMode').selectOption('transparent');
    if (!(await page.locator('#transparentBg').isChecked())) await page.locator('#transparentBg').check();

    const downloadPromise = page.waitForEvent('download', { timeout: 180000 });
    await page.locator('#renderBtn').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /PNG_Sequence.*\.zip$/i);
    const filePath = await download.path();
    assert.ok(filePath, 'PNG Sequence ZIP must be downloadable');
    const zipBytes = fs.readFileSync(filePath);
    assert.ok(zipBytes.length > 512, 'ZIP must contain encoded frames');
    const zipBase64 = zipBytes.toString('base64');

    const inspected = await page.evaluate(async base64 => {
      if (!window.JSZip) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = './vendor/jszip.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      const binary = atob(base64);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      const zip = await window.JSZip.loadAsync(bytes);
      const names = Object.keys(zip.files).filter(name => !zip.files[name].dir).sort();
      const pngs = [];
      for (const name of names) {
        const data = await zip.files[name].async('uint8array');
        if (name.toLowerCase().endsWith('.png')) {
          const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
          pngs.push({ name, width: view.getUint32(16), height: view.getUint32(20),
            colorType: data[25], signature: Array.from(data.slice(0, 8)).join(',') });
        }
      }
      const first = await zip.files[names[0]].async('uint8array');
      const url = URL.createObjectURL(new Blob([first], { type: 'image/png' }));
      let alpha;
      try {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let minAlpha = 255, maxAlpha = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          minAlpha = Math.min(minAlpha, pixels[i]); maxAlpha = Math.max(maxAlpha, pixels[i]);
        }
        alpha = { min: minAlpha, max: maxAlpha };
      } finally { URL.revokeObjectURL(url); }
      return { names, pngs, alpha };
    }, zipBase64);

    assert.equal(inspected.pngs.length, 24, '1 second at 24 FPS must produce exactly 24 PNG frames');
    assert.deepEqual(inspected.pngs.map(frame => frame.name),
      Array.from({ length: 24 }, (_, i) => 'frame_' + String(i).padStart(6, '0') + '.png'),
      'PNG frame names must be complete, ordered, and gap-free');
    for (const frame of inspected.pngs) {
      assert.equal(frame.width, 1280, frame.name + ' width');
      assert.equal(frame.height, 720, frame.name + ' height');
      assert.ok(frame.colorType === 4 || frame.colorType === 6,
        frame.name + ' must encode an alpha channel (PNG color type 4 or 6)');
      assert.equal(frame.signature, '137,80,78,71,13,10,26,10', frame.name + ' PNG signature');
    }
    assert.ok(inspected.alpha.min < 255, 'PNG frame must contain transparent pixels');
    assert.ok(inspected.alpha.max > 0, 'PNG frame must contain visible pixels');
    assert.deepEqual(errors, [], 'No uncaught browser errors during PNG Sequence export');
    console.log('Phase 5 PNG Sequence artifact validation passed: ' + JSON.stringify({
      zipBytes: zipBytes.length, frames: inspected.pngs.length,
      dimensions: '1280x720', fps: 24, alpha: inspected.alpha
    }));
  } finally { await page.close(); await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
