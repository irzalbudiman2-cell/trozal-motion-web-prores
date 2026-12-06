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
    // Mount a minimal Canvas 3D shell so the dock can be validated independently
    // of renderer startup and the full studio's optional rig/timeline initialization.
    await page.evaluate(() => {
      const overlay = document.createElement('div');
      overlay.id = 'trozalCanvas3DOverlay';
      overlay.style.cssText = 'position:fixed;inset:0;display:block;z-index:100060;background:#080d17';
      overlay.innerHTML = '<div id="trozalCanvas3DApp" style="height:100%;min-height:620px"><div id="trozal3DMain" style="display:grid;grid-template-columns:250px minmax(0,1fr) 270px;grid-template-rows:minmax(0,1fr);gap:10px;height:100%;min-height:620px;padding:10px"><aside id="trozal3DLeft" style="min-height:0;overflow:auto"></aside><main id="trozal3DViewport" style="grid-column:2;grid-row:1;min-height:400px;height:50vh;background:#07111e"></main><aside id="trozal3DRight" style="min-height:0;overflow:auto"></aside></div></div>';
      document.body.appendChild(overlay);
    });
    console.log('[smoke] Canvas 3D dock shell inserted; invoking dock installer');
    const installResult = await page.evaluate(() => {
      const overlay = document.getElementById('trozalCanvas3DOverlay');
      const viewport = overlay?.querySelector('#trozal3DViewport');
      const install = window.TROZAL_INSTALL_ENGINE_TC3D_DOCK;
      if (typeof install !== 'function') return { ok: false, reason: 'dock installer export is missing' };
      let returned = false;
      try { returned = install() === true; }
      catch (error) { return { ok: false, reason: String(error?.stack || error) }; }
      const dock = overlay?.querySelector('#trozal3DStageDock');
      return {
        ok: returned && !!dock && dock.parentElement === viewport?.parentElement && dock.previousElementSibling === viewport,
        returned,
        dockExists: !!dock,
        dockParent: dock?.parentElement?.id || null,
        dockFollowsViewport: !!dock && dock.previousElementSibling === viewport,
        overlayCount: document.querySelectorAll('#trozalCanvas3DOverlay').length,
        dockCount: document.querySelectorAll('#trozal3DStageDock').length
      };
    });
    console.log('[smoke] dock installer diagnostics', JSON.stringify(installResult));
    assert.equal(installResult.ok, true, 'Dock must exist immediately after the Canvas 3D viewport in the active overlay: ' + JSON.stringify(installResult));
    const inspectDock = () => page.evaluate(() => {
      const overlay = document.getElementById('trozalCanvas3DOverlay');
      const viewport = overlay?.querySelector('#trozal3DViewport');
      const dock = document.getElementById('trozal3DStageDock');
      return {
        url: location.href,
        readyState: document.readyState,
        overlayCount: document.querySelectorAll('#trozalCanvas3DOverlay').length,
        dockCount: document.querySelectorAll('#trozal3DStageDock').length,
        dockConnected: !!dock?.isConnected,
        dockParent: dock?.parentElement?.id || null,
        dockInsideOverlay: !!dock && !!overlay?.contains(dock),
        dockFollowsViewport: !!dock && dock.previousElementSibling === viewport,
        mainPresent: !!document.getElementById('trozal3DMain')
      };
    });
    console.log('[smoke] dock DOM immediately', JSON.stringify(await inspectDock()));
    await page.waitForTimeout(200);
    console.log('[smoke] dock DOM after mount timers', JSON.stringify(await inspectDock()));
    const locatorCounts = {
      body: await page.locator('body').count(),
      section: await page.locator('section').count(),
      idSelector: await page.locator('[id="trozal3DStageDock"]').count(),
      attributeSelector: await page.locator('[id="trozal3DStageDock"]').count()
    };
    console.log('[smoke] Playwright selector counts', JSON.stringify(locatorCounts));
    assert.equal(locatorCounts.attributeSelector, 1, 'Playwright attribute selector must see dock: ' + JSON.stringify(locatorCounts));
    await page.locator('[id="trozal3DStageDock"]').waitFor({ state: 'attached', timeout: 5000 });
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

    const dock = page.locator('[id="trozal3DStageDock"]');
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
