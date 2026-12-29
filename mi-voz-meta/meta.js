/* Mi voz, mi meta — meta propia, voz actual vs ideal (dos escalas), situaciones, avance, plazos. Guarda en cv-meta-v1 (se sincroniza con la nube). */
(function () {
  'use strict';
  var KEY = 'cv-meta-v1';
  function $(s) { return document.querySelector(s); }
  function tt(k) { return window.CV_I18N ? window.CV_I18N.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { $('#saved').textContent = '⚠ ' + tt('errStore'); } }
  var GT = ['comfort', 'safety', 'control', 'andro', 'fem', 'masc', 'other'];
  var SCALES = [['selfFem', 'sNowFem', 'endsF'], ['selfMasc', 'sNowMasc', 'endsM'], ['idealFem', 'sIdealFem', 'endsF'], ['idealMasc', 'sIdealMasc', 'endsM']];
  var PRE = ['phone', 'work', 'family', 'noise', 'video', 'sing', 'unknown'];
  var QR = { TWVQ: [30, 120], 'VHI-10': [0, 40], 'SES-VMTW': [0, 190] };
  var st = { types: [], sits: [], miles: [], scal: {} };

  function chips() {
    $('#gTypes').innerHTML = GT.map(function (g) { return '<label class="opt' + (st.types.indexOf(g) >= 0 ? ' on' : '') + '"><input type="checkbox" data-g="' + g + '"' + (st.types.indexOf(g) >= 0 ? ' checked' : '') + '> ' + esc(tt('g_' + g)) + '</label>'; }).join('');
    $('#gTypes').querySelectorAll('input').forEach(function (c) { c.onchange = function () { var g = c.dataset.g, i = st.types.indexOf(g); if (c.checked && i < 0) st.types.push(g); if (!c.checked && i >= 0) st.types.splice(i, 1); chips(); }; });
    $('#sitPre').innerHTML = PRE.map(function (k) { return '<button type="button" class="opt" data-p="' + k + '">+ ' + esc(tt('sp_' + k)) + '</button>'; }).join('');
    $('#sitPre').querySelectorAll('button').forEach(function (b) { b.onclick = function () { addSit(tt('sp_' + b.dataset.p)); }; });
  }
  function scales() {
    $('#scales').innerHTML = SCALES.map(function (s) {
      var v = st.scal[s[0]];
      return '<div class="sl"><label class="nm" for="' + s[0] + '">' + esc(tt(s[1])) + '</label><input type="range" id="' + s[0] + '" min="0" max="100" value="' + (v == null ? 50 : v) + '" data-touched="' + (v == null ? 0 : 1) + '"><span class="val" id="v_' + s[0] + '">' + (v == null ? '—' : v) + '</span><span class="ends">' + esc(tt(s[2])) + '</span></div>';
    }).join('');
    $('#scales').querySelectorAll('input').forEach(function (r) { r.oninput = function () { st.scal[r.id] = +r.value; $('#v_' + r.id).textContent = r.value; gap(); }; });
    gap();
  }
  function gap() {
    var s = st.scal, o = [];
    if (s.selfFem != null && s.idealFem != null) o.push(tt('gapFem') + ': <b>' + (s.idealFem - s.selfFem > 0 ? '+' : '') + (s.idealFem - s.selfFem) + '</b>');
    if (s.selfMasc != null && s.idealMasc != null) o.push(tt('gapMasc') + ': <b>' + (s.idealMasc - s.selfMasc > 0 ? '+' : '') + (s.idealMasc - s.selfMasc) + '</b>');
    $('#gapb').innerHTML = o.join(' · ');
  }
  function addSit(n) { n = (n || '').trim(); if (!n) return; if (st.sits.some(function (x) { return x.n.toLowerCase() === n.toLowerCase(); })) return; st.sits.push({ n: n, a: 5 }); sits(); }
  function sits() {
    $('#sits').innerHTML = st.sits.length ? st.sits.map(function (x, i) { return '<div class="sit"><span class="n">' + esc(x.n) + '</span><input type="range" min="0" max="10" value="' + x.a + '" data-i="' + i + '" aria-label="' + esc(x.n) + '"><b class="val" style="min-width:22px">' + x.a + '</b><button class="btn ghost sm" data-d="' + i + '" aria-label="' + esc(tt('del')) + '">✕</button></div>'; }).join('') : '<p class="note">' + esc(tt('sitEmpty')) + '</p>';
    $('#sits').querySelectorAll('input').forEach(function (r) { r.oninput = function () { st.sits[+r.dataset.i].a = +r.value; r.nextElementSibling.textContent = r.value; }; });
    $('#sits').querySelectorAll('button').forEach(function (b) { b.onclick = function () { st.sits.splice(+b.dataset.d, 1); sits(); }; });
  }
  function miles() {
    $('#miles').innerHTML = st.miles.map(function (m, i) { return '<div class="sit"><span class="n">' + esc(m.t) + '</span><label class="opt' + (m.ok ? ' on' : '') + '"><input type="checkbox" data-m="' + i + '"' + (m.ok ? ' checked' : '') + '> ' + esc(tt('mDone')) + '</label><button class="btn ghost sm" data-d="' + i + '" aria-label="' + esc(tt('del')) + '">✕</button></div>'; }).join('');
    $('#miles').querySelectorAll('input').forEach(function (c) { c.onchange = function () { st.miles[+c.dataset.m].ok = c.checked; miles(); }; });
    $('#miles').querySelectorAll('button').forEach(function (b) { b.onclick = function () { st.miles.splice(+b.dataset.d, 1); miles(); }; });
  }
  function qCheck() {
    var i = $('#qInst').value, v = $('#qScore').value, w = $('#qWarn'); w.hidden = true; if (!i) return true;
    if (i === 'TVQ-M') { w.hidden = false; w.textContent = tt('qWarnTvq'); }
    if (v !== '' && QR[i] && (+v < QR[i][0] || +v > QR[i][1])) { w.hidden = false; w.textContent = tt('qRange') + ' ' + QR[i][0] + '–' + QR[i][1]; return false; }
    return true;
  }
  function pname() { return $('#patient').value.trim(); }
  function mine() { var p = pname().toLowerCase(); return load().filter(function (e) { return (e.patient || '').toLowerCase() === p; }).sort(function (a, b) { return a.ts < b.ts ? -1 : 1; }); }
  function prefill() { // retoma la última meta de la persona para no reescribirla
    var l = mine(), last = l[l.length - 1]; var box = $('#goalAsk'); box.hidden = true; if (!last) return;
    if (!$('#goal').value) { $('#goal').value = last.goal || ''; $('#done').value = last.done || ''; st.types = (last.types || []).slice(); chips(); st.miles = (last.miles || []).map(function (m) { return { t: m.t, ok: !!m.ok }; }); miles(); $('#months').value = last.months == null ? '' : last.months; $('#expect').value = last.expect || ''; $('#gStat').value = 'same'; }
    var sinceChange = 0; for (var i = l.length - 1; i >= 0 && l[i].gStat !== 'new' && l[i].gStat !== 'chg' && l[i].gStat !== 'adj'; i--) sinceChange++;
    if (sinceChange >= 3) { box.hidden = false; box.textContent = tt('goalAsk').replace('{n}', sinceChange); }
  }
  function save() {
    var p = pname(); if (!p) { $('#patient').focus(); $('#saved').textContent = '⚠ ' + tt('needName'); return; }
    if (!qCheck()) return;
    var s = st.scal, e = {
      id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: ($('#date').value || new Date().toISOString().slice(0, 10)) + 'T12:00:00.000Z', patient: p, ses: $('#sesN').value === '' ? null : +$('#sesN').value,
      types: st.types.slice(), goal: $('#goal').value.trim(), done: $('#done').value.trim(), gStat: $('#gStat').value,
      selfFem: s.selfFem == null ? null : s.selfFem, selfMasc: s.selfMasc == null ? null : s.selfMasc, idealFem: s.idealFem == null ? null : s.idealFem, idealMasc: s.idealMasc == null ? null : s.idealMasc,
      scaleDir: 'fem 0=nada…100=muy · masc 0=nada…100=muy',
      sits: st.sits.map(function (x) { return { n: x.n, a: x.a }; }), prog: +$('#prog').value, progSet: $('#prog').dataset.set === '1', works: $('#works').value.trim(), next: $('#next').value.trim(), effort: +$('#effort').value,
      qInst: $('#qInst').value, qScore: $('#qScore').value === '' ? null : +$('#qScore').value, expect: $('#expect').value.trim(), months: $('#months').value === '' ? null : +$('#months').value,
      miles: st.miles.map(function (m) { return { t: m.t, ok: m.ok }; }), note: $('#note').value.trim()
    };
    var a = load(); a.push(e); store(a); $('#saved').textContent = '✔ ' + tt('saved'); hist();
    ['works', 'next', 'note'].forEach(function (k) { $('#' + k).value = ''; });
  }
  function hist() {
    var l = mine().reverse(), el = $('#hist'); if (!pname()) { el.innerHTML = '<p class="note">' + esc(tt('hNeed')) + '</p>'; return; }
    if (!l.length) { el.innerHTML = '<p class="note">' + esc(tt('hEmpty')) + '</p>'; return; }
    var prevGoal = null;
    el.innerHTML = l.map(function (e, i) {
      var older = l[i + 1], chg = older && older.goal && e.goal && older.goal !== e.goal;
      var gp = [e.selfFem != null && e.idealFem != null ? tt('endsFshort') + ' ' + e.selfFem + '→' + e.idealFem : '', e.selfMasc != null && e.idealMasc != null ? tt('endsMshort') + ' ' + e.selfMasc + '→' + e.idealMasc : ''].filter(Boolean).join(' · ');
      return '<div class="e"><h4>' + esc(e.ts.slice(0, 10)) + (e.ses != null ? ' · ' + esc(tt('lblSes')) + ' ' + e.ses : '') + ' — ' + esc(tt('hProg')) + ' <b>' + e.prog + '/10</b> ' + (chg ? '<span class="chg">' + esc(tt('hChanged')) + '</span>' : '') + '</h4>' +
        (e.types && e.types.length ? '<div class="note" style="margin:0">' + e.types.map(function (g) { return esc(tt('g_' + g)); }).join(' · ') + '</div>' : '') +
        (e.goal ? '<div>' + esc(e.goal) + '</div>' : '') + (e.done ? '<div class="note">' + esc(tt('lblDone')) + ' ' + esc(e.done) + '</div>' : '') + (gp ? '<div class="note">' + esc(gp) + '</div>' : '') +
        (e.works ? '<div>✔ ' + esc(e.works) + '</div>' : '') + (e.next ? '<div>➜ ' + esc(e.next) + '</div>' : '') +
        (e.sits && e.sits.length ? '<div class="note">' + e.sits.map(function (x) { return esc(x.n) + ' (' + x.a + ')'; }).join(' · ') + '</div>' : '') +
        (e.qInst && e.qScore != null ? '<div class="note">' + esc(e.qInst) + ': ' + e.qScore + '</div>' : '') +
        '<button class="btn ghost sm noprint" data-del="' + e.id + '">✕ ' + esc(tt('del')) + '</button></div>';
    }).join('');
    el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm(tt('delAsk'))) return; store(load().filter(function (x) { return x.id !== b.dataset.del; })); hist(); }; });
  }
  function init() {
    $('#date').value = new Date().toISOString().slice(0, 10);
    var dl = $('#pl'); try { dl.innerHTML = (window.CVPatient ? CVPatient.known() : []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join(''); } catch (e) {}
    chips(); scales(); sits(); miles();
    $('#prog').oninput = function () { $('#prog').dataset.set = '1'; $('#v_prog').textContent = this.value; };
    $('#effort').oninput = function () { $('#v_effort').textContent = this.value; };
    $('#sitAdd').onclick = function () { addSit($('#sitNew').value); $('#sitNew').value = ''; };
    $('#mileAdd').onclick = function () { var t = $('#mileNew').value.trim(); if (t) { st.miles.push({ t: t, ok: false }); $('#mileNew').value = ''; miles(); } };
    $('#qInst').onchange = qCheck; $('#qScore').oninput = qCheck;
    $('#btnSave').onclick = save; $('#btnPrint').onclick = function () { window.print(); };
    $('#patient').addEventListener('change', function () { $('#goal').value = ''; prefill(); hist(); });
    $('#patient').addEventListener('input', hist);
    if (window.CVPatient && CVPatient.get() && !$('#patient').value) $('#patient').value = CVPatient.get();
    prefill(); hist();
    window.addEventListener('cv-lang-changed', function () { chips(); scales(); sits(); miles(); hist(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
