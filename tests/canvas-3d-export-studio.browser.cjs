const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');

(async () => {
  const server = spawn('python3', ['-m', 'http.server', '4174', '--bind', '127.0.0.1', '--directory', 'site'], { stdio: 'ignore' });
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader'] });
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { const response = await fetch('http://127.0.0.1:4174/index.html'); if (response.ok) { ready = true; break; } } catch (_) {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.ok(ready, 'Pages test server did not start');
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4174/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.TROZAL_CANVAS_3D?.open);
    await page.evaluate(() => window.TROZAL_CANVAS_3D.open());
    await page.locator('#trozal3DExportStudio').waitFor();
    await page.locator('#trozal3DExportWidth').fill('320');
    await page.locator('#trozal3DExportHeight').fill('180');
    await page.locator('#trozal3DExportFps').selectOption('24');
    await page.locator('#trozal3DExportStart').fill('0');
    await page.locator('#trozal3DExportEnd').fill('1');

    const results = [];
    for (const format of ['pngseq', 'mp4', 'prores4444']) {
      await page.locator('#trozal3DExportFormat').selectOption(format);
      if (format === 'prores4444') await page.locator('#trozal3DExportAlpha').check();
      else await page.locator('#trozal3DExportAlpha').uncheck();
      const downloadPromise = page.waitForEvent('download', { timeout: 300000 });
      await page.locator('#trozal3DExportStartBtn').click();
      const download = await downloadPromise;
      const path = await download.path();
      assert.ok(path, format + ' export must produce a file');
      const bytes = fs.readFileSync(path);
      assert.ok(bytes.length > 512, format + ' output must contain frame/media data');
      if (format === 'pngseq') assert.match(download.suggestedFilename(), /PNG_Sequence\.zip$/i);
      else {
        assert.equal(String.fromCharCode(...bytes.subarray(4, 8)), 'ftyp', format + ' must be an ISO base media file');
        const ascii = bytes.toString('latin1');
        if (format === 'mp4') assert.ok(ascii.includes('avc1'), 'MP4 must contain H.264 sample entry');
        if (format === 'prores4444') assert.ok(ascii.includes('ap4h') || ascii.includes('ap4x'), 'ProRes must contain a 4444 sample entry');
      }
      await page.waitForFunction(() => !document.querySelector('#trozal3DExportStartBtn')?.disabled, null, { timeout: 300000 });
      results.push({ format, filename: download.suggestedFilename(), bytes: bytes.length });
    }
    assert.deepEqual(errors, [], 'Canvas 3D export must not raise uncaught browser errors: ' + errors.join('; '));
    console.log('Canvas 3D real export matrix passed: ' + JSON.stringify(results));
    await page.close();
  } finally {
    await browser.close();
    server.kill('SIGTERM');
  }
})().catch(error => { console.error(error); process.exit(1); });
