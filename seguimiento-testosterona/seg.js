/* Seguimiento con testosterona — registros por persona en cv-testo-v1 {profiles:{key:{name,start,late}}, entries:[...]} (se sincroniza con la nube). */
(function () {
  'use strict';
  var KEY = 'cv-testo-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.profiles = d.profiles || {}; d.entries = d.entries || []; return d; } catch (e) { return { profiles: {}, entries: [] }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var SY = ['fatigue', 'unstable', 'breaks', 'tension', 'project', 'young', 'harsh', 'phone', 'demands', 'forced'];
  var MS = { base: 0, mensual: null, m3: 3, m6: 6, m12: 12, m18: 18, m24: 24 };
  var sel = [];
  function key() { return $('#patient').value.trim().toLowerCase(); }
  function nm(v) { return v === '' || v == null || isNaN(+v) ? null : +v; }
  function st(a, b) { return a && b ? Math.round(12 * Math.log2(b / a) * 10) / 10 : null; }
  function syms() {
    $('#syms').innerHTML = SY.map(function (k) { var on = sel.indexOf(k) >= 0; return '<label class="opt' + (on ? ' on' : '') + '"><input type="checkbox" data-s="' + k + '"' + (on ? ' checked' : '') + '> ' + esc(tt('sy_' + k)) + '</label>'; }).join('');
    $('#syms').querySelectorAll('input').forEach(function (c) { c.onchange = function () { var i = sel.indexOf(c.dataset.s); if (c.checked && i < 0) sel.push(c.dataset.s); if (!c.checked && i >= 0) sel.splice(i, 1); syms(); }; });
  }
  function cap(task) {
    var b = $(task === 'r' ? '#capR' : '#capS'), s = $(task === 'r' ? '#capRs' : '#capSs'); b.disabled = true; s.textContent = tt('capGo');
    CVCapture.record(12, function (t) { s.textContent = tt('capGo') + ' ' + Math.max(0, 12 - Math.floor(t)) + ' s'; }).then(function (r) {
      var m = CVCapture.measure(r.x, r.fs); b.disabled = false;
      if (!m.ok) { s.textContent = tt('capFail'); return; }
      $('#' + task + 'F0').value = m.f0; $('#' + task + 'Min').value = m.f0Min; $('#' + task + 'Max').value = m.f0Max; $('#' + task + 'Db').value = m.rmsDb;
      s.textContent = '✔ F0 ' + m.f0 + ' Hz · ' + m.f0Min + '–' + m.f0Max + ' Hz (' + m.rangeSt + ' st)';
    }, function () { b.disabled = false; s.textContent = tt('errMic'); });
  }
  function mine() { var k = key(); return load().entries.filter(function (e) { return e.k === k; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }); }
  function months(a, b) { return (new Date(b) - new Date(a)) / (30.44 * 864e5); }
  function qCheck() { var w = $('#qWarn'); w.hidden = $('#qInst').value !== 'TVQ-M'; w.textContent = tt('qWarnTvq'); if ($('#qInst').value === 'VHI-10' && $('#qScore').value !== '' && (+$('#qScore').value < 0 || +$('#qScore').value > 40)) { w.hidden = false; w.textContent = tt('qRange') + ' 0–40'; return false; } return true; }
  function save() {
    var n = $('#patient').value.trim(); if (!n) { $('#saved').textContent = '⚠ ' + tt('needName'); $('#patient').focus(); return; } if (!qCheck()) return;
    var d = load(), k = key(); d.profiles[k] = { name: n, start: $('#start').value, late: $('#late').value === '1' };
    var e = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), k: k, patient: n, date: $('#date').value || new Date().toISOString().slice(0, 10), moment: $('#moment').value, mat: $('#mat').value.trim(),
      rF0: nm($('#rF0').value), rMin: nm($('#rMin').value), rMax: nm($('#rMax').value), rDb: nm($('#rDb').value), sF0: nm($('#sF0').value), sMin: nm($('#sMin').value), sMax: nm($('#sMax').value), sDb: nm($('#sDb').value),
      tess: $('#tess').value.trim(), syms: sel.slice(), hoarse: +$('#hoarse').value, pain: +$('#pain').value, qInst: $('#qInst').value, qScore: nm($('#qScore').value), note: $('#note').value.trim() };
    e.rRange = st(e.rMin, e.rMax); e.sRange = st(e.sMin, e.sMax); d.entries.push(e); store(d); $('#saved').textContent = '✔ ' + tt('saved');
    ['rF0', 'rMin', 'rMax', 'rDb', 'sF0', 'sMin', 'sMax', 'sDb', 'note', 'tess'].forEach(function (i) { $('#' + i).value = ''; }); sel = []; syms(); render();
  }
  function alerts(l) {
    var out = [], last = l[l.length - 1]; if (!last) return out;
    var last3 = l.slice(-3);
    SY.forEach(function (k) { if (last3.length >= 3 && last3.every(function (e) { return e.syms.indexOf(k) >= 0; })) out.push(tt('al_persist').replace('{s}', tt('sy_' + k))); });
    if (last.syms.indexOf('forced') >= 0) out.push(tt('al_forced'));
    if (last.hoarse >= 5 || last.pain >= 3) out.push(tt('al_pain'));
    var base = l[0], disc = last.syms.some(function (k) { return k !== 'young' && k !== 'phone' && k !== 'demands'; }) || last.hoarse >= 3 || last.pain >= 1;
    var p = load().profiles[key()], mo = p && p.start ? months(p.start, last.date) : null;
    if (base && base !== last && base.rF0 && last.rF0 && Math.abs(last.rF0 - base.rF0) < 10 && mo != null && mo >= 6 && disc) out.push(tt('al_little'));
    return out;
  }
  function render() {
    var l = mine(), p = load().profiles[key()];
    var a = alerts(l); $('#alertsCard').hidden = !a.length; $('#alerts').innerHTML = a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var mile = '';
    if (p && p.start) { var mo = months(p.start, new Date().toISOString().slice(0, 10)); var done = l.map(function (e) { return e.moment; }); mile = tt('mileNow').replace('{m}', Math.max(0, Math.round(mo * 10) / 10)) + ' · ' + [3, 6, 12, 18, 24].map(function (m) { return (done.indexOf('m' + m) >= 0 ? '✔ ' : mo >= m ? '○ ' : '· ') + m + ' ' + tt('mon'); }).join('  '); }
    $('#mile').textContent = mile;
    var base = l[0], rows = [[tt('cDate'), tt('cMoment'), 'F0 ' + tt('cRead'), 'Δ Hz', 'Δ st', 'F0 ' + tt('cSpont'), 'Δ st', tt('cRange') + ' ' + tt('cRead'), tt('lblHoarse'), tt('lblPain'), tt('cSyms')]];
    var bs = base && base.rF0, ss = base && base.sF0;
    l.forEach(function (e, i) { rows.push([e.date, tt('mo_' + (e.moment === 'mensual' ? 'month' : e.moment === 'base' ? 'base' : e.moment.slice(1))) + (i === 0 && p && p.late ? ' *' : ''), e.rF0 == null ? '—' : e.rF0, i && bs && e.rF0 ? Math.round(e.rF0 - bs) : '—', i && bs && e.rF0 ? st(bs, e.rF0) : '—', e.sF0 == null ? '—' : e.sF0, i && ss && e.sF0 ? st(ss, e.sF0) : '—', e.rRange == null ? '—' : e.rRange + ' st', e.hoarse, e.pain, e.syms.map(function (k) { return tt('sy_' + k); }).join(', ') || '—']); });
    $('#cmp').innerHTML = l.length ? rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + (p && p.late ? '<tr><td colspan="11" style="text-align:left;font-size:12px">* ' + esc(tt('lateNote')) + '</td></tr>' : '') : '<tr><td>' + esc(tt('empty')) + '</td></tr>';
  }
  function fillProfile() { var p = load().profiles[key()]; if (p) { $('#start').value = p.start || ''; $('#late').value = p.late ? '1' : '0'; } var l = mine(); $('#moment').value = l.length ? 'mensual' : 'base'; render(); }
  function init() {
    $('#date').value = new Date().toISOString().slice(0, 10);
    try { $('#pl').innerHTML = CVPatient.known().map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); } catch (e) {}
    syms(); if (window.CVMic) CVMic.mount('#micHost');
    $('#capR').onclick = function () { cap('r'); }; $('#capS').onclick = function () { cap('s'); };
    $('#hoarse').oninput = function () { $('#v_hoarse').textContent = this.value; }; $('#pain').oninput = function () { $('#v_pain').textContent = this.value; };
    $('#qInst').onchange = qCheck; $('#qScore').oninput = qCheck; $('#btnSave').onclick = save; $('#btnPrint').onclick = function () { window.print(); };
    $('#patient').addEventListener('change', fillProfile); $('#patient').addEventListener('input', render);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    fillProfile(); window.addEventListener('cv-lang-changed', function () { syms(); render(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
