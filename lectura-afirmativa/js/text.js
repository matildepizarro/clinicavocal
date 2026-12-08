/* ============================================================
   Lectura Afirmativa — utilidades de texto (funciones puras)
   Silabeo del español, normalización fonética aproximada para
   comparar lo que "escuchó" el reconocedor con la palabra
   esperada, sílaba tónica y distancia de edición.
   Se expone como window.VAText (y como módulo CommonJS para tests).
   ============================================================ */
(function (root) {
  'use strict';

  var VOWELS = 'aeiouáéíóúü';
  // Grupos consonánticos que no se separan (la sílaba siguiente los toma completos)
  var INSEPARABLE = ['pl', 'pr', 'bl', 'br', 'fl', 'fr', 'cl', 'cr', 'gl', 'gr', 'tr', 'dr', 'ch', 'll', 'rr', 'kr', 'kl'];

  function isWeak(c) { return 'iuüy'.indexOf(c) >= 0; }

  /** Separa una palabra en sílabas (reglas del español; aproximación). */
  function syl(w) {
    var l = w.toLowerCase();
    function isV(k) {
      var ch = l[k];
      var vowel = VOWELS.indexOf(ch) >= 0 || (ch === 'y' && k > 0 && k === l.length - 1);
      if (!vowel) return false;
      // "qu" y "gu" + e/i: la u es muda
      if (ch === 'u' && (l[k - 1] === 'q' || (l[k - 1] === 'g' && 'eiéí'.indexOf(l[k + 1] || '') >= 0))) return false;
      return true;
    }
    var nuclei = [];
    var i = 0;
    while (i < l.length) {
      if (isV(i)) {
        var s = i++;
        while (i < l.length && isV(i)) {
          var a = l[i - 1], b = l[i];
          if ((isWeak(a) || isWeak(b)) && a !== b) i++; else break; // diptongo
        }
        nuclei.push([s, i]);
      } else i++;
    }
    if (nuclei.length < 2) return [w];
    var cuts = [0];
    for (var j = 0; j < nuclei.length - 1; j++) {
      var e = nuclei[j][1];
      var c = l.slice(e, nuclei[j + 1][0]);
      var n = c.length;
      var off = n <= 1 ? 0
        : n === 2 ? (INSEPARABLE.indexOf(c) >= 0 ? 0 : 1)
        : n === 3 ? (INSEPARABLE.indexOf(c.slice(1)) >= 0 ? 1 : 2)
        : 2;
      cuts.push(e + off);
    }
    cuts.push(w.length);
    return cuts.slice(1).map(function (e2, k) { return w.slice(cuts[k], e2); }).filter(Boolean);
  }

  /** Normaliza a una forma "fonética" para comparar con el reconocimiento. */
  function norm(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/h/g, '').replace(/v/g, 'b').replace(/z/g, 's')
      .replace(/c([ei])/g, 's$1').replace(/qu/g, 'k').replace(/c/g, 'k')
      .replace(/ll/g, 'y').replace(/rr/g, 'r').replace(/g([ei])/g, 'j$1')
      .replace(/w/g, 'u').replace(/[^a-zñ0-9]/g, '')
      .replace(/([aeiou])d([aeiou])/g, '$1$2').replace(/([aeiou])d$/, '$1')
      .replace(/s$/, '');
  }

  /** Índice de la sílaba tónica. */
  function stress(w, sy) {
    if (sy.length < 2) return 0;
    var i = -1;
    for (var k = 0; k < sy.length; k++) if (/[áéíóú]/i.test(sy[k])) { i = k; break; }
    if (i >= 0) return i;
    return /[aeiouns]$/i.test(w) ? sy.length - 2 : sy.length - 1;
  }

  /** Distancia de Levenshtein. */
  function lev(a, b) {
    var d = [];
    for (var j = 0; j <= b.length; j++) d.push(j);
    for (var i = 1; i <= a.length; i++) {
      var p = d[0];
      d[0] = i;
      for (var jj = 1; jj <= b.length; jj++) {
        var t = d[jj];
        d[jj] = Math.min(d[jj] + 1, d[jj - 1] + 1, p + (a[i - 1] === b[jj - 1] ? 0 : 1));
        p = t;
      }
    }
    return d[b.length];
  }

  /** ¿Se parecen lo bastante lo escuchado (a) y lo esperado (b)? */
  function sim(a, b) {
    return !b || a === b ||
      lev(a, b) <= Math.floor(Math.max(a.length, b.length) / 3) ||
      (Math.min(a.length, b.length) >= 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0));
  }

  var api = { syl: syl, norm: norm, stress: stress, lev: lev, sim: sim };
  root.VAText = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
