/* Registro de competencias — personal de la profesional, sin datos de pacientes. Clave cv-comp-v1 (nube). */
(function () {
  'use strict';
  var KEY = 'cv-comp-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.areas = d.areas || {}; d.acts = d.acts || []; d.cases = d.cases || {}; return d; } catch (e) { return { areas: {}, acts: [], cases: {} }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var AREAS = ['respect', 'person', 'assess', 'voice', 'transfer', 'health', 'ethics', 'team'];
  var CASES = ['tf', 'tm', 'nb', 'other'];
  function areas() {
    var d = load(); $('#areas').innerHTML = AREAS.map(function (a) { var v = d.areas[a] == null ? 0 : d.areas[a]; return '<div class="cmp"><label for="ar_' + a + '">' + esc(tt('ar_' + a)) + '</label><input type="range" id="ar_' + a + '" min="0" max="4" value="' + v + '"><b id="v_' + a + '">' + v + '</b></div>'; }).join('');
    AREAS.forEach(function (a) { $('#ar_' + a).oninput = function () { $('#v_' + a).textContent = this.value; }; });
  }
  function cases() {
    var d = load(); $('#cases').innerHTML = CASES.map(function (c) { return '<div class="cmp"><span>' + esc(tt('cs_' + c)) + '</span><span><button class="btn ghost sm" data-m="' + c + '" aria-label="−">−</button> <b id="n_' + c + '" style="margin:0 10px">' + (d.cases[c] || 0) + '</b> <button class="btn ghost sm" data-p="' + c + '" aria-label="+">+</button></span></div>'; }).join('');
    $('#cases').querySelectorAll('button').forEach(function (b) { b.onclick = function () { var d = load(), c = b.dataset.p || b.dataset.m; d.cases[c] = Math.max(0, (d.cases[c] || 0) + (b.dataset.p ? 1 : -1)); store(d); cases(); sum(); }; });
  }
  function sum() {
    var d = load(), h = {}; d.acts.forEach(function (a) { h[a.type] = (h[a.type] || 0) + (+a.hrs || 0); });
    var tot = d.acts.reduce(function (s, a) { return s + (+a.hrs || 0); }, 0), nc = CASES.reduce(function (s, c) { return s + (d.cases[c] || 0); }, 0);
    $('#sum').innerHTML = '<p><b>' + tot + ' h</b> ' + esc(tt('sumHrs')) + ' · ' + ['course', 'read', 'sup', 'peer', 'conf'].filter(function (k) { return h[k]; }).map(function (k) { return esc(tt('ty_' + k)) + ': ' + h[k] + ' h'; }).join(' · ') + '</p><p><b>' + nc + '</b> ' + esc(tt('sumCases')) + '</p>' +
      '<p class="note">' + AREAS.map(function (a) { return esc(tt('ar_' + a)) + ': ' + (d.areas[a] == null ? '—' : d.areas[a] + '/4'); }).join(' · ') + '</p>';
    var rows = d.acts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    $('#log').innerHTML = rows.length ? '<tr><th>' + esc(tt('lblDate')) + '</th><th>' + esc(tt('lblType')) + '</th><th>' + esc(tt('lblTopic')) + '</th><th>h</th><th class="noprint"></th></tr>' + rows.map(function (a) { return '<tr><td>' + esc(a.date) + '</td><td>' + esc(tt('ty_' + a.type)) + '</td><td>' + esc(a.topic) + (a.learn ? '<div class="note" style="margin:2px 0">' + esc(a.learn) + '</div>' : '') + '</td><td>' + (a.hrs || '') + '</td><td class="noprint"><button class="btn ghost sm" data-d="' + a.id + '" aria-label="' + esc(tt('del')) + '">✕</button></td></tr>'; }).join('') : '<tr><td>' + esc(tt('empty')) + '</td></tr>';
    $('#log').querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { if (!confirm(tt('delAsk'))) return; var d = load(); d.acts = d.acts.filter(function (x) { return x.id !== b.dataset.d; }); store(d); sum(); }; });
  }
  function csv() {
    var d = load(), rows = [['fecha', 'tipo', 'tema', 'horas', 'quien', 'aprendizaje']].concat(d.acts.map(function (a) { return [a.date, a.type, a.topic, a.hrs, a.who, a.learn]; }));
    var t = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = 'competencias.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  function init() {
    $('#aDate').value = new Date().toISOString().slice(0, 10); areas(); cases(); sum();
    $('#areasSave').onclick = function () { var d = load(); AREAS.forEach(function (a) { d.areas[a] = +$('#ar_' + a).value; }); store(d); $('#aSaved').textContent = '✔ ' + tt('saved'); sum(); };
    $('#aAdd').onclick = function () { var tp = $('#aTopic').value.trim(); if (!tp) { $('#aMsg').textContent = '⚠ ' + tt('needTopic'); return; } var d = load(); d.acts.push({ id: 'c' + Date.now().toString(36), date: $('#aDate').value, type: $('#aType').value, hrs: $('#aHrs').value === '' ? null : +$('#aHrs').value, topic: tp, who: $('#aWho').value.trim(), learn: $('#aLearn').value.trim() }); store(d); ['aTopic', 'aWho', 'aLearn', 'aHrs'].forEach(function (i) { $('#' + i).value = ''; }); $('#aMsg').textContent = '✔ ' + tt('saved'); sum(); };
    $('#print').onclick = function () { window.print(); }; $('#csv').onclick = csv;
    window.addEventListener('cv-lang-changed', function () { areas(); cases(); sum(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
