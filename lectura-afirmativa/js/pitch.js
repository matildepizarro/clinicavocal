/* ============================================================
   Lectura Afirmativa — detector de tono YIN (motor básico)
   YIN: de Cheveigné & Kawahara (2002), con interpolación parabólica.

   Optimizaciones respecto de la versión original (mismo resultado,
   bastante menos CPU, que es lo que hacía "pegarse" la lectura):
   1) Se diezma la señal a ~16 kHz (promedio de bloques) antes de
      correlacionar: ~9× menos operaciones y suficiente para F0 ≤ 450 Hz.
   2) La diferencia acumulada se calcula de forma perezosa y se detiene
      en el primer mínimo bajo el umbral, sin recorrer todos los retardos.
   3) Los buffers de trabajo se reutilizan (cero asignaciones por cuadro).
   Se expone como window.VAPitch (y como módulo CommonJS para tests).
   ============================================================ */
(function (root) {
  'use strict';

  var FMIN = 75, FMAX = 450;
  var xs = new Float32Array(0);   // señal diezmada (reutilizada)
  var dd = new Float32Array(0);   // diferencia normalizada (reutilizada)

  /**
   * Devuelve la frecuencia fundamental en Hz, o -1 si no hay tono claro.
   * @param {Float32Array} b  ventana de audio (dominio del tiempo)
   * @param {number} sr       frecuencia de muestreo del buffer
   * @param {number} [th]     umbral YIN (0.15 normal, 0.3 si ya había tono)
   */
  function detect(b, sr, th) {
    if (th === undefined) th = 0.15;
    var D = Math.max(1, Math.round(sr / 16000));
    var n = Math.floor(b.length / D);
    var rate = sr / D;
    if (D > 1) {
      if (xs.length < n) xs = new Float32Array(n);
      for (var i = 0, k = 0; i < n; i++, k += D) {
        var a = 0;
        for (var j = 0; j < D; j++) a += b[k + j];
        xs[i] = a / D;
      }
    }
    var x = D > 1 ? xs : b;
    var mx = Math.min(Math.floor(rate / FMIN), n >> 1);
    var mn = Math.floor(rate / FMAX);
    if (mx < 3 || mn < 1) return -1;
    if (dd.length < mx + 2) dd = new Float32Array(mx + 2);
    var w = n - mx, run = 0, done = 0;

    function upTo(t) {
      while (done < t) {
        done++;
        var s = 0;
        for (var i = 0; i < w; i++) { var v = x[i] - x[i + done]; s += v * v; }
        run += s;
        dd[done] = s * done / (run || 1);
      }
    }

    for (var t = mn; t < mx; t++) {
      upTo(t);
      if (dd[t] < th) {
        while (t + 1 < mx) { upTo(t + 1); if (dd[t + 1] < dd[t]) t++; else break; }
        upTo(t + 1);
        var p = dd[t - 1], c = dd[t + 1];
        var sh = (p - c) / (2 * (p - 2 * dd[t] + c)) || 0;
        return rate / (t + sh);
      }
    }
    return -1;
  }

  /** Mediana (copia ordenada; para arreglos cortos). */
  function med(a) {
    var b = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; });
    return b[b.length >> 1];
  }

  var api = { detect: detect, med: med };
  root.VAPitch = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
