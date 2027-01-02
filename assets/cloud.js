/* cloud.js — nube privada del Consultorio Vocal (Supabase, sin SDK) con cifrado en el navegador.

   · Todo lo que se sube va CIFRADO con AES-GCM (clave derivada con PBKDF2 de tu «clave de cifrado»).
     En la nube solo quedan: id aleatorio, tipo de registro, id del paciente (aleatorio) y fecha.
     Nombres, notas, métricas y audios viajan cifrados. Si pierdes la clave de cifrado, NO se pueden recuperar.
   · Acceso: correo y contraseña de Supabase Auth + políticas RLS (cada cuenta ve solo lo suyo).
   · Sincroniza las claves de localStorage de las herramientas (bitácora, protocolo, resonancia, ruta, frases).

   API: window.CVCloud
     cfg() / setCfg({url,key}) / configured()
     login(email,pass) / logout() / user() / loggedIn()
     unlock(pass, {create, remember}) / lock() / unlocked()
     enc(obj) / dec(str) / encBytes(ab) / decBytes(ab)
     pull(sinceIso) -> filas descifradas   ·   push(filas)   ·   uploadAudio(path, ab) / downloadAudio(path)
     syncKeys(keys) -> {pushed,pulled,conflicts}   ·   conflicts() / resolve(key, 'local'|'cloud')
   Configuración en localStorage: cv-cloud-cfg (url, anon key pública), sesión: cv-cloud-ses. */
