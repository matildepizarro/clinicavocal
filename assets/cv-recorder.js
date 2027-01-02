/* Grabadora universal: botón flotante ⏺ en cada herramienta. Graba el micrófono elegido (o el audio de la llamada si el modo 🎧 está activo),
   permite escuchar y exportar cada toma en WAV (16 bits, mono). El audio vive solo en la memoria de la página: no se sube ni se guarda; se pierde al cerrar. */
(function () {
  'use strict';
  if (window.CVRecorder) return;
  var LANG = function () { try { return localStorage.getItem('cv-lang') || 'es'; } catch (e) { return 'es'; } };
  var S = {
    es: { rec: 'Grabar', stop: 'Detener', title: 'Grabadora', hint: 'Graba lo que entra por el micrófono (o por 🎧 si está activo). Nada se sube: descarga el WAV antes de cerrar la página.', take: 'Toma', play: '▶ Escuchar', wav: '⬇ WAV', del: '✕', none: 'Aún no hay tomas.', err: 'No se pudo usar el micrófono.', close: 'Cerrar', rolling: 'Grabando…', name: 'grabacion' },
    pt: { rec: 'Gravar', stop: 'Parar', title: 'Gravador', hint: 'Grava o que entra pelo microfone (ou por 🎧 se ativo). Nada é enviado: baixe o WAV antes de fechar a página.', take: 'Take', play: '▶ Ouvir', wav: '⬇ WAV', del: '✕', none: 'Ainda não há takes.', err: 'Não foi possível usar o microfone.', close: 'Fechar', rolling: 'Gravando…', name: 'gravacao' },
    en: { rec: 'Record', stop: 'Stop', title: 'Recorder', hint: 'Records what comes through the microphone (or 🎧 if active). Nothing is uploaded: download the WAV before closing the page.', take: 'Take', play: '▶ Play', wav: '⬇ WAV', del: '✕', none: 'No takes yet.', err: 'The microphone could not be used.', close: 'Close', rolling: 'Recording…', name: 'recording' }
  };
  function t(k) { return (S[LANG()] || S.es)[k]; }
  var takes = [], rec = null, panel, btn, list, timer, nTake = 0;
  function wav(x, fs) {
    var n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), i;
    function s(o, q) { for (var k = 0; k < q.length; k++) v.setUint8(o + k, q.charCodeAt(k)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, fs, true); v.setUint32(28, fs * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) { var q = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, q < 0 ? q * 0x8000 : q * 0x7fff, true); }
    return new Blob([buf], { type: 'audio/wav' });
  }
  function safe(s) { return String(s || '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, ''); }
  function fname(i) {
    var who = ''; try { who = safe(window.CVPatient && CVPatient.get()); } catch (e) {}
    var tool = safe((location.pathname.split('/').filter(Boolean).slice(-2, -1)[0]) || 'consultorio');
    return [t('name'), tool, who, new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'), 't' + i].filter(Boolean).join('_') + '.wav';
  }
  function getStream() {
    if (window.CVMic && CVMic.getStream) return CVMic.getStream();
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  }
  function start() {
    getStream().then(function (stream) {
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createMediaStreamSource(stream), pr = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(), chunks = [], n = 0;
      mute.gain.value = 0; pr.onaudioprocess = function (e) { chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); n += 4096; };
      src.connect(pr); pr.connect(mute); mute.connect(ac.destination);
      rec = { ac: ac, src: src, pr: pr, stream: stream, chunks: chunks, t0: Date.now() };
      btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); ui();
      timer = setInterval(function () { var s = Math.floor((Date.now() - rec.t0) / 1000); $s('#cvrT').textContent = t('rolling') + ' ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (s >= 900) stop(); }, 300);
    }, function () { $s('#cvrT').textContent = '⚠ ' + t('err'); openPanel(true); });
  }
  function stop() {
    if (!rec) return; clearInterval(timer); var r = rec; rec = null;
    try { r.pr.disconnect(); r.src.disconnect(); r.stream.getTracks().forEach(function (k) { k.stop(); }); } catch (e) {}
    var n = 0; r.chunks.forEach(function (c) { n += c.length; }); var x = new Float32Array(n), o = 0; r.chunks.forEach(function (c) { x.set(c, o); o += c.length; });
    var fs = r.ac.sampleRate; r.ac.close(); nTake++;
    if (n > fs * 0.3) takes.push({ id: nTake, blob: wav(x, fs), dur: n / fs, url: null });
    btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); openPanel(true); ui();
  }
  function $s(q) { return panel.querySelector(q); }
  function ui() {
    btn.querySelector('span').textContent = rec ? t('stop') : t('rec'); btn.title = rec ? t('stop') : t('rec');
    $s('#cvrH').textContent = t('title'); $s('#cvrHint').textContent = t('hint'); $s('#cvrX').textContent = t('close');
    if (!rec) $s('#cvrT').textContent = '';
    list.innerHTML = takes.length ? '' : '<div class="cvr-none">' + t('none') + '</div>';
    takes.slice().reverse().forEach(function (k) {
      var d = document.createElement('div'); d.className = 'cvr-take';
      d.innerHTML = '<b>' + t('take') + ' ' + k.id + '</b> <small>' + k.dur.toFixed(1) + ' s</small> <button data-a="p">' + t('play') + '</button> <button data-a="w">' + t('wav') + '</button> <button data-a="d" aria-label="' + t('del') + '">' + t('del') + '</button>';
      d.querySelector('[data-a=p]').onclick = function () { if (!k.url) k.url = URL.createObjectURL(k.blob); var a = new Audio(k.url); a.play(); };
      d.querySelector('[data-a=w]').onclick = function () { if (!k.url) k.url = URL.createObjectURL(k.blob); var a = document.createElement('a'); a.href = k.url; a.download = fname(k.id); document.body.appendChild(a); a.click(); a.remove(); };
      d.querySelector('[data-a=d]').onclick = function () { takes = takes.filter(function (q) { return q !== k; }); if (k.url) URL.revokeObjectURL(k.url); ui(); };
      list.appendChild(d);
    });
  }
  function openPanel(v) { panel.hidden = !v; }
  function build() {
    var st = document.createElement('style');
    st.textContent = '#cvr-btn{position:fixed;right:18px;bottom:78px;z-index:9000;display:flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 14px;font:600 13px system-ui,sans-serif;background:#fff;color:#b3214a;box-shadow:0 4px 16px rgba(0,0,0,.18);cursor:pointer}#cvr-btn:before{content:"";width:11px;height:11px;border-radius:50%;background:#d6264f}#cvr-btn.on{background:#d6264f;color:#fff}#cvr-btn.on:before{background:#fff;animation:cvrp 1s infinite}@keyframes cvrp{50%{opacity:.25}}#cvr-panel{position:fixed;right:18px;bottom:128px;z-index:9001;width:min(320px,calc(100vw - 36px));max-height:50vh;overflow:auto;background:#fff;color:#2b1a2b;border-radius:16px;padding:14px;box-shadow:0 10px 34px rgba(0,0,0,.25);font:13px system-ui,sans-serif}#cvr-panel h4{margin:0 0 6px;font-size:14px}#cvr-panel p{margin:0 0 8px;color:#6b5a6b;font-size:12px}.cvr-take{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 0;border-top:1px solid #eee}.cvr-take button,#cvrX{border:1px solid #ddd;background:#fafafa;border-radius:8px;padding:4px 8px;cursor:pointer;font:inherit}.cvr-none{color:#888;padding:6px 0}#cvrT{color:#b3214a;font-weight:600;min-height:1em}@media print{#cvr-btn,#cvr-panel{display:none}}';
    document.head.appendChild(st);
    btn = document.createElement('button'); btn.id = 'cvr-btn'; btn.type = 'button'; btn.setAttribute('aria-pressed', 'false'); btn.innerHTML = '<span></span>';
    panel = document.createElement('div'); panel.id = 'cvr-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog');
    panel.innerHTML = '<h4 id="cvrH"></h4><p id="cvrHint"></p><div id="cvrT" aria-live="polite"></div><div id="cvrList"></div><div style="text-align:right;margin-top:8px"><button id="cvrX" type="button"></button></div>';
    document.body.appendChild(btn); document.body.appendChild(panel); list = panel.querySelector('#cvrList');
    btn.onclick = function () { if (rec) stop(); else { openPanel(true); start(); } };
    panel.querySelector('#cvrX').onclick = function () { openPanel(false); };
    window.addEventListener('cv-lang-changed', ui); ui();
  }
  window.CVRecorder = { start: start, stop: stop, takes: function () { return takes; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
