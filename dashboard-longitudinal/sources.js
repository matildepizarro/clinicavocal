/* Fuentes adicionales del Dashboard longitudinal: lee lo que guardan las demás herramientas (que se sincroniza con la nube)
   y lo convierte en eventos por paciente. CVDashSources.collect() -> [{paciente,patienteKey,fecha,source,sourceLabel,tipo,resumen,metric,metrics}] */
(function () {
  'use strict';
  var L = (function () { try { return localStorage.getItem('cv-lang') || 'es'; } catch (e) { return 'es'; } })();
  L = /^pt/.test(L) ? 'pt' : /^en/.test(L) ? 'en' : 'es';
  var LAB = {
    bitacora: { es: 'Bitácora de sesiones', pt: 'Diário de sessões', en: 'Session log' },
    resonancia: { es: 'Resonancia (formantes)', pt: 'Ressonância (formantes)', en: 'Resonance (formants)' },
    protocolo: { es: 'Protocolo de evaluación', pt: 'Protocolo de avaliação', en: 'Assessment protocol' },
    ruta: { es: 'Ruta afirmativa', pt: 'Rota afirmativa', en: 'Affirming route' },
    rango: { es: 'Rango tonal', pt: 'Extensão tonal', en: 'Pitch range' },
    biofeedback: { es: 'Biofeedback vocal', pt: 'Biofeedback vocal', en: 'Vocal biofeedback' },
    testo: { es: 'Seguimiento con testosterona', pt: 'Acompanhamento com testosterona', en: 'Testosterone follow-up' },
    entona: { es: 'Laboratorio de entonación', pt: 'Laboratório de entonação', en: 'Intonation lab' },
    binder: { es: 'Voz cantada y binder', pt: 'Voz cantada e binder', en: 'Singing voice and binder' },
    glot: { es: 'Seguimiento de glotoplastia', pt: 'Acompanhamento de glotoplastia', en: 'Glottoplasty follow-up' },
    transf: { es: 'Transferencia a la vida real', pt: 'Transferência para a vida real', en: 'Real-life transfer' },
    meta: { es: 'Mi voz, mi meta', pt: 'Minha voz, minha meta', en: 'My voice, my goal' },
    canto: { es: 'Estudio de canto', pt: 'Estúdio de canto', en: 'Singing studio' },
    nube: { es: 'Vocal /a/ (sesión en la nube)', pt: 'Vogal /a/ (sessão na nuvem)', en: 'Vowel /a/ (cloud session)' }
  };
  var COLORS = { bitacora: '#4fa3a5', resonancia: '#d9638f', protocolo: '#c9892f', ruta: '#7a8f3c', rango: '#3c7fc9', biofeedback: '#a05bd0', nube: '#e0566a', canto: '#d96a2b', meta: '#8a6fd1', testo: '#2f8f83', transf: '#c0728a', glot: '#5b7fc4', binder: '#b07a2e', entona: '#3f8fb5' };
  function lab(k) { return LAB[k][L]; }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function key(s) { return (s || '').toString().trim().toLowerCase(); }
  function num(v) { v = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return typeof v === 'number' && isFinite(v) ? v : null; }
  function ev(src, pac, fecha, tipo, resumen, metrics) {
    metrics = (metrics || []).filter(function (m) { return m && m.value != null && isFinite(m.value); });
    return { paciente: pac || '', patienteKey: key(pac), fecha: fecha, source: src, sourceLabel: lab(src), tipo: tipo || '', resumen: resumen || '', metric: null, metrics: metrics };
  }
  function iso(d) { if (!d) return ''; var t = typeof d === 'number' ? d : Date.parse(d); return isNaN(t) ? '' : new Date(t).toISOString(); }

  function collect() {
    var out = [];
    jget('sesiones_rosa_v1', []).forEach(function (r) {
      var done = (r.exercisesDone || []).filter(function (e) { return e.completed; }).length, tot = (r.exercisesDone || []).length;
      out.push(ev('bitacora', r.participantId, iso(r.date), 'Sesión', tot + ' ej. (' + done + ' ✓)' + (r.focus ? ' · ' + r.focus : ''), [{ series: 'Ejercicios por sesión', value: tot }]));
    });
    var F = jget('cv-formantes-v1', {}).patients || {};
    Object.keys(F).forEach(function (n) {
      (F[n].captures || []).forEach(function (c) {
        var V = '/' + c.vowel + '/';
        out.push(ev('resonancia', n, iso(c.ts), (c.kind === 'baseline' ? 'Línea base ' : 'Sesión ') + V, 'F0 ' + c.f0 + ' · F1 ' + c.f1 + ' · F2 ' + c.f2 + ' · F3 ' + c.f3,
          [{ series: 'F1 ' + V, value: c.f1 }, { series: 'F2 ' + V, value: c.f2 }, { series: 'F0 ' + V, value: c.f0 }]));
      });
    });
    jget('cv-protocolo-v1', []).forEach(function (r) {
      var vhi = (r.vhi || []).every(function (x) { return x != null; }) && (r.vhi || []).length ? r.vhi.reduce(function (a, b) { return a + b; }, 0) : null;
      var mpt = r.mpt && r.mpt.a && r.mpt.a.length ? Math.max.apply(null, r.mpt.a) : null;
      var g = r.grbas && r.grbas.g != null ? num(r.grbas.g) : null;
      out.push(ev('protocolo', r.patient, iso(r.date), r.evType || 'Evaluación', [vhi != null ? 'VHI-10 ' + vhi : '', r.genderPerc != null ? 'Género percibido ' + r.genderPerc : '', mpt != null ? 'MPT /a/ ' + mpt + ' s' : ''].filter(Boolean).join(' · '),
        [{ series: 'VHI-10', value: vhi }, { series: 'Percepción de género', value: num(r.genderPerc) }, { series: 'MPT /a/ (s)', value: mpt }, { series: 'GRBAS G', value: g }, { series: 'TWVQ', value: num(r.twvq) }]));
    });
    var R = jget('cv-ruta-v1', {}).patients || {}, rk = Object.keys(R);
    rk.forEach(function (n) {
      var ss = R[n].sessions || {}, i = 0;
      Object.keys(ss).filter(function (k) { return ss[k].done; }).sort(function (a, b) { return (ss[a].date || '').localeCompare(ss[b].date || ''); }).forEach(function (k) {
        i++; out.push(ev('ruta', n, iso(ss[k].date), 'Sesión ' + k.replace(/^s?/, ''), 'Sesión completada · ' + (R[n].track || ''), [{ series: 'Sesiones de la ruta completadas', value: i }]));
      });
    });
    (jget('rango_tonal_afirmativo_v1', {}).sessions || []).forEach(function (s) {
      if (!s.patient) return; out.push(ev('rango', s.patient, iso(s.date), 'Glide', 'Éxito ' + s.successPct + ' % · ' + s.targetMin + '–' + s.targetMax + ' Hz', [{ series: 'Rango tonal: % en objetivo', value: num(s.successPct) }]));
    });
    jget('bfv_history_v1', []).forEach(function (h) {
      if (!h.patient) return; out.push(ev('biofeedback', h.patient, iso(h.date), h.exercise || 'Biofeedback', h.pct + ' % en objetivo · ' + (h.avgHz || '—') + ' Hz · ' + h.durationS + ' s', [{ series: 'Biofeedback: % en objetivo', value: num(h.pct) }]));
    });
    jget('cv-sn-summary', []).forEach(function (r) {
      out.push(ev('nube', r.patient, iso(r.date), (r.moment === 'inicio' ? 'Inicio' : 'Final') + (r.n ? ' · ses. ' + r.n : ''), 'F0 ' + Math.round(r.f0 || 0) + ' · F1 ' + Math.round(r.f1 || 0) + ' · F2 ' + Math.round(r.f2 || 0) + (r.cpp != null ? ' · CPP ' + r.cpp.toFixed(1) : ''),
        [{ series: 'F0 /a/ (Hz)', value: r.f0 }, { series: 'F1 /a/ sesión', value: r.f1 }, { series: 'F2 /a/ sesión', value: r.f2 }, { series: 'CPP (dB)', value: r.cpp }, { series: 'HNR (dB)', value: r.hnr }]));
    });
    var CS = { afin: [['pct50', 'Afinación: % en ±50 c']], vibrato: [['rate', 'Vibrato: tasa (Hz)'], ['ext', 'Vibrato: amplitud (c)']], messa: [['rise', 'Messa di voce: subida (dB)']], brillo: [['sfr', 'Brillo 2–4 kHz (dB)']], pasaje: [['range', 'Pasaje: extensión (st)'], ['breaks', 'Pasaje: quiebres']], eco: [['pct50', 'Eco: % de notas acertadas']], inter: [['pct50', 'Intervalos: % acertado']], ataque: [['scoop', 'Ataque: desliz inicial (c)'], ['settleMs', 'Ataque: tiempo en afinar (ms)']], mpt: [['sec', 'Aguante: segundos'], ['sd', 'Aguante: estabilidad (c)']] };
    (jget('cv-canto-v1', {}).results || []).forEach(function (r) {
      out.push(ev('canto', r.singer, iso(r.ts), r.mode, r.sum, (CS[r.mode] || []).map(function (c) { return { series: c[1], value: num(r.met && r.met[c[0]]) }; })));
    });
    (jget('cv-meta-v1', [])).forEach(function (r) {
      var av = r.sits && r.sits.length ? r.sits.reduce(function (a, x) { return a + (+x.a || 0); }, 0) / r.sits.length : null;
      var m = [{ series: 'Avance hacia mi meta (1–10)', value: r.progSet === false ? null : num(r.prog) }, { series: 'Evitación media de situaciones (0–10)', value: av }, { series: 'Esfuerzo al practicar (0–10)', value: num(r.effort) }];
      if (r.selfFem != null && r.idealFem != null) m.push({ series: 'Distancia feminidad (ideal−hoy)', value: r.idealFem - r.selfFem });
      if (r.selfMasc != null && r.idealMasc != null) m.push({ series: 'Distancia masculinidad (ideal−hoy)', value: r.idealMasc - r.selfMasc });
      if (r.qInst && r.qScore != null) m.push({ series: 'Cuestionario ' + r.qInst, value: num(r.qScore) });
      out.push(ev('meta', r.patient, iso(r.ts), 'Meta', (r.goal || '').slice(0, 90), m));
    });
    ((jget('cv-testo-v1', {})).entries || []).forEach(function (r) {
      var m = [{ series: 'F0 lectura (Hz)', value: num(r.rF0) }, { series: 'F0 habla espontánea (Hz)', value: num(r.sF0) }, { series: 'Rango lectura (st)', value: num(r.rRange) }, { series: 'Ronquera (0–10)', value: num(r.hoarse) }, { series: 'Dolor al hablar (0–10)', value: num(r.pain) }];
      out.push(ev('testo', r.patient, iso(r.date), r.moment, (r.syms || []).length + ' síntomas', m));
    });
    (jget('cv-entona-v1', [])).forEach(function (r) {
      out.push(ev('entona', r.patient, iso(r.ts), r.type, (r.phrase || '').slice(0, 60), [{ series: 'Entonación · rango (st)', value: num(r.rangeSt) }, { series: 'Entonación · variación (st)', value: num(r.sd) }, { series: 'Entonación · F0 mediana (Hz)', value: num(r.f0) }]));
    });
    (jget('cv-binder-v1', [])).forEach(function (r) {
      out.push(ev('binder', r.patient, iso(r.date), 'Binder', (r.hrs != null ? r.hrs + ' h' : ''), [{ series: 'Binder · dolor (0–10)', value: num(r.pain) }, { series: 'Binder · dificultad respiratoria (0–10)', value: num(r.breath) }, { series: 'Binder · resistencia cantando (min)', value: num(r.end) }, { series: 'Binder · horas', value: num(r.hrs) }].filter(function (m) { return m.value != null; })));
    });
    ((jget('cv-glot-v1', {})).entries || []).forEach(function (r) {
      out.push(ev('glot', r.patient, iso(r.date), r.moment, (r.syms || []).length + ' síntomas', [{ series: 'Glotoplastia · F0 lectura (Hz)', value: num(r.rF0) }, { series: 'Glotoplastia · F0 espontánea (Hz)', value: num(r.sF0) }, { series: 'Glotoplastia · esfuerzo/dolor (0–10)', value: num(r.pain) }, r.qInst && r.qScore != null ? { series: 'Glotoplastia · ' + r.qInst, value: num(r.qScore) } : { series: 'x', value: null }].filter(function (m) { return m.series !== 'x'; })));
    });
    ((jget('cv-transf-v1', {})).logs || []).forEach(function (r) {
      out.push(ev('transf', r.patient, iso(r.date), 'Transferencia', r.step, [{ series: 'Esfuerzo en la vida real (0–10)', value: num(r.eff) }, { series: 'Ansiedad en la vida real (0–10)', value: num(r.anx) }]));
    });
    return out.filter(function (e) { return e.patienteKey; });
  }
  function defs() { return Object.keys(LAB).map(function (k) { return { key: k, labelKey: '', fallback: lab(k), color: COLORS[k] }; }); }
  window.CVDashSources = { collect: collect, defs: defs, colors: COLORS };
})();
