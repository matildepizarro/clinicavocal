/* Estudio de canto en vivo — laboratorio con retroalimentación visual (YIN, vibrato, messa di voce, brillo, pasaje) + programas de sesión.
   Medidas orientativas (no equivalen a Praat). Datos: localStorage 'cv-canto-v1' (se sincroniza con la nube desde cv-core). */
(function () {
  'use strict';
  var $ = function (q) { return document.querySelector(q); };
  var tt = function (k, fb) { var v = window.CV_I18N ? window.CV_I18N.t(k) : k; return (v && v !== k) ? v : (fb || k); };
  var fmt = function (s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k] == null ? '' : o[k]; }); };
  var LANG = function () { var l = ''; try { l = localStorage.getItem('cv-lang') || 'es'; } catch (e) {} return /^pt/.test(l) ? 'pt' : /^en/.test(l) ? 'en' : 'es'; };
  var NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var noteName = function (m) { m = Math.round(m); return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  var m2f = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var f2m = function (f) { return 69 + 12 * Math.log2(f / 440); };
  var med = function (a) { if (!a.length) return NaN; var b = a.slice().sort(function (x, y) { return x - y; }), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
  var mean = function (a) { var s = 0; a.forEach(function (x) { s += x; }); return a.length ? s / a.length : NaN; };
  var foldC = function (c) { return ((c + 600) % 1200 + 1200) % 1200 - 600; };

  /* ---------- audio ---------- */
  var ac, an, stream, tbuf, fbuf, fs = 48000, micOn = false;
  function startAudio() {
    if (micOn) return Promise.resolve();
    return (window.CVMic ? CVMic.getStream() : navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })).then(function (s) {
      stream = s; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); fs = ac.sampleRate;
      var src = ac.createMediaStreamSource(s); an = ac.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0; src.connect(an);
      tbuf = new Float32Array(4096); fbuf = new Float32Array(2048); micOn = true;
      $('#btnMic').textContent = tt('btnMicOn'); $('#btnMic').classList.add('ghost'); status('listening');
    });
  }
  function stopAudio() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; micOn = false; $('#btnMic').textContent = tt('btnMic'); $('#btnMic').classList.remove('ghost'); }
  function ctx() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; }
  function tone(freq, at, dur, gain, type) {
    var c = ctx(), o = c.createOscillator(), g = c.createGain(), o2 = null;
    o.type = type || 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.03); g.gain.setValueAtTime(gain, Math.max(at + 0.03, at + dur - 0.06)); g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g); g.connect(c.destination); o.start(at); o.stop(at + dur + 0.02);
  }
  /* voz sintética «aaa»: diente de sierra + formantes (más natural que un tono puro). o: {path:[[t,f],...], vib:[Hz,cents], env:[[t,g],...], vowel:'a'|'u'|'i', cut, sing} */
  var VOW = { a: [[800, 8, 1], [1200, 10, 0.55], [2800, 12, 0.3]], u: [[320, 8, 1], [800, 10, 0.3], [2600, 12, 0.1]], i: [[300, 8, 1], [2300, 10, 0.6], [3000, 12, 0.35]] };
  function vtone(f, at, dur, gain, o) {
    o = o || {}; var c = ctx(), src = c.createOscillator(), mix = c.createGain(), master = c.createGain(), i;
    src.type = 'sawtooth'; src.frequency.setValueAtTime(f, at);
    (o.path || []).forEach(function (q) { src.frequency.exponentialRampToValueAtTime(q[1], at + q[0]); });
    if (o.vib) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = f * (Math.pow(2, o.vib[1] / 1200) - 1); l.connect(lg); lg.connect(src.frequency); l.start(at + (o.vibAt || 0)); l.stop(at + dur + 0.1); if (o.vibAt) { lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * (Math.pow(2, o.vib[1] / 1200) - 1), at + o.vibAt + 0.6); } }
    src.connect(mix); var tail = mix;
    if (o.cut) { var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut; mix.connect(lp); tail = lp; }
    (VOW[o.vowel || 'a']).concat(o.sing ? [[3000, 5, 1.6]] : []).forEach(function (fm) { var b = c.createBiquadFilter(), g2 = c.createGain(); b.type = 'bandpass'; b.frequency.value = fm[0]; b.Q.value = fm[1]; g2.gain.value = fm[2]; tail.connect(b); b.connect(g2); g2.connect(master); });
    master.gain.setValueAtTime(0.0001, at);
    if (o.env) o.env.forEach(function (q) { master.gain.linearRampToValueAtTime(Math.max(0.0001, q[1] * gain), at + q[0]); });
    else { master.gain.linearRampToValueAtTime(gain, at + 0.08); master.gain.setValueAtTime(gain, Math.max(at + 0.08, at + dur - 0.1)); master.gain.linearRampToValueAtTime(0.0001, at + dur); }
    master.connect(c.destination); src.start(at); src.stop(at + dur + 0.15);
  }
  var click = function (at) { tone(1400, at, 0.05, 0.12, 'square'); };

  /* ---------- detección de tono (YIN) ---------- */
  var dbuf = new Float32Array(1024);
  function yin(x, sr, fmin, fmax) {
    var N = x.length, tmax = Math.min(Math.floor(sr / fmin), (N >> 1) - 1), tmin = Math.max(2, Math.floor(sr / fmax)), W = N - tmax, d = dbuf.length > tmax ? dbuf : (dbuf = new Float32Array(tmax + 2));
    var sum = 0, i, tau; d[0] = 1;
    for (tau = 1; tau <= tmax; tau++) { var s = 0; for (i = 0; i < W; i++) { var df = x[i] - x[i + tau]; s += df * df; } sum += s; d[tau] = sum ? s * tau / sum : 1; }
    for (tau = tmin; tau < tmax; tau++) {
      if (d[tau] < 0.15) { while (tau + 1 < tmax && d[tau + 1] < d[tau]) tau++;
        var a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a - 2 * b + c, sh = den ? 0.5 * (a - c) / den : 0;
        return { f0: sr / (tau + sh), conf: 1 - b }; }
    }
    return { f0: 0, conf: 0 };
  }

  /* ---------- estado ---------- */
  var MODES = ['afin', 'eco', 'inter', 'ataque', 'mpt', 'vibrato', 'messa', 'brillo', 'pasaje'], MK = { afin: 'mAfin', eco: 'mEco', inter: 'mInter', ataque: 'mAtaque', mpt: 'mMpt', vibrato: 'mVib', messa: 'mMessa', brillo: 'mBrillo', pasaje: 'mPasaje' };
  var DUR = { vibrato: 8, messa: 10, brillo: 6, pasaje: 12, mpt: 45 }, EXM = { eco: 1, inter: 1, ataque: 1 };
  var mode = 'afin', take = null, live = [], lastTake = {}, cur = null; // cur: último resultado listo para guardar
  var t0ref = performance.now() / 1000, nowT = function () { return performance.now() / 1000 - t0ref; };

  function status(k, extra) { $('#status').textContent = (k ? tt(k) : '') + (extra || ''); }

  /* ---------- UI: modos y opciones ---------- */
  function buildModes() {
    $('#modes').innerHTML = MODES.map(function (m) { return '<button class="mode' + (m === mode ? ' sel' : '') + '" data-m="' + m + '" role="tab">' + tt(MK[m]) + '</button>'; }).join('');
    $('#modes').querySelectorAll('.mode').forEach(function (b) { b.onclick = function () { setMode(b.getAttribute('data-m')); }; });
  }
  var VT = [['vBajo', 48], ['vTenor', 52], ['vContralto', 55], ['vMezzo', 57], ['vSoprano', 60]];
  function setRoot(m, play) {
    m = Math.max(36, Math.min(84, m)); $('#root').value = m; $('#root2').value = m; $('#rName').textContent = noteName(m) + ' 🔊';
    $('#vchips').querySelectorAll('.vchip').forEach(function (b) { b.classList.toggle('sel', +b.getAttribute('data-m') === m); });
    if (play) { var c = ctx(); vtone(m2f(m), c.currentTime + 0.03, 1.2, 0.5); }
    try { localStorage.setItem('cv-canto-root', m); } catch (e) {}
  }
  function fillRoots() {
    $('#vchips').innerHTML = VT.map(function (v) { return '<button type="button" class="vchip" data-m="' + v[1] + '">' + tt(v[0]) + ' · ' + noteName(v[1]) + '</button>'; }).join('');
    $('#vchips').querySelectorAll('.vchip').forEach(function (b) { b.onclick = function () { setRoot(+b.getAttribute('data-m'), true); }; });
    $('#rMinus').onclick = function () { setRoot(+$('#root').value - 1, true); }; $('#rPlus').onclick = function () { setRoot(+$('#root').value + 1, true); };
    $('#rName').onclick = function () { setRoot(+$('#root').value, true); };
    var m = 60; try { m = +localStorage.getItem('cv-canto-root') || 60; } catch (e) {} setRoot(m, false);
  }

  /* ---------- calibración: nota cómoda de la persona ---------- */
  var calOn = false;
  function calPatient() { return (singer() || (window.CVPatient && CVPatient.get()) || ''); }
  function calUI() {
    var p = window.CVPatient && CVPatient.cal.get(calPatient()), el = $('#calInfo'); if (!el) return;
    el.textContent = p ? tt('calSaved').replace('{n}', noteName(p.midi)).replace('{hz}', Math.round(p.f0)).replace('{d}', p.ts.slice(0, 10)) : tt('calNone');
    $('#btnCal').textContent = tt(calOn ? 'calBusy' : (p ? 'calAgain' : 'calBtn'));
  }
  function applyCal(play) { var p = window.CVPatient && CVPatient.cal.get(calPatient()); if (p) setRoot(p.midi, !!play); calUI(); return !!p; }
  function calibrate(done) {
    if (calOn) return; calOn = true; calUI();
    var go = function () {
      var vals = [], t0 = performance.now(), D = 4000;
      setFx('🎯', tt('calSing'), 44);
      var iv = setInterval(function () {
        var el = performance.now() - t0, last = live[live.length - 1];
        if (el > 700 && last && last.f0 > 0 && nowT() - last.t < 0.12) vals.push(last.f0);
        var left = Math.max(0, Math.ceil((D - el) / 1000)); setFx(vals.length > 8 ? '🎵' : '🎯', tt('calSing') + ' ' + left, 44);
        if (el < D) return; clearInterval(iv); calOn = false;
        if (vals.length < 25) { setFx('🤔', tt('calFail'), 40); calUI(); if (done) done(false); return; }
        vals.sort(function (a, b) { return a - b; });
        var med = vals[Math.floor(vals.length / 2)], lo = vals[Math.floor(vals.length * 0.1)], hi = vals[Math.floor(vals.length * 0.9)], m = Math.round(f2m(med));
        // el tono cómodo debe ser estable; si varió más de 3 semitonos, repetir
        if (f2m(hi) - f2m(lo) > 3) { setFx('🤔', tt('calShaky'), 40); calUI(); if (done) done(false); return; }
        var who = calPatient(); CVPatient.cal.set(who, { midi: m, f0: med, src: 'canto' });
        setRoot(m, true); setFx('✅', tt('calOk').replace('{n}', noteName(m)), 44); calUI(); try { chime(2); } catch (e) {}
        if (done) done(true);
      }, 100);
    };
    if (!micOn) startAudio().then(go, function () { calOn = false; calUI(); status('errMic'); }); else go();
  }
  function setMode(m, pat) {
    if (take && take.state !== 'done') endTake(true);
    mode = m; take = null; cur = null; $('#btnSave').disabled = true; $('#result').hidden = true;
    if (pat) $('#pat').value = pat;
    buildModes(); $('#optsAfin').hidden = m !== 'afin'; $('#rootBox').hidden = (m === 'brillo'); $('#meter').hidden = !(m === 'afin' || m === 'ataque'); $('#optsEco').hidden = m !== 'eco'; $('#optsInter').hidden = m !== 'inter';
    $('#btnTone').hidden = (m === 'brillo'); $('#lvlBox').hidden = m !== 'afin'; selLvl = (!pat && selLvl && m === 'afin') ? selLvl : 0; renderHow(); lvlUI(); setFx('🎤', ''); buildReadouts(); draw();
    if (micOn) status('listening');
  }
  var RD = {
    afin: [['rdNote', 'note'], ['rdCents', 'cents'], ['rdF0', 'f0'], ['rdLevel', 'db']],
    eco: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdLevel', 'db']], inter: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdLevel', 'db']],
    ataque: [['rdNote', 'note'], ['rdCents', 'cents'], ['rdF0', 'f0'], ['rdLevel', 'db']], mpt: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdSec', 'tsec'], ['rdLevel', 'db']],
    vibrato: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdRate', 'vrate'], ['rdExt', 'vext']],
    messa: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdLevel', 'db'], ['rdCents', 'cents']],
    brillo: [['rdLevel', 'db'], ['rdSfr', 'sfr'], ['rdPeak', 'peak'], ['rdF0', 'f0']],
    pasaje: [['rdNote', 'note'], ['rdF0', 'f0'], ['rdLevel', 'db'], ['rdCents', 'cents']]
  };
  function buildReadouts() { $('#rds').innerHTML = RD[mode].map(function (r) { return '<div class="rd"><div class="k">' + tt(r[0]) + '</div><div class="v" id="rd_' + r[1] + '">–</div></div>'; }).join(''); }
  function setRd(k, v) { var e = $('#rd_' + k); if (e) e.textContent = v; }

  /* ---------- patrones ---------- */
  function pattern() {
    var p = $('#pat').value, bpm = Math.max(40, Math.min(140, +$('#bpm').value || 72)), b = 60 / bpm, root = +$('#root').value, notes = [], t = 0, offs, i;
    if (p === 'hold') return { notes: [{ m: root, s: 0, d: 6, sd: 6 }], total: 6, cd: 2, bpm: bpm, p: p };
    var cfg = { five: [[0, 2, 4, 5, 7, 5, 4, 2, 0], [1, 1, 1, 1, 1, 1, 1, 1, 2], 1], arp: [[0, 4, 7, 12, 7, 4, 0], [1, 1, 1, 1, 1, 1, 2], 1], stac: [[0, 7, 0, 7, 0], [1, 1, 1, 1, 1], 0.45], run: [[0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], 0.9], oct: [[0, 12, 0, 12, 0], [1, 1, 1, 1, 2], 1], third: [[0, 4, 2, 5, 4, 7, 5, 4, 2, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1, 2], 1] }[p];
    offs = cfg[0]; for (i = 0; i < offs.length; i++) { var d = cfg[1][i] * b; notes.push({ m: root + offs[i], s: t, d: d, sd: d * cfg[2] }); t += d; }
    return { notes: notes, total: t, cd: 3 * b, bpm: bpm, p: p, beat: b };
  }
  var SC = [0, 2, 4, 5, 7, 9, 11, 12];
  function buildEx() {
    var root = +$('#root2').value || 60, i;
    if (mode === 'eco') {
      var n = +$('#ecoN').value || 4, deg = [0, 2, 4][Math.floor(Math.random() * 3)], seq = [], b = 0.75, L = [], N = [];
      for (i = 0; i < n; i++) { seq.push(deg); var st; do { st = Math.floor(Math.random() * 7) - 3; } while (st === 0 || deg + st < 0 || deg + st > 7); deg += st; }
      seq.forEach(function (d, k) { L.push({ m: root + SC[d], s: k * b, sd: b * 0.9 }); N.push({ m: root + SC[d], s: k * b, d: b, sd: b * 0.9 }); });
      return { ex: 1, hide: true, listen: L, notes: N, total: n * b, cd: n * b + 1.3, p: 'eco', label: 'eco' };
    }
    if (mode === 'inter') {
      var iv = $('#interSel').value, v = iv === 'rand' ? [2, 3, 4, 5, 7, 9, 12][Math.floor(Math.random() * 7)] : +iv;
      return { ex: 1, hide: true, listen: [{ m: root, s: 0, sd: 1.5 }], notes: [{ m: root + v, s: 0, d: 3, sd: 3 }], total: 3, cd: 2.6, p: 'inter', label: 'inter', iv: v };
    }
    var N2 = [0, 1, 2, 3].map(function (k) { return { m: root, s: k * 2.6, d: 2.6, sd: 1.3 }; });
    return { ex: 1, hide: false, listen: [{ m: root, s: 0, sd: 1.5 }], notes: N2, total: 4 * 2.6, cd: 2.2, p: 'ataque', label: 'ataque' };
  }
  function playGuide(P, at0) {
    var c = ctx(), base = at0 == null ? c.currentTime + 0.1 : at0, i;
    if (P.p === 'hold') { vtone(m2f(P.notes[0].m), base + P.cd, 1.5, 0.5); return; }
    P.notes.forEach(function (n) { vtone(m2f(n.m), base + P.cd + n.s, Math.max(0.2, n.sd), 0.5); });
  }
  function playRef() { var c = ctx(), r = +(mode === 'afin' ? $('#root').value : $('#root2').value); vtone(m2f(r), c.currentTime + 0.05, 2, 0.5); }

  /* ---------- bucle de captura ---------- */
  var lastBuzz = 0, wasIn = false;
  function frame() {
    if (!micOn) return;
    an.getFloatTimeDomainData(tbuf); an.getFloatFrequencyData(fbuf);
    var x = tbuf.subarray(2048), s = 0, i; for (i = 0; i < x.length; i++) s += x[i] * x[i];
    var db = 10 * Math.log10(s / x.length + 1e-12), t = nowT(), f = { t: t, db: db, f0: 0, m: NaN, sfr: NaN, pk: NaN };
    if (db > -55) { var y = yin(x, fs, 70, 1200); if (y.conf > 0.85 && y.f0 > 0) { f.f0 = y.f0; f.m = f2m(y.f0); } }
    // brillo: energía 2–4 kHz frente a 0,1–1 kHz (dB) y pico 2–4,5 kHz
    var bh = fs / 4096, lo = 0, hi = 0, bi, pkv = -999, pki = 0;
    for (bi = Math.round(100 / bh); bi < Math.round(1000 / bh); bi++) lo += Math.pow(10, fbuf[bi] / 10);
    for (bi = Math.round(2000 / bh); bi < Math.round(4000 / bh); bi++) hi += Math.pow(10, fbuf[bi] / 10);
    for (bi = Math.round(2000 / bh); bi < Math.round(4500 / bh); bi++) if (fbuf[bi] > pkv) { pkv = fbuf[bi]; pki = bi; }
    if (db > -55) { f.sfr = 10 * Math.log10((hi + 1e-20) / (lo + 1e-20)); f.pk = pki * bh; }
    live.push(f); while (live.length > 400) live.shift();
    if (take) takeFrame(f);
    readouts(f); fxUpdate(f); draw();
  }
  function curTarget(t) { // nota objetivo del patrón en el instante t de la toma
    if (!take || !take.P) return null; var P = take.P, r = t - P.cd, i;
    for (i = 0; i < P.notes.length; i++) { var n = P.notes[i]; if (r >= n.s && r < n.s + n.d) return n; } return null;
  }
  function readouts(f) {
    var voiced = f.f0 > 0, m = f.m, tg = (mode === 'afin' || mode === 'ataque') && take && take.state === 'run' ? curTarget(f.t - take.t0) : null, cents = NaN;
    setRd('db', f.db > -80 ? f.db.toFixed(0) : '–'); setRd('f0', voiced ? f.f0.toFixed(1) + ' Hz' : '–'); setRd('note', voiced ? noteName(m) : '–');
    if (voiced) { cents = tg ? foldC((m - tg.m) * 100) : (mode === 'afin' ? (m - Math.round(m)) * 100 : cents); if (mode === 'messa' && take && take.ref != null) cents = (m - take.ref) * 100; }
    setRd('cents', isFinite(cents) ? (cents > 0 ? '+' : '') + cents.toFixed(0) : '–');
    if (mode === 'mpt') setRd('tsec', take && take.vs ? take.vs.toFixed(1) + ' s' : '0.0 s');
    setRd('sfr', isFinite(f.sfr) ? f.sfr.toFixed(1) : '–'); setRd('peak', isFinite(f.pk) ? Math.round(f.pk) + ' Hz' : '–');
    if (mode === 'vibrato') { var v = vib(live.filter(function (q) { return q.t > f.t - 1.7; }), 0.025); setRd('vrate', v ? v.rate.toFixed(1) + ' Hz' : '–'); setRd('vext', v ? '±' + v.ext.toFixed(0) + ' c' : '–'); }
    if (isFinite(cents) && (mode === 'afin' || mode === 'ataque')) {
      var abs = Math.abs(cents); $('#meter i').style.left = (50 + Math.max(-50, Math.min(50, cents)) / 2) + '%';
      var inn = abs < 25 && !!tg; if (inn && !wasIn && $('#haptic').checked && navigator.vibrate && f.t - lastBuzz > 0.4) { navigator.vibrate(15); lastBuzz = f.t; } wasIn = inn;
    }
  }

  /* ---------- tomas ---------- */
  function startTake() {
    if (!micOn) { startAudio().then(startTake, function () { status('errMic'); }); return; }
    var P = mode === 'afin' ? pattern() : EXM[mode] ? buildEx() : null, dur = P ? P.cd + P.total : 1.5 + DUR[mode];
    take = { state: 'count', t0: nowT(), P: P, dur: dur, cd: P ? P.cd : 1.5, frames: [], mode: mode, ref: null, label: P ? P.p : '' };
    cur = null; $('#btnSave').disabled = true; $('#result').hidden = true; $('#btnRec').textContent = tt('btnStop');
    var c = ctx(), at = c.currentTime + 0.05, b = P && P.beat ? P.beat : 0.5;
    if (P && P.ex) { P.listen.forEach(function (n) { vtone(m2f(n.m), at + n.s, n.sd, 0.5); }); if (P.p === 'ataque') P.notes.forEach(function (n) { click(at + P.cd + n.s - 0.05); }); }
    else if (P) { var k; for (k = 0; k < (P.p === 'hold' ? 2 : 3); k++) click(at + k * (P.p === 'hold' ? 1 : P.beat)); playGuide(P, at); }
    else { click(at); click(at + 0.75); if (+$('#root2').value) tone(m2f(+$('#root2').value), at, 1.2, 0.12); }
    if (P && P.ex) status('listenNow'); else status('countIn');
  }
  function takeFrame(f) {
    var rel = f.t - take.t0;
    if (take.state === 'count' && rel >= take.cd) { take.state = 'run'; status('singNow'); }
    if (take.state === 'run') { take.frames.push({ t: rel, db: f.db, f0: f.f0, m: f.m, sfr: f.sfr, pk: f.pk }); if (rel >= take.dur) endTake(false); }
    else if (take.state === 'count' && take.mode === 'messa' && isFinite(f.m)) { /* ref tonal se fija en la fase cantada */ }
    if (take && take.state === 'run' && take.mode === 'mpt') { if (f.f0 > 0) { if (take.lastV == null || rel - take.lastV < 0.3) take.vs = (take.vs || 0) + 0.025; take.lastV = rel; } else if (take.lastV != null && rel - take.lastV > 1.2 && (take.vs || 0) > 2) endTake(false); }
    if (take && take.state === 'run' && take.mode === 'messa' && take.ref == null && isFinite(f.m) && f.db > -50) take.ref = f.m;
    if (take && take.state === 'run' && take.mode === 'messa') status(null, (rel - take.cd) < DUR.messa / 2 ? '↗ crescendo' : '↘ decrescendo');
  }
  function endTake(silent) {
    if (!take || take.state === 'done') return;
    take.state = 'done'; $('#btnRec').textContent = tt('btnRec');
    if (silent) { take = null; return; }
    lastTake[take.mode] = { frames: take.frames.slice(), P: take.P, dur: take.dur, cd: take.cd };
    analyze(); status('takeDone');
  }

  /* ---------- análisis ---------- */
  function vib(fr, dt) { // vibrato en un tramo voiced continuo
    var seg = [], best = [], last = null;
    fr.forEach(function (q) { if (isFinite(q.m) && q.f0 > 0) { if (last != null && q.t - last > 0.1) { if (seg.length > best.length) best = seg; seg = []; } seg.push(q); last = q.t; } });
    if (seg.length > best.length) best = seg; if (best.length < 36) return null; // ≥ ~0,9 s
    var base = best.map(function (q) { return q.m * 100; }), n = base.length, w = 14, det = [], i, j;
    for (i = 0; i < n; i++) { var a = Math.max(0, i - w), b = Math.min(n - 1, i + w), s = 0; for (j = a; j <= b; j++) s += base[j]; det.push(base[i] - s / (b - a + 1)); }
    var cr = [], dur = best[n - 1].t - best[0].t;
    for (i = 1; i < n; i++) if (det[i - 1] < 0 && det[i] >= 0) cr.push(best[i].t);
    if (cr.length < 2) return { rate: 0, ext: 0 };
    var rate = (cr.length - 1) / (cr[cr.length - 1] - cr[0]), sd = det.slice().sort(function (a, b) { return a - b; });
    return { rate: rate, ext: (sd[Math.floor(n * 0.95)] - sd[Math.floor(n * 0.05)]) / 2, dur: dur };
  }
  function analyze() {
    var T = take, fr = T.frames, vo = fr.filter(function (q) { return q.f0 > 0; }), R = { mode: T.mode, met: {}, html: '', sum: '' };
    if (vo.length < 8 && T.mode !== 'brillo') { $('#result').hidden = false; $('#result').innerHTML = '<p class="note">' + tt('noVoice') + '</p>'; return; }
    if (T.mode === 'mpt') {
      var seg = [], bestSeg = [], lt = null;
      vo.forEach(function (q) { if (lt != null && q.t - lt > 0.25) { if (seg.length > bestSeg.length) bestSeg = seg; seg = []; } seg.push(q); lt = q.t; }); if (seg.length > bestSeg.length) bestSeg = seg;
      var secs = bestSeg.length ? bestSeg[bestSeg.length - 1].t - bestSeg[0].t : 0, st2 = bestSeg.filter(function (q) { return q.t > bestSeg[0].t + 1; }).map(function (q) { return q.m * 100; }), mm = mean(st2), sd = st2.length > 3 ? Math.sqrt(mean(st2.map(function (x) { return (x - mm) * (x - mm); }))) : 0;
      var dd0 = load(), prevBest = (dd0.game.best || {}).mpt || 0, rec = secs > prevBest + 0.05;
      if (rec) { dd0.game.best = dd0.game.best || {}; dd0.game.best.mpt = +secs.toFixed(1); store(dd0); }
      R.met = { sec: +secs.toFixed(1), sd: Math.round(sd), record: rec ? 1 : 0 }; R.sum = fmt(tt('sumMpt'), { s: secs.toFixed(1), d: Math.round(sd) });
      R.html = '<p><b>' + tt('mptSec') + ': ' + secs.toFixed(1) + ' s</b> · ' + tt('mptSd') + ': ±' + Math.round(sd) + ' cents' + (prevBest ? ' · ' + tt('mptBest') + ': ' + Math.max(prevBest, secs).toFixed(1) + ' s' : '') + '</p>' + (rec && prevBest ? '<p class="ok">' + tt('mptRecord') + '</p>' : '');
    } else if (T.mode === 'ataque') {
      var ar = [], sc = [], se = [];
      T.P.notes.forEach(function (n, i) {
        var a = T.cd + n.s, f = vo.filter(function (q) { return q.t >= a - 0.1 && q.t <= a + 2; });
        if (f.length < 5) { ar.push({ i: i + 1, p: null }); return; }
        var t1 = f[0].t, cs = f.map(function (q) { return foldC((q.m - n.m) * 100); }), first = mean(cs.slice(0, 3)), settle = null, k;
        for (k = 0; k + 4 < cs.length; k++) { var ok = true, j; for (j = 0; j < 5; j++) if (Math.abs(cs[k + j]) > 35) { ok = false; break; } if (ok) { settle = (f[k].t - t1) * 1000; break; } }
        ar.push({ i: i + 1, sc: first, st: settle }); sc.push(Math.abs(first)); if (settle != null) se.push(settle);
      });
      var msc = sc.length ? med(sc) : 0, mse = se.length ? med(se) : 999;
      R.met = { scoop: Math.round(msc), settleMs: Math.round(mse) }; R.sum = fmt(tt('sumAtaque'), { a: Math.round(msc), m: Math.round(mse) });
      R.html = '<table><tr><th>#</th><th>' + tt('ataqueScoop') + '</th><th>' + tt('ataqueSettle') + '</th></tr>' + ar.map(function (r) { return r.sc == null && r.p == null ? '<tr><td>' + r.i + '</td><td colspan="2">—</td></tr>' : '<tr><td>' + r.i + '</td><td class="' + (Math.abs(r.sc) < 30 ? 'ok' : Math.abs(r.sc) < 60 ? 'mid' : 'bad') + '">' + (r.sc > 0 ? '+' : '') + Math.round(r.sc) + ' c</td><td>' + (r.st == null ? '—' : Math.round(r.st) + ' ms') + '</td></tr>'; }).join('') + '</table>';
    } else if (T.mode === 'afin' || T.mode === 'eco' || T.mode === 'inter') {
      var rows = [], tot = 0, inn = 0, devs = [], sg = [];
      T.P.notes.forEach(function (n) {
        var sk = Math.min(0.3 * n.sd, 0.4), a = T.cd + n.s + sk, b = T.cd + n.s + n.sd;
        var f = vo.filter(function (q) { return q.t >= a && q.t <= b; }), cs = f.map(function (q) { return foldC((q.m - n.m) * 100); });
        if (f.length < 4) { rows.push({ n: noteName(n.m), p: null }); return; }
        var p = cs.filter(function (c) { return Math.abs(c) <= 50; }).length / cs.length, md = mean(cs.map(Math.abs)), bi = mean(cs);
        tot += cs.length; inn += cs.filter(function (c) { return Math.abs(c) <= 50; }).length; devs = devs.concat(cs.map(Math.abs)); sg = sg.concat(cs);
        rows.push({ n: noteName(n.m), p: p, md: md, b: bi });
      });
      var pc = tot ? Math.round(100 * inn / tot) : 0, mdv = tot ? mean(devs) : 0, bias = tot ? mean(sg) : 0;
      R.met = { pct50: pc, meanDev: Math.round(mdv), bias: Math.round(bias) }; R.sum = fmt(tt('sumAfin'), { p: pc, m: Math.round(mdv) });
      R.html = '<h3>' + tt('resNotes') + '</h3><table><tr><th>#</th><th>' + tt('rdNote') + '</th><th>' + tt('resTotal') + '</th><th>' + tt('resMean') + '</th></tr>' + rows.map(function (r, i) {
        if (r.p == null) return '<tr><td>' + (i + 1) + '</td><td>' + r.n + '</td><td colspan="2">—</td></tr>';
        var cl = r.p >= 0.8 ? 'ok' : r.p >= 0.5 ? 'mid' : 'bad'; return '<tr><td>' + (i + 1) + '</td><td>' + r.n + '</td><td class="' + cl + '">' + Math.round(r.p * 100) + ' %</td><td>' + Math.round(r.md) + ' c (' + (r.b > 0 ? '+' : '') + Math.round(r.b) + ')</td></tr>';
      }).join('') + '</table><p><b>' + tt('resTotal') + ': ' + pc + ' %</b> · ' + tt('resMean') + ': ' + Math.round(mdv) + ' c · ' + tt('resBias') + ': ' + (Math.abs(bias) < 10 ? tt('biasOk') : bias > 0 ? tt('biasSharp') : tt('biasFlat')) + '</p>' + (T.mode === 'eco' ? '<p class="note">' + tt('revealMelody') + ': ' + T.P.notes.map(function (n) { return noteName(n.m); }).join(' – ') + '</p>' : '') + (T.mode === 'inter' ? '<p class="note">' + tt('intervalAsked') + ': ' + tt('iv' + T.P.iv) + ' (' + noteName(T.P.notes[0].m - T.P.iv) + ' → ' + noteName(T.P.notes[0].m) + ')</p>' : '');
    } else if (T.mode === 'vibrato') {
      var v = vib(vo.filter(function (q) { return q.t >= T.cd + 0.6; }).map(function (q) { return { t: q.t, m: q.m, f0: q.f0 }; }), 0.025);
      if (!v) { $('#result').hidden = false; $('#result').innerHTML = '<p class="note">' + tt('noVoice') + '</p>'; return; }
      var cl = v.ext < 20 || v.rate === 0 ? 'vNone' : v.rate < 4.5 ? 'vSlow' : v.rate > 7.5 ? 'vFast' : 'vNat';
      R.met = { rate: +v.rate.toFixed(2), ext: Math.round(v.ext) }; R.sum = fmt(tt('sumVib'), { r: v.rate.toFixed(1), e: Math.round(v.ext) });
      R.html = '<p><b>' + v.rate.toFixed(1) + ' Hz · ±' + Math.round(v.ext) + ' cents</b> — <span class="' + (cl === 'vNat' ? 'ok' : 'mid') + '">' + tt(cl) + '</span></p><p class="note">' + tt('vRef') + '</p>';
    } else if (T.mode === 'messa') {
      var sm = vo.map(function (q, i, a) { var s = 0, c = 0, j; for (j = Math.max(0, i - 3); j <= Math.min(a.length - 1, i + 3); j++) { s += a[j].db; c++; } return { t: q.t, db: s / c, m: q.m }; });
      var pk = sm.reduce(function (a, b) { return b.db > a.db ? b : a; }), t1 = sm[0].t, t2 = sm[sm.length - 1].t, pf = (pk.t - t1) / Math.max(0.1, t2 - t1);
      var st = mean(sm.filter(function (q) { return q.t < t1 + 0.6; }).map(function (q) { return q.db; })), en = mean(sm.filter(function (q) { return q.t > t2 - 0.6; }).map(function (q) { return q.db; }));
      var loud = sm.filter(function (q) { return q.db > pk.db - 3; }).map(function (q) { return q.m; }), soft = sm.filter(function (q) { return q.t < t1 + 1; }).map(function (q) { return q.m; });
      var dr = (mean(loud) - mean(soft)) * 100, up = pk.db - st, dn = pk.db - en;
      R.met = { peakPct: Math.round(pf * 100), rise: +up.toFixed(1), fall: +dn.toFixed(1), drift: Math.round(dr) }; R.sum = fmt(tt('sumMessa'), { p: Math.round(pf * 100), u: up.toFixed(0), d: dn.toFixed(0) });
      R.html = '<table><tr><td>' + tt('mPeakAt') + '</td><td class="' + (pf > 0.35 && pf < 0.65 ? 'ok' : 'mid') + '">' + Math.round(pf * 100) + ' %</td></tr><tr><td>' + tt('mRise') + '</td><td>+' + up.toFixed(1) + ' dB</td></tr><tr><td>' + tt('mFall') + '</td><td>−' + dn.toFixed(1) + ' dB</td></tr><tr><td>' + tt('mDrift') + '</td><td class="' + (Math.abs(dr) < 30 ? 'ok' : 'mid') + '">' + (dr > 0 ? '+' : '') + Math.round(dr) + ' cents</td></tr></table><p class="note">' + tt('mHint') + '</p>';
    } else if (T.mode === 'brillo') {
      var bs = fr.filter(function (q) { return isFinite(q.sfr) && q.db > -50; });
      if (bs.length < 8) { $('#result').hidden = false; $('#result').innerHTML = '<p class="note">' + tt('noVoice') + '</p>'; return; }
      var sfr = mean(bs.map(function (q) { return q.sfr; })), pf2 = med(bs.map(function (q) { return q.pk; }));
      R.met = { sfr: +sfr.toFixed(1), peakHz: Math.round(pf2) }; R.sum = fmt(tt('sumBrillo'), { s: sfr.toFixed(1), f: Math.round(pf2) });
      R.html = '<p><b>' + tt('rdSfr') + ': ' + sfr.toFixed(1) + ' dB</b> · ' + tt('rdPeak') + ': ' + Math.round(pf2) + ' Hz</p>';
    } else { // pasaje
      var ms = vo.map(function (q) { return q.m; }), lo = Math.min.apply(null, ms), hi = Math.max.apply(null, ms), br = [], sm2 = 0, pr = 0, i;
      for (i = 1; i < vo.length; i++) { var gap = vo[i].t - vo[i - 1].t, dd = Math.abs(vo[i].m - vo[i - 1].m); if (gap <= 0.06) { pr++; if (dd < 0.6) sm2++; } if (gap <= 0.15 && dd >= 2.5 && (!br.length || vo[i].t - br[br.length - 1].t > 0.3)) br.push({ t: vo[i].t, n: noteName(vo[i].m) }); }
      var sp = pr ? Math.round(100 * sm2 / pr) : 0;
      R.met = { lo: Math.round(lo), hi: Math.round(hi), range: +(hi - lo).toFixed(1), breaks: br.length, smooth: sp };
      R.sum = fmt(tt('sumPasaje'), { lo: noteName(lo), hi: noteName(hi), n: br.length });
      R.html = '<p><b>' + tt('pRange') + ': ' + noteName(lo) + ' – ' + noteName(hi) + '</b> (' + (hi - lo).toFixed(0) + ' st) · ' + tt('pSmooth') + ': ' + sp + ' %</p><p>' + tt('pBreaks') + ': ' + (br.length ? '<span class="mid">' + br.map(function (b) { return b.n; }).join(', ') + '</span>' : '<span class="ok">' + tt('pNoBreaks') + '</span>') + '</p>';
    }
    R.stars = starsFor(R); var msg = award(R); if (run && run.on) run.stars += R.stars; chime(R.stars);
    cur = R; $('#result').hidden = false; $('#result').innerHTML = starsHtml(R, msg) + R.html; $('#btnSave').disabled = false;
  }

  /* ---------- dibujo ---------- */
  var cv = $('#cv'), g = cv.getContext('2d');
  function size() { var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function draw() {
    var W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    if (dm) { if (nowT() < dm.t0 + dm.dur + 0.3 && dm.mode === mode) return drawDemo(W, H); dm = null; setFx('🎤', ''); }
    g.clearRect(0, 0, W, H); g.fillStyle = '#1f1a2b'; g.fillRect(0, 0, W, H);
    var inTake = take && take.state !== 'idle', fr, t0, span;
    if (inTake) { span = take.dur; t0 = take.t0; fr = take.state === 'done' ? take.frames : null; } else { span = 8; t0 = nowT() - span; }
    var pts; if (inTake) pts = take.frames.map(function (q) { return { t: q.t, db: q.db, f0: q.f0, m: q.m, sfr: q.sfr }; }); else pts = live.filter(function (q) { return q.t >= t0; }).map(function (q) { return { t: q.t - t0, db: q.db, f0: q.f0, m: q.m, sfr: q.sfr }; });
    var X = function (t) { return 8 + (W - 16) * t / span; };
    g.font = '11px system-ui'; g.textBaseline = 'middle';
    if (mode === 'brillo') return drawSpec(W, H);
    if (mode === 'messa') return drawDb(W, H, pts, span, X);
    // vista de tono
    var ms = pts.filter(function (q) { return q.f0 > 0; }).map(function (q) { return q.m; }), lo, hi, rel = false, base = 0;
    if (mode === 'afin' && take && take.P) { var tm = take.P.notes.map(function (n) { return n.m; }); lo = Math.min.apply(null, tm) - 3; hi = Math.max.apply(null, tm) + 3; }
    else if (mode === 'vibrato') { var rec = live.filter(function (q) { return q.f0 > 0 && q.t > nowT() - 2; }).map(function (q) { return q.m; }); base = ms.length ? med(inTake ? ms : (rec.length ? rec : ms)) : 60; lo = base - 1.5; hi = base + 1.5; }
    else if (ms.length) { lo = Math.min.apply(null, ms) - 2; hi = Math.max.apply(null, ms) + 2; } else { lo = 55; hi = 72; }
    if (hi - lo < 8) { var c = (hi + lo) / 2; lo = c - 4; hi = c + 4; }
    var Y = function (m) { return H - 14 - (H - 28) * (m - lo) / (hi - lo); };
    var m;
    for (m = Math.ceil(lo); m <= hi; m++) { var nat = NN[((m % 12) + 12) % 12].length === 1; g.strokeStyle = nat ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, Y(m)); g.lineTo(W, Y(m)); g.stroke(); if (nat && mode !== 'vibrato') { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(noteName(m), 3, Y(m) - 6); } }
    if (mode === 'vibrato') { g.fillStyle = 'rgba(255,255,255,.5)'; [-100, -50, 50, 100].forEach(function (c) { g.fillText((c > 0 ? '+' : '') + c + 'c', 3, Y(base + c / 100) - 6); }); }
    if (take && take.P && !(take.P.hide && take.state !== 'done')) { take.P.notes.forEach(function (n) { g.fillStyle = 'rgba(224,85,158,.28)'; var x1 = X(take.cd + n.s), x2 = X(take.cd + n.s + n.sd); g.fillRect(x1, Y(n.m + 0.5), x2 - x1, Y(n.m - 0.5) - Y(n.m + 0.5)); }); }
    if (inTake && take.cd) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(take.cd), 0); g.lineTo(X(take.cd), H); g.stroke(); g.setLineDash([]); }
    // fantasma
    var gh = lastTake[mode]; if (inTake && $('#ghost').checked && gh && !(take.P && take.P.hide) && gh !== lastTake[mode + '_cur']) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.beginPath(); var go = false; gh.frames.forEach(function (q) { if (q.f0 > 0 && q.t <= span && (take.state !== 'done' || gh.frames !== take.frames)) { var mm = q.m; var x = X(q.t), y = Y(mm); if (!go) { g.moveTo(x, y); go = true; } else g.lineTo(x, y); } else go = false; }); g.stroke(); }
    g.lineWidth = 3; var prev = null;
    pts.forEach(function (q) {
      if (!(q.f0 > 0)) { prev = null; return; }
      var tg = take && take.P && take.state !== 'idle' && !(take.P.hide && take.state !== 'done') ? tgAt(q.t) : null, col = '#ff9bd0';
      if (tg) { var dv = Math.abs(foldC((q.m - tg.m) * 100)); col = dv < 25 ? '#6be3a8' : dv < 50 ? '#f0c060' : '#ff6b6b'; }
      var x = X(q.t), y = Y(q.m); if (prev && q.t - prev.t < 0.1) { g.strokeStyle = col; g.beginPath(); g.moveTo(X(prev.t), Y(prev.m)); g.lineTo(x, y); g.stroke(); } prev = q;
    });
    if (!pts.length || !ms.length) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(micOn ? tt('listening') : tt('idle'), W / 2, H / 2); g.textAlign = 'left'; }
  }
  function tgAt(rel) { var P = take.P, r = rel - P.cd, i; for (i = 0; i < P.notes.length; i++) { var n = P.notes[i]; if (r >= n.s && r < n.s + n.d) return n; } return null; }
  function drawDb(W, H, pts, span, X) {
    var Y = function (d) { return H - 14 - (H - 28) * (d + 70) / 70; }, d;
    g.fillStyle = 'rgba(255,255,255,.5)'; for (d = -60; d <= 0; d += 20) { g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(0, Y(d)); g.lineTo(W, Y(d)); g.stroke(); g.fillText(d + ' dB', 3, Y(d) - 6); }
    if (take) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(take.cd), 0); g.lineTo(X(take.cd), H); g.stroke(); g.setLineDash([]); }
    var v = pts.filter(function (q) { return q.f0 > 0; });
    if (take && take.state === 'done' && v.length > 8) { // curva ideal escalada al pico real
      var pk = Math.max.apply(null, v.map(function (q) { return q.db; })), st = v[0].db, a = take.cd + 0.2, b = take.cd + DUR.messa - 0.2, m = (a + b) / 2;
      g.strokeStyle = 'rgba(107,227,168,.8)'; g.setLineDash([6, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(X(a), Y(st)); g.lineTo(X(m), Y(pk)); g.lineTo(X(b), Y(st)); g.stroke(); g.setLineDash([]);
    }
    g.lineWidth = 3; g.strokeStyle = '#ff9bd0'; g.beginPath(); var go = false; pts.forEach(function (q) { if (q.f0 > 0) { var x = X(q.t), y = Y(q.db); if (!go) { g.moveTo(x, y); go = true; } else g.lineTo(x, y); } else go = false; }); g.stroke();
    if (!v.length) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(micOn ? tt('listening') : tt('idle'), W / 2, H / 2); g.textAlign = 'left'; }
  }
  function drawSpec(W, H) {
    if (!micOn) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(tt('idle'), W / 2, H / 2); g.textAlign = 'left'; return; }
    var bh = fs / 4096, fmax = 6000, X = function (f) { return 8 + (W - 16) * f / fmax; }, Y = function (d) { return H - 14 - (H - 28) * Math.max(0, Math.min(1, (d + 110) / 90)); };
    g.fillStyle = 'rgba(224,85,158,.2)'; g.fillRect(X(2000), 0, X(4000) - X(2000), H);
    g.fillStyle = 'rgba(255,255,255,.5)'; [0, 1000, 2000, 3000, 4000, 5000, 6000].forEach(function (f) { g.fillText((f / 1000) + 'k', X(f) + 2, H - 6); });
    g.strokeStyle = '#ff9bd0'; g.lineWidth = 2; g.beginPath(); var i, n = Math.round(fmax / bh); for (i = 1; i < n; i++) { var x = X(i * bh), y = Y(fbuf[i]); if (i === 1) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  }

  /* ---------- historial ---------- */
  var KEY = 'cv-canto-v1';
  function load() { var d; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} d = d || {}; d.results = d.results || []; d.game = d.game || { stars: 0, days: [], lvl: 1 }; return d; }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function singer() { return ($('#singer').value || '').trim(); }
  function save() {
    if (!cur) return; var s = singer(); if (!s) { $('#singer').focus(); status(null, '⚠ ' + tt('needSinger')); return; }
    var d = load(); d.results.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: new Date().toISOString(), singer: s, mode: cur.mode, ex: take && take.label || '', met: cur.met, sum: cur.sum }); store(d);
    if (window.CVPatient) CVPatient.set(s); $('#btnSave').disabled = true; status('saved'); hist();
  }
  function hist() {
    var d = load().results, f = $('#hFilter'), sel = f.value, names = []; d.forEach(function (r) { if (names.indexOf(r.singer) < 0) names.push(r.singer); });
    f.innerHTML = '<option value="">' + tt('hAll') + '</option>' + names.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join(''); if (names.indexOf(sel) >= 0) f.value = sel; sel = f.value;
    var rows = d.filter(function (r) { return !sel || r.singer === sel; }).sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
    $('#hist').innerHTML = rows.length ? '<table class="htab"><tr><th>' + tt('hDate') + '</th><th>' + tt('hSinger') + '</th><th>' + tt('hEx') + '</th><th>' + tt('hRes') + '</th><th></th></tr>' + rows.map(function (r) {
      return '<tr><td>' + r.ts.slice(0, 10) + '</td><td>' + esc(r.singer) + '</td><td>' + tt(MK[r.mode]) + '</td><td>' + esc(r.sum) + '</td><td><button class="btn ghost sm" data-del="' + r.id + '" aria-label="' + tt('hDel') + '">✕</button></td></tr>'; }).join('') + '</table>' : '<p class="note">' + tt('hEmpty') + '</p>';
    $('#hist').querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm(tt('confirmDel'))) return; var dd = load(); dd.results = dd.results.filter(function (r) { return r.id !== b.getAttribute('data-del'); }); store(dd); hist(); }; });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function csv() {
    var d = load().results, q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var out = ['fecha,cantante,ejercicio,resultado,metricas'].concat(d.map(function (r) { return [r.ts, r.singer, r.mode, r.sum, JSON.stringify(r.met)].map(q).join(','); })).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out], { type: 'text/csv' })); a.download = 'estudio-canto.csv'; a.click();
  }

  /* ---------- programas de sesión (manual o automático) ---------- */
  var run = null, runTimer = null, pacerOn = false;
  var fmtT = function (sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), q = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (q < 10 ? '0' : '') + q; };
  function routinesUI() {
    var L = LANG(); $('#routines').innerHTML = Object.keys(CANTO_ROUTINES).map(function (k) { var r = CANTO_ROUTINES[k], mins = r.steps.reduce(function (a2, x) { return a2 + CANTO_STEPS[x].dur; }, 0); return '<div class="rcard" data-r="' + k + '" role="button" tabindex="0"><b>' + r.icon + ' ' + r.t[L] + '</b><span>' + r.steps.length + ' ' + tt('cardSteps') + ' · ~' + mins + ' min<br>' + r.steps.map(function (x) { return CANTO_STEPS[x].t[L]; }).join(' · ') + '</span><span class="rgo" data-go="' + k + '">' + tt('cardPlay') + '</span></div>'; }).join('');
    $('#routines').querySelectorAll('[data-r]').forEach(function (b) {
      var k = b.getAttribute('data-r'); b.onclick = function (e) { openRun(k, !!(e.target.getAttribute && e.target.getAttribute('data-go'))); }; b.onkeydown = function (e) { if (e.key === 'Enter') openRun(k, false); };
    });
  }
  function stepOf(i) { return CANTO_STEPS[CANTO_ROUTINES[run.k].steps[i]]; }
  function totalSec() { return CANTO_ROUTINES[run.k].steps.reduce(function (a2, x) { return a2 + CANTO_STEPS[x].dur * 60; }, 0); }
  function openRun(k, play) {
    run = { k: k, i: 0, phase: 'ready', left: 0, on: false, auto: $('#runAuto').checked, stars: 0, startAt: 0, doneSec: 0 };
    $('#run').hidden = false; document.body.classList.remove('running'); $('#mini').hidden = true; if (!runTimer) runTimer = setInterval(runLoop, 200);
    showStep(); if (play) runStart(); else $('#run').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function runStart() { // botón ▶ Comenzar / Pausar / Seguir
    if (!run) return;
    if (run.phase === 'ready' || run.phase === 'done') { run.i = run.phase === 'done' ? 0 : run.i; run.stars = 0; run.doneSec = 0; run.auto = $('#runAuto').checked; document.body.classList.add('running'); $('#mini').hidden = false; ctx(); var go0 = function () { beginPhase(+$('#runPrep').value > 0 ? 'prep' : 'work'); }; if (run.auto && !run.calTried && !calOn && window.CVPatient && !CVPatient.cal.get(calPatient())) { run.calTried = true; calibrate(function () { if (run && run.phase !== 'prep' && run.phase !== 'work') runStart(); }); return; } if (run.auto && !micOn) startAudio().catch(function () { status('errMic'); }); go0(); return; }
    if (run.on) { run.left = Math.max(0, (run.endAt - performance.now()) / 1000); run.on = false; if (take && take.state !== 'done') endTake(true); try { speechSynthesis.cancel(); } catch (e) {} }
    else { run.endAt = performance.now() + run.left * 1000; run.on = true; }
    renderRun();
  }
  function beginPhase(ph) {
    var s = stepOf(run.i), key = CANTO_ROUTINES[run.k].steps[run.i], L = LANG();
    run.phase = ph; run.on = true; run.left = ph === 'prep' ? +$('#runPrep').value : s.dur * 60; run.total = run.left; run.endAt = performance.now() + run.left * 1000; run.lastTick = -1; run.nextTake = 0; run.takes = 0; run.rootBase = +$('#root').value;
    pacerOn = ph === 'work' && !!s.pacer;
    try { var c = ctx(), t = c.currentTime + 0.02; if (ph === 'prep') tone(660, t, 0.18, 0.12, 'sine'); else { tone(880, t, 0.16, 0.14, 'sine'); tone(1175, t + 0.18, 0.2, 0.14, 'sine'); } } catch (e) {}
    if (ph === 'prep' && $('#runSay').checked && window.speechSynthesis) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance((run.i === 0 ? '' : tt('runNextUp') + ': ') + s.t[L]); u.lang = { es: 'es-CL', pt: 'pt-BR', en: 'en-US' }[L]; speechSynthesis.speak(u); } catch (e) {} }
    if (ph === 'work' && run.auto && s.mode) { setMode(s.mode, s.pattern); $('#lab').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (ph === 'work' && run.auto && !s.mode) $('#lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showStep(); renderRun();
  }
  function showStep() {
    var r = CANTO_ROUTINES[run.k], L = LANG(), s = stepOf(Math.min(run.i, r.steps.length - 1));
    $('#runTitle').textContent = r.icon + ' ' + s.t[L]; $('#runCnt').textContent = tt('runStep') + ' ' + (run.i + 1) + ' ' + tt('runOf') + ' ' + r.steps.length; $('#runDesc').textContent = s.d[L]; $('#runOpen').hidden = !s.mode;
    $('#runChips').innerHTML = r.steps.map(function (x, i) { return '<button class="rchip' + (i === run.i ? ' cur' : i < run.i ? ' done' : '') + '" data-i="' + i + '">' + (i + 1) + '. ' + CANTO_STEPS[x].t[L] + ' · ' + CANTO_STEPS[x].dur + '′</button>'; }).join('');
    $('#runChips').querySelectorAll('.rchip').forEach(function (b) { b.onclick = function () { jump(+b.getAttribute('data-i')); }; });
  }
  function jump(i) { if (!run) return; var n = CANTO_ROUTINES[run.k].steps.length; if (take && take.state !== 'done') endTake(true); pacerOn = false;
    if (i >= n) return finishRun(); run.i = Math.max(0, i); if (run.phase === 'ready' || run.phase === 'done') { run.phase = 'ready'; run.on = false; showStep(); renderRun(); return; } beginPhase(+$('#runPrep').value > 0 ? 'prep' : 'work'); }
  function finishRun() { run.phase = 'done'; run.on = false; pacerOn = false; try { var c = ctx(), t = c.currentTime + 0.05; [523, 659, 784, 1047].forEach(function (f, k) { tone(f, t + k * 0.16, 0.3, 0.14, 'sine'); }); } catch (e) {} showStep(); renderRun(); setFx('🏁', tt('runDone'), 56); }
  function elapsedSec() { var r = CANTO_ROUTINES[run.k], e = 0, i; for (i = 0; i < run.i; i++) e += CANTO_STEPS[r.steps[i]].dur * 60; if (run.phase === 'work') e += (run.total - (run.on ? Math.max(0, (run.endAt - performance.now()) / 1000) : run.left)); return e; }
  function renderRun() {
    if (!run) return; var left = run.on ? Math.max(0, (run.endAt - performance.now()) / 1000) : run.left, s = stepOf(Math.min(run.i, CANTO_ROUTINES[run.k].steps.length - 1)), L = LANG();
    var ph = run.phase === 'prep' ? tt('runPrepare') : run.phase === 'work' ? (run.on ? tt('runWorking') : tt('runPaused')) : run.phase === 'done' ? tt('runDone') + (run.stars ? ' ⭐ ' + run.stars : '') : tt('runReady');
    $('#runPhase').textContent = ph; $('#runT').textContent = run.phase === 'done' ? '✓' : run.phase === 'ready' ? fmtT(s.dur * 60) : fmtT(left);
    var tot = totalSec(), el = run.phase === 'done' ? tot : run.phase === 'ready' ? 0 : elapsedSec(), pct = Math.min(100, 100 * el / tot);
    $('#runBarI').style.width = pct + '%'; $('#miniBar').style.width = pct + '%'; $('#runTotal').textContent = tt('runTotal') + ': ' + fmtT(el) + ' / ' + fmtT(tot) + ' · ' + tt('runRemain') + ' ' + fmtT(tot - el);
    $('#runPlay').textContent = run.phase === 'ready' ? tt('runStart') : run.phase === 'done' ? tt('runRestart') : run.on ? tt('runPauseB') : tt('runResume');
    $('#miniPlay').textContent = run.on ? '⏸' : '▶'; $('#miniTitle').textContent = s.t[L]; $('#miniSub').textContent = tt('runStep') + ' ' + (run.i + 1) + '/' + CANTO_ROUTINES[run.k].steps.length + ' · ' + ph; $('#miniT').textContent = run.phase === 'done' ? '✓' : fmtT(left);
  }
  function takeLen() { if (mode === 'afin') { var P = pattern(); return P.cd + P.total; } if (EXM[mode]) return 11; return 1.5 + (DUR[mode] || 8); }
  function runLoop() {
    if (!run) return; if (!run.on) return renderRun();
    var now = performance.now(), left = (run.endAt - now) / 1000, s = stepOf(run.i);
    if (run.phase === 'prep') { var c = Math.ceil(left); if (c !== run.lastTick && c <= 3 && c > 0) { try { tone(660, ctx().currentTime + 0.01, 0.1, 0.1, 'sine'); } catch (e) {} } run.lastTick = c; setFx('⏳', tt('runPrepare') + ' ' + stepOf(run.i).t[LANG()] + ' — ' + Math.max(0, c), 44); if (left <= 0) beginPhase('work'); else renderRun(); return; }
    if (run.phase !== 'work') return;
    if (s.pacer) { var cyc = s.pacer[0] + s.pacer[1] + s.pacer[2], el2 = run.total - left, q = el2 % cyc, name, rem, sz;
      if (q < s.pacer[0]) { name = tt('pacerIn'); rem = s.pacer[0] - q; sz = 40 + 60 * q / s.pacer[0]; } else if (q < s.pacer[0] + s.pacer[1]) { name = tt('pacerHold'); rem = s.pacer[0] + s.pacer[1] - q; sz = 100; } else { name = tt('pacerOut'); rem = cyc - q; sz = 100 - 60 * (q - s.pacer[0] - s.pacer[1]) / s.pacer[2]; }
      var key = name; if (key !== run.pk) { run.pk = key; try { tone(520, ctx().currentTime + 0.01, 0.08, 0.08, 'sine'); } catch (e) {} } setFx('🫁', name + ' ' + Math.ceil(rem), sz); }
    if (run.auto && s.mode && micOn && mode === s.mode) {
      if (take && take.state !== 'done') { run.nextTake = 0; }
      else if (take && take.state === 'done' && !run.nextTake) run.nextTake = now + 3500;
      else if (!take && !run.nextTake) run.nextTake = now + 800;
      if (run.nextTake && now >= run.nextTake && left > takeLen() + 3) {
        run.nextTake = 0; if (s.inc && run.takes > 0 && run.takes < 5) setRoot(+$('#root').value + 1, false);
        run.takes++; if (take) { take = null; } startTake();
      }
    }
    if (left <= 0) { if (take && take.state !== 'done') endTake(true); pacerOn = false; run.pk = null; run.i++; if (run.i >= CANTO_ROUTINES[run.k].steps.length) { run.i = CANTO_ROUTINES[run.k].steps.length - 1; return finishRun(); } showStep(); beginPhase(+$('#runPrep').value > 0 ? 'prep' : 'work'); return; }
    renderRun();
  }
  function runOpenLab() { var s = stepOf(run.i); if (!s.mode) return; setMode(s.mode, s.pattern); $('#lab').scrollIntoView({ behavior: 'smooth' }); }
  function runBit() {
    var r = CANTO_ROUTINES[run.k], L = LANG(), p = singer() || (window.CVPatient && CVPatient.get()) || '';
    try { localStorage.setItem('cv-bitacora-prefill', JSON.stringify({ patient: p, focus: r.t[L] + ': ' + r.steps.map(function (x) { return CANTO_STEPS[x].t[L]; }).join(', ') })); } catch (e) {}
    location.href = '../bitacora-sesiones/index.html';
  }
  function runClose() { if (take && take.state !== 'done') endTake(true); run = null; pacerOn = false; $('#run').hidden = true; $('#mini').hidden = true; document.body.classList.remove('running'); try { speechSynthesis.cancel(); } catch (e) {} setFx('🎤', ''); }

  /* ---------- instrucciones, ejemplos, retroalimentación y juego ---------- */
  var LV = [{ p: 'hold', bpm: 72 }, { p: 'five', bpm: 60 }, { p: 'five', bpm: 90 }, { p: 'arp', bpm: 90 }, { p: 'stac', bpm: 100 }], selLvl = 0, fxHold = 0;
  function renderHow() {
    $('#howT').textContent = tt('h_' + mode + '_t'); $('#howL').innerHTML = [1, 2, 3].map(function (i) { return '<li>' + esc(tt('h_' + mode + '_' + i)) + '</li>'; }).join('');
    $('#howS').textContent = '🗣️ ' + tt('howSound') + ': ' + tt('h_' + mode + '_s'); $('#howG').textContent = tt('howGoal') + ': ' + tt('h_' + mode + '_g'); $('#btnSpeak').hidden = !window.speechSynthesis;
  }
  function setFx(e, t, px) { $('#fxE').textContent = e; $('#fxT').textContent = t; $('#fxE').style.fontSize = (px || 44) + 'px'; }
  function fxUpdate(f) {
    if (dm || pacerOn || (run && run.phase === 'prep') || (run && run.phase === 'done')) return; var voiced = f.f0 > 0;
    if (EXM[mode] && take && take.state === 'count') return setFx('👂', tt('fxListen'));
    if ((mode === 'eco' || mode === 'inter') && take) return setFx(voiced ? '🎵' : '🎤', tt('fxHidden'));
    if (mode === 'mpt') { var vs = take && take.vs || 0; return setFx(voiced ? '⏱️' : '🎤', voiced || vs ? vs.toFixed(1) + ' s' : tt('fxWait'), 44 + Math.min(30, vs * 1.5)); }
    if (mode === 'afin' || mode === 'ataque') {
      if (!voiced) return setFx('🎤', tt('fxWait'));
      var tg = take && take.state === 'run' ? curTarget(f.t - take.t0) : null, c = tg ? foldC((f.m - tg.m) * 100) : (f.m - Math.round(f.m)) * 100, a = Math.abs(c);
      if (a < 25) setFx('🟢', tt('fxGreen')); else if (a < 50) setFx('🟡', tt('fxYellow') + ' ' + (c > 0 ? tt('fxDown') : tt('fxUp'))); else setFx('🔴', c > 0 ? tt('fxDown') : tt('fxUp'));
    } else if (mode === 'vibrato') {
      var v = vib(live.filter(function (q) { return q.t > f.t - 1.7; }), 0.025);
      if (!voiced && !v) return setFx('🎤', tt('fxWait')); if (!v) return setFx('🎵', '…');
      if (v.ext < 20 || v.rate === 0) setFx('➖', tt('fxVibNone')); else if (v.rate < 4.5) setFx('🐢', tt('fxVibSlow')); else if (v.rate > 7.5) setFx('🐇', tt('fxVibFast')); else setFx('🌊', tt('fxVibOk'), 56);
    } else if (mode === 'messa') {
      var px = Math.max(24, Math.min(90, 24 + (f.db + 70) * 1.4)); setFx('🎈', (take && take.state === 'run' ? ((f.t - take.t0 - take.cd) < DUR.messa / 2 ? '↗ ' : '↘ ') : '') + tt('fxBalloon') + ' ' + (f.db > -80 ? f.db.toFixed(0) + ' dB' : ''), px);
    } else if (mode === 'brillo') {
      var sz = isFinite(f.sfr) ? Math.max(26, Math.min(96, 26 + (f.sfr + 50) * 1.4)) : 26; setFx('☀️', tt('fxSun') + (isFinite(f.sfr) ? ' ' + f.sfr.toFixed(0) + ' dB' : ''), sz);
    } else {
      var lv = live.filter(function (q) { return q.f0 > 0 && q.t > f.t - 0.3; });
      if (lv.length >= 2 && Math.abs(lv[lv.length - 1].m - lv[lv.length - 2].m) >= 2.5 && lv[lv.length - 1].t - lv[lv.length - 2].t < 0.15) fxHold = f.t + 1.5;
      if (f.t < fxHold) setFx('💥', tt('fxBreak')); else if (voiced) setFx('🌉', tt('fxSmooth')); else setFx('🎤', tt('fxWait'));
    }
  }
  var dm = null;
  function demo() {
    var c = ctx(), t = c.currentTime + 0.15, r = +(mode === 'afin' ? $('#root').value : $('#root2').value) || 60, f0 = m2f(r), T, caps;
    if (mode === 'afin') { var P = pattern(); P.cd = 0; playGuide(P, t); T = Math.min(10, P.total + 0.5); dm = { P: P, caps: [[0, 'd_afin_1'], [1.6, 'd_afin_2']] }; }
    else if (mode === 'eco') { var ex = [0, 4, 2, 7]; T = 7.6; ex.forEach(function (o, k) { vtone(m2f(r + o), t + k * 0.75, 0.68, 0.5); }); setTimeout(function () { var c2 = ctx(), t2 = c2.currentTime + 0.05; ex.forEach(function (o, k) { vtone(m2f(r + o), t2 + k * 0.75, 0.68, 0.35); }); }, 4200); dm = { ex: ex, root: r, caps: [[0, 'd_eco_1'], [4.2, 'd_eco_2']] }; }
    else if (mode === 'inter') { T = 6; vtone(f0, t, 1.5, 0.5); vtone(m2f(r + 7), t + 2.6, 2.5, 0.5); dm = { root: r, caps: [[0, 'd_int_1'], [2.6, 'd_int_2']] }; }
    else if (mode === 'ataque') { T = 6; vtone(f0 * 0.88, t, 1.8, 0.5, { path: [[0.35, f0]] }); vtone(f0, t + 3, 1.8, 0.5); dm = { root: r, caps: [[0, 'd_ata_1'], [3, 'd_ata_2']] }; }
    else if (mode === 'mpt') { T = 8; vtone(f0, t, T, 0.5, { vib: [5, 12], vibAt: 0.5 }); dm = { caps: [[0, 'd_mpt_1'], [4, 'd_mpt_2']] }; }
    else if (mode === 'vibrato') { T = 6; vtone(f0, t, T, 0.5, { vib: [5.5, 40], vibAt: 1.6 }); dm = { caps: [[0, 'd_vib_1'], [1.7, 'd_vib_2'], [4.3, 'd_vib_3']] }; }
    else if (mode === 'messa') { T = 8; vtone(f0, t, T, 0.6, { env: [[0.05, 0.1], [4, 1], [8, 0.1]] }); dm = { caps: [[0, 'd_mes_1'], [1.2, 'd_mes_2'], [3.6, 'd_mes_3'], [4.6, 'd_mes_4']] }; }
    else if (mode === 'pasaje') { T = 6; vtone(f0, t, T, 0.5, { vowel: 'u', path: [[3, f0 * 2], [6, f0]] }); dm = { caps: [[0, 'd_pas_1'], [3, 'd_pas_2']] }; }
    else { T = 5; vtone(f0 / 2, t, 2.2, 0.55, { vowel: 'i', cut: 900 }); vtone(f0 / 2, t + 2.6, 2.2, 0.55, { vowel: 'a', sing: true }); dm = { caps: [[0, 'd_bri_1'], [2.6, 'd_bri_2']] }; }
    dm.t0 = nowT() + 0.15; dm.dur = T; dm.mode = mode; status(null, '');
  }
  function drawDemo(W, H) {
    var t = nowT() - dm.t0; if (t < 0) t = 0; var T = dm.dur, X = function (tt2) { return 8 + (W - 16) * tt2 / T; }, cap = '', i, k;
    dm.caps.forEach(function (c2) { if (t >= c2[0]) cap = tt(c2[1]); });
    g.fillStyle = '#1f1a2b'; g.fillRect(0, 0, W, H); g.lineWidth = 4; g.strokeStyle = '#6be3a8'; g.font = '600 12px system-ui'; g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'left';
    g.fillText('▶ ' + tt('d_ex'), 10, 14);
    var tr = Math.min(t, T), path = [];
    if (mode === 'afin') {
      var tm = dm.P.notes.map(function (n) { return n.m; }), lo = Math.min.apply(null, tm) - 3, hi = Math.max.apply(null, tm) + 3, Y = function (m) { return H - 24 - (H - 48) * (m - lo) / (hi - lo); };
      dm.P.notes.forEach(function (n) { g.fillStyle = 'rgba(224,85,158,.35)'; g.fillRect(X(n.s), Y(n.m + 0.5), X(n.s + n.sd) - X(n.s), Y(n.m - 0.5) - Y(n.m + 0.5)); });
      for (k = 0; k <= tr; k += 0.03) { var nn = dm.P.notes.filter(function (n) { return k >= n.s && k < n.s + n.d; })[0]; if (nn) path.push([X(k), Y(nn.m + 0.15 * Math.sin(k * 9))]); else path.push(null); }
    } else if (mode === 'eco' || mode === 'inter') {
      var evs = mode === 'eco' ? dm.ex.map(function (o, k) { return { o: o, s: k * 0.75, d: 0.68, ph: 0 }; }).concat(dm.ex.map(function (o, k) { return { o: o, s: 4.2 + k * 0.75, d: 0.68, ph: 1 }; })) : [{ o: 0, s: 0, d: 1.5, ph: 0 }, { o: 7, s: 2.6, d: 2.5, ph: 1 }];
      var Ye = function (o) { return H - 30 - (H - 70) * (o + 1) / 14; };
      evs.forEach(function (e2) { g.fillStyle = e2.ph ? 'rgba(224,85,158,.45)' : 'rgba(154,167,255,.4)'; g.fillRect(X(e2.s), Ye(e2.o + 0.5), X(e2.s + e2.d) - X(e2.s), Ye(e2.o - 0.5) - Ye(e2.o + 0.5)); });
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText('👂 ' + (mode === 'eco' ? '' : ''), X(0), 30);
      evs.filter(function (e2) { return e2.ph && t >= e2.s; }).forEach(function (e2) { var te = Math.min(t, e2.s + e2.d); g.strokeStyle = '#6be3a8'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(e2.s), Ye(e2.o + 0.1 * Math.sin(e2.s))); g.lineTo(X(te), Ye(e2.o)); g.stroke(); });
      setFx(t < (mode === 'eco' ? 3 : 2.6) ? '👂' : '🎤', cap, 44); drawCap(W, H, cap); return;
    } else if (mode === 'ataque') {
      var Ya = function (c) { return H / 2 - (H / 2 - 40) * c / 200; };
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Ya(0)); g.lineTo(W, Ya(0)); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('0 c', 4, Ya(0) - 5); g.fillText('-150 c', 4, Ya(-150) - 5);
      [0, 3].forEach(function (s0, ix) { if (t < s0) return; g.strokeStyle = ix ? '#6be3a8' : '#ff6b6b'; g.lineWidth = 4; g.beginPath(); for (k = 0; k <= Math.min(1.8, t - s0); k += 0.02) { var c3 = ix ? 0 : -150 * Math.exp(-k / 0.12); var x = X(s0 + k), y = Ya(c3); if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); g.fillStyle = ix ? '#6be3a8' : '#ff6b6b'; g.font = '700 13px system-ui'; g.fillText(ix ? '✓' : '✗', X(s0) + 6, Ya(ix ? 0 : -150) - 8); g.font = '600 12px system-ui'; });
      setFx(t < 3 ? '❌' : '✅', cap, 44); drawCap(W, H, cap); return;
    } else if (mode === 'mpt') {
      var secs = Math.min(t, T); g.fillStyle = 'rgba(224,85,158,.5)'; g.fillRect(8, H / 2 - 18, (W - 16) * secs / T, 36); g.strokeStyle = '#6be3a8'; g.lineWidth = 3; g.beginPath(); for (k = 0; k <= secs; k += 0.03) { var x2 = X(k), y2 = H / 2 + 5 * Math.sin(k * 5); if (k === 0) g.moveTo(x2, y2); else g.lineTo(x2, y2); } g.stroke();
      setFx('⏱️', secs.toFixed(1) + ' s — ' + cap, 56); drawCap(W, H, cap); return;
    } else if (mode === 'vibrato') {
      var Y2 = function (c) { return H / 2 - (H / 2 - 30) * c / 100; };
      [-50, 0, 50].forEach(function (c) { g.strokeStyle = 'rgba(255,255,255,' + (c ? .15 : .3) + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y2(c)); g.lineTo(W, Y2(c)); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText((c > 0 ? '+' : '') + c + ' c', 4, Y2(c) - 5); });
      for (k = 0; k <= tr; k += 0.02) { var a = k < 1.6 ? 0 : Math.min(1, (k - 1.6) / 0.6); path.push([X(k), Y2(a * 40 * Math.sin(2 * Math.PI * 5.5 * (k - 1.6)))]); }
      g.strokeStyle = '#6be3a8';
    } else if (mode === 'messa') {
      var Y3 = function (v) { return H - 26 - (H - 56) * v; }, tri = function (k2) { return 0.08 + 0.85 * (1 - Math.abs(k2 - T / 2) / (T / 2)); };
      g.setLineDash([6, 4]); g.strokeStyle = 'rgba(107,227,168,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y3(tri(0))); g.lineTo(X(T / 2), Y3(tri(T / 2))); g.lineTo(X(T), Y3(tri(T))); g.stroke(); g.setLineDash([]); g.strokeStyle = '#6be3a8'; g.lineWidth = 4;
      for (k = 0; k <= tr; k += 0.03) path.push([X(k), Y3(tri(k))]);
    } else if (mode === 'pasaje') {
      var Y4 = function (v) { return H - 26 - (H - 56) * v; }, ar = function (k2) { return 0.1 + 0.8 * Math.sin(Math.PI * k2 / T); };
      for (k = 0; k <= tr; k += 0.03) path.push([X(k), Y4(ar(k))]);
    } else {
      var Xf = function (f) { return 8 + (W - 16) * f / 6000; }, Yf = function (v) { return H - 26 - (H - 56) * v; }, bright = t >= 2.6;
      g.fillStyle = 'rgba(224,85,158,.22)'; g.fillRect(Xf(2000), 20, Xf(4000) - Xf(2000), H - 46); g.fillStyle = 'rgba(255,255,255,.55)'; [0, 1, 2, 3, 4, 5, 6].forEach(function (kk) { g.fillText(kk + 'k', Xf(kk * 1000) + 2, H - 10); });
      g.strokeStyle = bright ? '#ffd66b' : '#9aa7ff'; g.lineWidth = 4; g.beginPath(); for (k = 100; k <= 6000; k += 40) { var v = Math.exp(-k / (bright ? 2600 : 600)) * (0.15 + 0.8 * Math.exp(-Math.pow((k - 500) / 400, 2))) + (bright ? 0.35 * Math.exp(-Math.pow((k - 3000) / 700, 2)) : 0); var x = Xf(k), y = Yf(Math.min(1, v * 1.2)); if (k === 100) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
      setFx('☀️', cap, bright ? 90 : 30); drawCap(W, H, cap); return;
    }
    g.beginPath(); path.forEach(function (q, ix) { if (!q) { return; } if (ix === 0 || !path[ix - 1]) g.moveTo(q[0], q[1]); else g.lineTo(q[0], q[1]); }); g.stroke();
    if (mode === 'messa') { var v2 = 0.08 + 0.85 * (1 - Math.abs(tr - T / 2) / (T / 2)); setFx('🎈', cap, 24 + v2 * 70); } else setFx(mode === 'vibrato' ? '🌊' : mode === 'pasaje' ? '🌉' : '🎵', cap, 44);
    drawCap(W, H, cap);
  }
  function drawCap(W, H, cap) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H - 22, W, 22); g.fillStyle = '#fff'; g.font = '600 13px system-ui'; g.textAlign = 'center'; g.fillText(cap, W / 2, H - 11); g.textAlign = 'left'; }
  var speaking = false;
  function speak() {
    if (!window.speechSynthesis) return; if (speaking) { speechSynthesis.cancel(); speaking = false; $('#btnSpeak').textContent = tt('howSpeak'); return; }
    var txt = [tt('h_' + mode + '_t'), tt('h_' + mode + '_s'), tt('h_' + mode + '_1'), tt('h_' + mode + '_2'), tt('h_' + mode + '_3')].join('. ').replace(/[🔊🌊🎈☀️🌉💥🟢🟡🔴➖⭐●▶↗↘]/gu, ' ');
    var u = new SpeechSynthesisUtterance(txt); u.lang = { es: 'es-CL', pt: 'pt-BR', en: 'en-US' }[LANG()]; u.rate = 0.95; u.onend = u.onerror = function () { speaking = false; $('#btnSpeak').textContent = tt('howSpeak'); };
    speaking = true; $('#btnSpeak').textContent = tt('howSpeakStop'); speechSynthesis.speak(u);
  }
  function starsFor(R) {
    var m = R.met;
    if (R.mode === 'mpt') return m.sec >= 20 || m.record && m.sec >= 12 ? 3 : m.sec >= 12 ? 2 : m.sec >= 6 ? 1 : 0;
    if (R.mode === 'ataque') return m.scoop < 30 && m.settleMs < 150 ? 3 : m.scoop < 60 && m.settleMs < 300 ? 2 : 1;
    if (R.mode === 'afin' || R.mode === 'eco' || R.mode === 'inter') return m.pct50 >= 85 ? 3 : m.pct50 >= 70 ? 2 : m.pct50 >= 50 ? 1 : 0;
    if (R.mode === 'vibrato') { var rOk = m.rate >= 4.5 && m.rate <= 7.5, eOk = m.ext >= 25 && m.ext <= 120; return rOk && eOk ? 3 : (rOk || eOk) ? 2 : m.ext >= 10 ? 1 : 0; }
    if (R.mode === 'messa') { var n = (m.peakPct >= 35 && m.peakPct <= 65 ? 1 : 0) + (Math.abs(m.drift) < 30 ? 1 : 0) + (m.rise >= 8 ? 1 : 0); return n === 3 ? 3 : n === 2 ? 2 : 1; }
    if (R.mode === 'brillo') return m.sfr >= -20 ? 3 : m.sfr >= -30 ? 2 : 1;
    return m.breaks === 0 && m.smooth >= 90 ? 3 : (m.breaks <= 1 && m.smooth >= 75) ? 2 : 1;
  }
  function award(R) {
    var d = load(), g = d.game, today = new Date().toISOString().slice(0, 10), msg = '';
    if (R.stars > 0) { g.stars += R.stars; var a = new Date(), ds = []; if (g.days.indexOf(today) < 0) g.days.push(today); g.days = g.days.slice(-60); }
    if (R.mode === 'afin' && selLvl && selLvl === g.lvl && R.met.pct50 >= 70 && g.lvl < LV.length) { g.lvl++; msg = tt('lvlUnlocked'); }
    store(d); gameUI(); lvlUI(); return msg;
  }
  function streak(days) { var set = {}, n = 0, dt = new Date(); days.forEach(function (x) { set[x] = 1; }); for (;;) { var k = dt.toISOString().slice(0, 10); if (set[k]) { n++; dt.setDate(dt.getDate() - 1); } else if (n === 0) { dt.setDate(dt.getDate() - 1); if (!set[dt.toISOString().slice(0, 10)]) break; } else break; } return n; }
  function gameUI() { var g = load().game; $('#gStars').textContent = g.stars; $('#gStreak').textContent = streak(g.days); }
  function lvlUI() {
    var g = load().game, L = ['lv1', 'lv2', 'lv3', 'lv4', 'lv5'];
    $('#lvls').innerHTML = L.map(function (k, i) { var open = i + 1 <= g.lvl; return '<button class="lv' + (selLvl === i + 1 ? ' sel' : '') + '" data-l="' + (i + 1) + '"' + (open ? '' : ' disabled title="' + esc(tt('lvlLocked')) + '"') + '>' + (open ? (i + 1) + '. ' : '🔒 ') + tt(k) + '</button>'; }).join('');
    $('#lvls').querySelectorAll('.lv').forEach(function (b) { b.onclick = function () { var n = +b.getAttribute('data-l'), v = LV[n - 1]; selLvl = n; $('#pat').value = v.p; $('#bpm').value = v.bpm; lvlUI(); draw(); }; });
  }
  function chime(n) { try { var c = ctx(), t = c.currentTime + 0.05, f = [523, 659, 784]; for (var i = 0; i < n; i++) tone(f[i], t + i * 0.14, 0.25, 0.14, 'sine'); } catch (e) {} }
  function starsHtml(R, msg) { var n = R.stars; return '<div class="starsRow">' + '⭐'.repeat(n) + '<span style="opacity:.25">' + '⭐'.repeat(3 - n) + '</span><small>' + tt('star' + n) + (msg ? ' ' + msg : '') + '</small></div>'; }

  /* ---------- init ---------- */
  function init() {
    fillRoots(); buildModes(); buildReadouts(); routinesUI(); hist(); size(); setMode('afin');
    if (window.CVPatient && CVPatient.get()) $('#singer').value = CVPatient.get();
    $('#btnCal').onclick = function () { calibrate(); };
    $('#singer').addEventListener('change', function () { applyCal(false); }); $('#singer').addEventListener('input', calUI);
    window.addEventListener('cv-cal-changed', calUI); setTimeout(function () { applyCal(false); }, 450);
    if (window.CVMic) CVMic.mount('#micHost', { onChange: function () { if (micOn) { stopAudio(); startAudio().catch(function () { status('errMic'); }); } } });
    $('#btnMic').onclick = function () { if (micOn) { stopAudio(); status('idle'); } else startAudio().catch(function () { status('errMic'); }); };
    $('#btnTone').onclick = function () { if (mode === 'afin') playGuide(pattern()); else playRef(); };
    $('#btnRec').onclick = function () { if (take && take.state !== 'done') endTake(false); else startTake(); };
    $('#btnClear').onclick = function () { if (take && take.state !== 'done') endTake(true); take = null; cur = null; $('#result').hidden = true; $('#btnSave').disabled = true; draw(); };
    $('#btnDemo').onclick = demo; $('#btnSpeak').onclick = speak; gameUI(); lvlUI(); renderHow();
    $('#pat').onchange = $('#bpm').onchange = function () { selLvl = 0; lvlUI(); };
    $('#btnSave').onclick = save; $('#hFilter').onchange = hist; $('#hCsv').onclick = csv;
    $('#btnStage').onclick = function () { var l = $('#lab'); l.classList.toggle('stage'); if (l.classList.contains('stage') && l.requestFullscreen) l.requestFullscreen().catch(function () {}); else if (document.fullscreenElement) document.exitFullscreen(); setTimeout(function () { size(); draw(); }, 200); };
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) $('#lab').classList.remove('stage'); setTimeout(function () { size(); draw(); }, 200); });
    $('#runPrev').onclick = function () { if (run) jump(run.i - 1); }; $('#runNext').onclick = function () { if (run) jump(run.i + 1); };
    $('#runPlay').onclick = runStart; $('#miniPlay').onclick = runStart; $('#miniNext').onclick = function () { if (run) jump(run.i + 1); }; $('#miniClose').onclick = runClose; $('#runClose').onclick = runClose;
    $('#runOpen').onclick = runOpenLab; $('#runBit').onclick = runBit;
    window.addEventListener('resize', function () { size(); draw(); });
    window.addEventListener('cv-lang-changed', function () { fillRoots(); applyCal(false); if (run) { showStep(); renderRun(); } renderHow(); lvlUI(); buildModes(); buildReadouts(); routinesUI(); hist(); $('#btnMic').textContent = tt(micOn ? 'btnMicOn' : 'btnMic'); });
    window.addEventListener('cv-audio-source-changed', function () { if (micOn) { stopAudio(); startAudio().catch(function () {}); } });
    window.addEventListener('storage', function (e) { if (e.key === KEY) hist(); });
    setInterval(frame, 25); setInterval(function () { if (dm) draw(); }, 40); status('idle'); draw();
    window.__canto = { now: nowT, get take() { return take; }, get cur() { return cur; }, setMode: setMode };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { if (window.CV_I18N && CV_I18N.apply) CV_I18N.apply(); init(); }); else init();
})();
