/* Consultorio Vocal — lectura rápida de una /a/ sostenida según valores de referencia tipo Praat.
   CVNorms.read(metrics, {ref:'grave'|'aguda'|'custom'|'none', lo, hi})  -> [{key,label,value,unit,status,ref,meaning}]
   CVNorms.compare(ini, fin, opts) -> {rows:[{label,a,b,d,unit,text,tone}], flags:[...]}
   CVNorms.summary(ini, fin, opts) -> [frases]   (lectura del día)
   status: ok | warn | alert | info | na.  Valores ORIENTATIVOS; dependen de equipo, método y población. */
(function () {
  'use strict';
  // Referencias: jitter local y shimmer local = umbrales de patología del manual de Praat (1,040 % y 3,810 %);
  // HNR > 20 dB en voces sanas (Praat / Teixeira et al.); F0 de /a/ sostenida: promedio adulto ~ 100-150 Hz (habitual grave)
  // y ~ 180-250 Hz (habitual aguda); formantes de /a/ (Peterson & Barney 1952, orientativos).
  var REF = {
    grave: { f0: [85, 155], f1: [600, 800], f2: [1000, 1250], f3: [2300, 2700], name: 'voz habitualmente grave (referencia adulta, aprox. masculina)' },
    aguda: { f0: [165, 255], f1: [750, 950], f2: [1150, 1400], f3: [2600, 3100], name: 'voz habitualmente aguda (referencia adulta, aprox. femenina)' }
  };
  var JIT = 1.04, SHI = 3.81, HNR_OK = 20, HNR_LOW = 15;
  function num(v) { return v !== null && v !== undefined && isFinite(v) ? +v : null; }
  function refOf(o) {
    o = o || {}; if (o.ref === 'custom' && num(o.lo) && num(o.hi)) return { f0: [+o.lo, +o.hi], name: 'tu banda meta de F0', custom: true };
    if (o.ref === 'none') return null; return REF[o.ref === 'aguda' ? 'aguda' : 'grave'];
  }
  function band(v, r) { return v < r[0] ? 'bajo' : v > r[1] ? 'sobre' : 'dentro'; }

  function read(m, o) {
    m = m || {}; var R = refOf(o), rows = [], f0 = num(m.f0Median);
    function add(key, label, value, unit, status, ref, meaning) { rows.push({ key: key, label: label, value: value, unit: unit, status: status, ref: ref, meaning: meaning }); }
    // F0
    if (f0 !== null) {
      if (R) { var b = band(f0, R.f0), s = b === 'dentro' ? 'ok' : 'info';
        add('f0Median', 'F0 (tono)', f0, 'Hz', s, R.f0[0] + '-' + R.f0[1] + ' Hz (' + R.name + ')', b === 'dentro' ? 'Tono dentro de la banda de referencia elegida.' : 'Tono ' + (b === 'bajo' ? 'por debajo' : 'por encima') + ' de la banda elegida. No es un problema en sí: depende de la meta vocal de la persona.'); }
      else add('f0Median', 'F0 (tono)', f0, 'Hz', 'info', 'sin referencia', 'Sin banda de referencia: úsalo para comparar con la sesión anterior.');
    }
    var sd = num(m.f0Sd);
    if (sd !== null && f0) { var pct = sd / f0 * 100; add('f0Sd', 'Estabilidad del tono (DE de F0)', sd, 'Hz', pct <= 2 ? 'ok' : pct <= 4 ? 'warn' : 'alert', 'DE <= 2 % del F0 (~' + Math.round(f0 * .02) + ' Hz)', pct <= 2 ? 'Tono pareja: buena estabilidad en la /a/ sostenida.' : pct <= 4 ? 'Tono algo inestable (' + pct.toFixed(1) + ' % del F0): revisar apoyo respiratorio, tensión o que la /a/ sea pareja.' : 'Tono muy variable (' + pct.toFixed(1) + ' % del F0): repetir la toma; si persiste, mirar control fonatorio.'); }
    var j = num(m.jitter);
    if (j !== null) add('jitter', 'Jitter local', j, '%', j <= JIT ? 'ok' : j <= JIT * 1.5 ? 'warn' : 'alert', '<= ' + JIT + ' % (umbral Praat)', j <= JIT ? 'Vibración de cuerdas regular (variación ciclo a ciclo baja).' : 'Irregularidad ciclo a ciclo sobre el umbral: puede reflejar fatiga, secreciones, tensión o disfonía. Confirmar con otra toma.');
    var s2 = num(m.shimmer);
    if (s2 !== null) add('shimmer', 'Shimmer local', s2, '%', s2 <= SHI ? 'ok' : s2 <= SHI * 1.5 ? 'warn' : 'alert', '<= ' + SHI + ' % (umbral Praat)', s2 <= SHI ? 'Intensidad regular entre ciclos.' : 'Variación de amplitud sobre el umbral: suele asociarse a cierre glótico irregular o escape de aire.');
    var h = num(m.hnr);
    if (h !== null) add('hnr', 'HNR (armónicos/ruido)', h, 'dB', h >= HNR_OK ? 'ok' : h >= HNR_LOW ? 'warn' : 'alert', '>= ' + HNR_OK + ' dB en voces sanas', h >= HNR_OK ? 'Voz limpia, con poco ruido glótico.' : h >= HNR_LOW ? 'Algo de ruido/soplosidad en la señal. Relacionar con la percepción (G, B).' : 'Mucho ruido respecto a armónicos: voz áspera o soplada; derivar a evaluación completa si es persistente.');
    var c = num(m.cpp);
    if (c !== null) add('cpp', 'CPP (prominencia cepstral)', c, 'dB', 'info', 'sin corte universal (depende del software)', 'No hay punto de corte fijo para esta estimación: interpreta solo el cambio frente al inicio o a sesiones anteriores (más alto = voz más periódica y clara).');
    [['f1', 'F1 de /a/'], ['f2', 'F2 de /a/'], ['f3', 'F3 de /a/']].forEach(function (q) {
      var v = num(m[q[0]]); if (v === null) return; var rr = R && R[q[0]];
      add(q[0], q[1], v, 'Hz', 'info', rr ? rr[0] + '-' + rr[1] + ' Hz (orientativo)' : 'sin referencia', q[0] === 'f2' ? 'F2 más alto suele acompañar una resonancia más anterior/brillante (lengua adelantada, laringe alta o tracto más corto). Útil para seguir cambios de resonancia.' : q[0] === 'f1' ? 'F1 se relaciona con la apertura mandibular y la altura lingual en la /a/.' : 'F3 sube con tracto más corto; es sensible al método, úsalo solo como tendencia.');
    });
    var d = num(m.segDur); if (d !== null && d < 2) add('segDur', 'Duración del tramo analizado', d, 's', 'warn', '>= 2 s estables', 'Tramo corto: jitter y shimmer son poco fiables. Repetir sosteniendo la /a/ 4-6 s.');
    return rows;
  }

  var GOOD_UP = { cpp: 1, hnr: 1 }, GOOD_DN = { jitter: 1, shimmer: 1, f0Sd: 1 };
  function compare(a, b, o) {
    a = a || {}; b = b || {}; var rows = [], flags = [];
    [['f0Median', 'F0', 'Hz', 0], ['f0Sd', 'DE de F0', 'Hz', 1], ['jitter', 'Jitter', '%', 2], ['shimmer', 'Shimmer', '%', 2], ['hnr', 'HNR', 'dB', 1], ['cpp', 'CPP', 'dB', 1], ['f2', 'F2', 'Hz', 0], ['dbMean', 'Nivel', 'dB', 0]].forEach(function (q) {
      var x = num(a[q[0]]), y = num(b[q[0]]); if (x === null || y === null) return; var d = y - x, tone = 'info', text = '';
      var tol = { f0Median: 3, f0Sd: .5, jitter: .15, shimmer: .5, hnr: 1, cpp: 1, f2: 40, dbMean: 3 }[q[0]], same = Math.abs(d) < tol;
      if (same) { tone = 'ok'; text = 'Sin cambio relevante.'; if (Math.abs(d) < Math.pow(10, -q[3]) / 2) d = 0; }
      else if (GOOD_UP[q[0]]) { tone = d > 0 ? 'ok' : 'warn'; text = d > 0 ? 'Mejor calidad al final (señal más limpia).' : 'Menor calidad al final: posible fatiga o carga vocal.'; }
      else if (GOOD_DN[q[0]]) { tone = d < 0 ? 'ok' : 'warn'; text = d < 0 ? 'Más estable al final.' : 'Más irregular al final: posible fatiga o carga vocal.'; }
      else if (q[0] === 'f0Median') text = d > 0 ? 'Tono más agudo al final (suele ser calentamiento o meta de tono).' : 'Tono más grave al final (puede ser fatiga o relajación).';
      else if (q[0] === 'f2') text = d > 0 ? 'Resonancia más anterior/brillante al final.' : 'Resonancia más posterior al final.';
      else if (q[0] === 'dbMean') text = 'El nivel depende de la distancia al micrófono: no lo uses como medida de esfuerzo.';
      rows.push({ key: q[0], label: q[1], a: x, b: y, d: d, unit: q[2], dec: q[3], text: text, tone: tone });
    });
    var bad = rows.filter(function (r) { return r.tone === 'warn'; }).map(function (r) { return r.key; });
    if (bad.length >= 2 && (bad.indexOf('jitter') >= 0 || bad.indexOf('hnr') >= 0 || bad.indexOf('shimmer') >= 0)) flags.push('fatiga');
    return { rows: rows, flags: flags };
  }

  function summary(a, b, o) {
    var out = [], ra = a ? read(a, o) : [], rb = b ? read(b, o) : [], cmp = a && b ? compare(a, b, o) : null;
    function cnt(r, s) { return r.filter(function (x) { return x.status === s; }).length; }
    [['al inicio', ra], ['al final', rb]].forEach(function (p) { if (!p[1].length) return; var al = cnt(p[1], 'alert'), wa = cnt(p[1], 'warn');
      out.push('Calidad vocal ' + p[0] + ': ' + (al ? al + ' parámetro(s) claramente fuera de lo esperado' + (wa ? ' y ' + wa + ' levemente fuera' : '') + '.' : wa ? wa + ' parámetro(s) levemente fuera de lo esperado.' : 'todos los parámetros dentro de lo esperado.')); });
    if (cmp) { if (cmp.flags.indexOf('fatiga') >= 0) out.push('Comparando inicio y final: la señal es menos estable o limpia al terminar. Puede indicar fatiga vocal de la sesión; revisar duración, volumen y pausas.');
      else { var good = cmp.rows.filter(function (r) { return r.tone === 'ok' && r.text.indexOf('Sin cambio') < 0; }).length; out.push(good ? 'Comparando inicio y final: la voz se mantuvo o mejoró tras el trabajo (' + good + ' parámetro(s) mejor).' : 'Comparando inicio y final: sin cambios relevantes en la calidad vocal.'); } }
    if (!out.length) out.push('Aún no hay datos suficientes para interpretar.');
    return out;
  }
  var COLORS = { ok: '#13a37f', warn: '#d98c14', alert: '#c8323c', info: '#4f46e5', na: '#888' };
  function html(rows) {
    var LB = { ok: 'Dentro de lo esperado', warn: 'Revisar', alert: 'Fuera de lo esperado', info: 'Informativo' };
    return '<table class="nq"><tbody>' + rows.map(function (r) { var c = COLORS[r.status] || '#888';
      return '<tr><td><b>' + r.label + '</b><br><span class="nqref">Ref.: ' + r.ref + '</span></td><td class="nqv" style="color:' + c + '">' + (+r.value).toFixed(r.unit === '%' ? 2 : r.unit === 'dB' ? 1 : r.key === 'f0Sd' ? 1 : 0) + ' ' + r.unit + '</td><td><span class="nqb" style="background:' + c + '1f;color:' + c + '">' + LB[r.status] + '</span><br><span class="nqm">' + r.meaning + '</span></td></tr>'; }).join('') + '</tbody></table>';
  }
  window.CVNorms = { read: read, compare: compare, summary: summary, html: html, REF: REF, COLORS: COLORS };
})();
