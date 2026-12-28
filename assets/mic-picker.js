/* mic-picker.js — elegir qué micrófono de este equipo usar (la preferencia se recuerda en este navegador).
   CVMic.mount(contenedor, {onChange})  → agrega «🎤 Micrófono: [lista] ⟳»
   CVMic.getStream(extraAudio)          → getUserMedia con el micrófono elegido (si ya no existe, usa el predeterminado)
   Con 🎧 (audio de la llamada) el selector se desactiva: se usa el audio de la pestaña, no un micrófono. */
(function () {
  'use strict';
  var K = 'cv-mic-id';
  var L = (function () { try { var l = localStorage.getItem('cv-lang') || 'es'; return /^pt/.test(l) ? 'pt' : /^en/.test(l) ? 'en' : 'es'; } catch (e) { return 'es'; } })();
  var T = {
    es: { lbl: '🎤 Micrófono de este equipo', def: 'Predeterminado del sistema', mic: 'Micrófono', ref: 'Actualizar lista', call: 'Usando el audio de la llamada (🎧): el micrófono no se usa.', hint: 'Los nombres aparecen después de dar permiso al micrófono.', none: 'No se detectaron micrófonos' },
    pt: { lbl: '🎤 Microfone deste computador', def: 'Padrão do sistema', mic: 'Microfone', ref: 'Atualizar lista', call: 'Usando o áudio da chamada (🎧): o microfone não é usado.', hint: 'Os nomes aparecem depois de dar permissão ao microfone.', none: 'Nenhum microfone detectado' },
    en: { lbl: '🎤 Microphone on this computer', def: 'System default', mic: 'Microphone', ref: 'Refresh list', call: 'Using the call audio (🎧): the microphone is not used.', hint: 'Names appear after you grant microphone permission.', none: 'No microphones detected' }
  }[L];
  var sels = [], cbs = [];
  function id() { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } }
  function setId(v) { try { if (v) localStorage.setItem(K, v); else localStorage.removeItem(K); } catch (e) {} }
  function callMode() { return !!(window.CVAudioSource && CVAudioSource.mode && CVAudioSource.mode() === 'display'); }
  function refresh() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve();
    return navigator.mediaDevices.enumerateDevices().then(function (ds) {
      var mics = ds.filter(function (d) { return d.kind === 'audioinput' && d.deviceId !== 'communications'; }), cur = id(), named = mics.some(function (m) { return m.label; });
      sels.forEach(function (o) {
        var s = o.sel; s.innerHTML = '';
        if (!mics.length) { s.innerHTML = '<option value="">' + T.none + '</option>'; return; }
        var d0 = document.createElement('option'); d0.value = ''; d0.textContent = T.def; s.appendChild(d0);
        mics.forEach(function (m, i) { if (m.deviceId === 'default') return; var o2 = document.createElement('option'); o2.value = m.deviceId; o2.textContent = m.label || (T.mic + ' ' + (i + 1)); s.appendChild(o2); });
        s.value = mics.some(function (m) { return m.deviceId === cur; }) ? cur : '';
        o.hint.textContent = named ? '' : T.hint; s.disabled = callMode(); o.call.hidden = !callMode();
      });
    }).catch(function () {});
  }
  function mount(host, opt) {
    if (typeof host === 'string') host = document.querySelector(host); if (!host) return;
    var w = document.createElement('div'); w.className = 'cv-mic'; w.style.cssText = 'margin:8px 0';
    w.innerHTML = '<label style="display:block;font-size:12px;font-weight:600;opacity:.75;margin-bottom:4px">' + T.lbl + '</label><div style="display:flex;gap:6px;align-items:center"><select style="flex:1;min-width:0"></select><button type="button" class="btn ghost sm" title="' + T.ref + '" aria-label="' + T.ref + '">⟳</button></div><div class="note" data-h style="font-size:12px;margin-top:3px"></div><div class="note" data-c hidden style="font-size:12px;margin-top:3px">' + T.call + '</div>';
    host.appendChild(w);
    var o = { sel: w.querySelector('select'), hint: w.querySelector('[data-h]'), call: w.querySelector('[data-c]') }; sels.push(o);
    if (opt && opt.onChange) cbs.push(opt.onChange);
    o.sel.addEventListener('change', function () { setId(o.sel.value); sels.forEach(function (x) { x.sel.value = o.sel.value; }); cbs.forEach(function (f) { try { f(o.sel.value); } catch (e) {} }); });
    w.querySelector('button').addEventListener('click', refresh); refresh();
  }
  function getStream(extra) {
    var base = Object.assign({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, extra || {}), want = id();
    var gum = function (a) { return navigator.mediaDevices.getUserMedia({ audio: a }); };
    var p = (want && !callMode()) ? gum(Object.assign({}, base, { deviceId: { exact: want } })).catch(function (e) { if (e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) { setId(''); return gum(base); } throw e; }) : gum(base);
    return p.then(function (s) { refresh(); return s; });
  }
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', refresh);
  window.addEventListener('cv-audio-source-changed', refresh);
  window.CVMic = { mount: mount, getStream: getStream, id: id, refresh: refresh };
})();
