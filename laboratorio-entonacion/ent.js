/* Laboratorio de entonación: graba una frase, dibuja el contorno de F0 (en semitonos respecto de la mediana) y mide rango, variación y dirección del final.
   Sin puntaje de género. Guarda solo números en cv-entona-v1 (nube); el audio se puede escuchar/exportar en WAV pero no se guarda. */
(function () {
  'use strict';
  var KEY = 'cv-entona-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function L() { try { return localStorage.getItem('cv-lang') || 'es'; } catch (e) { return 'es'; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var TY = window.ENT_TYPES, idx = {}, cur = null, take = null, busy = false;
  TY.forEach(function (t) { idx[t.k] = 0; });
  function type() { return TY.filter(function (t) { return t.k === $('#ptype').value; })[0] || TY[0]; }
  function phrase() { var o = $('#own').value.trim(); if (o) return o; var t = type(); return t.p[idx[t.k] % t.p.length]; }
  function showPhrase() { var t = type(); $('#phrase').textContent = phrase(); $('#typeHint').textContent = t.h[L()] || t.h.es; }
  function types() { $('#ptype').innerHTML = TY.map(function (t) { return '<option value="' + t.k + '">' + esc(t[L()] || t.es) + '</option>'; }).join(''); }
  function st(f, m) { return 12 * Math.log2(f / m); }
  function pct(a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * p)))]; }
  function med(a) { return pct(a, 0.5); }
  function analyze(x, fs) {
    var r = CVVoice.analyze(x, fs), c = (r.contour || []).slice();
    if (c.length < 12) return null;
    var m0 = med(c.map(function (p) { return p[1]; }));
    c = c.filter(function (p) { return Math.abs(st(p[1], m0)) < 14; }); // descarta saltos de octava del detector
    if (c.length < 12) return null;
    var f = c.map(function (p) { return p[1]; }), m = med(f), s = f.map(function (v) { return st(v, m); });
    var mean = s.reduce(function (a, b) { return a + b; }, 0) / s.length, sd = Math.sqrt(s.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / s.length);
    var lo = pct(f, 0.05), hi = pct(f, 0.95), t1 = c[c.length - 1][0], e1 = [], e0 = [];
    c.forEach(function (p) { if (p[0] > t1 - 0.3) e1.push(st(p[1], m)); else if (p[0] > t1 - 0.7) e0.push(st(p[1], m)); });
    var end = e1.length >= 3 && e0.length >= 3 ? Math.round((med(e1) - med(e0)) * 10) / 10 : null;
    return { contour: c, m: m, f0: Math.round(m), lo: Math.round(lo), hi: Math.round(hi), rangeSt: Math.round(12 * Math.log2(hi / lo) * 10) / 10, sd: Math.round(sd * 10) / 10, end: end, endDir: end == null ? '' : end >= 1.5 ? 'up' : end <= -1.5 ? 'down' : 'flat', dur: r.dur, t0: c[0][0], t1: t1 };
  }
  function draw(a) {
    var cv = $('#cv'), g = cv.getContext('2d'), W = cv.width, H = cv.height, css = getComputedStyle(document.documentElement);
    g.clearRect(0, 0, W, H); var span = 12, mid = H / 2;
    g.strokeStyle = 'rgba(128,128,128,.25)'; g.fillStyle = 'rgba(128,128,128,.7)'; g.font = '11px sans-serif'; g.lineWidth = 1;
    for (var s = -span; s <= span; s += 6) { var y = mid - s / span * (H / 2 - 14); g.beginPath(); g.moveTo(36, y); g.lineTo(W, y); g.stroke(); g.fillText((s > 0 ? '+' : '') + s + ' st', 2, y + 4); }
    var t0 = a.t0 - 0.1, t1 = a.t1 + 0.1; g.strokeStyle = '#d6427a'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); var prev = -1;
    a.contour.forEach(function (p) { var x = 36 + (p[0] - t0) / (t1 - t0) * (W - 44), y = mid - Math.max(-span, Math.min(span, st(p[1], a.m))) / span * (H / 2 - 14); if (prev < 0 || p[0] - prev > 0.12) g.moveTo(x, y); else g.lineTo(x, y); prev = p[0]; });
    g.stroke();
  }
  function metrics(a) {
    var dir = a.endDir ? tt('end_' + a.endDir) + ' (' + (a.end > 0 ? '+' : '') + a.end + ' st)' : '—';
    $('#met').innerHTML = [['F0 ' + tt('median'), a.f0 + ' Hz'], [tt('range'), a.rangeSt + ' st'], [tt('var'), a.sd + ' st'], [tt('endDir'), dir]].map(function (m) { return '<div><b>' + esc(m[1]) + '</b><span>' + esc(m[0]) + '</span></div>'; }).join('');
    var base = load().filter(function (e) { return (e.patient || '').toLowerCase() === $('#patient').value.trim().toLowerCase() && e.type === type().k; }).sort(function (x, y) { return x.ts < y.ts ? -1 : 1; })[0];
    $('#cmp').textContent = base ? tt('vsBase').replace('{r}', (a.rangeSt - base.rangeSt > 0 ? '+' : '') + Math.round((a.rangeSt - base.rangeSt) * 10) / 10).replace('{d}', base.ts.slice(0, 10)) : tt('firstTake');
  }
  function go() {
    if (busy) return; busy = true; var b = $('#go'), s = $('#st'), D = +$('#dur').value; b.disabled = true; $('#phrase').focus();
    var n = 3; s.textContent = tt('ready') + ' ' + n;
    var iv = setInterval(function () { n--; if (n > 0) { s.textContent = tt('ready') + ' ' + n; return; } clearInterval(iv); s.textContent = tt('speak');
      CVCapture.record(D, function (t) { s.textContent = tt('speak') + ' ' + Math.max(0, D - Math.floor(t)) + ' s'; }).then(function (r) {
        busy = false; b.disabled = false; var a = analyze(r.x, r.fs); take = { x: r.x, fs: r.fs };
        if (!a) { s.textContent = tt('noVoice'); return; } s.textContent = '✔'; cur = a; $('#resCard').hidden = false; draw(a); metrics(a); $('#saved').textContent = '';
        $('#resCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, function () { busy = false; b.disabled = false; s.textContent = tt('errMic'); }); }, 900);
  }
  function wavBlob() {
    var x = take.x, n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), i; function w(o, q) { for (var k = 0; k < q.length; k++) v.setUint8(o + k, q.charCodeAt(k)); }
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, take.fs, true); v.setUint32(28, take.fs * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) { var q = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, q < 0 ? q * 0x8000 : q * 0x7fff, true); }
    return new Blob([buf], { type: 'audio/wav' });
  }
  function save() {
    var p = $('#patient').value.trim(); if (!p) { $('#saved').textContent = '⚠ ' + tt('needName'); $('#patient').focus(); return; } if (!cur) return;
    var a = load(); a.push({ id: 'e' + Date.now().toString(36), patient: p, ts: new Date().toISOString(), type: type().k, phrase: phrase(), f0: cur.f0, lo: cur.lo, hi: cur.hi, rangeSt: cur.rangeSt, sd: cur.sd, end: cur.end, endDir: cur.endDir, dur: Math.round(cur.dur * 10) / 10 });
    store(a); $('#saved').textContent = '✔ ' + tt('saved'); hist();
  }
  function hist() {
    var p = $('#patient').value.trim().toLowerCase(), l = load().filter(function (e) { return !p || (e.patient || '').toLowerCase() === p; });
    var rows = [[tt('lblType'), 'n', 'F0 ' + tt('median'), tt('range') + ' (st)', tt('var') + ' (st)', tt('endDir') + ' (st)']];
    TY.forEach(function (t) { var e = l.filter(function (x) { return x.type === t.k; }); if (!e.length) return; function av(k) { var v = e.map(function (x) { return x[k]; }).filter(function (q) { return q != null; }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : '—'; } rows.push([t[L()] || t.es, e.length, av('f0'), av('rangeSt'), av('sd'), av('end')]); });
    $('#hist').innerHTML = rows.length > 1 ? rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') : '<tr><td>' + esc(tt('empty')) + '</td></tr>';
  }
  function csv() {
    var rows = [['fecha', 'persona', 'tipo', 'frase', 'F0_Hz', 'F0_p5', 'F0_p95', 'rango_st', 'variacion_st', 'final_st', 'final_dir']].concat(load().map(function (e) { return [e.ts, e.patient, e.type, e.phrase, e.f0, e.lo, e.hi, e.rangeSt, e.sd, e.end, e.endDir]; }));
    var t = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = 'entonacion.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  function init() {
    try { $('#pl').innerHTML = CVPatient.known().map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); } catch (e) {}
    types(); showPhrase(); if (window.CVMic) CVMic.mount('#micHost'); hist();
    $('#ptype').onchange = function () { $('#own').value = ''; showPhrase(); };
    $('#own').oninput = showPhrase;
    $('#next').onclick = function () { var t = type(); idx[t.k]++; $('#own').value = ''; showPhrase(); };
    $('#prev').onclick = function () { var t = type(); idx[t.k] = (idx[t.k] + t.p.length - 1) % t.p.length; $('#own').value = ''; showPhrase(); };
    $('#say').onclick = function () { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(phrase()); u.lang = tt('speechLang'); speechSynthesis.speak(u); } catch (e) {} };
    $('#go').onclick = go; $('#save').onclick = save; $('#csv').onclick = csv;
    $('#play').onclick = function () { if (take) { var a = new Audio(URL.createObjectURL(wavBlob())); a.play(); } };
    $('#wavb').onclick = function () { if (!take) return; var a = document.createElement('a'); a.href = URL.createObjectURL(wavBlob()); a.download = 'entonacion_' + type().k + '_' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.wav'; document.body.appendChild(a); a.click(); a.remove(); };
    $('#patient').addEventListener('change', hist);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    window.addEventListener('cv-lang-changed', function () { var v = $('#ptype').value; types(); $('#ptype').value = v; showPhrase(); hist(); });
    hist();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
