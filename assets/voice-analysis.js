/* voice-analysis.js — análisis de una vocal sostenida grabada (estilo Praat, aproximado) + WAV + espectrograma.
   Requiere formant-engine.js (CVFormant). Todo corre en el navegador.

   CVVoice.analyze(x, fs)  -> { dur, seg:[t0,t1], f0Mean, f0Median, f0Sd, f1, f2, f3, cpp, dbMean, jitter, shimmer, hnr,
                                voicedPct, contour:[[t,f0]], flags:[...] }
   CVVoice.wav(x, fs)      -> ArrayBuffer (WAV PCM 16 bit mono)
   CVVoice.fromWav(buf)    -> { x:Float32Array, fs }
   CVVoice.draw(canvas, x, fs, res, opts) -> dibuja forma de onda + espectrograma + contorno de tono

   Jitter, shimmer y HNR se estiman con detección de ciclos propia: sirven para comparar a una misma persona
   entre sesiones, no son valores equivalentes a los de Praat ni sustituyen un análisis clínico. */
(function () {
  'use strict';
  var eng = null;
  function E() { return eng || (eng = CVFormant.createAnalyzer({ minDb: -65 })); }
  function med(a) { if (!a.length) return NaN; var b = a.slice().sort(function (p, q) { return p - q; }); var m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
  function mean(a) { if (!a.length) return NaN; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function sd(a) { if (a.length < 2) return NaN; var m = mean(a), s = 0; for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return Math.sqrt(s / (a.length - 1)); }

  /* paso bajo simple (media móvil doble) para localizar picos de ciclo */
  function smooth(x, n) { var y = new Float32Array(x.length), acc = 0, i; for (i = 0; i < x.length; i++) { acc += x[i]; if (i >= n) acc -= x[i - n]; y[i] = acc / Math.min(i + 1, n); } return y; }

  function cycles(x, fs, i0, i1, f0) {
    var T0 = fs / f0, w = Math.max(2, Math.round(T0 / 8)), s = smooth(smooth(x, w), w), lag = w, i, peaks = [];
    // primer pico: máximo en el primer periodo del segmento
    var a = i0 + Math.round(T0), best = a, bv = -1e9;
    for (i = i0; i < Math.min(i1, a); i++) if (s[i + lag] > bv) { bv = s[i + lag]; best = i; }
    var p = best;
    peaks.push(p);
    while (true) {
      var lo = Math.round(p + 0.78 * T0), hi = Math.round(p + 1.22 * T0);
      if (hi + lag >= i1) break;
      var q = lo, qv = -1e9;
      for (i = lo; i <= hi; i++) if (s[i + lag] > qv) { qv = s[i + lag]; q = i; }
      // interpolación parabólica
      var y0 = s[q - 1 + lag], y1 = s[q + lag], y2 = s[q + 1 + lag], d = (y0 - 2 * y1 + y2), off = d !== 0 ? 0.5 * (y0 - y2) / d : 0;
      peaks.push(q + Math.max(-.5, Math.min(.5, off)));
      p = q;
    }
    return peaks;
  }
  function jitShim(x, fs, i0, i1, f0) {
    var pk = cycles(x, fs, i0, i1, f0), per = [], amp = [], i, k;
    for (i = 0; i < pk.length - 1; i++) {
      var a = Math.floor(pk[i]), b = Math.floor(pk[i + 1]), mx = -1e9, mn = 1e9;
      for (k = a; k < b; k++) { if (x[k] > mx) mx = x[k]; if (x[k] < mn) mn = x[k]; }
      per.push(pk[i + 1] - pk[i]); amp.push(mx - mn);
    }
    // descarta ciclos fuera de ±30 % de la mediana (errores de detección)
    var mp = med(per), P = [], A = [];
    for (i = 0; i < per.length; i++) if (Math.abs(per[i] - mp) < 0.3 * mp) { P.push(per[i]); A.push(amp[i]); }
    if (P.length < 8) return { jitter: NaN, shimmer: NaN, n: P.length };
    var sj = 0, ss = 0;
    for (i = 0; i < P.length - 1; i++) { sj += Math.abs(P[i] - P[i + 1]); ss += Math.abs(A[i] - A[i + 1]); }
    return { jitter: 100 * (sj / (P.length - 1)) / mean(P), shimmer: 100 * (ss / (A.length - 1)) / mean(A), n: P.length };
  }
  /* HNR por autocorrelación normalizada (Boersma 1993), promedio de ventanas de 40 ms */
  function hnr(x, fs, i0, i1, f0) {
    var N = Math.round(0.04 * fs), T = fs / f0, vals = [], hop = Math.round(N / 2), i, k, w = new Float32Array(N);
    for (i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    var wr = []; var lagMax = Math.ceil(T * 1.15) + 1;
    // autocorrelación de la ventana (para corregir)
    var w0 = 0; for (i = 0; i < N; i++) w0 += w[i] * w[i];
    for (var l = 0; l <= lagMax; l++) { var s = 0; for (i = 0; i + l < N; i++) s += w[i] * w[i + l]; wr[l] = s / w0; }
    for (var st = i0; st + N < i1; st += hop) {
      var fr = new Float32Array(N), m = 0; for (i = 0; i < N; i++) m += x[st + i]; m /= N;
      for (i = 0; i < N; i++) fr[i] = (x[st + i] - m) * w[i];
      var r0 = 0; for (i = 0; i < N; i++) r0 += fr[i] * fr[i];
      if (r0 < 1e-10) continue;
      var best = 0, lo = Math.floor(T * 0.9), hi = Math.ceil(T * 1.1);
      for (var lg = lo; lg <= hi; lg++) { var rr = 0; for (i = 0; i + lg < N; i++) rr += fr[i] * fr[i + lg]; rr = (rr / r0) / (wr[lg] || 1); if (rr > best) best = rr; }
      best = Math.min(0.9999, Math.max(0.0001, best));
      vals.push(10 * Math.log10(best / (1 - best)));
    }
    return vals.length ? med(vals) : NaN;
  }

  function analyze(x, fs) {
    var N = 2048, hop = Math.round(fs * 0.012), e = E(), frames = [], i;
    var res = { dur: x.length / fs, fs: fs, flags: [] };
    var peak = 0; for (i = 0; i < x.length; i++) { var v = Math.abs(x[i]); if (v > peak) peak = v; }
    res.peak = peak; if (peak >= 0.98) res.flags.push('clip');
    for (var st = 0; st + N <= x.length; st += hop) {
      var r = e.analyze(x.subarray(st, st + N), fs);
      frames.push({ t: (st + N / 2) / fs, f0: r.voiced ? r.f0 : 0, f1: r.f1, f2: r.f2, f3: r.f3, cpp: r.cpp, db: r.db });
    }
    res.contour = frames.filter(function (f) { return f.f0 > 0; }).map(function (f) { return [f.t, f.f0]; });
    res.voicedPct = frames.length ? 100 * res.contour.length / frames.length : 0;
    if (res.dur < 1.5) res.flags.push('short');
    if (res.contour.length < 8) { res.flags.push('novoice'); return res; }
    // tramo más estable: ventana deslizante de ~1,5 s (o todo si es más corto) con menor variación de F0
    var win = Math.min(frames.length, Math.round(1.5 / (hop / fs))), best = 0, bs = 1e9;
    for (var a = 0; a + win <= frames.length; a += Math.max(1, win >> 3)) {
      var f = [], un = 0;
      for (var k = a; k < a + win; k++) { if (frames[k].f0 > 0) f.push(12 * Math.log2(frames[k].f0 / 100)); else un++; }
      if (f.length < win * 0.6) continue;
      var score = sd(f) + un / win * 3;
      if (score < bs) { bs = score; best = a; }
    }
    if (bs === 1e9) { best = 0; win = frames.length; res.flags.push('unstable'); }
    var seg = frames.slice(best, best + win), voiced = seg.filter(function (f) { return f.f0 > 0; });
    var f0s = voiced.map(function (f) { return f.f0; });
    res.seg = [seg[0].t - N / 2 / fs, seg[seg.length - 1].t + N / 2 / fs];
    res.f0Mean = mean(f0s); res.f0Median = med(f0s); res.f0Sd = sd(f0s);
    var fm = function (key) { var a2 = voiced.filter(function (f) { return f.f1 && f.f2 && f.f3 && f.f1 < f.f2 && f.f2 < f.f3; }).map(function (f) { return f[key]; }); return med(a2); };
    res.f1 = fm('f1'); res.f2 = fm('f2'); res.f3 = fm('f3');
    res.cpp = mean(voiced.map(function (f) { return f.cpp; }).filter(isFinite));
    res.dbMean = mean(voiced.map(function (f) { return f.db; }));
    var i0 = Math.max(0, Math.floor(res.seg[0] * fs)), i1 = Math.min(x.length, Math.floor(res.seg[1] * fs));
    var js = jitShim(x, fs, i0, i1, res.f0Median);
    res.jitter = js.jitter; res.shimmer = js.shimmer; res.cycles = js.n;
    res.hnr = hnr(x, fs, i0, i1, res.f0Median);
    if (res.dbMean < -42) res.flags.push('quiet');
    if (res.f0Sd / res.f0Mean > 0.06) res.flags.push('unstable');
    if (res.seg[1] - res.seg[0] < 0.8) res.flags.push('short');
    return res;
  }

  /* ---------- WAV ---------- */
  function wav(x, fs) {
    var n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), i;
    function s(o, t) { for (var k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, fs, true); v.setUint32(28, fs * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) { var q = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, q < 0 ? q * 0x8000 : q * 0x7fff, true); }
    return buf;
  }
  function fromWav(buf) {
    var v = new DataView(buf), fs = v.getUint32(24, true), n = (buf.byteLength - 44) >> 1, x = new Float32Array(n);
    for (var i = 0; i < n; i++) x[i] = v.getInt16(44 + i * 2, true) / 0x8000;
    return { x: x, fs: fs };
  }

  /* ---------- dibujo: onda + espectrograma + tono ---------- */
  function draw(cv, x, fs, res, o) {
    o = o || {}; var dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = cv.clientHeight || 220;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--muted').trim() || '#888', ac = css.getPropertyValue('--accent').trim() || '#d6619a';
    var hw = Math.round(H * 0.22), hs = H - hw - 4;
    // onda
    g.fillStyle = 'rgba(128,128,160,.10)'; g.fillRect(0, 0, W, hw);
    g.strokeStyle = ac; g.lineWidth = 1; g.beginPath();
    var step = Math.max(1, Math.floor(x.length / W));
    for (var px = 0; px < W; px++) { var a = px * step, mx = -1, mn = 1; for (var k = a; k < Math.min(x.length, a + step); k++) { if (x[k] > mx) mx = x[k]; if (x[k] < mn) mn = x[k]; } g.moveTo(px + .5, hw / 2 - mx * hw / 2); g.lineTo(px + .5, hw / 2 - mn * hw / 2); }
    g.stroke();
    // espectrograma de banda ancha (ventana ~6 ms)
    var Nf = fs > 30000 ? 512 : 256, fmax = 5000, nb = Math.round(fmax / (fs / Nf)), hopS = Math.max(1, Math.floor(x.length / W / 1)), img = g.createImageData(W, hs), cols = W;
    var re = new Float32Array(Nf), im = new Float32Array(Nf), dbs = [], z, mxdb = -1e9;
    var spec = [];
    for (var c = 0; c < cols; c++) {
      var c0 = Math.floor(c * x.length / cols) - Nf / 2; for (z = 0; z < Nf; z++) { var idx = c0 + z; re[z] = (idx >= 0 && idx < x.length ? x[idx] : 0) * (0.54 - 0.46 * Math.cos(2 * Math.PI * z / (Nf - 1))); im[z] = 0; }
      CVFormant._fft(re, im, false);
      var col = new Float32Array(nb); for (z = 0; z < nb; z++) { col[z] = 10 * Math.log10(re[z] * re[z] + im[z] * im[z] + 1e-12); if (col[z] > mxdb) mxdb = col[z]; }
      spec.push(col);
    }
    var range = o.range || 55;
    for (c = 0; c < cols; c++) for (var yy = 0; yy < hs; yy++) {
      var bi = Math.min(nb - 1, Math.floor((1 - yy / hs) * nb)), d = (spec[c][bi] - (mxdb - range)) / range, lum = 255 - Math.round(Math.max(0, Math.min(1, d)) * 255), p = (yy * W + c) * 4;
      img.data[p] = lum; img.data[p + 1] = lum; img.data[p + 2] = lum; img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, hw + 4);
    // contorno de F0 y marcas
    var dur = x.length / fs;
    if (res && res.contour) {
      g.fillStyle = ac; var fy = function (f) { return hw + 4 + hs * (1 - f / fmax); };
      res.contour.forEach(function (p2) { g.beginPath(); g.arc(p2[0] / dur * W, fy(p2[1]), 2, 0, 7); g.fill(); });
    }
    if (res && res.seg) { g.strokeStyle = 'rgba(255,140,0,.9)'; g.lineWidth = 1.5; g.setLineDash([4, 3]); [res.seg[0], res.seg[1]].forEach(function (t) { g.beginPath(); g.moveTo(t / dur * W, 0); g.lineTo(t / dur * W, H); g.stroke(); }); g.setLineDash([]); }
    g.fillStyle = ink; g.font = '10px sans-serif';
    for (var f = 1000; f < fmax; f += 1000) g.fillText((f / 1000) + ' kHz', 3, hw + 4 + hs * (1 - f / fmax) - 2);
  }

  window.CVVoice = { analyze: analyze, wav: wav, fromWav: fromWav, draw: draw };
})();
