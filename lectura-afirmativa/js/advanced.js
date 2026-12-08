/* ============================================================
   Motor avanzado (SwiftF0 + Silero VAD) — lado hilo principal (window.Adv).
   Toda la inferencia ocurre en js/advanced-worker.js. Aquí solo se
   reenvían los bloques de audio y se acumulan los resultados que la
   interfaz consume con drain().
   ============================================================ */
(function () {
  'use strict';
  var w = null, loaded = false, queue = { f: [], v: [] }, speech = false, off = null, onp = null, pendingLoad = null;

  function worker() {
    if (!w) {
      w = new Worker('js/advanced-worker.js', { type: 'module' });
      w.onmessage = function (e) {
        var m = e.data;
        if (m.type === 'progress' && onp) onp(m.p);
        else if (m.type === 'out') {
          for (var i = 0; i < m.f.length; i++) queue.f.push(m.f[i]);
          for (var j = 0; j < m.v.length; j++) queue.v.push(m.v[j]);
          speech = m.speech;
        } else if (m.type === 'loaded' && pendingLoad) { loaded = true; pendingLoad.ok(); pendingLoad = null; }
        else if (m.type === 'error' && pendingLoad) { pendingLoad.fail(new Error(m.msg)); pendingLoad = null; }
      };
      w.onerror = function (e) {
        if (pendingLoad) { pendingLoad.fail(new Error(e.message || 'worker')); pendingLoad = null; }
      };
    }
    return w;
  }

  window.Adv = {
    on: false,
    get speech() { return speech; },
    /** Descarga y compila los modelos (una sola vez). onProgress(0-100). */
    load: function (onProgress) {
      if (loaded) return Promise.resolve();
      onp = onProgress;
      return new Promise(function (ok, fail) { pendingLoad = { ok: ok, fail: fail }; worker().postMessage({ type: 'load' }); })
        .catch(function (e) { if (w) { w.terminate(); w = null; } throw e; });
    },
    /** Empieza a enviar audio al worker. getGain() devuelve la ganancia de entrada actual. */
    start: function (getGain) {
      this.stop();
      queue = { f: [], v: [] }; speech = false;
      worker().postMessage({ type: 'reset' });
      off = VACap.add(function (c16, ta) {
        var g = getGain ? getGain() : 1;
        var c = new Float32Array(c16.length);
        for (var i = 0; i < c.length; i++) c[i] = c16[i] * g;
        w.postMessage({ type: 'chunk', c: c, ta: ta }, [c.buffer]);
      });
      this.on = true;
    },
    drain: function () {
      if (!this.on || (!queue.f.length && !queue.v.length)) return EMPTY;
      var o = queue; queue = { f: [], v: [] }; return o;
    },
    stop: function () { this.on = false; if (off) { off(); off = null; } }
  };
  var EMPTY = { f: [], v: [] };
})();
