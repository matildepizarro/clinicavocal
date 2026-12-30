/* Transferencia a la vida real — escalera propia, registros sin puntaje de éxito, guiones de teléfono. Clave cv-transf-v1 (nube). */
(function () {
  'use strict';
  var KEY = 'cv-transf-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); d.profiles = d.profiles || {}; d.logs = d.logs || []; return d; } catch (e) { return { profiles: {}, logs: [] }; } }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var PRE = ['phrase', 'known', 'phone', 'noise', 'family', 'emotion', 'laugh', 'cough', 'voicemsg'];
  var SC = ['greet', 'reason', 'bye', 'vm'];
  var ST = ['todo', 'doing', 'done'];
  function key() { return $('#patient').value.trim().toLowerCase(); }
  function prof(create) { var d = load(), k = key(); if (!k) return null; if (!d.profiles[k] && create) d.profiles[k] = { name: $('#patient').value.trim(), steps: [], scripts: {} }; return d.profiles[k] ? { d: d, p: d.profiles[k], k: k } : null; }
  function steps() {
    var r = prof(), p = r && r.p; var el = $('#steps');
    el.innerHTML = p && p.steps.length ? p.steps.map(function (s, i) {
      return '<div class="stp"><span class="n"><b>' + (i + 1) + '.</b> ' + esc(s.t) + (s.w ? ' <span class="note">· ' + esc(s.w) + '</span>' : '') + (s.m ? ' <span class="note">· ' + s.m + ' min</span>' : '') + '</span>' +
        '<select data-st="' + i + '" aria-label="' + esc(tt('lblStatus')) + '">' + ST.map(function (x) { return '<option value="' + x + '"' + (s.s === x ? ' selected' : '') + '>' + esc(tt('s_' + x)) + '</option>'; }).join('') + '</select>' +
        '<button class="btn ghost sm" data-up="' + i + '" aria-label="' + esc(tt('up')) + '">↑</button><button class="btn ghost sm" data-dn="' + i + '" aria-label="' + esc(tt('dn')) + '">↓</button><button class="btn ghost sm" data-rm="' + i + '" aria-label="' + esc(tt('del')) + '">✕</button></div>';
    }).join('') : '<p class="note">' + esc(r ? tt('stEmpty') : tt('needName')) + '</p>';
    el.querySelectorAll('select').forEach(function (s) { s.onchange = function () { var r = prof(); r.p.steps[+s.dataset.st].s = s.value; store(r.d); hist(); }; });
    function mv(i, j) { var r = prof(), a = r.p.steps; if (j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t; store(r.d); steps(); }
    el.querySelectorAll('[data-up]').forEach(function (b) { b.onclick = function () { mv(+b.dataset.up, +b.dataset.up - 1); }; });
    el.querySelectorAll('[data-dn]').forEach(function (b) { b.onclick = function () { mv(+b.dataset.dn, +b.dataset.dn + 1); }; });
    el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { if (!confirm(tt('delAsk'))) return; var r = prof(); r.p.steps.splice(+b.dataset.rm, 1); store(r.d); steps(); }; });
    var sel = $('#lgStep'); sel.innerHTML = p ? p.steps.map(function (s, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(s.t) + '</option>'; }).join('') : '';
  }
  function addStep(t, w, m) {
    t = (t || '').trim(); if (!t) return; if (!key()) { $('#patient').focus(); return; }
    var r = prof(true); r.p.steps.push({ id: 's' + Date.now().toString(36), t: t, w: (w || '').trim(), m: m ? +m : null, s: 'todo' }); store(r.d); steps();
  }
  function scripts() {
    var r = prof(), sc = (r && r.p.scripts) || {};
    $('#scripts').innerHTML = SC.map(function (k) { return '<div class="f scr"><label class="l" for="sc_' + k + '">' + esc(tt('sc_' + k)) + '</label><textarea id="sc_' + k + '">' + esc(sc[k] || '') + '</textarea></div>'; }).join('') + '<div class="trow"><button class="btn ghost sm" id="scSay">🔈 ' + esc(tt('scSay')) + '</button><a class="btn ghost sm" href="../banco-frases/index.html">📚 ' + esc(tt('scBank')) + '</a></div>';
    SC.forEach(function (k) { $('#sc_' + k).onchange = function () { var r = prof(true); if (!r) return; r.p.scripts[k] = this.value; store(r.d); }; });
    $('#scSay').onclick = function () { try { speechSynthesis.cancel(); var t = SC.map(function (k) { return $('#sc_' + k).value; }).join('. '); var u = new SpeechSynthesisUtterance(t); u.lang = tt('speechLang'); speechSynthesis.speak(u); } catch (e) {} };
  }
  function save() {
    var r = prof(); if (!r || !r.p.steps.length) { $('#saved').textContent = '⚠ ' + tt('needStep'); return; }
    var s = r.p.steps[+$('#lgStep').value]; if (!s) return;
    r.d.logs.push({ id: 'l' + Date.now().toString(36), k: r.k, patient: r.p.name, step: s.t, stepId: s.id, date: $('#lgDate').value || new Date().toISOString().slice(0, 10), eff: +$('#lgEff').value, anx: +$('#lgAnx').value, felt: $('#lgFelt').value, treat: $('#lgTreat').value.trim(), mis: $('#lgMis').checked, obs: $('#lgObs').value.trim(), note: $('#lgNote').value.trim() });
    store(r.d); $('#saved').textContent = '✔ ' + tt('saved'); ['lgTreat', 'lgObs', 'lgNote'].forEach(function (i) { $('#' + i).value = ''; }); $('#lgMis').checked = false; hist();
  }
  function hist() {
    var r = prof(), el = $('#hist'); if (!r) { el.innerHTML = '<p class="note">' + esc(tt('needName')) + '</p>'; return; }
    var l = r.d.logs.filter(function (x) { return x.k === r.k; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var cnt = {}; ST.forEach(function (x) { cnt[x] = r.p.steps.filter(function (s) { return s.s === x; }).length; });
    var h = '<p>' + ST.map(function (x) { return esc(tt('s_' + x)) + ': <b>' + cnt[x] + '</b>'; }).join(' · ') + '</p>';
    h += l.length ? l.map(function (x) { return '<div class="e" style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0"><b>' + esc(x.date) + '</b> · ' + esc(x.step) + '<div class="note" style="margin:2px 0">' + esc(tt('lblEff')) + ' ' + x.eff + ' · ' + esc(tt('lblAnx')) + ' ' + x.anx + (x.felt ? ' · ' + esc(tt('f_' + x.felt)) : '') + (x.mis ? ' · ' + esc(tt('misTag')) : '') + '</div>' + (x.treat ? '<div>' + esc(x.treat) + '</div>' : '') + (x.obs ? '<div class="note">👁 ' + esc(x.obs) + '</div>' : '') + (x.note ? '<div>' + esc(x.note) + '</div>' : '') + '</div>'; }).join('') : '<p class="note">' + esc(tt('hEmpty')) + '</p>';
    el.innerHTML = h;
  }
  function all() { steps(); scripts(); hist(); }
  function init() {
    $('#lgDate').value = new Date().toISOString().slice(0, 10);
    try { $('#pl').innerHTML = CVPatient.known().map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); } catch (e) {}
    $('#pre').innerHTML = PRE.map(function (k) { return '<button type="button" class="opt" data-p="' + k + '">+ ' + esc(tt('p_' + k)) + '</button>'; }).join('');
    $('#pre').querySelectorAll('button').forEach(function (b) { b.onclick = function () { addStep(tt('p_' + b.dataset.p)); }; });
    $('#stAdd').onclick = function () { addStep($('#stT').value, $('#stW').value, $('#stD').value); ['stT', 'stW', 'stD'].forEach(function (i) { $('#' + i).value = ''; }); };
    $('#lgEff').oninput = function () { $('#v_lgEff').textContent = this.value; }; $('#lgAnx').oninput = function () { $('#v_lgAnx').textContent = this.value; };
    $('#lgSave').onclick = save; $('#patient').addEventListener('change', all); $('#patient').addEventListener('input', all);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    all(); window.addEventListener('cv-lang-changed', function () { $('#pre').querySelectorAll('button').forEach(function (b) { b.textContent = '+ ' + tt('p_' + b.dataset.p); }); all(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
