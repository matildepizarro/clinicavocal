/* Respaldo, restauración y borrado por persona. Trabaja sobre las claves del consultorio en localStorage de este equipo.
   La coincidencia es por nombre (mayúsculas y tildes no importan); antes de borrar siempre se muestra cuántos registros hay. */
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  function T(k, f) { try { var v = CV_I18N.t(k); return v && v !== k ? v : f; } catch (e) { return f; } }
  function keys() { return (window.CVCloud && CVCloud.DEFAULT_KEYS ? CVCloud.DEFAULT_KEYS : []).filter(function (k) { return k !== 'cv-voice-cal-v1' || true; }); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  var NAMEK = ['patient', 'paciente', 'nombre', 'name', 'participantid', 'singer', 'cantante', 'idvpaciente', 'patientname', 'pacientenombre'];
  function isRec(o, nm) { if (!o || typeof o !== 'object' || Array.isArray(o)) return false; return Object.keys(o).some(function (k) { return NAMEK.indexOf(k.toLowerCase()) >= 0 && typeof o[k] === 'string' && norm(o[k]) === nm; }); }
  // devuelve lista de {path, rec} y, si remove, los elimina del objeto
  function walk(node, nm, path, out, remove) {
    if (Array.isArray(node)) {
      for (var i = node.length - 1; i >= 0; i--) { if (isRec(node[i], nm)) { out.push({ path: path.concat([i]), rec: node[i], inArr: true }); if (remove) node.splice(i, 1); } else walk(node[i], nm, path.concat([i]), out, remove); }
    } else if (node && typeof node === 'object') {
      Object.keys(node).forEach(function (k) {
        if (norm(k) === nm && node[k] && typeof node[k] === 'object') { out.push({ path: path.concat([k]), rec: node[k], inArr: false }); if (remove) delete node[k]; }
        else walk(node[k], nm, path.concat([k]), out, remove);
      });
    }
  }
  function scan(name, remove) {
    var nm = norm(name), res = [];
    keys().forEach(function (k) {
      var raw = localStorage.getItem(k); if (!raw) return; var d; try { d = JSON.parse(raw); } catch (e) { return; }
      var out = []; walk(d, nm, [], out, remove); if (!out.length) return;
      out.forEach(function (o) { res.push({ key: k, path: o.path, rec: o.rec, inArr: o.inArr }); });
      if (remove) { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} }
    });
    return res;
  }
  function dl(name, obj) { var b = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function person() { return $('#bkName').value.trim(); }
  function msg(t) { $('#bkMsg').textContent = t; }
  function safe(n) { return n.replace(/[^A-Za-z0-9._ -]/g, '').trim().replace(/\s+/g, '-') || 'persona'; }
  function count() { var n = person(); if (!n) { $('#bkCount').textContent = ''; return; } var r = scan(n, false); $('#bkCount').textContent = T('bkCount', '{n} registros encontrados').replace('{n}', r.length); }
  function put(d, path, rec, inArr) {
    var o = d; for (var i = 0; i < path.length - 1; i++) { if (o[path[i]] == null) o[path[i]] = typeof path[i + 1] === 'number' ? [] : {}; o = o[path[i]]; }
    if (inArr) { var arr = o; if (!arr.some(function (x) { return JSON.stringify(x) === JSON.stringify(rec); })) arr.push(rec); } else o[path[path.length - 1]] = rec;
  }
  function parentArr(d, path) { var o = d; for (var i = 0; i < path.length - 1; i++) { if (o[path[i]] == null) return null; o = o[path[i]]; } return o; }
  function init() {
    var dl2 = $('#bkList'); try { dl2.innerHTML = CVPatient.known().map(function (n) { return '<option value="' + n.replace(/"/g, '&quot;') + '">'; }).join(''); } catch (e) {}
    $('#bkName').addEventListener('input', count); $('#bkName').addEventListener('change', count);
    $('#bkExp').onclick = function () { var n = person(); if (!n) return msg(T('bkNeed', 'Elige una persona.')); var r = scan(n, false); if (!r.length) return msg(T('bkNone', 'No hay registros de esa persona.')); dl('respaldo-' + safe(n) + '-' + new Date().toISOString().slice(0, 10) + '.json', { app: 'consultorio-vocal', kind: 'person', person: n, at: new Date().toISOString(), items: r }); msg(T('bkExported', 'Respaldo descargado.') + ' (' + r.length + ')'); };
    $('#bkDel').onclick = function () {
      var n = person(); if (!n) return msg(T('bkNeed', 'Elige una persona.')); var r = scan(n, false); if (!r.length) return msg(T('bkNone', 'No hay registros de esa persona.'));
      if (!confirm(T('bkConfirm', 'Se borrarán {n} registros de «{p}» de este equipo. Descarga un respaldo antes. ¿Continuar?').replace('{n}', r.length).replace('{p}', n))) return;
      if (!confirm(T('bkConfirm2', 'Última confirmación: no se puede deshacer.'))) return;
      scan(n, true); try { if (CVPatient.get() && norm(CVPatient.get()) === norm(n)) CVPatient.set(''); } catch (e) {} msg(T('bkDeleted', 'Borrado en este equipo. Si usas la nube, al sincronizar elige «mantener lo de este equipo» en los conflictos.')); count();
    };
    $('#bkAll').onclick = function () { var o = {}; keys().forEach(function (k) { var v = localStorage.getItem(k); if (v) o[k] = v; }); dl('respaldo-completo-' + new Date().toISOString().slice(0, 10) + '.json', { app: 'consultorio-vocal', kind: 'all', at: new Date().toISOString(), data: o }); msg(T('bkExported', 'Respaldo descargado.')); };
    $('#bkFile').onchange = function () {
      var f = this.files[0]; if (!f) return; var fr = new FileReader();
      fr.onload = function () {
        var j; try { j = JSON.parse(fr.result); } catch (e) { return msg(T('bkBad', 'Archivo no válido.')); }
        if (!j || j.app !== 'consultorio-vocal') return msg(T('bkBad', 'Archivo no válido.'));
        if (j.kind === 'all') { if (!confirm(T('bkRestoreAll', 'Esto reemplaza los datos de este equipo por los del respaldo. ¿Continuar?'))) return; Object.keys(j.data || {}).forEach(function (k) { try { localStorage.setItem(k, j.data[k]); } catch (e) {} }); msg(T('bkRestored', 'Restaurado. Recarga la página.')); return; }
        var n = 0; (j.items || []).forEach(function (it) { var raw = localStorage.getItem(it.key), d; try { d = raw ? JSON.parse(raw) : null; } catch (e) { d = null; } if (d == null) d = typeof it.path[0] === 'number' ? [] : {}; put(d, it.path, it.rec, it.inArr); try { localStorage.setItem(it.key, JSON.stringify(d)); n++; } catch (e) {} });
        msg(T('bkMerged', 'Se fusionaron {n} registros. Recarga la página.').replace('{n}', n));
      };
      fr.readAsText(f); this.value = '';
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
