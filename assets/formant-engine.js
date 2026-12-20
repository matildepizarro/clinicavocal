/* formant-engine.js — análisis de voz en el navegador para Resonancia (formantes) y Protocolo de evaluación.
   Sin dependencias. Todo corre en el equipo del usuario.

   API  (window.CVFormant):
     createAnalyzer(opts)      -> { analyze(frame, fs) }      análisis por cuadro (F0, F1-F3, CPP, nivel, espectro LPC)
     createAccumulator()       -> { add(res), stats() }       estadísticos de una captura (F0, rango, CPP, LTAS, formantes)
     hzToNote(f), hzToSemis(f, ref)

   Método de formantes: preénfasis -> diezmado a ~11 kHz -> ventana Hamming -> autocorrelación ->
   Levinson-Durbin (LPC) -> raíces del polinomio (Durand-Kerner) -> candidatos con ancho de banda razonable.
   Es una estimación para biofeedback: funciona mejor con vocales sostenidas y buena señal. */
(function () {
  'use strict';
  var NOTE_ES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

  function hzToNote(f) {
    if (!(f > 0)) return '—';
    var m = Math.round(69 + 12 * Math.log2(f / 440));
    return NOTE_ES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  }
  function hzToSemis(f, ref) { return 12 * Math.log2(f / (ref || 100)); }

  /* ---------- FFT radix-2 (in-place) ---------- */
  var fftCache = {};
  function fftTables(n) {
    if (fftCache[n]) return fftCache[n];
    var cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), rev = new Uint32Array(n), bits = Math.log2(n) | 0;
    for (var i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    for (var j = 0; j < n; j++) { var r = 0, x = j; for (var b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[j] = r; }
    return (fftCache[n] = { cos: cos, sin: sin, rev: rev });
  }
  function fft(re, im, inverse) {
    var n = re.length, t = fftTables(n), rev = t.rev, i, j, k, size, half, step, a, b, tr, ti, c, s;
    for (i = 0; i < n; i++) { j = rev[i]; if (j > i) { tr = re[i]; re[i] = re[j]; re[j] = tr; tr = im[i]; im[i] = im[j]; im[j] = tr; } }
    for (size = 2; size <= n; size <<= 1) {
      half = size >> 1; step = n / size;
      for (i = 0; i < n; i += size) {
        for (j = i, k = 0; j < i + half; j++, k += step) {
          c = t.cos[k]; s = inverse ? t.sin[k] : -t.sin[k];
          a = j + half;
          tr = re[a] * c - im[a] * s; ti = re[a] * s + im[a] * c;
          re[a] = re[j] - tr; im[a] = im[j] - ti; re[j] += tr; im[j] += ti;
        }
      }
    }
  }

  /* ---------- YIN (F0) ---------- */
  function yin(buf, fs, fmin, fmax) {
    var n = buf.length, tauMin = Math.max(2, Math.floor(fs / fmax)), tauMax = Math.min(n >> 1, Math.floor(fs / fmin));
    var half = n >> 1, d = new Float32Array(tauMax + 2), tau, i, sum, diff, run = 0;
    d[0] = 1;
    for (tau = 1; tau <= tauMax; tau++) {
      sum = 0;
      for (i = 0; i < half; i++) { diff = buf[i] - buf[i + tau]; sum += diff * diff; }
      d[tau] = sum; run += sum; d[tau] = run > 0 ? d[tau] * tau / run : 1;
    }
    var best = -1;
    for (tau = tauMin; tau < tauMax; tau++) {
      if (d[tau] < 0.15) { while (tau + 1 < tauMax && d[tau + 1] < d[tau]) tau++; best = tau; break; }
    }
    if (best < 0) {
      var mv = 1e9; for (tau = tauMin; tau < tauMax; tau++) if (d[tau] < mv) { mv = d[tau]; best = tau; }
      if (mv > 0.35) return { f0: 0, clarity: 1 - Math.min(1, mv) };
    }
    var x0 = best > 1 ? best - 1 : best, x2 = best + 1 < tauMax ? best + 1 : best, bt = best;
    if (x0 !== best && x2 !== best) {
      var s0 = d[x0], s1 = d[best], s2 = d[x2], den = (s0 + s2 - 2 * s1);
      if (Math.abs(den) > 1e-9) bt = best + (s0 - s2) / (2 * den);
    }
    return { f0: fs / bt, clarity: 1 - Math.min(1, d[best]) };
  }

  /* ---------- LPC ---------- */
  function lpc(x, order) {
    var n = x.length, r = new Float64Array(order + 1), i, k, j;
    for (k = 0; k <= order; k++) { var s = 0; for (i = k; i < n; i++) s += x[i] * x[i - k]; r[k] = s; }
    if (r[0] <= 1e-12) return null;
    r[0] *= 1.0001;                                   // regularización
    var a = new Float64Array(order + 1), tmp = new Float64Array(order + 1), e = r[0];
    a[0] = 1;
    for (i = 1; i <= order; i++) {
      var acc = r[i]; for (j = 1; j < i; j++) acc += a[j] * r[i - j];
      var kk = -acc / e;
      for (j = 1; j < i; j++) tmp[j] = a[j] + kk * a[i - j];
      for (j = 1; j < i; j++) a[j] = tmp[j];
      a[i] = kk; e *= (1 - kk * kk);
      if (e <= 0) break;
    }
    return a;
  }
  /* raíces de a(z) = 1 + a1 z^-1 + ... : polinomio z^p + a1 z^(p-1) + ... + ap  (Durand-Kerner) */
  function polyRoots(a, p) {
    var rr = new Float64Array(p), ri = new Float64Array(p), it, i, j;
    for (i = 0; i < p; i++) { var ang = 2 * Math.PI * i / p + 0.4, rad = 0.9; rr[i] = rad * Math.cos(ang); ri[i] = rad * Math.sin(ang); }
    for (it = 0; it < 60; it++) {
      var maxd = 0;
      for (i = 0; i < p; i++) {
        // evaluar polinomio en root i (Horner) con coeficientes 1, a1..ap
        var pr = 1, pi = 0, zr = rr[i], zi = ri[i], t;
        for (j = 1; j <= p; j++) { t = pr * zr - pi * zi + a[j]; pi = pr * zi + pi * zr; pr = t; }
        var dr = 1, di = 0, u;
        for (j = 0; j < p; j++) {
          if (j === i) continue;
          var xr = zr - rr[j], xi = zi - ri[j];
          u = dr * xr - di * xi; di = dr * xi + di * xr; dr = u;
        }
        var den = dr * dr + di * di; if (den < 1e-30) continue;
        var qr = (pr * dr + pi * di) / den, qi = (pi * dr - pr * di) / den;
        rr[i] -= qr; ri[i] -= qi;
        var m = Math.abs(qr) + Math.abs(qi); if (m > maxd) maxd = m;
      }
      if (maxd < 1e-7) break;
    }
    return { re: rr, im: ri };
  }

  /* ---------- Analizador por cuadros ---------- */
  function createAnalyzer(opts) {
    opts = opts || {};
    var fMinF0 = opts.f0Min || 65, fMaxF0 = opts.f0Max || 700;
    var lastEnv = null;
    function decimate(frame, fs, factor) {
      var n = Math.floor(frame.length / factor), out = new Float32Array(n), i, k, s;
      for (i = 0; i < n; i++) { s = 0; for (k = 0; k < factor; k++) s += frame[i * factor + k]; out[i] = s / factor; }
      return out;
    }
    function analyze(frame, fs) {
      var n = frame.length, i, rms = 0;
      for (i = 0; i < n; i++) rms += frame[i] * frame[i];
      rms = Math.sqrt(rms / n);
      var db = 20 * Math.log10(rms + 1e-9);
      var res = { rms: rms, db: db, voiced: false, f0: 0, clarity: 0, f1: 0, f2: 0, f3: 0, cpp: NaN, env: null, spec: null, fsEnv: 0 };
      if (db < (opts.minDb !== undefined ? opts.minDb : -55)) return res;

      var py = yin(frame, fs, fMinF0, fMaxF0);
      res.f0 = py.f0; res.clarity = py.clarity;
      res.voiced = py.f0 > 0 && py.clarity > 0.6;

      // espectro de potencia (para LTAS y CPP), ventana Hann de 2048
      var N = 2048; if (n < N) N = 1024;
      var re = new Float32Array(N), im = new Float32Array(N), off = n - N;
      for (i = 0; i < N; i++) re[i] = frame[off + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
      fft(re, im, false);
      var half = N >> 1, pw = new Float32Array(half);
      for (i = 0; i < half; i++) pw[i] = re[i] * re[i] + im[i] * im[i] + 1e-12;
      res.spec = pw; res.specFs = fs; res.specN = N;
      if (res.voiced && opts.cpp !== false) res.cpp = cpp(pw, N, fs, py.f0);

      // LPC / formantes
      var factor = Math.max(1, Math.round(fs / 11025)), fsd = fs / factor;
      var x = decimate(frame, fs, factor), m = x.length, w = new Float32Array(m);
      var prev = 0;
      for (i = 0; i < m; i++) { var cur = x[i]; w[i] = (cur - 0.97 * prev) * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (m - 1))); prev = cur; }
      var order = Math.round(fsd / 1000) + 2; if (order % 2) order++;
      var a = lpc(w, order);
      if (!a) return res;
      // envolvente LPC 0..5500 Hz
      var K = 200, maxF = Math.min(5500, fsd / 2 - 100), env = new Float32Array(K);
      for (var k = 0; k < K; k++) {
        var ww = 2 * Math.PI * (k / (K - 1)) * maxF / fsd, er = 1, ei = 0;
        for (var q = 1; q <= order; q++) { er += a[q] * Math.cos(ww * q); ei -= a[q] * Math.sin(ww * q); }
        env[k] = -10 * Math.log10(er * er + ei * ei + 1e-12);
      }
      res.env = env; res.envMaxHz = maxF;
      if (!res.voiced) return res;
      var rts = polyRoots(a, order), cand = [];
      for (i = 0; i < order; i++) {
        if (rts.im[i] <= 0.01) continue;
        var mag = Math.sqrt(rts.re[i] * rts.re[i] + rts.im[i] * rts.im[i]);
        if (mag >= 1) continue;
        var fz = Math.atan2(rts.im[i], rts.re[i]) * fsd / (2 * Math.PI), bw = -Math.log(mag) * fsd / Math.PI;
        if (fz > 180 && fz < maxF && bw < 450) cand.push({ f: fz, bw: bw });
      }
      cand.sort(function (p, q) { return p.f - q.f; });
      res.cands = cand;
      // asignación simple: F1 = 1.º candidato > 200 Hz, F2, F3 siguientes
      if (cand.length >= 1) res.f1 = cand[0].f;
      if (cand.length >= 2) res.f2 = cand[1].f;
      if (cand.length >= 3) res.f3 = cand[2].f;
      if (res.f1 && res.f1 < 200) { res.f1 = 0; }
      return res;
    }
    return { analyze: analyze };
  }

  /* CPP aproximado (sin suavizado): pico cepstral frente a la recta de regresión */
  function cpp(pw, N, fs, f0) {
    var half = pw.length, re = new Float32Array(N), im = new Float32Array(N), i;
    for (i = 0; i < half; i++) re[i] = 10 * Math.log10(pw[i]);
    for (i = 1; i < half; i++) re[N - i] = re[i];
    fft(re, im, true);
    var q0 = Math.max(3, Math.floor(fs / 400)), q1 = Math.min(half - 2, Math.ceil(fs / 60));
    var best = -1e9, bq = q0, sx = 0, sy = 0, sxx = 0, sxy = 0, cnt = 0;
    for (i = q0; i <= q1; i++) {
      var v = re[i] / N; if (v > best) { best = v; bq = i; }
      sx += i; sy += v; sxx += i * i; sxy += i * v; cnt++;
    }
    var den = cnt * sxx - sx * sx; if (!cnt || Math.abs(den) < 1e-9) return NaN;
    var slope = (cnt * sxy - sx * sy) / den, icpt = (sy - slope * sx) / cnt;
    return best - (icpt + slope * bq);
  }

  /* ---------- Acumulador de capturas ---------- */
  function median(arr) { if (!arr.length) return NaN; var s = arr.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function pct(arr, p) { if (!arr.length) return NaN; var s = arr.slice().sort(function (a, b) { return a - b; }); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]; }
  function mean(arr) { if (!arr.length) return NaN; var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s / arr.length; }
  function sd(arr) { if (arr.length < 2) return NaN; var m = mean(arr), s = 0; for (var i = 0; i < arr.length; i++) s += (arr[i] - m) * (arr[i] - m); return Math.sqrt(s / (arr.length - 1)); }

  function createAccumulator() {
    var f0 = [], f1 = [], f2 = [], f3 = [], cpps = [], dbs = [], frames = 0, voiced = 0, ltas = null, ltasN = 0, specFs = 0, specN = 0;
    function add(r) {
      frames++;
      if (!r || !r.voiced) return;
      voiced++;
      f0.push(r.f0); dbs.push(r.db);
      if (r.f1 && r.f2 && r.f3 && r.f1 < r.f2 && r.f2 < r.f3) { f1.push(r.f1); f2.push(r.f2); f3.push(r.f3); }
      if (isFinite(r.cpp)) cpps.push(r.cpp);
      if (r.spec) {
        if (!ltas) { ltas = new Float64Array(r.spec.length); specFs = r.specFs; specN = r.specN; }
        if (ltas.length === r.spec.length) { for (var i = 0; i < ltas.length; i++) ltas[i] += r.spec[i]; ltasN++; }
      }
    }
    function stats() {
      var o = { frames: frames, voicedFrames: voiced, voicedPct: frames ? 100 * voiced / frames : 0 };
      o.f0Mean = mean(f0); o.f0Median = median(f0); o.f0Sd = sd(f0);
      o.f0P5 = pct(f0, 0.05); o.f0P95 = pct(f0, 0.95); o.f0Min = pct(f0, 0.0); o.f0Max = pct(f0, 1.0);
      o.f0RangeSt = (f0.length > 3) ? 12 * Math.log2(o.f0P95 / o.f0P5) : NaN;
      o.f0SdSt = (f0.length > 3) ? sd(f0.map(function (v) { return 12 * Math.log2(v / 100); })) : NaN;
      o.f1 = median(f1); o.f2 = median(f2); o.f3 = median(f3); o.formantN = f1.length;
      o.cpp = mean(cpps); o.dbMean = mean(dbs);
      o.alphaRatio = NaN; o.ltasSlope = NaN;
      if (ltas && ltasN) {
        var bin = specFs / specN, db = new Float64Array(ltas.length), i;
        for (i = 0; i < ltas.length; i++) db[i] = 10 * Math.log10(ltas[i] / ltasN + 1e-12);
        var lowE = 0, highE = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, c = 0;
        for (i = 1; i < ltas.length; i++) {
          var hz = i * bin, p = ltas[i] / ltasN;
          if (hz >= 50 && hz < 1000) lowE += p; else if (hz >= 1000 && hz <= 5000) highE += p;
          if (hz >= 100 && hz <= 5000) { var kh = hz / 1000; sx += kh; sy += db[i]; sxx += kh * kh; sxy += kh * db[i]; c++; }
        }
        if (lowE > 0 && highE > 0) o.alphaRatio = 10 * Math.log10(highE / lowE);
        var den = c * sxx - sx * sx; if (c > 5 && Math.abs(den) > 1e-9) o.ltasSlope = (c * sxy - sx * sy) / den;
      }
      return o;
    }
    return { add: add, stats: stats, f0Series: function () { return f0; } };
  }

  window.CVFormant = { createAnalyzer: createAnalyzer, createAccumulator: createAccumulator, hzToNote: hzToNote, hzToSemis: hzToSemis, _fft: fft, _yin: yin, _median: median };
})();
