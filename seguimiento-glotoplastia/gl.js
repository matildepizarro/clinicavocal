/* Seguimiento de glotoplastia — registros por persona en cv-glot-v1 {profiles:{key:{name,start,late}}, entries:[...]} (se sincroniza con la nube). */
(function () {
  'use strict';
  var KEY = 'cv-glot-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.profiles = d.profiles || {}; d.entries = d.entries || []; return d; } catch (e) { return { profiles: {}, entries: [] }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var SY = ['fatigue', 'vol', 'unstable', 'breaks', 'tension', 'project', 'high', 'phone', 'demands', 'effort'];
  var INF = ['indiv', 'f0', 'vol', 'trial', 'therapy'];
  var EARLY = { w1: 1, m1: 1 };
  var MS = { base: 0, mensual: null, m3: 3, m6: 6, m12: 12, m18: 18, m24: 24 };
  var sel = [], inf = [];
  function key() { return $('#patient').value.trim().toLowerCase(); }
  function nm(v) { return v === '' || v == null || isNaN(+v) ? null : +v; }
  function st(a, b) { return a && b ? Math.round(12 * Math.log2(b / a) * 10) / 10 : null; }
  function syms() {
    $('#syms').innerHTML = SY.map(function (k) { var on = sel.indexOf(k) >= 0; return '<label class="opt' + (on ? ' on' : '') + '"><input type="checkbox" data-s="' + k + '"' + (on ? ' checked' : '') + '> ' + esc(tt('sy_' + k)) + '</label>'; }).join('');
    $('#syms').querySelectorAll('input').forEach(function (c) { c.onchange = function () { var i = sel.indexOf(c.dataset.s); if (c.checked && i < 0) sel.push(c.dataset.s); if (!c.checked && i >= 0) sel.splice(i, 1); syms(); }; });
  }
  function infos() {
    $('#infos').innerHTML = INF.map(function (k) { var on = inf.indexOf(k) >= 0; return '<label class="opt' + (on ? ' on' : '') + '"><input type="checkbox" data-i="' + k + '"' + (on ? ' checked' : '') + '> ' + esc(tt('in_' + k)) + '</label>'; }).join('');
    $('#infos').querySelectorAll('input').forEach(function (c) { c.onchange = function () { var i = inf.indexOf(c.dataset.i); if (c.checked && i < 0) inf.push(c.dataset.i); if (!c.checked && i >= 0) inf.splice(i, 1); infos(); }; });
  }
  function moodUI() { var m = $('#moment').value; $('#earlyNote').hidden = !EARLY[m]; $('#capR').disabled = $('#capS').disabled = !!EARLY[m]; $('#infoBox').hidden = !(m === 'decide' || m === 'pre'); }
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
  function qCheck() { var i = $('#qInst').value, v = $('#qScore').value, w = $('#qWarn'), R = { TWVQ: [30, 120], 'VHI-10': [0, 40] }; w.hidden = true; if (i && v !== '' && R[i] && (+v < R[i][0] || +v > R[i][1])) { w.hidden = false; w.textContent = tt('qRange') + ' ' + R[i][0] + '–' + R[i][1]; return false; } return true; }
  function save() {
    var n = $('#patient').value.trim(); if (!n) { $('#saved').textContent = '⚠ ' + tt('needName'); $('#patient').focus(); return; } if (!qCheck()) return;
    var d = load(), k = key(); d.profiles[k] = { name: n, start: $('#start').value, proc: $('#proc').value.trim() };
    var e = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), k: k, patient: n, proc: $('#proc').value.trim(), inf: inf.slice(), selfFem: nm($('#selfFem').dataset.t === '1' ? $('#selfFem').value : ''), idealFem: nm($('#idealFem').dataset.t === '1' ? $('#idealFem').value : ''), selfMasc: nm($('#selfMasc').dataset.t === '1' ? $('#selfMasc').value : ''), idealMasc: nm($('#idealMasc').dataset.t === '1' ? $('#idealMasc').value : ''), date: $('#date').value || new Date().toISOString().slice(0, 10), moment: $('#moment').value, mat: $('#mat').value.trim(),
      rF0: nm($('#rF0').value), rMin: nm($('#rMin').value), rMax: nm($('#rMax').value), rDb: nm($('#rDb').value), sF0: nm($('#sF0').value), sMin: nm($('#sMin').value), sMax: nm($('#sMax').value), sDb: nm($('#sDb').value),
      tess: $('#tess').value.trim(), syms: sel.slice(), hoarse: +$('#hoarse').value, pain: +$('#pain').value, qInst: $('#qInst').value, qScore: nm($('#qScore').value), note: $('#note').value.trim() };
    e.rRange = st(e.rMin, e.rMax); e.sRange = st(e.sMin, e.sMax); d.entries.push(e); store(d); $('#saved').textContent = '✔ ' + tt('saved');
    ['rF0', 'rMin', 'rMax', 'rDb', 'sF0', 'sMin', 'sMax', 'sDb', 'note', 'tess'].forEach(function (i) { $('#' + i).value = ''; }); sel = []; inf = []; syms(); infos(); ['selfFem','idealFem','selfMasc','idealMasc'].forEach(function (i) { $('#' + i).dataset.t = '0'; $('#v_' + i).textContent = '—'; }); render();
  }
  function alerts(l) {
    var out = [], last = l[l.length - 1]; if (!last) return out;
    var last3 = l.slice(-3);
    SY.forEach(function (k) { if (last3.length >= 3 && last3.every(function (e) { return e.syms.indexOf(k) >= 0; })) out.push(tt('al_persist').replace('{s}', tt('sy_' + k))); });
    if (last.syms.indexOf('effort') >= 0 && !EARLY[last.moment]) out.push(tt('al_effort'));
    if (last.hoarse >= 5 || last.pain >= 3) out.push(tt('al_pain'));
    var pre = l.filter(function (e) { return e.moment === 'pre' && e.rF0; })[0];
    if (pre && last.rF0 && last.moment !== 'pre' && last.rF0 - pre.rF0 < 15 && (last.moment === 'm6' || last.moment === 'late')) out.push(tt('al_little'));
    if (pre && last.rDb != null && pre.rDb != null && pre.rDb - last.rDb >= 6 && !EARLY[last.moment]) out.push(tt('al_vol'));
    return out;
  }
  function render() {
    var l = mine(), p = load().profiles[key()];
    var a = alerts(l); $('#alertsCard').hidden = !a.length; $('#alerts').innerHTML = a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var mile = '';
    if (p && p.start) { var done = l.map(function (e) { return e.moment; }); mile = tt('mileNow').replace('{m}', Math.max(0, Math.round(months(p.start, new Date().toISOString().slice(0, 10)) * 10) / 10)) + ' · ' + ['decide', 'pre', 'w1', 'm1', 'm6', 'late'].map(function (m) { return (done.indexOf(m) >= 0 ? '✔ ' : '· ') + tt('mo_' + m); }).join('  '); }
    $('#mile').textContent = mile;
    var base = l.filter(function (e) { return e.moment === 'pre' && e.rF0; })[0] || l[0], rows = [[tt('cDate'), tt('cMoment'), 'F0 ' + tt('cRead'), 'Δ Hz', 'Δ st', 'F0 ' + tt('cSpont'), 'Δ st', tt('cRange') + ' ' + tt('cRead'), tt('lblHoarse'), tt('lblPain'), tt('cSyms')]];
    var bs = base && base.rF0, ss = base && base.sF0;
    l.forEach(function (e, i) { rows.push([e.date, tt('mo_' + e.moment), e.rF0 == null ? '—' : e.rF0, e !== base && bs && e.rF0 ? Math.round(e.rF0 - bs) : '—', e !== base && bs && e.rF0 ? st(bs, e.rF0) : '—', e.sF0 == null ? '—' : e.sF0, e !== base && ss && e.sF0 ? st(ss, e.sF0) : '—', e.rRange == null ? '—' : e.rRange + ' st', e.hoarse, e.pain, e.syms.map(function (k) { return tt('sy_' + k); }).join(', ') || '—']); });
    $('#cmp').innerHTML = l.length ? rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '' : '<tr><td>' + esc(tt('empty')) + '</td></tr>';
  }
  function fillProfile() { var p = load().profiles[key()]; if (p) { $('#start').value = p.start || ''; } var l = mine(); if (p && p.proc) $('#proc').value = p.proc; var o = ['decide', 'pre', 'w1', 'm1', 'm6', 'late']; $('#moment').value = o[Math.min(l.length, 5)]; moodUI(); render(); }
  function init() {
    $('#date').value = new Date().toISOString().slice(0, 10);
    try { $('#pl').innerHTML = CVPatient.known().map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); } catch (e) {}
    syms(); infos(); $('#moment').onchange = moodUI; ['selfFem','idealFem','selfMasc','idealMasc'].forEach(function (i) { $('#' + i).oninput = function () { this.dataset.t = '1'; $('#v_' + i).textContent = this.value; }; }); if (window.CVMic) CVMic.mount('#micHost');
    $('#capR').onclick = function () { cap('r'); }; $('#capS').onclick = function () { cap('s'); };
    $('#hoarse').oninput = function () { $('#v_hoarse').textContent = this.value; }; $('#pain').oninput = function () { $('#v_pain').textContent = this.value; };
    $('#qInst').onchange = qCheck; $('#qScore').oninput = qCheck; $('#btnSave').onclick = save; $('#btnPrint').onclick = function () { window.print(); };
    $('#patient').addEventListener('change', fillProfile); $('#patient').addEventListener('input', render);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    fillProfile(); window.addEventListener('cv-lang-changed', function () { syms(); infos(); render(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
