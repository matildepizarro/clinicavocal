/* cv-core.js — un solo script para TODAS las herramientas del Consultorio Vocal.
   · Carga la nube (cloud.js + cloud-badge.js) para que todo lo que guardas se sincronice cifrado.
   · «Paciente activo» (chip 👤): se rellena solo en los formularios de cada herramienta y se anota en los
     registros que no tenían paciente (biofeedback, rango tonal), para poder ver el avance transversal en
     «Dashboard longitudinal».
   API: window.CVPatient { get(), set(nombre), known() } */
(function () {
  'use strict';
  var me = document.currentScript, base = me ? me.src.replace(/cv-core\.js.*$/, '') : '../assets/';
  var K = 'cv-active-patient';
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function add(set, v) { v = (v == null ? '' : String(v)).trim(); if (v) set[v.toLowerCase()] = set[v.toLowerCase()] && set[v.toLowerCase()].length >= v.length ? set[v.toLowerCase()] : v; }

  function known() {
    var S = {}, i;
    jget('sesiones_rosa_v1', []).forEach(function (r) { add(S, r.participantId); });
    jget('evaluacion_vocal_v1', []).forEach(function (r) { add(S, r.paciente); });
    jget('medicion_esfuerzo_v2', []).forEach(function (r) { add(S, r.participantId); });
    jget('anamnesis_vocal_v1', []).forEach(function (r) { add(S, r.nombre); });
    jget('cv-protocolo-v1', []).forEach(function (r) { add(S, r.patient); });
    Object.keys((jget('cv-formantes-v1', {}).patients) || {}).forEach(function (n) { add(S, n); });
    Object.keys((jget('cv-ruta-v1', {}).patients) || {}).forEach(function (n) { add(S, n); });
    jget('cv-sn-summary', []).forEach(function (r) { add(S, r.patient); });
    (jget('cv-canto-v1', {}).results || []).forEach(function (r) { add(S, r.singer); });
    jget('cv-meta-v1', []).forEach(function (r) { add(S, r.patient); });
    jget('cv-entona-v1', []).forEach(function (r) { add(S, r.patient); });
    jget('cv-binder-v1', []).forEach(function (r) { add(S, r.patient); });
    (jget('cv-glot-v1', {}).entries || []).forEach(function (r) { add(S, r.patient); });
    (jget('cv-transf-v1', {}).logs || []).forEach(function (r) { add(S, r.patient); });
    (jget('cv-testo-v1', {}).entries || []).forEach(function (r) { add(S, r.patient); });
    return Object.keys(S).map(function (k) { return S[k]; }).sort(function (a, b) { return a.localeCompare(b); });
  }
  var P = {
    get: function () { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } },
    set: function (n) { try { n = String(n || '').trim(); if (n) localStorage.setItem(K, n); else localStorage.removeItem(K); } catch (e) {} draw(); },
    known: known
  };
  /* Calibración de la nota cómoda: perfil por persona {midi, f0, ts}. Lo usan los ejercicios que piden un tono de partida. */
  var CK = 'cv-voice-cal-v1';
  function ckey(n) { return String(n || '').trim().toLowerCase() || '_'; }
  P.cal = {
    get: function (n) { var p = (jget(CK, {}).profiles || {})[ckey(n || P.get())]; return p && p.midi ? p : null; },
    set: function (n, o) {
      var d = jget(CK, {}); d.profiles = d.profiles || {}; var nm = String(n || P.get() || '').trim();
      d.profiles[ckey(nm)] = { name: nm, midi: o.midi, f0: o.f0, lo: o.lo || null, hi: o.hi || null, ts: new Date().toISOString(), src: o.src || '' };
      try { localStorage.setItem(CK, JSON.stringify(d)); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('cv-cal-changed', { detail: { name: nm } })); } catch (e) {}
    },
    hz: function (n) { var p = P.cal.get(n); return p ? p.f0 : 0; }
  };
  window.CVPatient = P;

  /* ---------- nube ---------- */
  function load(src, cb) { var s = document.createElement('script'); s.src = base + src; s.async = false; if (cb) s.onload = cb; document.head.appendChild(s); }
  var path = location.pathname.replace(/\/index\.html$/, '/'), here = (path.match(/\/([^\/]+)\/$/) || [, ''])[1];
  var PAGE_KEYS = {
    'bitacora-sesiones': ['sesiones_rosa_v1', 'session_templates_v1'], 'protocolo-evaluacion': ['cv-protocolo-v1', 'cv-formantes-v1'],
    'resonancia-formantes': ['cv-formantes-v1'], 'ruta-afirmativa': ['cv-ruta-v1'], 'mi-voz-meta': ['cv-meta-v1'], 'seguimiento-testosterona': ['cv-testo-v1'], 'transferencia-vida-real': ['cv-transf-v1'], 'seguimiento-glotoplastia': ['cv-glot-v1'], 'voz-binder': ['cv-binder-v1'], 'bienestar-derivacion': ['cv-deriv-v1'], 'laboratorio-entonacion': ['cv-entona-v1'], 'registro-competencias': ['cv-comp-v1'], 'banco-frases': ['cv-frases-v1'],
    'evaluacion-vocal': ['evaluacion_vocal_v1'], 'esfuerzo-vocal': ['medicion_esfuerzo_v2'], 'anamnesis-vocal': ['anamnesis_vocal_v1'],
    'higiene-vocal': ['higiene_vocal_v1'], 'rango-tonal-afirmativo': ['rango_tonal_afirmativo_v1'], 'biofeedback-vocal': ['bfv_history_v1', 'bfv_target_v1'], 'canto-tecnologico': ['cv-canto-v1', 'cv-voice-cal-v1'],
    'dashboard-longitudinal': DEFAULT_ALL()
  };
  function DEFAULT_ALL() { return ['sesiones_rosa_v1', 'cv-formantes-v1', 'cv-protocolo-v1', 'cv-ruta-v1', 'evaluacion_vocal_v1', 'medicion_esfuerzo_v2', 'anamnesis_vocal_v1', 'rango_tonal_afirmativo_v1', 'bfv_history_v1', 'cv-canto-v1', 'cv-voice-cal-v1', 'cv-meta-v1', 'cv-testo-v1', 'cv-transf-v1', 'cv-glot-v1', 'cv-binder-v1', 'cv-deriv-v1', 'cv-entona-v1', 'cv-comp-v1']; }
  window.CV_RELOAD_KEYS = PAGE_KEYS[here] || [];
  if (!window.CVCloud) load('cloud.js?v=10');
  load('cloud-badge.js?v=10');

  /* ---------- chip de paciente activo ---------- */
  var chip;
  function draw() { if (!chip) return; var n = P.get(); chip.textContent = '👤 ' + (n || 'Paciente'); chip.title = n ? 'Paciente activo: ' + n + ' (clic para cambiar)' : 'Elige el paciente activo: se rellena solo en las herramientas'; }
  function ask() {
    var list = known(), cur = P.get();
    var v = window.prompt('Paciente activo (nombre o ID).\n' + (list.length ? 'Conocidos: ' + list.slice(0, 15).join(', ') + (list.length > 15 ? '…' : '') + '\n' : '') + 'Déjalo vacío para quitarlo.', cur);
    if (v === null) return; P.set(v); fill(true);
  }
  var FILL = {
    'bitacora-sesiones': ['#participantId'], 'esfuerzo-vocal': ['#participantId'], 'evaluacion-vocal': ['#idvPaciente', '#grbasPaciente', '#tmfPaciente'],
    'anamnesis-vocal': ['#fNombre'], 'resonancia-formantes': ['#patient'], 'protocolo-evaluacion': ['#patient'], 'ruta-afirmativa': ['#patient'], 'mi-voz-meta': ['#patient'], 'seguimiento-testosterona': ['#patient'], 'transferencia-vida-real': ['#patient'], 'seguimiento-glotoplastia': ['#patient'], 'voz-binder': ['#patient'], 'bienestar-derivacion': ['#patient'], 'laboratorio-entonacion': ['#patient'], 'canto-tecnologico': ['#singer']
  };
  function fill(force) {
    var n = P.get(), sels = FILL[here]; if (!n || !sels) return;
    sels.forEach(function (q) {
      var el = document.querySelector(q); if (!el || (el.value && !force)) return;
      el.value = n; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  function ui() {
    chip = document.createElement('a'); chip.id = 'cvPatientChip'; chip.href = '#'; chip.setAttribute('role', 'button');
    chip.style.cssText = 'position:fixed;top:44px;right:10px;z-index:9000;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.92);color:#333;border:1px solid rgba(0,0,0,.15);text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.12);max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    chip.addEventListener('click', function (e) { e.preventDefault(); ask(); });
    document.body.appendChild(chip); draw(); setTimeout(function () { fill(false); }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
})();
