/* Voz cantada y binder — clave cv-binder-v1 (nube). No se pide dejar el binder; dolor o falta de aire importantes → aviso de derivar. */
(function () {
  'use strict';
  var KEY = 'cv-binder-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var SL = [['pain', 'lblPain'], ['breath', 'lblBreath'], ['vol', 'lblVol'], ['tire', 'lblTire']];
  function sliders() {
    $('#sl').innerHTML = SL.map(function (s) { return '<div class="sl"><label class="nm" for="s_' + s[0] + '">' + esc(tt(s[1])) + '</label><input type="range" id="s_' + s[0] + '" min="0" max="10" value="' + (s[0] === 'vol' ? 5 : 0) + '"><span class="val" id="v_' + s[0] + '">' + (s[0] === 'vol' ? 5 : 0) + '</span></div>'; }).join('');
    SL.forEach(function (s) { $('#s_' + s[0]).oninput = function () { $('#v_' + s[0]).textContent = this.value; $('#refer').hidden = !(+$('#s_pain').value >= 6 || +$('#s_breath').value >= 6); }; });
  }
  function key() { return $('#patient').value.trim().toLowerCase(); }
  function hist() {
    var k = key(), l = load().filter(function (e) { return e.k === k; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }), el = $('#hist');
    el.innerHTML = !k ? '<p class="note">' + esc(tt('needName')) + '</p>' : l.length ? l.map(function (e) { return '<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0"><b>' + esc(e.date) + '</b> · ' + esc(tt('c_' + e.cond)) + (e.hrs != null ? ' · ' + e.hrs + ' h' : '') + '<div class="note" style="margin:2px 0">' + esc(tt('lblPain')) + ' ' + e.pain + ' · ' + esc(tt('lblBreath')) + ' ' + e.breath + ' · ' + esc(tt('lblVol')) + ' ' + e.vol + ' · ' + esc(tt('lblTire')) + ' ' + e.tire + (e.end != null ? ' · ' + e.end + ' min' : '') + (e.rng ? ' · ' + esc(e.rng) : '') + '</div>' + (e.brk ? '<div>' + esc(e.brk) + '</div>' : '') + (e.post ? '<div class="note">' + esc(e.post) + '</div>' : '') + (e.note ? '<div>' + esc(e.note) + '</div>' : '') + (e.pain >= 6 || e.breath >= 6 ? '<div class="note">⚠ ' + esc(tt('referTag')) + '</div>' : '') + '</div>'; }).join('') : '<p class="note">' + esc(tt('hEmpty')) + '</p>';
  }
  function n(v) { return v === '' ? null : +v; }
  function save() {
    var p = $('#patient').value.trim(); if (!p) { $('#saved').textContent = '⚠ ' + tt('needName'); $('#patient').focus(); return; }
    var a = load(); a.push({ id: 'b' + Date.now().toString(36), k: key(), patient: p, date: $('#date').value || new Date().toISOString().slice(0, 10), hrs: n($('#hrs').value), cond: $('#cond').value, pain: +$('#s_pain').value, breath: +$('#s_breath').value, vol: +$('#s_vol').value, tire: +$('#s_tire').value, end: n($('#end').value), rng: $('#rng').value.trim(), brk: $('#brk').value.trim(), post: $('#post').value.trim(), note: $('#note').value.trim() });
    store(a); $('#saved').textContent = '✔ ' + tt('saved'); ['brk', 'post', 'note', 'end'].forEach(function (i) { $('#' + i).value = ''; }); hist();
  }
  function init() {
    $('#date').value = new Date().toISOString().slice(0, 10);
    try { $('#pl').innerHTML = CVPatient.known().map(function (x) { return '<option value="' + esc(x) + '">'; }).join(''); } catch (e) {}
    sliders(); $('#save').onclick = save; $('#patient').addEventListener('change', hist); $('#patient').addEventListener('input', hist);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    hist(); window.addEventListener('cv-lang-changed', function () { sliders(); hist(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
