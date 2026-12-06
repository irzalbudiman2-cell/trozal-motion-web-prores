const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const repoRoot = path.join(__dirname, '..');
  const siteRoot = fs.existsSync(path.join(repoRoot, 'site', 'index.html'))
    ? path.join(repoRoot, 'site')
    : repoRoot;
  const port = 4174;
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', siteRoot], { stdio: 'ignore' });
  const browser = await chromium.launch({ headless: true, timeout: 20000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader'] });

  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const response = await fetch('http://127.0.0.1:' + port + '/index.html');
        if (response.ok) { ready = true; break; }
      } catch (_) {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.ok(ready, 'TROZAL test server did not start');

    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(15000);
    console.log('[smoke] browser/page ready');
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'domcontentloaded', timeout: 15000 });
    console.log('[smoke] document loaded');
    await page.waitForFunction(() => typeof window.TROZAL_CANVAS_3D?.open === 'function', null, { timeout: 15000 });
    console.log('[smoke] Canvas 3D API ready; opening studio');
    // Opening the studio may return a long-lived async initialization promise.
    // Do not await that promise: wait for the observable dock/mount contract below.
    await page.evaluate(() => {
      try {
        const result = window.TROZAL_CANVAS_3D.open({ initializeRenderer: false });
        if (result && typeof result.catch === 'function') {
          result.catch(error => { window.__canvas3dOpenError = String(error?.message || error); });
        }
      } catch (error) {
        window.__canvas3dOpenError = String(error?.message || error);
      }
      return true;
    });
    console.log('[smoke] Canvas 3D open invoked; waiting for dock');

    await page.locator('#trozal3DStageDock').waitFor({ state: 'attached', timeout: 12000 });
    console.log('[smoke] dock attached');
    await page.waitForFunction(() => {
      const host = document.getElementById('trozal3DStageDock');
      if (!host?.dataset.featureMountStatus) return false;
      let status;
      try { status = JSON.parse(host.dataset.featureMountStatus); } catch (_) { return false; }
      return [
        'Engine Phase 16.25',
        'Engine Phase 16.26',
        'TC3D Stage 31',
        'TC3D Stage 32'
      ].every(name => status[name] === 'MOUNTED');
    }, null, { timeout: 12000 });
    console.log('[smoke] latest feature panels mounted');

    const dock = page.locator('#trozal3DStageDock');
    const dockVisibility = await dock.evaluate(el => {
      const r = el.getBoundingClientRect();
      const list = el.querySelector('.ted-panels');
      return {
        width: r.width, height: r.height, top: r.top, bottom: r.bottom,
        visible: r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none',
        oldPanelCount: el.querySelectorAll('.ted-stage[data-ted-stage="1"]').length,
        listClientHeight: list?.clientHeight || 0,
        listScrollHeight: list?.scrollHeight || 0,
        listOverflowY: list ? getComputedStyle(list).overflowY : 'missing',
        scrollButtons: el.querySelectorAll('[data-ted-scroll]').length
      };
    });
    console.log('[smoke] dock metrics', JSON.stringify(dockVisibility));
    assert.ok(dockVisibility.visible, 'Engine/TC3D dock must be visibly rendered below the preview.');
    assert.ok(dockVisibility.oldPanelCount >= 19, 'All legacy Engine/TC3D panels must remain mounted in the dock; found ' + dockVisibility.oldPanelCount);
    assert.ok(dockVisibility.listScrollHeight > dockVisibility.listClientHeight, 'The complete panel list must be vertically scrollable.');
    assert.equal(dockVisibility.listOverflowY, 'scroll', 'The panel list must expose a vertical scrollbar.');
    assert.equal(dockVisibility.scrollButtons, 2, 'Visible up/down controls must be present.');
    await dock.locator('[data-ted-scroll="down"]').click();
    await page.waitForFunction(() => document.querySelector('#trozal3DStageDock .ted-panels')?.scrollTop > 0);
    await dock.locator('[data-ted-scroll="up"]').click();
    await page.waitForFunction(() => document.querySelector('#trozal3DStageDock .ted-panels')?.scrollTop < 5);

    const panels = [
      { id: 'trozalEnginePhase1625Panel', controls: '[data-scene]', button: '[data-compile]', output: '[data-status]' },
      { id: 'trozalEnginePhase1626Panel', controls: '[data-input]', button: '[data-analyze]', output: '[data-status]' },
      { id: 'tc3dStage31RuntimePanel', controls: '[data-source]', button: '[data-build]', output: '[data-status]' },
      { id: 'tc3dStage32InterchangePanel', controls: '[data-source]', button: '[data-validate]', output: '[data-status]' }
    ];

    for (const panel of panels) {
      console.log('[smoke] checking panel', panel.id);
      const root = page.locator('#' + panel.id);
      await root.waitFor({ state: 'attached' });
      assert.equal(await root.locator(panel.controls).count(), 1, panel.id + ' must contain its feature input, not just a heading');
      await root.locator('summary').click();
    }

    console.log('[smoke] interacting with feature controls');
    const engine25 = page.locator('#trozalEnginePhase1625Panel');
    await engine25.locator('[data-compile]').click();
    await page.waitForFunction(() => document.querySelector('#trozalEnginePhase1625Panel [data-status]')?.textContent.includes('COMPILED'));

    const engine26 = page.locator('#trozalEnginePhase1626Panel');
    await engine26.locator('[data-analyze]').click();
    await page.waitForFunction(() => !document.querySelector('#trozalEnginePhase1626Panel [data-bake]')?.disabled);
    await engine26.locator('[data-bake]').click();
    await page.waitForFunction(() => document.querySelector('#trozalEnginePhase1626Panel [data-status]')?.textContent.includes('BAKED'));

    const stage31 = page.locator('#tc3dStage31RuntimePanel');
    await stage31.locator('[data-build]').click();
    await page.waitForFunction(() => !document.querySelector('#tc3dStage31RuntimePanel [data-plan]')?.disabled);
    await stage31.locator('[data-plan]').click();
    await page.waitForFunction(() => document.querySelector('#tc3dStage31RuntimePanel [data-status]')?.textContent.includes('FRAME PLAN READY'));

    const stage32 = page.locator('#tc3dStage32InterchangePanel');
    await stage32.locator('[data-validate]').click();
    await page.waitForFunction(() => !document.querySelector('#tc3dStage32InterchangePanel [data-handoff]')?.disabled);
    await stage32.locator('[data-handoff]').click();
    await page.waitForFunction(() => document.querySelector('#tc3dStage32InterchangePanel [data-status]')?.textContent.includes('RENDER HANDOFF READY'));

    assert.deepEqual(pageErrors, [], 'Feature panel mount or control interaction raised browser errors: ' + pageErrors.join('; '));
    console.log('Engine 16.25–16.26 and TC3D Stage 31–32 browser mount + control smoke passed');
    await page.close();
  } finally {
    await browser.close();
    server.kill('SIGTERM');
  }
})().catch(error => { console.error(error); process.exit(1); });
