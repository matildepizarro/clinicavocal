/* Bienestar y derivación — protocolo escrito + registro de derivaciones. No calcula riesgo. Clave cv-deriv-v1 (nube, cifrada). No alimenta el dashboard. */
(function () {
  'use strict';
  var KEY = 'cv-deriv-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.proto = d.proto || {}; d.refs = d.refs || []; return d; } catch (e) { return { proto: {}, refs: [] }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var PF = ['resp', 'toWho', 'when', 'urgent', 'minors', 'pdate'];
  function list() {
    var d = load(), el = $('#list'), today = new Date().toISOString().slice(0, 10);
    el.innerHTML = d.refs.length ? d.refs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (r) {
      var due = r.follow && r.status !== 'closed' && r.follow <= today;
      return '<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0"><b>' + esc(r.date) + '</b> · ' + esc(r.patient) + ' → ' + esc(r.to) + ' <span class="note">(' + esc(tt('cat_' + r.cat)) + ')</span>' + (r.cons ? '' : ' <b>⚠ ' + esc(tt('noCons')) + '</b>') + (r.follow ? '<div class="note" style="margin:2px 0">' + esc(tt('lblFollow')) + ' ' + esc(r.follow) + (due ? ' — <b>' + esc(tt('due')) + '</b>' : '') + '</div>' : '') + (r.note ? '<div>' + esc(r.note) + '</div>' : '') +
        '<div class="trow"><select data-st="' + r.id + '"><option value="open"' + (r.status !== 'closed' ? ' selected' : '') + '>' + esc(tt('st_open')) + '</option><option value="closed"' + (r.status === 'closed' ? ' selected' : '') + '>' + esc(tt('st_closed')) + '</option></select><button class="btn ghost sm" data-del="' + r.id + '">✕ ' + esc(tt('del')) + '</button></div></div>';
    }).join('') : '<p class="note">' + esc(tt('hEmpty')) + '</p>';
    el.querySelectorAll('[data-st]').forEach(function (s) { s.onchange = function () { var d = load(); d.refs.forEach(function (r) { if (r.id === s.dataset.st) r.status = s.value; }); store(d); list(); }; });
    el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm(tt('delAsk'))) return; var d = load(); d.refs = d.refs.filter(function (r) { return r.id !== b.dataset.del; }); store(d); list(); }; });
  }
  function init() {
    var d = load(); PF.forEach(function (k) { $('#' + k).value = d.proto[k] || ''; });
    if (!d.proto.urgent) $('#urgent').value = tt('urgentDefault');
    $('#rDate').value = new Date().toISOString().slice(0, 10);
    try { $('#pl').innerHTML = CVPatient.known().map(function (x) { return '<option value="' + esc(x) + '">'; }).join(''); } catch (e) {}
    $('#pSave').onclick = function () { var d = load(); PF.forEach(function (k) { d.proto[k] = $('#' + k).value; }); if (!d.proto.pdate) d.proto.pdate = new Date().toISOString().slice(0, 10); $('#pdate').value = d.proto.pdate; store(d); $('#pSaved').textContent = '✔ ' + tt('saved'); };
    $('#rSave').onclick = function () {
      var p = $('#patient').value.trim(), to = $('#rTo').value.trim(); if (!p || !to) { $('#rSaved').textContent = '⚠ ' + tt('needBoth'); return; }
      var d = load(); d.refs.push({ id: 'r' + Date.now().toString(36), k: p.toLowerCase(), patient: p, to: to, cat: $('#rCat').value, date: $('#rDate').value, follow: $('#rFollow').value, cons: $('#rCons').checked, note: $('#rNote').value.trim(), status: 'open' }); store(d);
      $('#rSaved').textContent = '✔ ' + tt('saved'); ['rTo', 'rNote', 'rFollow'].forEach(function (i) { $('#' + i).value = ''; }); $('#rCons').checked = false; list();
    };
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    list(); window.addEventListener('cv-lang-changed', list);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