(function () {
  'use strict';
  var K_CFG = 'cv-cloud-cfg', K_SES = 'cv-cloud-ses', K_KEY = 'cv-cloud-key', K_META = 'cv-cloud-meta', K_CONF = 'cv-cloud-conf';
  /* Datos de TODAS las herramientas que se sincronizan con la nube (cada clave es una "tabla" de una herramienta). */
  var DEFAULT_KEYS = ['sesiones_rosa_v1', 'session_templates_v1', 'cv-formantes-v1', 'cv-protocolo-v1', 'cv-ruta-v1', 'cv-frases-v1',
    'evaluacion_vocal_v1', 'medicion_esfuerzo_v2', 'anamnesis_vocal_v1', 'higiene_vocal_v1', 'rango_tonal_afirmativo_v1', 'bfv_history_v1', 'bfv_target_v1', 'cv-canto-v1', 'cv-voice-cal-v1', 'cv-meta-v1', 'cv-testo-v1', 'cv-transf-v1', 'cv-glot-v1', 'cv-binder-v1', 'cv-deriv-v1', 'cv-entona-v1', 'cv-comp-v1'];
  /* Proyecto de nube por defecto (la clave publicable es PÚBLICA por diseño; la protegen las políticas RLS y el cifrado).
     Con esto, en un equipo nuevo solo hace falta correo, contraseña y clave de cifrado. Se puede reemplazar desde Cuenta y nube. */
  var DEFAULT_CFG = { url: 'https://gkmgbnikrubnlsjfaxss.supabase.co', key: 'sb_publishable_qW8X-MjkVRZS2vDrteeJjQ_bzVgRmER' };
  var _key = null, _cfg = (function () { var c = jget(K_CFG, {}); return (c.url && c.key) ? c : DEFAULT_CFG; })(), _ses = jget(K_SES, null);

  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function b64(ab) { var b = new Uint8Array(ab), s = '', i; for (i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { var bin = atob(s), u = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function cfg() { return _cfg; }
  function setCfg(c) { _cfg = { url: String(c.url || '').trim().replace(/\/+$/, ''), key: String(c.key || '').trim() }; jset(K_CFG, _cfg); }
  function configured() { return !!(_cfg.url && _cfg.key); }
  function user() { return _ses && _ses.user ? _ses.user : null; }
  function loggedIn() { return !!(_ses && _ses.access_token); }
  function unlocked() { return !!_key; }
  function uid() { return user() ? user().id : ''; }
  function newId() { var a = crypto.getRandomValues(new Uint8Array(16)); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function hash(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }

  /* ---------- red ---------- */
  function saveSes(s) { _ses = s; if (s) jset(K_SES, s); else localStorage.removeItem(K_SES); }
  function authReq(path, body) {
    return fetch(_cfg.url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: _cfg.key }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error_description || j.msg || j.message || ('HTTP ' + r.status)); e.status = r.status; throw e; } return j; }); });
  }
  function keep(j) { j.expires_at = Date.now() + ((j.expires_in || 3600) - 60) * 1000; saveSes(j); return j; }
  function login(email, pass) {
    if (!configured()) return Promise.reject(new Error('Falta la configuración de Supabase.'));
    return authReq('/auth/v1/token?grant_type=password', { email: email, password: pass }).then(keep);
  }
  function logout() { saveSes(null); lock(); }
  function token() {
    if (!_ses) return Promise.reject(new Error('Sin sesión.'));
    if (Date.now() < (_ses.expires_at || 0)) return Promise.resolve(_ses.access_token);
    return authReq('/auth/v1/token?grant_type=refresh_token', { refresh_token: _ses.refresh_token }).then(function (j) { if (!j.user) j.user = _ses.user; keep(j); return j.access_token; })
      .catch(function (e) { if (e.status === 400 || e.status === 401) saveSes(null); throw e; });
  }
  function req(path, o) {
    o = o || {};
    return token().then(function (t) {
      var h = Object.assign({ apikey: _cfg.key, Authorization: 'Bearer ' + t }, o.headers || {});
      return fetch(_cfg.url + path, { method: o.method || 'GET', headers: h, body: o.body }).then(function (r) {
        if (!r.ok) return r.text().then(function (tx) { var e = new Error('HTTP ' + r.status + ' ' + tx.slice(0, 160)); e.status = r.status; throw e; });
        return r;
      });
    });
  }

  /* ---------- cifrado ---------- */
  function deriveKey(pass, saltB64) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    });
  }
  function encBytes(ab) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, _key, ab).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv, 0); o.set(new Uint8Array(ct), 12); return o.buffer; });
  }
  function decBytes(ab) {
    var u = new Uint8Array(ab);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, _key, u.subarray(12));
  }
  function enc(obj) { return encBytes(new TextEncoder().encode(JSON.stringify(obj))).then(function (ab) { return 'v1.' + b64(ab); }); }
  function dec(str) {
    if (typeof str !== 'string' || str.indexOf('v1.') !== 0) return Promise.reject(new Error('Formato no válido'));
    var u = unb64(str.slice(3));
    return decBytes(u.buffer).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }
  function useKey(k, remember) {
    _key = k;
    return crypto.subtle.exportKey('raw', k).then(function (raw) {
      var s = b64(raw); try { sessionStorage.setItem(K_KEY, s); if (remember) localStorage.setItem(K_KEY, s); else localStorage.removeItem(K_KEY); } catch (e) {}
    });
  }
  function restoreKey() {
    var s = null; try { s = sessionStorage.getItem(K_KEY) || localStorage.getItem(K_KEY); } catch (e) {}
    if (!s) return Promise.resolve(false);
    return crypto.subtle.importKey('raw', unb64(s), 'AES-GCM', true, ['encrypt', 'decrypt']).then(function (k) { _key = k; return true; }, function () { return false; });
  }
  function lock() { _key = null; try { sessionStorage.removeItem(K_KEY); localStorage.removeItem(K_KEY); } catch (e) {} }
  /* Verifica la clave contra el registro «crypto-v1»; si no existe y create=true, lo crea (primer dispositivo). */
  function unlock(pass, o) {
    o = o || {};
    if (!loggedIn()) return Promise.reject(new Error('Primero inicia sesión.'));
    return req('/rest/v1/records?id=eq.crypto-v1&select=id,doc').then(function (r) { return r.json(); }).then(function (rows) {
      if (rows.length) {
        var d = JSON.parse(rows[0].doc);
        return deriveKey(pass, d.salt).then(function (k) {
          var u = unb64(d.check);
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k, u.subarray(12)).then(function (pt) {
            if (new TextDecoder().decode(pt) !== 'cv-ok') throw new Error('x');
            return useKey(k, o.remember);
          }, function () { throw new Error('Clave de cifrado incorrecta.'); });
        });
      }
      if (!o.create) { var e = new Error('NOKEY'); e.code = 'NOKEY'; throw e; }
      var salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      return deriveKey(pass, salt).then(function (k) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode('cv-ok')).then(function (ct) {
          var c = new Uint8Array(12 + ct.byteLength); c.set(iv, 0); c.set(new Uint8Array(ct), 12);
          return push([{ id: 'crypto-v1', kind: 'crypto', pid: null, doc: JSON.stringify({ salt: salt, check: b64(c.buffer) }) }], true);
        }).then(function () { return useKey(k, o.remember); });
      });
    });
  }

  /* ---------- filas ---------- */
  /* rows: [{id,kind,pid,docObj?|doc, deleted}] ; si traen docObj se cifran; raw=true sube doc tal cual (texto) */
  function push(rows, raw) {
    return Promise.all(rows.map(function (r) {
      if (raw) return { id: r.id, kind: r.kind, pid: r.pid || null, doc: r.doc, deleted: !!r.deleted, owner: uid() };
      return enc(r.docObj || {}).then(function (d) { return { id: r.id, kind: r.kind, pid: r.pid || null, doc: d, deleted: !!r.deleted, owner: uid() }; });
    })).then(function (body) {
      return req('/rest/v1/records?on_conflict=id', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body) });
    });
  }
  function pull(since, kinds) {
    var out = [], from = since || '1970-01-01T00:00:00Z';
    function page() {
      var q = '/rest/v1/records?select=id,kind,pid,doc,updated_at,deleted&order=updated_at.asc&limit=500&updated_at=gt.' + encodeURIComponent(from) + '&id=neq.crypto-v1';
      if (kinds) q += '&kind=in.(' + kinds.join(',') + ')';
      return req(q).then(function (r) { return r.json(); }).then(function (rows) {
        return Promise.all(rows.map(function (r) {
          if (r.deleted) return { id: r.id, kind: r.kind, pid: r.pid, updated_at: r.updated_at, deleted: true, docObj: null };
          return dec(r.doc).then(function (o) { return { id: r.id, kind: r.kind, pid: r.pid, updated_at: r.updated_at, deleted: false, docObj: o }; }, function () { return { id: r.id, kind: r.kind, pid: r.pid, updated_at: r.updated_at, deleted: false, docObj: null, bad: true }; });
        })).then(function (rs) {
          out = out.concat(rs);
          if (rows.length >= 500) { from = rows[rows.length - 1].updated_at; return page(); }
          return out;
        });
      });
    }
    return page();
  }
  function uploadAudio(path, ab) {
    return req('/storage/v1/object/audio/' + path, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-upsert': 'true' }, body: ab });
  }
  function downloadAudio(path) { return req('/storage/v1/object/authenticated/audio/' + path).then(function (r) { return r.arrayBuffer(); }); }
  function deleteAudio(path) { return req('/storage/v1/object/audio/' + path, { method: 'DELETE' }); }

  /* ---------- sincronización de claves de localStorage ---------- */
  function conflicts() { return jget(K_CONF, []); }
  function setConf(l) { jset(K_CONF, l); }
  function syncKeys(keys) {
    keys = keys || DEFAULT_KEYS;
    var meta = jget(K_META, {}), res = { pushed: [], pulled: [], conflicts: [] };
    if (!loggedIn() || !unlocked()) return Promise.reject(new Error('Bloqueado'));
    return pull(null, ['ls']).then(function (rows) {
      var remote = {}; rows.forEach(function (r) { if (r.docObj && r.id.indexOf('ls:') === 0) remote[r.id.slice(3)] = r; });
      var chain = Promise.resolve(), toPush = [];
      keys.forEach(function (k) {
        chain = chain.then(function () {
          var L = null; try { L = localStorage.getItem(k); } catch (e) {}
          return (L == null ? Promise.resolve('') : hash(L)).then(function (hL) {
            var m = meta[k] || { h: '' }, R = remote[k], hR = R ? R.docObj.h : '';
            if (!R) { if (L != null) { toPush.push({ k: k, v: L, h: hL }); } return; }
            if (hL === hR) { meta[k] = { h: hL }; return; }
            var localChanged = hL !== m.h && L != null, remoteChanged = hR !== m.h;
            if (L == null || (!localChanged && remoteChanged)) { try { localStorage.setItem(k, R.docObj.v); } catch (e) {} meta[k] = { h: hR }; res.pulled.push(k); return; }
            if (localChanged && !remoteChanged) { toPush.push({ k: k, v: L, h: hL }); return; }
            // ambos cambiaron: conflicto, no se pisa nada
            res.conflicts.push(k);
            var cl = conflicts().filter(function (c) { return c.key !== k; }); cl.push({ key: k, local: L, cloud: R.docObj.v, cloudTs: R.docObj.ts, at: Date.now() }); setConf(cl);
          });
        });
      });
      return chain.then(function () {
        return Promise.all(toPush.map(function (p) { return { id: 'ls:' + p.k, kind: 'ls', pid: null, docObj: { v: p.v, h: p.h, ts: Date.now() } }; })).then(function (rs) {
          if (!rs.length) return;
          return push(rs).then(function () { toPush.forEach(function (p) { meta[p.k] = { h: p.h }; res.pushed.push(p.k); }); });
        });
      });
    }).then(function () { jset(K_META, meta); return res; });
  }
  function resolve(key, which) {
    var cl = conflicts(), c = cl.filter(function (x) { return x.key === key; })[0]; if (!c) return Promise.resolve();
    var meta = jget(K_META, {});
    if (which === 'cloud') { try { localStorage.setItem(key, c.cloud); } catch (e) {} return hash(c.cloud).then(function (h) { meta[key] = { h: h }; jset(K_META, meta); setConf(cl.filter(function (x) { return x.key !== key; })); }); }
    return hash(c.local).then(function (h) { return push([{ id: 'ls:' + key, kind: 'ls', pid: null, docObj: { v: c.local, h: h, ts: Date.now() } }]).then(function () { meta[key] = { h: h }; jset(K_META, meta); setConf(cl.filter(function (x) { return x.key !== key; })); }); });
  }

  window.CVCloud = {
    cfg: cfg, setCfg: setCfg, configured: configured, login: login, logout: logout, user: user, loggedIn: loggedIn,
    unlock: unlock, lock: lock, unlocked: unlocked, restoreKey: restoreKey, enc: enc, dec: dec, encBytes: encBytes, decBytes: decBytes,
    pull: pull, push: push, uploadAudio: uploadAudio, downloadAudio: downloadAudio, deleteAudio: deleteAudio,
    syncKeys: syncKeys, conflicts: conflicts, resolve: resolve, newId: newId, uid: uid, hash: hash, DEFAULT_KEYS: DEFAULT_KEYS,
    ready: restoreKey()
  };
})();
