/* TROZAL MOTION · TC3D dedicated workspace panel
 * Surfaces the existing TC3D interchange/validation engine inside CANVAS 3D.
 */
(() => {
'use strict';
if (window.__TROZAL_TC3D_PANEL__) return;
window.__TROZAL_TC3D_PANEL__ = true;
const $ = id => document.getElementById(id);
function mount() {
  const overlay = $('trozalCanvas3DOverlay'), left = $('trozal3DLeft');
  if (!overlay || !left || $('trozal3DTC3DPanel')) return;
  const panel = document.createElement('section');
  panel.id = 'trozal3DTC3DPanel';
  panel.className = 'trozal3d-panel wide';
  panel.style.cssText = 'margin-bottom:10px;border-color:#398ca0;background:linear-gradient(145deg,#123247,#101b30)';
  panel.innerHTML = '<h3>TC3D · UNIVERSAL INTERCHANGE</h3><p id="trozal3DTC3DPanelStatus" role="status" style="color:#9fd9e8;margin:4px 0 8px">Menunggu CANVAS 3D runtime…</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="trozal3DTC3DPanelImport">Import .tc3d</button><button type="button" id="trozal3DTC3DPanelExport" class="primary">Export .tc3d</button><button type="button" id="trozal3DTC3DPanelValidate">Validate Scene</button></div><input id="trozal3DTC3DPanelFile" type="file" accept=".tc3d,.json,application/json" hidden><div id="trozal3DTC3DPanelReport" style="margin-top:8px;color:#a8c8d8;font-size:10px;white-space:pre-wrap">Format TC3D 1.0 · right-handed · Y-up · meters</div>';
  left.insertBefore(panel, left.firstChild);
  const legacyStyle = document.createElement('style'); legacyStyle.textContent = '#trozal3DTC3DImport,#trozal3DTC3DExport{display:none!important}'; document.head.appendChild(legacyStyle);
  const status = m => { const el = $('trozal3DTC3DPanelStatus'); if (el) el.textContent = m; };
  const report = m => { const el = $('trozal3DTC3DPanelReport'); if (el) el.textContent = m; };
  const engine = () => {
    const fmt = window.TROZAL_CANVAS3D, runtime = window.TROZAL_CANVAS_3D;
    if (!fmt || !runtime || typeof runtime.getProject !== 'function') throw new Error('TC3D engine / CANVAS 3D runtime belum siap.');
    return { fmt, runtime };
  };
  $('trozal3DTC3DPanelImport').addEventListener('click', () => $('trozal3DTC3DPanelFile').click());
  $('trozal3DTC3DPanelFile').addEventListener('change', async ev => {
    const file = ev.target.files && ev.target.files[0]; if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('Ukuran file melebihi 20 MB.');
      const {fmt, runtime} = engine(), data = fmt.parse(await file.text());
      const project = fmt.toProject(data);
      if (typeof runtime.applyProjectAsync === 'function') await runtime.applyProjectAsync(project);
      else if (typeof runtime.applyProject === 'function') runtime.applyProject(project);
      else throw new Error('API applyProject tidak tersedia.');
      status('IMPORT BERHASIL · ' + data.scene.objects.length + ' objek tervalidasi.');
      report('TC3D ' + data.version + ' · ' + data.scene.objects.length + ' objek · ' + (data.scene.lights || []).length + ' lampu');
    } catch (err) { status('IMPORT GAGAL · ' + (err.message || String(err))); }
    finally { ev.target.value = ''; }
  });
  $('trozal3DTC3DPanelExport').addEventListener('click', () => {
    try {
      const {fmt, runtime} = engine(), data = fmt.fromProject(runtime.getProject());
      const text = fmt.stringify(data), blob = new Blob([text], {type:'application/vnd.trozal.tc3d+json'});
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'trozal-scene.tc3d'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1200);
      status('EXPORT BERHASIL · ' + data.scene.objects.length + ' objek.');
      report('TC3D 1.0 · ' + text.length.toLocaleString() + ' karakter · ' + data.scene.objects.length + ' objek');
    } catch (err) { status('EXPORT GAGAL · ' + (err.message || String(err))); }
  });
  $('trozal3DTC3DPanelValidate').addEventListener('click', () => {
    try {
      const {fmt, runtime} = engine(), data = fmt.fromProject(runtime.getProject()), result = fmt.validate(data);
      status(result.valid ? 'VALID · struktur TC3D lolos.' : 'INVALID · ditemukan masalah.');
      report((result.errors.length ? result.errors.join('\n') : 'Tidak ada error struktur.') + (result.warnings.length ? '\n' + result.warnings.join('\n') : '') + '\n' + data.scene.objects.length + ' objek · TC3D ' + data.version);
    } catch (err) { status('VALIDASI GAGAL · ' + (err.message || String(err))); report('Pastikan scene aktif dan runtime TC3D telah dimuat.'); }
  });
  const legacyImport = $('trozal3DTC3DImport'), legacyExport = $('trozal3DTC3DExport');
  if (legacyImport) legacyImport.hidden = true;
  if (legacyExport) legacyExport.hidden = true;
  status(window.TROZAL_CANVAS3D && window.TROZAL_CANVAS_3D ? 'TC3D siap · import, export, dan validasi tersedia.' : 'Panel aktif · menunggu runtime.');
}
const observer = new MutationObserver(mount);
observer.observe(document.documentElement, {childList:true, subtree:true});
mount();
})();
