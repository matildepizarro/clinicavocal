/* Organizador del portal: agrupa las herramientas por categoría y permite ordenarlas, filtrarlas y buscarlas.
   No cambia las tarjetas: las mueve dentro de un contenedor. La elección se recuerda en localStorage['cv-portal-view']. */
(function () {
  'use strict';
  var CATS = [
    ['eval', ['evaluacion', 'anamnesis', 'protocolo', 'esfuerzo', 'rango-tonal', 'resonancia', 'praat', 'nube']],
    ['afirm', ['meta', 'ruta', 'transf', 'frases', 'lectura', 'testo', 'glot', 'binder', 'entona']],
    ['train', ['vocalizador', 'respiracion', 'biofeedback', 'canto', 'piano', 'sesion-diaria', 'higiene']],
    ['seg', ['bitacora', 'dashboard', 'bien', 'comp']],
    ['res', ['biblioteca']]
  ];
  // flujo típico de una persona en proceso: conocerla → medir → meta → practicar → llevar a la vida → seguir
  var FLOW = ['anamnesis', 'meta', 'evaluacion', 'protocolo', 'resonancia', 'rango-tonal', 'praat', 'esfuerzo', 'ruta', 'higiene', 'respiracion', 'vocalizador', 'biofeedback', 'canto', 'piano', 'sesion-diaria', 'lectura', 'frases', 'entona', 'transf', 'binder', 'testo', 'glot', 'bitacora', 'nube', 'dashboard', 'bien', 'comp', 'biblioteca'];
  var NEWEST = ['comp', 'entona', 'bien', 'binder', 'glot', 'transf', 'testo', 'meta', 'canto', 'nube', 'ruta', 'frases']; // de más reciente a más antigua
  var BADGE = { comp: 1, entona: 1, bien: 1, binder: 1, glot: 1, transf: 1, testo: 1, meta: 1 };
  var cat = {}; CATS.forEach(function (c) { c[1].forEach(function (id) { cat[id] = c[0]; }); });
  function $(s, r) { return (r || document).querySelector(s); }
  function T(k, f) { try { var v = window.CV_I18N && CV_I18N.t(k); return v && v !== k ? v : f; } catch (e) { return f; } }
  function jget(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  var view = jget('cv-portal-view', { sort: 'cat', cat: 'all', q: '' });
  var use = jget('cv-portal-use', {});
  var cards = [], host;
  function idOf(a) { return a.id.replace('card-', ''); }
  function title(a) { var h = a.querySelector('h3'); return h ? h.textContent.trim() : a.id; }
  function desc(a) { var p = a.querySelector('p'); return p ? p.textContent : ''; }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function save() { try { localStorage.setItem('cv-portal-view', JSON.stringify(view)); } catch (e) {} }
  var CL = { eval: ['catEval', 'Evaluar y medir'], afirm: ['catAfirm', 'Acompañamiento afirmativo'], train: ['catTrain', 'Entrenar y practicar'], seg: ['catSeg', 'Seguimiento y gestión'], res: ['catRes', 'Recursos'] };
  function label(c) { return T(CL[c][0], CL[c][1]); }
  function build() {
    var old = [$('#entrenamiento'), $('#clinico')];
    cards = [].slice.call(document.querySelectorAll('main a.card[id^="card-"]'));
    if (!cards.length) return;
    var sec = document.createElement('section'); sec.id = 'organizer';
    sec.innerHTML = '<div class="org-bar" role="search"><input type="search" id="orgQ" aria-label="' + T('orgSearch', 'Buscar herramienta') + '" placeholder="' + T('orgSearch', 'Buscar herramienta') + '"><label class="org-l" for="orgSort">' + T('orgSortBy', 'Ordenar por') + '</label><select id="orgSort"></select></div><div class="org-chips" id="orgChips" role="group"></div><div id="orgHost"></div>';
    old[0].parentNode.insertBefore(sec, old[0]); host = $('#orgHost');
    old.forEach(function (s) { if (s) s.style.display = 'none'; });
    cards.forEach(function (a) {
      var id = idOf(a); if (BADGE[id] && !a.querySelector('.org-new')) { var b = document.createElement('span'); b.className = 'org-new'; b.setAttribute('data-i18n', 'orgNew'); b.textContent = T('orgNew', 'Nuevo'); a.style.position = a.style.position || 'relative'; a.appendChild(b); }
      a.addEventListener('click', function () { use[id] = (use[id] || 0) + 1; try { localStorage.setItem('cv-portal-use', JSON.stringify(use)); } catch (e) {} }, true);
    });
    $('#orgQ').value = view.q || '';
    $('#orgQ').addEventListener('input', function () { view.q = this.value; save(); render(); });
    $('#orgSort').addEventListener('change', function () { view.sort = this.value; save(); render(); });
    window.addEventListener('cv-lang-changed', function () { setTimeout(function () { opts(); chips(); render(); }, 60); });
    document.querySelectorAll('a[data-orgcat]').forEach(function (a) { a.addEventListener('click', function () { view.cat = a.dataset.orgcat; save(); chips(); render(); }); });
    opts(); chips(); render();
  }
  function opts() {
    var o = [['cat', 'orgSortCat', 'Categoría'], ['flow', 'orgSortFlow', 'Flujo de una sesión'], ['az', 'orgSortAz', 'A–Z'], ['used', 'orgSortUsed', 'Más usadas'], ['new', 'orgSortNew', 'Novedades']];
    var s = $('#orgSort'); s.innerHTML = o.map(function (x) { return '<option value="' + x[0] + '"' + (view.sort === x[0] ? ' selected' : '') + '>' + T(x[1], x[2]) + '</option>'; }).join('');
    $('.org-l').textContent = T('orgSortBy', 'Ordenar por'); $('#orgQ').placeholder = T('orgSearch', 'Buscar herramienta');
  }
  function chips() {
    var c = [['all', T('orgAll', 'Todas')]].concat(CATS.map(function (x) { return [x[0], label(x[0])]; }));
    $('#orgChips').innerHTML = c.map(function (x) { return '<button type="button" class="org-chip' + (view.cat === x[0] ? ' on' : '') + '" data-c="' + x[0] + '" aria-pressed="' + (view.cat === x[0]) + '">' + x[1] + '</button>'; }).join('');
    $('#orgChips').querySelectorAll('button').forEach(function (b) { b.onclick = function () { view.cat = b.dataset.c; save(); chips(); render(); }; });
  }
  function rank(list, order) { return list.slice().sort(function (a, b) { var i = order.indexOf(idOf(a)), j = order.indexOf(idOf(b)); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); }); }
  function render() {
    var q = norm(view.q || ''), list = cards.filter(function (a) { var id = idOf(a); if (view.cat !== 'all' && cat[id] !== view.cat) return false; return !q || norm(title(a) + ' ' + desc(a)).indexOf(q) >= 0; });
    cards.forEach(function (a) { a.hidden = list.indexOf(a) < 0; });
    host.innerHTML = '';
    function group(head, arr) {
      if (!arr.length) return; var s = document.createElement('div'); s.className = 'org-group';
      if (head) { var h = document.createElement('div'); h.className = 'section-head'; h.innerHTML = '<h2>' + head + '</h2><span class="count">' + arr.length + ' ' + T('orgTools', 'herramientas') + '</span>'; s.appendChild(h); }
      var g = document.createElement('div'); g.className = 'grid'; arr.forEach(function (a) { g.appendChild(a); }); s.appendChild(g); host.appendChild(s);
    }
    if (view.sort === 'cat') { CATS.forEach(function (c) { group(label(c[0]), rank(list.filter(function (a) { return cat[idOf(a)] === c[0]; }), FLOW)); }); }
    else {
      var arr = list.slice();
      if (view.sort === 'flow') arr = rank(arr, FLOW);
      else if (view.sort === 'az') arr.sort(function (a, b) { return title(a).localeCompare(title(b), document.documentElement.lang || 'es'); });
      else if (view.sort === 'used') arr.sort(function (a, b) { return (use[idOf(b)] || 0) - (use[idOf(a)] || 0) || FLOW.indexOf(idOf(a)) - FLOW.indexOf(idOf(b)); });
      else arr = rank(arr, NEWEST);
      group('', arr);
    }
    cards.filter(function (a) { return list.indexOf(a) < 0; }).forEach(function (a) { host.appendChild(a); }); // ocultas, pero siguen en el DOM (tour)
    if (!list.length) { var p = document.createElement('p'); p.className = 'org-empty'; p.textContent = T('orgEmpty', 'Ninguna herramienta coincide.'); host.insertBefore(p, host.firstChild); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
