/* cloud-badge.js — chip ☁️ y sincronización automática de las herramientas con la nube privada.
   Lo carga cv-core.js en todas las herramientas.
   · Al abrir: trae lo más nuevo de la nube y, si cambió algo que esta página usa, recarga UNA vez.
   · Cada 25 s y al salir: sube los cambios locales.
   · Si no hay nube configurada, el chip no aparece. */
(function () {
  'use strict';
  if (!window.CVCloud || !CVCloud.configured()) return;
  if (document.getElementById('cvCloudChip')) return;
  var chip = document.createElement('a');
  chip.id = 'cvCloudChip'; chip.href = new URL('../sesion-nube/index.html#cuenta', document.currentScript ? document.currentScript.src : location.href).href;
  chip.setAttribute('aria-live', 'polite');
  chip.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9000;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.92);color:#333;border:1px solid rgba(0,0,0,.15);text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.12)';
  document.body.appendChild(chip);
  var busy = false, KEYS = window.CV_SYNC_KEYS || CVCloud.DEFAULT_KEYS;
  function set(t, tip) { chip.textContent = t; chip.title = tip || ''; }
  function run(first) {
    if (busy) return Promise.resolve();
    if (!CVCloud.loggedIn()) { set('☁️ Iniciar sesión', 'Entra a tu cuenta para sincronizar'); return Promise.resolve(); }
    if (!CVCloud.unlocked()) { set('🔒 Clave de cifrado', 'Escribe tu clave de cifrado para sincronizar'); return Promise.resolve(); }
    busy = true; set('☁️ …', 'Sincronizando');
    return CVCloud.syncKeys(KEYS).then(function (r) {
      busy = false;
      if (r.conflicts.length) { set('⚠️ Conflicto', 'Hay datos distintos aquí y en la nube: resuélvelo en Historial en la nube'); return; }
      set('☁️ ✓', 'Sincronizado ' + new Date().toLocaleTimeString());
      if (r.pulled.length && first) {
        var RK = window.CV_RELOAD_KEYS || KEYS;
        var mine = r.pulled.filter(function (k) { return RK.indexOf(k) >= 0; });
        var g = 0; try { g = +sessionStorage.getItem('cv-cloud-rl') || 0; } catch (e) {}
        if (mine.length && Date.now() - g > 20000) { try { sessionStorage.setItem('cv-cloud-rl', String(Date.now())); } catch (e) {} location.reload(); }
      }
    }).catch(function (e) { busy = false; set('☁️ ✗', 'No se pudo sincronizar: ' + (e && e.message || e)); });
  }
  CVCloud.ready.then(function () {
    run(true);
    setInterval(function () { run(false); }, 25000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) run(false); });
    addEventListener('pagehide', function () { run(false); });
  });
})();
