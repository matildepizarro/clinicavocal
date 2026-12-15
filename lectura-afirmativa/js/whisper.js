/* ============================================================
   Whisper local — lado hilo principal (window.Whisper).
   Toda la inferencia ocurre en js/whisper-worker.js; aquí solo se
   reenvía el audio (desde VACap) y se reciben las palabras.
   ============================================================ */
(function () {
  'use strict';
  var w = null, off = null, cb = null, lastInfo = null, seq = 0, waits = {}, onp = null, curModel = '';

  function worker() {
    if (!w) {
      w = new Worker('js/whisper-worker.js', { type: 'module' });
      w.onmessage = function (e) {
        var m = e.data;
        if (m.type === 'progress') { if (onp) onp(m.p); return; }
        if (m.type === 'tokens') { if (cb) cb(toTokens(m.tok, m.tm)); return; }
        var p = waits[m.id]; if (!p) return; delete waits[m.id];
        if (m.type === 'error') p.fail(new Error(m.msg));
        else if (m.type === 'loaded') p.ok();
        else if (m.type === 'flushed') { lastInfo = m.info; p.ok(m.tok ? toTokens(m.tok, m.tm) : null); }
      };
      w.onerror = function (e) {
        Object.keys(waits).forEach(function (k) { waits[k].fail(new Error(e.message || 'worker')); delete waits[k]; });
      };
    }
    return w;
  }
  // El worker entrega tiempos en reloj "epoch"; la interfaz usa performance.now().
  function toTokens(tok, tm) {
    var t = tok.slice();
    t.tm = tm ? tm.map(function (p) { return [p[0] - performance.timeOrigin, p[1] - performance.timeOrigin]; }) : null;
    return t;
  }
  function ask(msg) {
    return new Promise(function (ok, fail) { var id = ++seq; waits[id] = { ok: ok, fail: fail }; msg.id = id; worker().postMessage(msg); });
  }

  window.Whisper = {
    /** Descarga/compila el modelo (queda en caché del navegador). */
    load: function (model, onProgress) {
      if (curModel === model) return Promise.resolve();
      onp = onProgress;
      return ask({ type: 'load', model: model }).then(function () { curModel = model; })
        .catch(function (e) { if (w) { w.terminate(); w = null; curModel = ''; } throw e; });
    },
    /** Empieza a transcribir. VACap ya debe estar activo. cb recibe arreglos de palabras (con .tm si hay tiempos). */
    start: function (lang, callback) {
      this.stop();
      cb = callback;
      worker().postMessage({ type: 'start', lang: lang });
      off = VACap.add(function (c16) {
        var c = c16.slice();
        w.postMessage({ type: 'chunk', c: c }, [c.buffer]);
      });
    },
    info: function () { return lastInfo; },
    /** Espera a que termine la transcripción en curso y fuerza una última. */
    flush: function () { return w ? ask({ type: 'flush' }) : Promise.resolve(null); },
    stop: function () {
      if (off) { off(); off = null; }
      if (w) w.postMessage({ type: 'stop' });
    }
  };
})();
