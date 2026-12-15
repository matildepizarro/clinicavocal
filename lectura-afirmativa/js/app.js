/* ============================================================
   Lectura afirmativa — aplicación (interfaz + seguimiento de lectura)
   Depende de (en este orden): text.js, pitch.js, capture.js,
   advanced.js, whisper.js, y de ../assets/i18n-engine.js (CV_I18N)
   y ../assets/shared.js (downloadCsv).

   Cambios de rendimiento frente a la versión original:
   · Whisper y SwiftF0/Silero corren en Web Workers (no congelan la UI).
   · Un único AudioWorklet con bloques de 1024 muestras.
   · YIN diezmado + salida temprana (js/pitch.js).
   · Referencias DOM en caché y escrituras solo cuando el valor cambia.
   · Pintado de sílabas limitado a ~10 Hz y solo si cambia la clase.
   · Guardado de ajustes solo si hubo cambios.
   ============================================================ */
(function () {
  'use strict';

  const { syl, norm, stress, sim } = window.VAText;
  const { detect, med } = window.VAPitch;

  // ---------- utilidades ----------
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const T = (k, v) => {
    let s = window.CV_I18N ? window.CV_I18N.t(k) : k;
    if (v) for (const n in v) s = s.split('{' + n + '}').join(v[n]);
    return s;
  };
  const tr = (k, fallback) => { const s = T(k); return s === k ? fallback : s; };

  // Texto traducible "vivo": se vuelve a traducir cuando cambia el idioma.
  const DY = new Set();
  function tx(e, k, v) {
    const sig = k ? k + (v ? JSON.stringify(v) : '') : '';
    if (e._sig === sig) return;
    e._sig = sig; e._k = k ? [k, v] : null;
    e.textContent = k ? T(k, v) : '';
    if (k) DY.add(e); else DY.delete(e);
  }
  function raw(e, s) {
    if (e._sig === 'r' + s) return;
    e._sig = 'r' + s; e._k = null; DY.delete(e); e.textContent = s;
  }
  const E = {};
  ['go', 'msg', 'hd', 'tag', 'reader', 'chips', 'tabs', 'desc', 'sum', 'sumb', 'nn', 'nf', 'ns', 'tn', 'needle', 'zone', 'meter', 'lv', 'gt',
    'rv', 'sv', 'gv', 'hold', 'perm', 'dev', 'calm', 'useC', 'mnote', 'tm', 'tgo', 'tw', 'twd', 'tc', 'cv', 'mine', 'lo', 'hi', 'range', 'band',
    'sens', 'gain', 'ns2', 'adv', 'lang', 'eng', 'wm', 'loc', 'auto', 'strict', 'piano']
    .forEach(id => { E[id] = document.getElementById(id); });
  const setW = (e, p, v) => { if (e['_' + p] !== v) { e['_' + p] = v; e.style[p] = v; } };

  // ---------- estado ----------
  let LV = {}, fr = [], WT = null, fp = 0, curP = null, lastF = 0, an2, b2, gU = .01, nf = 0, vp = 0;
  const S = {
    lv: 'palabras', ix: 0, tm: 69 + 12 * Math.log2(Math.sqrt(180 * 220) / 440), range: 6 * Math.log2(220 / 180),
    sens: 6, floor: .002, run: false, strict: false, adv: false, local: false, noTrack: false, lo: 0, hi: 0, sp: 6
  };
  const NN = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const nm = m => NN[m % 12] + (Math.floor(m / 12) - 1), fq = m => 440 * 2 ** ((m - 69) / 12);
  let ctx, stream, srcNode, an, buf, raf, words = [], cw = 0, cs = 0, rec, sess = 0, heard = 0, vFr = 0, vWord = -1, hold, cal = null,
    hist = [], lastV = 0, gate = .012, gN, flat = [], wst = [], g = 0, armed = true, trace = [], wordT = [], t0 = 0, bad = 0, test = null,
    tests = [], P = { dip: .62, rise: 1.3, gap: 110, sil: 350 }, det, actEl = null, lastPaint = 0, meterW = 0, showing = '';
  const AC = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };

  // ---------- detector de núcleos silábicos por energía ----------
  class Det {
    constructor(p) { this.p = p; this.reset(); }
    reset() { this.env = 0; this.pk = 0; this.dip = false; this.vl = 0; this.last = -1e9; this.lv = -1e9; this.arm = true; }
    push(t, rms, gate) {
      const p = this.p;
      this.env = this.env * .6 + rms * .4;
      const e = this.env, v = rms > gate;
      if (v) this.lv = t;
      if (e > this.pk) this.pk = e; else this.pk *= .99;
      if (!this.dip && this.pk > gate * 1.4 && e < this.pk * p.dip) { this.dip = true; this.vl = e; }
      if (this.dip) {
        this.vl = Math.min(this.vl, e);
        if (e > this.vl * p.rise + gate * .15 && e > gate && t - this.last > p.gap) { this.dip = false; this.pk = e; this.last = t; return true; }
      }
      if (t - this.lv > p.sil) { this.dip = false; this.pk = 0; this.arm = true; }
      if (this.arm && v && e > gate) { this.arm = false; this.last = t; return true; }
      return false;
    }
  }
  det = new Det(P);

  const msg = (k, v) => tx(E.msg, k, v);

  // ---------- niveles, fichas y lector ----------
  function tabs() {
    const t = E.tabs; t.textContent = '';
    for (const k in LV) {
      const key = 'lv' + k[0].toUpperCase() + k.slice(1);
      const b = el('button', 'tab' + (k == S.lv ? ' on' : ''), tr(key + 'T', LV[k].t));
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k == S.lv ? 'true' : 'false');
      b.onclick = () => { stop(); S.lv = k; S.ix = 0; tabs(); items(); };
      t.append(b);
    }
    if (LV[S.lv]) E.desc.textContent = tr('lv' + S.lv[0].toUpperCase() + S.lv.slice(1) + 'D', LV[S.lv].d);
  }
  function items() {
    const c = E.chips; c.textContent = '';
    LV[S.lv].i.forEach((it, n) => {
      const b = el('button', 'chip' + (n == S.ix ? ' on' : ''), it.x); b.type = 'button';
      b.onclick = () => { stop(); S.ix = n; items(); };
      c.append(b);
    });
    load();
  }
  function load() {
    const it = LV[S.lv].i[S.ix], R = E.reader, nw = it.x.trim().split(/\s+/).length;
    R.className = S.lv == 'mios' ? (nw <= 1 ? 'big' : nw <= 8 ? 'mid' : 'txt') : LV[S.lv].c;
    R.textContent = ''; E.sum.classList.add('hid'); raw(E.hd, '');
    E.tag.classList.toggle('hid', !it.g); E.tag.textContent = it.g || '';
    words = it.x.split(/\s+/).map(w => {
      const m = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u), c0 = m[2] || w,
        sy = c0.includes('-') ? c0.split('-').filter(Boolean) : syl(c0), core = c0.includes('-') ? sy.join('') : c0;
      return { pre: m[1], post: m[3], sy, st: stress(core, sy), n: norm(core), d: sy.map(() => []), e: [] };
    });
    flat = []; wst = [];
    words.forEach((w, wi) => {
      wst[wi] = flat.length;
      const ws = el('span', 'w');
      if (w.pre) ws.append(w.pre);
      w.sy.forEach((s, si) => {
        const e = el('span', 's' + (w.sy.length > 1 && si == w.st ? ' st' : ''), s);
        w.e.push(e); flat.push([wi, si]); ws.append(e);
      });
      if (w.post) ws.append(w.post);
      ws.onclick = () => jump(wi);
      R.append(ws, ' ');
    });
    g = 0; armed = true; heard = 0; vFr = 0; vWord = -1; trace = []; fr = []; fp = 0; WT = null; wordT = []; t0 = performance.now(); det.reset(); actEl = null; setCur(0, 0);
  }
  function setCur(w, s) {
    if (actEl) actEl.classList.remove('act');
    cw = w; cs = s; actEl = null;
    if (w < words.length) {
      const e = words[w].e[s]; e.classList.add('act'); actEl = e;
      if (S.run) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  const cls = a => {
    if (a.length < 3) return '';
    const st = 12 * Math.log2(med(a) / fq(S.tm));
    return Math.abs(st) <= S.range ? 'ok' : st < 0 ? 'lo' : 'hi';
  };
  function paint(w, s, fin) {
    const e = words[w].e[s], c = cls(words[w].d[s]);
    if (e._c !== c) { e.classList.remove('ok', 'lo', 'hi'); if (c) e.classList.add(c); e._c = c; }
    if (fin && !e._f) { e.classList.add('done'); e._f = 1; }
  }
  function goG(n) {
    n = Math.max(g, Math.min(n, flat.length));
    const k = n - g;
    if (k > 1 && g < flat.length) { // reparte el tono acumulado de la sílaba entre las que se saltó
      const [w0, s0] = flat[g], pool = [...words[w0].d[s0]];
      if (pool.length >= k) {
        const z = Math.floor(pool.length / k);
        for (let i = 0; i < k; i++) { const [w, s] = flat[g + i]; words[w].d[s] = pool.slice(i * z, i == k - 1 ? undefined : (i + 1) * z); }
      }
    }
    for (let i = g; i < n; i++) { const [w, s] = flat[i]; paint(w, s, 1); if (wordT[w] == null) wordT[w] = performance.now() - t0; }
    g = n;
    if (n >= flat.length) { setCur(words.length, 0); finish(); }
    else { const [w, s] = flat[n]; if (wordT[w] == null) wordT[w] = performance.now() - t0; setCur(w, s); }
  }
  const advance = to => goG(to < words.length ? wst[to] : flat.length);
  function jump(w) {
    if (rec && S.run) { try { rec.abort(); } catch (e) { /* ya detenido */ } }
    sess = w;
    words.forEach((x, i) => x.e.forEach(e => { if (i >= w) { e.classList.remove('done', 'ok', 'lo', 'hi'); e._c = undefined; e._f = 0; } }));
    g = wst[w]; armed = true; heard = w; vFr = 0; det.reset(); setCur(w, 0);
  }

  // ---------- micrófono ----------
  const micErr = e => ({
    NotAllowedError: 'errMicDenied', NotFoundError: 'errMicNone', NotReadableError: 'errMicBusy', SecurityError: 'errMicSecurity'
  }[e && e.name]);
  async function openMic() {
    stop(1);
    const id = E.dev.value, au = { echoCancellation: false, noiseSuppression: E.ns2.checked, autoGainControl: false };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('errNoMedia'); return false; }
    const get = a => navigator.mediaDevices.getUserMedia({ audio: a });
    try {
      try { stream = await get(id && id != 'def' ? { ...au, deviceId: { exact: id } } : au); }
      catch (e) { if (e.name == 'OverconstrainedError' || e.name == 'NotFoundError') stream = await get(au); else throw e; }
    } catch (e) {
      console.warn(e);
      const k = micErr(e);
      if (k) msg(k); else msg('errMicGeneric', { name: (e && e.name) || 'error' });
      return false;
    }
    AC();
    srcNode = ctx.createMediaStreamSource(stream);
    gN = ctx.createGain(); gN.gain.value = +E.gain.value;
    an = ctx.createAnalyser(); an.fftSize = 2048; srcNode.connect(gN); gN.connect(an);
    buf = new Float32Array(2048);
    // Análisis de energía filtrado (80 Hz – 4 kHz) para seguir sílabas
    const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 80; lp.type = 'lowpass'; lp.frequency.value = 4000;
    an2 = ctx.createAnalyser(); an2.fftSize = 2048; b2 = new Float32Array(2048);
    gN.connect(hp); hp.connect(lp); lp.connect(an2);
    cancelAnimationFrame(raf); loop();
    if (S.adv) advStart();
    await devs();
    return true;
  }
  async function devs() {
    const cur = E.dev.value, l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind == 'audioinput'), s = E.dev;
    s.textContent = '';
    const o0 = el('option'); o0.value = ''; tx(o0, 'deviceDefault'); s.append(o0);
    l.forEach((d, i) => { const o = el('option'); o.value = d.deviceId; if (d.label) o.textContent = d.label; else tx(o, 'deviceN', { n: i + 1 }); s.append(o); });
    if (cur && l.some(d => d.deviceId == cur)) s.value = cur;
  }
  function setGate() { gate = gU = Math.max(.0015, S.floor * (1 + (11 - S.sens) * .5)); setW(E.gt, 'left', Math.min(1, gate / .15) * 100 + '%'); }

  // ---------- bucle principal (cuadro a cuadro) ----------
  function loop() {
    raf = requestAnimationFrame(loop);
    an.getFloatTimeDomainData(buf); an2.getFloatTimeDomainData(b2);
    let s = 0; for (let i = 0; i < b2.length; i++) s += b2[i] * b2[i];
    const rms = Math.sqrt(s / b2.length), now = performance.now();
    setW(E.lv, 'transform', 'scaleX(' + (Math.round(Math.min(1, rms / .15) * 200) / 200) + ')');
    let f = -1;
    const A0 = !!(window.Adv && Adv.on);
    if (A0) {
      const d = Adv.drain().f;
      for (let i = 0; i < d.length; i++) {
        const p = d[i]; p.tn = now; curP = p;
        if (S.run && fr.length) {
          const trr = p.t - t0;
          while (fp < fr.length - 1 && fr[fp + 1][0] <= trr) fp++;
          if (fr[fp] && fr[fp][0] <= trr + 20) fr[fp][2] = (p.c >= .5 && p.f >= 60 && p.f <= 450) ? p.f : 0;
        }
      }
    }
    const adv = A0 && !(rms > gate * 3 && (!curP || now - curP.tn > 2500));
    if (cal && cal.ph == 'n') cal.n.push(rms);
    if (adv) {
      const p = curP;
      if (p && now - p.tn < 90 && p.c >= .5 && p.f >= 60 && p.f <= 450) f = p.f;
      if (Adv.speech || rms > gate) lastV = now;
    } else if (rms > (cal && cal.ph == 'v' ? S.floor * 2 : gate * (now - lastF < 250 ? .6 : 1))) {
      f = detect(buf, ctx.sampleRate, now - lastF < 250 ? .3 : .15); lastV = now;
      if (f > 0 && hist.length > 2 && Math.abs(12 * Math.log2(f / med(hist))) > 6) { if (++bad < 4) f = -1; else { bad = 0; hist = []; } } else bad = 0;
    }
    const vf = f > 0; if (vf) lastF = now;
    const sp = adv ? (Adv.speech || rms > gate * 3) : true, feat0 = (vf || now - lastF < 180) ? rms : rms * .6, feat = sp ? feat0 : 0;
    if (test) test.tr.push([now - test.t, feat]);
    nf = nf ? (rms < nf ? nf * .9 + rms * .1 : (vf ? nf : nf * .995 + rms * .005)) : rms;
    if (vf) vp = Math.max(rms, vp * .998);
    if (!cal) gate = Math.max(nf * 2.2, Math.min(gU, vp > 0 ? vp * .4 : nf * 6));

    if (f > 0) {
      hist.push(f); if (hist.length > 5) hist.shift();
      const m = med(hist), st = 12 * Math.log2(m / fq(S.tm)), mi = Math.round(69 + 12 * Math.log2(m / 440));
      showing = 'v';
      raw(E.nn, nm(mi)); raw(E.nf, m.toFixed(0) + ' Hz · ' + (st >= 0 ? '+' : '') + st.toFixed(1) + ' st');
      const ok = Math.abs(st) <= S.range;
      tx(E.ns, ok ? 'pitchInRange' : st < 0 ? 'pitchLow' : 'pitchHigh');
      setW(E.ns, 'color', ok ? 'var(--ok)' : st < 0 ? 'var(--lo)' : 'var(--hi)');
      setW(E.needle, 'opacity', '1');
      const x = (50 + Math.max(-S.sp, Math.min(S.sp, st)) / S.sp * 50) / 100 * meterW - 4;
      setW(E.needle, 'transform', 'translateX(' + Math.round(x) + 'px)');
      if (cal && cal.ph == 'v') cal.f.push(m);
      if (S.run && cw < words.length) {
        words[cw].d[cs].push(m);
        if (now - lastPaint > 90) { lastPaint = now; paint(cw, cs); }
        trace.push([now - t0, st]);
      }
    } else if (now - lastV > 350 && showing !== 'n') {
      showing = 'n'; hist = [];
      setW(E.needle, 'opacity', '.25'); raw(E.nn, '—'); tx(E.nf, 'pitchNone'); raw(E.ns, '—'); setW(E.ns, 'color', '');
    }

    // seguimiento de sílabas por energía
    if (S.run && cw < words.length) {
      fr.push([now - t0, feat, adv ? 0 : (f > 0 ? med(hist) : 0), adv ? 1 : 0]);
      if (det.push(now, feat, gate)) {
        if (armed) armed = false;
        else if (g < flat.length - 1 && (!S.strict || flat[g + 1][0] == flat[g][0])) goG(g + 1);
      }
      if (S.run && g < flat.length) {
        const cu = flat[g], cwi = cu[0], W = words[cwi], sil = now - lastV;
        if (vWord !== cwi) { vWord = cwi; vFr = 0; }
        if (rms > gate) vFr++;
        if (vFr >= 4) {
          const atEnd = cu[1] == W.sy.length - 1, sure = heard > cwi, free = !S.strict;
          if (cwi == words.length - 1) { if ((free && atEnd && sil > 600) || (sure && sil > 350) || (free && sil > 1600)) goG(flat.length); }
          else if ((free && atEnd && sil > 240) || (sure && sil > 200) || (free && sil > 700)) { armed = true; goG(wst[cwi + 1]); det.reset(); vFr = 0; }
        }
      }
    }
    if (cal) calTick(now);
  }

  // ---------- calibración ----------
  function calibrate() {
    if (!stream) { msg('calNoMic'); return; }
    cal = { ph: 'n', t: performance.now(), n: [], f: [] }; E.useC.classList.add('hid'); tx(E.calm, 'calSilence');
  }
  function calTick(now) {
    const dt = now - cal.t;
    if (cal.ph == 'n' && dt > 2000) {
      S.floor = Math.max(.001, cal.n.reduce((a, b) => a + b, 0) / cal.n.length); setGate();
      cal.ph = 'v'; cal.t = now; tx(E.calm, 'calVoice');
    } else if (cal.ph == 'v' && dt > 3000) {
      const f = cal.f;
      let k = 'calNoVoice', v;
      if (f.length > 10) {
        const m = med(f), mi = Math.round(69 + 12 * Math.log2(m / 440));
        k = 'calResult'; v = { note: nm(mi), hz: m.toFixed(0) };
        const b = E.useC; tx(b, 'calUse', { note: nm(mi) }); b.classList.remove('hid'); b.onclick = () => { setTarget(mi); b.classList.add('hid'); };
      }
      tx(E.calm, k, v); cal = null;
    }
  }

  // ---------- reconocimiento de palabras ----------
  function srFail(e) {
    if (e.error == 'not-allowed') msg('errSRDenied');
    else if (S.local && (e.error == 'language-not-supported' || e.error == 'service-not-allowed')) { S.local = false; E.loc.checked = false; try { rec.processLocally = false; } catch (x) { /* sin soporte */ } msg('errSRLocal'); }
    else if (e.error == 'phrases-not-supported') { try { rec.phrases = []; } catch (x) { /* sin soporte */ } }
    else if (e.error == 'network') msg('errSRNetwork');
  }
  async function start() {
    if (!stream && !(await openMic())) return;
    if (cw >= words.length) load();
    S.run = true; heard = cw; vFr = 0; vWord = -1; det.reset(); armed = true;
    tx(E.go, 'goStop'); E.go.classList.add('rec'); msg('msgListening'); startSR();
  }
  function stop(keep) {
    window.Whisper && Whisper.stop();
    if (S.run) { S.run = false; try { rec && rec.abort(); } catch (e) { /* ya detenido */ } }
    tx(E.go, 'goStart'); E.go.classList.remove('rec');
    if (keep) { // liberar el micrófono por completo
      window.Adv && Adv.stop(); window.VACap && VACap.stop();
      cancelAnimationFrame(raf);
      stream && stream.getTracks().forEach(t => t.stop());
      stream = null; srcNode = null;
    }
  }
  function finish() {
    S.run = false; window.Whisper && Whisper.stop(); align();
    try { rec.abort(); } catch (e) { /* ya detenido */ }
    tx(E.go, 'goStart'); E.go.classList.remove('rec'); msg('msgDone'); drawCv();
    let tot = 0, ok = 0; const lo = [], hi = [];
    words.forEach(w => w.sy.forEach((s, i) => { const c = cls(w.d[i]); if (!c) return; tot++; if (c == 'ok') ok++; else (c == 'lo' ? lo : hi).push(s); }));
    const pct = tot ? Math.round(ok / tot * 100) : 0;
    renderSummary(tot, pct, lo, hi);
    E.sum.classList.remove('hid');
    if (E.auto.checked && S.ix < LV[S.lv].i.length - 1) {
      if (tot) msg('msgNextPct', { pct }); else msg('msgNext');
      setTimeout(() => { if (!E.auto.checked || S.run) return; S.ix++; items(); start(); }, 2600);
    }
  }
  function renderSummary(tot, pct, lo, hi) {
    const b = E.sumb; b.textContent = '';
    const a = el('div', 'note'); if (tot) tx(a, 'sumPct', { pct }); else tx(a, 'sumNoData'); b.append(a);
    const c = el('div', 'sub'); tx(c, 'sumSyl', { n: tot }); b.append(c);
    const grp = (k, arr, col) => {
      if (!arr.length) return;
      const t = el('div', 'sub'); t.style.marginTop = '.8em'; tx(t, k); b.append(t);
      const d = el('div', 'hard'); d.lang = 'es';
      arr.forEach(x => { const p = el('span', 'pill', x); p.style.color = col; d.append(p); });
      b.append(d);
    };
    grp('sumLow', lo, 'var(--lo)'); grp('sumHigh', hi, 'var(--hi)');
    const h = el('div', 'sub'); tx(h, 'sumHint'); b.append(h);
  }

  // ---------- alineación final (de Jong & Wempe 2009) ----------
  function fit(W, i0, i1) {
    const v = q => q[3] ? q[1] * (q[2] > 0 ? 1 : .4) : q[1], N = W.sy.length, ix = [];
    for (let i = i0; i <= i1; i++) if (fr[i] && v(fr[i]) > gate * .7) ix.push(i);
    if (ix.length < Math.max(3, N * 2)) return;
    const a = ix[0], b = ix[ix.length - 1], e = [];
    for (let i = a; i <= b; i++) {
      let t = 0, c = 0;
      for (let k = Math.max(a, i - 2); k <= Math.min(b, i + 2); k++) { t += v(fr[k]); c++; }
      e.push(20 * Math.log10(t / c + 1e-6));
    }
    const top = Math.max(...e), pk = [];
    for (let i = 1; i < e.length - 1; i++) {
      if (e[i] >= e[i - 1] && e[i] > e[i + 1] && e[i] > top - 25) {
        let lm = e[i], rm = e[i];
        for (let l = i - 1; l >= 0 && e[l] <= e[i]; l--) lm = Math.min(lm, e[l]);
        for (let r = i + 1; r < e.length && e[r] <= e[i]; r++) rm = Math.min(rm, e[r]);
        const pr = e[i] - Math.max(lm, rm);
        if (pr >= 1) pk.push([i, pr]);
      }
    }
    pk.sort((x, y) => y[1] - x[1]);
    const sel = [];
    for (const q of pk) { if (sel.length >= N) break; if (sel.every(z => Math.abs(z - q[0]) >= 4)) sel.push(q[0]); }
    if (sel.length < Math.ceil(N * .6)) return;
    sel.sort((x, y) => x - y);
    const cut = [0];
    for (let k = 0; k < sel.length - 1; k++) { let m = sel[k]; for (let i = sel[k]; i <= sel[k + 1]; i++) if (e[i] < e[m]) m = i; cut.push(m); }
    cut.push(e.length);
    const R = cut.slice(1).map((c, k) => [cut[k], c]);
    while (R.length < N) {
      let k = 0; R.forEach((r, j) => { if (r[1] - r[0] > R[k][1] - R[k][0]) k = j; });
      const [r0, r1] = R[k], mid = (r0 + r1) >> 1; R.splice(k, 1, [r0, mid], [mid, r1]);
    }
    R.forEach(([r0, r1], si) => {
      const d = []; for (let i = r0; i < r1; i++) { const m = fr[a + i][2]; if (m > 0) d.push(m); }
      W.d[si] = d; paint(words.indexOf(W), si, 1);
    });
  }
  function align() {
    if (words.length == 1) { if (fr.length > 7) fit(words[0], 0, fr.length - 1); return; }
    if (!WT || !WT.tm) return;
    let p = 0;
    words.forEach(W => {
      for (let j = p; j < WT.tok.length; j++) {
        if (sim(norm(WT.tok[j]), W.n)) {
          p = j + 1;
          const s = WT.tm[j][0] - t0 - 100, en = WT.tm[j][1] - t0 + 100, i0 = fr.findIndex(q => q[0] >= s);
          let i1 = -1; for (let i = fr.length - 1; i >= 0; i--) if (fr[i][0] <= en) { i1 = i; break; }
          if (i0 >= 0 && i1 > i0) fit(W, i0, i1);
          break;
        }
      }
    });
  }

  // ---------- piano, banda y nota guía ----------
  const BANDS = { fem: [180, 220], masc: [100, 140], andro: [150, 180] };
  function setBand(lo, hi, keep) {
    lo = Math.max(60, Math.min(+lo || 180, 900)); hi = Math.max(lo * 1.03, Math.min(+hi || lo * 1.2, 1000));
    S.range = Math.max(.25, 6 * Math.log2(hi / lo));
    setTarget(69 + 12 * Math.log2(Math.sqrt(lo * hi) / 440), keep);
  }
  function setTarget(m, keep) {
    S.tm = m; const r = Math.round(m);
    S.lo = fq(m - S.range); S.hi = fq(m + S.range); S.sp = Math.max(6, S.range * 1.5);
    if (!keep) E.band.value = 'custom';
    E.tn.textContent = nm(r) + ' · ' + Math.round(S.lo) + '–' + Math.round(S.hi) + ' Hz';
    E.lo.value = Math.round(S.lo); E.hi.value = Math.round(S.hi); E.range.value = Math.min(6, S.range);
    E.piano.querySelectorAll('[data-m]').forEach(k => { const d = +k.dataset.m; k.classList.toggle('t', d == r); k.classList.toggle('r', d != r && Math.abs(d - m) <= S.range); });
    const w = Math.min(100, S.range / S.sp * 100);
    E.zone.style.left = 50 - w / 2 + '%'; E.zone.style.width = w + '%'; E.rv.textContent = '±' + S.range.toFixed(1) + ' st';
    if (hold) { holdOff(); holdOn(); }
  }
  function piano(f) {
    AC(); const t = ctx.currentTime;
    [1, 2, 3, 4].forEach((h, i) => {
      const o = ctx.createOscillator(), gg = ctx.createGain();
      o.frequency.value = f * h; gg.gain.setValueAtTime(0, t);
      gg.gain.linearRampToValueAtTime(.24 / (h ** 1.3), t + .01); gg.gain.exponentialRampToValueAtTime(.0008, t + 2.4 / (1 + i * .4));
      o.connect(gg).connect(ctx.destination); o.start(t); o.stop(t + 2.5);
    });
  }
  function holdOn() { AC(); const o = ctx.createOscillator(), gg = ctx.createGain(); o.frequency.value = fq(S.tm); gg.gain.value = .07; o.connect(gg).connect(ctx.destination); o.start(); hold = { o }; tx(E.hold, 'btnHoldStop'); }
  function holdOff() { if (hold) { hold.o.stop(); hold = null; } tx(E.hold, 'btnHold'); }
  (function buildPiano() {
    const p = E.piano, W = [0, 2, 4, 5, 7, 9, 11]; let wc = 0; const bl = [];
    for (let m = 48; m < 72; m++) {
      if (W.includes(m % 12)) {
        const k = el('button', 'k', m % 12 == 0 ? nm(m) : ''); k.type = 'button'; k.dataset.m = m; k.setAttribute('aria-label', nm(m));
        k.onclick = () => { setTarget(m); piano(fq(m)); }; p.append(k); wc++;
      } else bl.push([m, wc]);
    }
    bl.forEach(([m, w]) => {
      const k = el('button', 'bk'); k.type = 'button'; k.dataset.m = m; k.setAttribute('aria-label', nm(m)); k.style.left = (w / 14 * 100 - 2.6) + '%';
      k.onclick = () => { setTarget(m); piano(fq(m)); }; p.append(k);
    });
  })();

  // ---------- contorno de la sesión ----------
  function accent() { return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#9b7bd9'; }
  function drawCv() {
    const c = E.cv, x = c.getContext('2d'), W = c.width, H = c.height;
    x.clearRect(0, 0, W, H);
    if (trace.length < 3) return;
    const Tt = trace[trace.length - 1][0] || 1, Y = s => H / 2 - Math.max(-8, Math.min(8, s)) / 8 * (H / 2 - 6), X = t => t / Tt * (W - 10) + 5;
    x.fillStyle = 'rgba(19,163,127,.22)'; x.fillRect(0, Y(S.range), W, Y(-S.range) - Y(S.range));
    x.strokeStyle = 'rgba(127,120,200,.4)';
    wordT.forEach(t => { if (t == null) return; x.beginPath(); x.moveTo(X(t), 0); x.lineTo(X(t), H); x.stroke(); });
    x.lineWidth = 2.5; x.strokeStyle = accent(); x.beginPath();
    let pt = -1e9; trace.forEach(([t, s]) => { if (t - pt > 200) x.moveTo(X(t), Y(s)); else x.lineTo(X(t), Y(s)); pt = t; });
    x.stroke();
  }

  // ---------- reconocimiento: navegador (Web Speech) ----------
  async function localOK() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || !SR.available) return false;
    try { const o = { langs: [E.lang.value], processLocally: true }, a = await SR.available(o); if (a === 'downloadable' && SR.install) await SR.install(o); return a !== 'unavailable'; }
    catch (e) { return false; }
  }
  function startSR() {
    if (E.eng.value == 'whisper') return startWhisper();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { msg('errNoSR'); return; }
    rec = new SR(); rec.lang = E.lang.value; rec.continuous = true; rec.interimResults = true; sess = cw;
    try { if (S.local && window.SpeechRecognitionPhrase) rec.phrases = words.slice(0, 60).map(w => new SpeechRecognitionPhrase(w.sy.join(''), 6)); } catch (e) { /* sin soporte */ }
    if (S.local) { try { rec.processLocally = true; } catch (e) { /* sin soporte */ } }
    rec.onresult = e => {
      const hw = []; let fin = 0;
      for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; hw.push(...r[0].transcript.trim().split(/\s+/)); if (r.isFinal) fin = hw.length; }
      raw(E.hd, T('heardLabel', { t: hw.join(' ') }));
      let p = sess, pf = sess;
      hw.forEach((h, j) => { const hn = norm(h); if (!hn) return; for (let k = p; k < Math.min(p + 3, words.length); k++) if (sim(hn, words[k].n)) { p = k + 1; if (j < fin) pf = p; break; } });
      if (!S.run || !flat.length) return;
      heard = Math.max(heard, p);
      const cur = flat[Math.min(g, flat.length - 1)][0];
      if (pf > cur) { armed = false; goG(pf < words.length ? wst[pf] : flat.length); }
      else if (p - 1 > cur) { armed = false; goG(wst[p - 1]); }
      else if (p > sess && cur > p + 3) { g = wst[p + 3]; det.reset(); setCur(...flat[g]); }
    };
    const go = () => {
      const t = !S.noTrack && E.dev.value && stream ? stream.getAudioTracks()[0] : undefined;
      try { t ? rec.start(t) : rec.start(); } catch (e) { try { rec.start(); } catch (x) { /* sin soporte */ } }
    };
    rec.onend = () => { if (S.run) { sess = cw; setTimeout(go, 60); } };
    rec.onerror = srFail;
    go();
  }

  // ---------- reconocimiento: Whisper local (en Web Worker) ----------
  function applyHeard(hw, fin, s0) {
    let p = s0, pf = s0;
    hw.forEach((h, j) => { const hn = norm(h); if (!hn) return; for (let k = p; k < Math.min(p + 3, words.length); k++) if (sim(hn, words[k].n)) { p = k + 1; if (j < fin) pf = p; break; } });
    if (!S.run || !flat.length) return;
    heard = Math.max(heard, p);
    const cur = flat[Math.min(g, flat.length - 1)][0];
    if (pf > cur) { armed = false; goG(pf < words.length ? wst[pf] : flat.length); }
    else if (p - 1 > cur) { armed = false; goG(wst[p - 1]); }
  }
  async function startWhisper() {
    msg('whisperLoadingFirst');
    try { await Whisper.load(E.wm.value, p => msg('whisperProgress', { p })); }
    catch (e) { console.warn(e); msg('whisperFail', { e: e.message }); E.eng.value = 'web'; return startSR(); }
    if (!S.run) return;
    try { await VACap.start(ctx, srcNode); } catch (e) { console.warn(e); msg('whisperFail', { e: e.message }); E.eng.value = 'web'; return startSR(); }
    if (!S.run) return;
    msg('whisperListening');
    Whisper.start('spanish', hw => {
      WT = hw.tm ? { tok: [...hw], tm: hw.tm } : null;
      raw(E.hd, T('heardLabel', { t: hw.join(' ') }));
      applyHeard(hw, hw.length, Math.max(0, flat[Math.min(g, flat.length - 1)][0] - 2));
    });
  }
  function preloadWhisper() {
    if (E.eng.value != 'whisper' || !window.Whisper) return;
    tx(E.mnote, 'whisperDownloading');
    Whisper.load(E.wm.value, p => tx(E.mnote, 'whisperDl', { p }))
      .then(() => tx(E.mnote, 'whisperReady'))
      .catch(e => tx(E.mnote, 'whisperFail2', { e: e.message || e }));
  }

  // ---------- motor avanzado (SwiftF0 + Silero VAD, en Web Worker) ----------
  async function advStart() {
    if (!S.adv || !stream || !window.Adv) return;
    const n = E.mnote;
    try {
      tx(n, 'advLoading');
      await Adv.load(p => tx(n, 'advDownloading', { p }));
      await VACap.start(ctx, srcNode);
      Adv.start(() => (gN ? gN.gain.value : 1));
      tx(n, 'advActive');
    } catch (e) {
      console.warn(e); S.adv = false; E.adv.checked = false; tx(n, 'advFail', { e: e.message || e });
    }
  }

  // ---------- prueba previa de palabras y sílabas ----------
  const TW = ['mañana', 'valiente', 'orgullo', 'bienvenida', 'respiro', 'nombre']; let ti = 0;
  function twUI() {
    const c = E.tw; c.textContent = '';
    TW.forEach((w, i) => { const b = el('button', 'chip' + (i == ti ? ' on' : ''), w); b.type = 'button'; b.onclick = () => { ti = i; twUI(); }; c.append(b); });
    E.twd.textContent = syl(TW[ti]).join(' · ');
  }
  const nucs = (trc, p) => { const d = new Det(p), o = []; trc.forEach(([t, r]) => { if (d.push(t, r, gate)) o.push(t); }); return o; };
  function drawTest(trc, nuc) {
    const c = E.tc, x = c.getContext('2d'), W = c.width, H = c.height;
    x.clearRect(0, 0, W, H);
    if (!trc.length) return;
    const Tt = trc[trc.length - 1][0], mx = Math.max(.05, ...trc.map(a => a[1]));
    x.strokeStyle = accent(); x.lineWidth = 2; x.beginPath();
    trc.forEach(([t, r], i) => { const X = t / Tt * W, Y = H - 4 - r / mx * (H - 8); i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
    x.stroke();
    x.fillStyle = '#ff6fb5'; nuc.forEach(t => { x.beginPath(); x.arc(t / Tt * W, 10, 5, 0, 7); x.fill(); });
    x.strokeStyle = '#f2683c'; const gy = H - 4 - gate / mx * (H - 8); x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke();
  }
  async function webHear(w, useTrack, ms) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, o = { heard: '', err: '', ev: [] };
    if (!SR) return o;
    const r = new SR(); r.lang = E.lang.value; r.interimResults = true; r.maxAlternatives = 3;
    try { if (S.local && window.SpeechRecognitionPhrase) r.phrases = [new SpeechRecognitionPhrase(w, 8)]; } catch (e) { /* sin soporte */ }
    let end; const endP = new Promise(x => end = x);
    ['audiostart', 'speechstart', 'nomatch'].forEach(n => r.addEventListener(n, () => o.ev.push(n)));
    r.addEventListener('end', () => end());
    r.onerror = e => { o.err = e.error; if (S.local && (e.error == 'language-not-supported' || e.error == 'service-not-allowed')) { S.local = false; E.loc.checked = false; } };
    r.onresult = e => { if (!o.ev.includes('result')) o.ev.push('result'); o.heard = [...e.results].map(x => x[0].transcript).join(' '); };
    try { if (S.local) r.processLocally = true; } catch (e) { /* sin soporte */ }
    try { useTrack ? r.start(stream.getAudioTracks()[0]) : r.start(); } catch (e) { try { r.start(); } catch (x) { o.err = 'start'; } }
    await new Promise(x => setTimeout(x, ms));
    try { r.stop(); } catch (e) { /* ya detenido */ }
    await Promise.race([endP, new Promise(x => setTimeout(x, 4000))]);
    return o;
  }
  async function tryWord() {
    if (!stream && !(await openMic())) return;
    if (S.run) stop();
    const w = TW[ti], n = syl(w).length;
    test = { t: performance.now(), tr: [] };
    let heardT = '', rerr = '', ev = [];
    const WH = E.eng.value == 'whisper', SR = window.SpeechRecognition || window.webkitSpeechRecognition, sl = x => new Promise(r => setTimeout(r, x));
    E.tgo.disabled = true;
    if (WH) {
      try {
        tx(E.tm, 'tryLoading');
        await Whisper.load(E.wm.value, q => tx(E.tm, 'whisperProgress', { p: q }));
        await VACap.start(ctx, srcNode);
        Whisper.start('spanish', x => { heardT = x.join(' '); });
      } catch (e) { console.warn(e); rerr = 'whisper'; }
      tx(E.tm, 'tryListening', { w }); test.t = performance.now(); test.tr = []; await sl(3000);
      if (!rerr) {
        tx(E.tm, 'tryRecognizing');
        const f = await Whisper.flush(); if (f) heardT = f.join(' ');
        ev = ['whisper ' + JSON.stringify(Whisper.info())]; Whisper.stop();
      }
    } else {
      tx(E.tm, 'tryListening', { w }); test.t = performance.now(); test.tr = [];
      let h = { heard: '', err: '', ev: [] };
      if (SR) {
        h = await webHear(w, !S.noTrack && !!E.dev.value, 3000);
        if (!h.heard && !h.err && !h.ev.includes('audiostart') && !h.ev.includes('speechstart')) {
          tx(E.tm, 'tryRetry', { w }); test.t = performance.now(); test.tr = [];
          h = await webHear(w, false, 3000); if (h.heard) S.noTrack = true;
        }
      } else await sl(3000);
      heardT = h.heard; rerr = h.err; ev = h.ev;
    }
    const trc = test.tr; test = null; E.tgo.disabled = false;
    {
      const rs = trc.map(a => a[1]), pk = Math.max(0, ...rs), nz = [...rs].sort((a, b) => a - b)[Math.floor(rs.length * .2)] || 0, mul = 1 + (11 - S.sens) * .5;
      if (pk < Math.max(.004, nz * 2.5)) { tx(E.tm, 'tryNoVoice'); return; }
      if (pk < gate * 3) { S.floor = Math.max(.001, Math.max(pk / 3, nz * 1.8) / mul); setGate(); }
    }
    tests.push({ tr: trc, n });
    // Autoajuste de sensibilidad: busca los parámetros que mejor cuentan las sílabas de todas las pruebas
    let best = P, bs = 1e9;
    for (const dip of [.45, .55, .62, .7, .8]) for (const rise of [1.15, 1.3, 1.5, 1.8]) {
      const p = { ...P, dip, rise }, s = tests.reduce((a, t) => a + Math.abs(nucs(t.tr, p).length - t.n), 0) + Math.abs(dip - .62) * .1 + Math.abs(rise - 1.3) * .05;
      if (s < bs) { bs = s; best = p; }
    }
    P = best; det = new Det(P);
    const nuc = nucs(trc, P); drawTest(trc, nuc);
    const hn = norm(heardT), spk = hn && sim(hn, norm(w));
    let out = nuc.length == n ? T('trySylOk', { n }) : T('trySylDiff', { d: nuc.length, n });
    if (SR || WH) {
      if (heardT) out += T('tryHeard', { h: heardT.trim(), mark: spk ? '✓' : '✗' });
      else if (rerr) out += T('tryFail', { e: rerr }) + (rerr == 'network' ? T('tryFailNet') : rerr == 'not-allowed' ? T('tryFailPerm') : rerr == 'language-not-supported' ? T('tryFailLang') : '.');
      else out += T('tryNothing') + (ev.length ? T('trySignals', { s: ev.join(', ') }) : '') + T('tryChangeEngine');
    }
    raw(E.tm, out);
  }

  // ---------- ajustes guardados y exportación ----------
  let lastSaved = '';
  function saveSettings() {
    try {
      const j = JSON.stringify({ tm: S.tm, range: S.range, sens: S.sens, floor: S.floor, P, lang: E.lang.value, eng: E.eng.value, wm: E.wm.value, gain: E.gain.value, band: E.band.value, strict: !!S.strict, adv: !!S.adv });
      if (j !== lastSaved) { lastSaved = j; localStorage.setItem('va2', j); }
    } catch (e) { /* almacenamiento no disponible */ }
  }
  function loadSettings() {
    try {
      const j = JSON.parse(localStorage.getItem('va2') || '{}');
      S.tm = j.tm ?? S.tm; S.range = j.range ?? S.range; S.sens = j.sens ?? S.sens; S.floor = j.floor ?? S.floor;
      if (j.P) { P = { ...P, ...j.P }; det = new Det(P); }
      E.range.value = S.range; E.sens.value = S.sens; S.strict = !!j.strict; E.strict.checked = S.strict; S.adv = !!j.adv; E.adv.checked = S.adv;
      for (const k of ['lang', 'eng', 'wm', 'gain', 'band']) if (j[k] != null) E[k].value = j[k];
      E.gv.textContent = E.gain.value + '×';
    } catch (e) { /* ajustes corruptos: se ignoran */ }
    setInterval(saveSettings, 3000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveSettings(); });
  }
  function exportCsv() {
    const rows = [['palabra', 'silaba', 'tonica', 'hz_mediana', 'semitonos_vs_guia', 'estado']];
    words.forEach(w => w.sy.forEach((s, i) => {
      const d = w.d[i], c = cls(d), m = d.length > 2 ? med(d) : 0;
      rows.push([w.sy.join(''), s, i == w.st ? 'si' : '', m ? m.toFixed(1) : '', m ? (12 * Math.log2(m / fq(S.tm))).toFixed(2) : '',
        c == 'ok' ? 'en rango' : c == 'lo' ? 'mas grave' : c == 'hi' ? 'mas agudo' : 'sin datos']);
    }));
    rows.unshift(['nota_guia', nm(Math.round(S.tm)), 'banda_hz', Math.round(S.lo) + '-' + Math.round(S.hi)]);
    window.downloadCsv('sesion-voz-' + new Date().toISOString().slice(0, 10) + '.csv', rows);
  }

  // ---------- textos propios ----------
  function mine(save) {
    const L = E.mine.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 60);
    if (save) try { localStorage.setItem('va2c', JSON.stringify(L)); } catch (e) { /* sin almacenamiento */ }
    stop();
    if (L.length) LV.mios = { t: '5 · Mis textos', c: 'mid', d: '', i: L.map(x => ({ x })) }; else delete LV.mios;
    if (save && L.length) { S.lv = 'mios'; S.ix = 0; }
    if (!LV[S.lv]) S.lv = Object.keys(LV)[0];
    if (!LV[S.lv]) return;
    S.ix = Math.min(S.ix, LV[S.lv].i.length - 1); tabs(); items();
  }

  // ---------- eventos ----------
  E.go.onclick = () => S.run ? (stop(), msg('msgStopped')) : start();
  $('#next').onclick = () => { if (cw < words.length) advance(cw + 1); };
  $('#prev').onclick = () => jump(Math.max(0, cw - 1));
  $('#reset').onclick = () => { stop(); load(); };
  $('#play').onclick = () => piano(fq(S.tm));
  E.hold.onclick = () => hold ? holdOff() : holdOn();
  E.range.oninput = e => { S.range = +e.target.value; setTarget(S.tm); };
  E.sens.oninput = e => { S.sens = +e.target.value; E.sv.textContent = S.sens + '/10'; setGate(); };
  E.perm.onclick = async () => { if (await openMic()) tx(E.perm, 'btnPermOn'); };
  E.dev.onchange = () => { if (stream) openMic(); };
  $('#cal').onclick = calibrate;
  // Flecha derecha avanza una palabra, salvo mientras se escribe o se ajusta un control
  document.addEventListener('keydown', e => {
    if (e.key != 'ArrowRight') return;
    const t = e.target, tag = t && t.tagName;
    if (tag == 'INPUT' || tag == 'TEXTAREA' || tag == 'SELECT' || (t && t.isContentEditable)) return;
    $('#next').click();
  });
  E.tgo.onclick = tryWord;
  E.gain.oninput = e => { if (gN) gN.gain.value = +e.target.value; E.gv.textContent = e.target.value + '×'; };
  E.ns2.onchange = () => { if (stream) openMic(); };
  E.loc.onchange = async e => {
    S.local = false;
    if (e.target.checked) { S.local = await localOK(); tx(E.mnote, S.local ? 'localOn' : 'localNo'); if (!S.local) e.target.checked = false; }
  };
  $('#exp').onclick = exportCsv;
  E.band.onchange = e => { const b = BANDS[e.target.value]; if (b) setBand(b[0], b[1], 1); };
  E.lo.onchange = E.hi.onchange = () => setBand(E.lo.value, E.hi.value);
  $('#mineSave').onclick = () => mine(1);
  $('#mineClear').onclick = () => { E.mine.value = ''; mine(1); };
  E.strict.onchange = e => { S.strict = e.target.checked; };
  $('#say').onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(LV[S.lv].i[S.ix].x); u.lang = E.lang.value; u.rate = .8; speechSynthesis.speak(u); } catch (e) { /* sin síntesis */ } };
  E.eng.addEventListener('change', preloadWhisper); E.wm.addEventListener('change', preloadWhisper);
  E.adv.onchange = e => {
    S.adv = e.target.checked; saveSettings();
    if (S.adv) { if (stream) advStart(); else tx(E.mnote, 'advLater'); }
    else { window.Adv && Adv.stop(); tx(E.mnote, 'advBasic'); }
  };
  window.addEventListener('cv-lang-changed', () => {
    DY.forEach(e => { if (e._k) e.textContent = T(e._k[0], e._k[1]); });
    if (LV[S.lv]) tabs();
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => { meterW = E.meter.clientWidth; }).observe(E.meter);
  else window.addEventListener('resize', () => { meterW = E.meter.clientWidth; });

  // ---------- arranque ----------
  loadSettings(); twUI();
  tx(E.go, 'goStart'); tx(E.hold, 'btnHold'); tx(E.perm, 'btnPerm'); tx(E.msg, 'msgIdle'); tx(E.calm, 'calIdle'); tx(E.mnote, 'micNote'); tx(E.nf, 'pitchNone');
  meterW = E.meter.clientWidth;
  fetch('data/ejercicios.json').then(r => r.json()).then(j => {
    LV = j; S.lv = Object.keys(LV)[0];
    try { E.mine.value = JSON.parse(localStorage.getItem('va2c') || '[]').join('\n'); } catch (e) { /* ignora */ }
    mine();
  });
  setTarget(S.tm, true); E.sv.textContent = S.sens + '/10'; setGate();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* sin SW: sigue funcionando online */ });
})();
