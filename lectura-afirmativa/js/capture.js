/* ============================================================
   Lectura Afirmativa — captura de audio compartida (window.VACap)
   Un único AudioWorklet alimenta a los dos consumidores opcionales
   (motor avanzado y Whisper). Antes cada uno creaba su propio nodo y
   convertía a 16 kHz con arreglos JS que crecían muestra a muestra.
   Aquí: un solo nodo, remuestreo lineal a 16 kHz sobre Float32Array y
   envío por transferencia a los Web Workers.
   ============================================================ */
(function () {
  'use strict';
  var node = null, mute = null, ctx = null, src = null;
  var modulePromise = new WeakMap();
  var pos = 0, last = 0, ratio = 3;
  var sinks = new Set();

  function loadModule(ac) {
    if (!modulePromise.has(ac)) modulePromise.set(ac, ac.audioWorklet.addModule('js/pcm-worklet.js'));
    return modulePromise.get(ac);
  }

  // Remuestreo lineal a 16 kHz (misma interpolación que la versión original)
  function resample(c) {
    var n = c.length;
    var out = new Float32Array(Math.ceil((n - pos) / ratio) + 2);
    var m = 0;
    while (pos < n) {
      var i = pos | 0, f = pos - i;
      var x0 = i ? c[i - 1] : last, x1 = c[i];
      out[m++] = x0 * (1 - f) + x1 * f;
      pos += ratio;
    }
    pos -= n;
    last = c[n - 1];
    return out.subarray(0, m);
  }

  function onMsg(e) {
    var raw = e.data, ta = performance.now();
    if (!sinks.size) return;
    var r16 = resample(raw);
    sinks.forEach(function (fn) { fn(r16, ta); });
  }

  window.VACap = {
    /** Conecta la fuente del micrófono al worklet (idempotente). */
    async start(ac, source) {
      if (node && ctx === ac && src === source) return;
      this.stop();
      await loadModule(ac);
      ctx = ac; src = source; ratio = ac.sampleRate / 16000; pos = 0; last = 0;
      node = new AudioWorkletNode(ac, 'pcm');
      node.port.onmessage = onMsg;
      source.connect(node);
      // El worklet solo corre si está conectado al destino; ganancia 0 = silencio.
      mute = ac.createGain(); mute.gain.value = 0;
      node.connect(mute); mute.connect(ac.destination);
    },
    /** Registra un consumidor fn(chunk16k: Float32Array, tLlegadaMs). Devuelve cómo quitarlo. */
    add(fn) { sinks.add(fn); return function () { sinks.delete(fn); }; },
    stop() {
      try { if (node) { node.port.onmessage = null; node.disconnect(); } if (src && node) src.disconnect(node); if (mute) mute.disconnect(); } catch (e) { /* ya desconectado */ }
      node = mute = ctx = src = null;
    },
    get active() { return !!node; }
  };
})();
