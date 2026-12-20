/* auth-gate.js — pantalla de acceso del Consultorio Vocal.
   Debe ser el PRIMER <script> del <head> de cada página protegida.
   Si no hay sesión válida, detiene la carga y redirige a login.html. */
(function () {
  'use strict';
  var HASH = 'f0a0d089880c26d8d0872ac59e809bd0098c938e104bf8efa623c494fbea02bb';
  var KEY = 'cv-auth', DAYS = 7;
  var src = (document.currentScript && document.currentScript.src) || '';
  var loginUrl = new URL('../login.html', src || location.href).href;
  var homeUrl = new URL('../index.html', src || location.href).href;

  function read(store) {
    try {
      var o = JSON.parse(store.getItem(KEY) || 'null');
      if (!o || o.h !== HASH) return false;
      if (o.rem && Date.now() - o.t > DAYS * 864e5) { store.removeItem(KEY); return false; }
      return true;
    } catch (e) { return false; }
  }
  function ok() {
    var a = false, b = false;
    try { a = read(sessionStorage); } catch (e) {}
    try { b = read(localStorage); } catch (e) {}
    return a || b;
  }
  function logout() {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.replace(loginUrl);
  }
  window.CVAuth = {
    ok: ok, logout: logout, loginUrl: loginUrl, homeUrl: homeUrl, HASH: HASH, KEY: KEY,
    save: function (remember) {
      var o = JSON.stringify({ h: HASH, t: Date.now(), rem: !!remember });
      try { (remember ? localStorage : sessionStorage).setItem(KEY, o); } catch (e) {}
    }
  };

  if (/\/login\.html$/.test(location.pathname)) return;
  if (ok()) {
    document.addEventListener('DOMContentLoaded', function () {
      if (document.getElementById('cv-logout')) return;
      var b = document.createElement('button');
      b.id = 'cv-logout'; b.type = 'button'; b.textContent = '🔒 Salir';
      b.setAttribute('aria-label', 'Cerrar sesión');
      b.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:2147483000;border:0;border-radius:999px;padding:8px 14px;font:600 13px system-ui,sans-serif;color:#4a4560;background:rgba(255,255,255,.88);box-shadow:0 4px 16px rgba(60,50,90,.2);cursor:pointer;opacity:.75';
      b.onmouseenter = b.onfocus = function () { b.style.opacity = 1; };
      b.onmouseleave = b.onblur = function () { b.style.opacity = .75; };
      b.onclick = logout;
      document.body.appendChild(b);
    });
    return;
  }
  document.documentElement.style.display = 'none';
  var next = location.pathname + location.search + location.hash;
  location.replace(loginUrl + '?next=' + encodeURIComponent(next));
})();
