/* CVCapture: graba unos segundos del micrófono elegido (o del audio de Meet/Zoom si el modo 🎧 está activo) y mide F0 (mediana, mín, máx, rango en semitonos) e intensidad relativa.
   La intensidad es relativa a la escala digital del equipo (dBFS): no es dB SPL. El audio no se guarda ni se envía: solo se guardan los números. */
(function () {
  'use strict';
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : NaN; }
  function pct(a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN; }
  function record(sec, onTick) {
    return new Promise(function (res, rej) {
      var get = window.CVMic ? CVMic.getStream() : navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      get.then(function (stream) {
        var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createMediaStreamSource(stream), pr = ac.createScriptProcessor(4096, 1, 1), chunks = [], n = 0, t0 = performance.now();
        var mute = ac.createGain(); mute.gain.value = 0;
        pr.onaudioprocess = function (e) { var d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); n += d.length; if (onTick) onTick((performance.now() - t0) / 1000); };
        src.connect(pr); pr.connect(mute); mute.connect(ac.destination);
        setTimeout(function () {
          try { pr.disconnect(); src.disconnect(); stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          var x = new Float32Array(n), o = 0; chunks.forEach(function (c) { x.set(c, o); o += c.length; });
          var fs = ac.sampleRate; ac.close(); res({ x: x, fs: fs });
        }, sec * 1000);
      }, rej);
    });
  }
  function measure(x, fs) {
    var r = window.CVVoice.analyze(x, fs), out = { dur: r.dur, flags: r.flags || [], voicedPct: r.voicedPct || 0 };
    var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * x[i];
    out.rmsDb = x.length ? Math.round(10 * Math.log10(s / x.length + 1e-12) * 10) / 10 : null;
    if (!r.contour || r.contour.length < 8) { out.ok = false; return out; }
    var f = r.contour.map(function (c) { return c[1]; });
    out.ok = true; out.f0 = Math.round(med(f)); out.f0Min = Math.round(pct(f, 0.02)); out.f0Max = Math.round(pct(f, 0.98));
    out.rangeSt = Math.round(12 * Math.log2(out.f0Max / out.f0Min) * 10) / 10; return out;
  }
  window.CVCapture = { record: record, measure: measure };
})();
