/* ============================================================
   Consultorio Vocal — fuente de audio compartida
   ============================================================
   Permite que las herramientas que analizan voz (Biofeedback,
   Rango tonal, Análisis acústico, Ejercicios vocales, Lectura
   afirmativa, Sesión diaria, Bitácora) tomen el audio DIRECTAMENTE
   de una videollamada (Google Meet, Zoom o Teams en el navegador,
   o el audio del sistema) en lugar del micrófono.

   Cómo funciona: este script envuelve navigator.mediaDevices.
   getUserMedia. Si la fuente elegida es "audio de pestaña/sistema",
   las peticiones de solo audio reciben una pista del audio capturado
   con getDisplayMedia; si no, se usa el micrófono como siempre. Así
   todas las herramientas lo respetan sin tocar su código.

   · La captura se hace UNA vez (clic en "Conectar") y se reutiliza:
     cada herramienta recibe un clon de la pista, así que detener o
     reiniciar un ejercicio no vuelve a pedir la pestaña.
   · Se desactivan eco, supresión de ruido y control de ganancia
     (el análisis acústico necesita la señal sin procesar).
   · Todo el audio se procesa en el navegador; nada se envía a un servidor.
   · La elección se guarda en localStorage['cv-audio-source'] y es
     compartida entre todas las herramientas.
   Cargar de forma síncrona en <head>, antes del código de la herramienta.
   ============================================================ */
(function(){
  'use strict';
  var KEY = 'cv-audio-source';
  var md = navigator.mediaDevices;
  if (!md || !md.getUserMedia) return;
  var origGUM = md.getUserMedia.bind(md);
  var master = null;      // MediaStream (solo audio) de la captura activa
  var trackLabel = '';
  var ui = {};            // referencias del panel

  function tr(k, f){
    if (window.CV_I18N && window.CV_I18N.t){ var v = window.CV_I18N.t(k); if (v && v !== k) return v; }
    return f;
  }
  function mode(){ try { return localStorage.getItem(KEY) === 'display' ? 'display' : 'mic'; } catch(e){ return 'mic'; } }
  function setMode(m){ try { localStorage.setItem(KEY, m); } catch(e){} emit(); }
  function supported(){ return !!md.getDisplayMedia; }
  function live(){ var t = master && master.getAudioTracks()[0]; return !!(t && t.readyState === 'live'); }
  function emit(){
    refresh();
    try { window.dispatchEvent(new CustomEvent('cv-audio-source-changed', { detail: { mode: mode(), connected: live() } })); } catch(e){}
  }
  function fail(name, msg){ var e = new DOMException(msg, name); return e; }

  /* ---- captura de pestaña / sistema ---- */
  function connect(){
    if (live()) return Promise.resolve(master);
    if (!supported()) return Promise.reject(fail('NotSupportedError', 'getDisplayMedia no disponible'));
    return md.getDisplayMedia({
      video: { frameRate: { ideal: 1, max: 5 } },          // Chrome exige pedir video; se descarta enseguida
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      systemAudio: 'include', selfBrowserSurface: 'exclude', surfaceSwitching: 'include'
    }).then(function(s){
      var a = s.getAudioTracks();
      if (!a.length){ s.getTracks().forEach(function(t){ t.stop(); }); throw fail('NotFoundError', 'sin audio compartido'); }
      s.getVideoTracks().forEach(function(v){ v.stop(); });
      var t = a[0];
      if (t.readyState !== 'live'){ throw fail('NotFoundError', 'la captura de audio terminó'); }
      trackLabel = t.label || '';
      t.addEventListener('ended', function(){
        if (master && master.getAudioTracks()[0] === t){ master = null; notify(tr('srcEnded', 'Se dejó de compartir el audio de la llamada.')); emit(); }
      });
      master = new MediaStream([t]);
      emit();
      return master;
    });
  }
  function disconnect(){
    if (master) master.getTracks().forEach(function(t){ t.stop(); });
    master = null; emit();
  }
  function explain(e){
    var n = e && e.name;
    if (n === 'NotFoundError') return tr('srcNoAudio', 'No se compartió audio. Al elegir la pestaña, marca «Compartir audio de la pestaña» (o «Compartir audio del sistema» si eliges la pantalla).');
    if (n === 'NotSupportedError') return tr('srcUnsupported', 'Este navegador no puede capturar audio de pestañas o del sistema. Usa Chrome o Edge en un computador.');
    if (n === 'NotAllowedError' || n === 'AbortError') return tr('srcCancelled', 'No se eligió ninguna pestaña o pantalla. Pulsa «Conectar audio de la llamada» e inténtalo de nuevo.');
    return tr('srcError', 'No se pudo conectar el audio de la llamada.') + ' (' + (n || 'error') + ')';
  }

  /* ---- getUserMedia envuelto ---- */
  md.getUserMedia = function(c){
    if (mode() !== 'display' || !c || !c.audio || c.video) return origGUM(c);
    return connect().then(function(m){
      return new MediaStream([m.getAudioTracks()[0].clone()]);   // clon: detenerlo no corta la captura
    }).catch(function(e){ notify(explain(e)); throw e; });
  };

  /* ---- interfaz: botón flotante + panel ---- */
  var toastEl, toastT;
  function notify(text){
    if (!document.body) return;
    if (!toastEl){
      toastEl = document.createElement('div'); toastEl.setAttribute('role', 'alert');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:10001;max-width:min(92vw,460px);background:#4a2140;color:#fff;padding:12px 16px;border-radius:12px;font:500 13.5px/1.4 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text; toastEl.style.display = 'block';
    clearTimeout(toastT); toastT = setTimeout(function(){ toastEl.style.display = 'none'; }, 9000);
  }
  function refresh(){
    if (!ui.fab) return;
    var m = mode(), on = live();
    ui.fab.setAttribute('aria-label', tr('srcFabLabel', 'Fuente de audio'));
    ui.fab.title = tr('srcFabLabel', 'Fuente de audio');
    ui.dot.style.background = m === 'display' ? (on ? '#2f9e6e' : '#d9633a') : 'transparent';
    ui.dot.style.display = m === 'display' ? 'block' : 'none';
    ui.rMic.checked = m === 'mic'; ui.rDisp.checked = m === 'display';
    ui.title.textContent = tr('srcPanelTitle', 'Fuente de audio');
    ui.lMic.textContent = tr('srcMic', 'Micrófono');
    ui.lDisp.textContent = tr('srcDisplay', 'Audio de la llamada (pestaña o sistema)');
    ui.help.firstChild.textContent = tr('srcHelpTitle', '¿Cómo conecto Meet o Zoom?');
    ui.h1.textContent = tr('srcHelpTab', 'Meet, Zoom o Teams en el navegador: elige la pestaña de la llamada y marca «Compartir audio de la pestaña».');
    ui.h2.textContent = tr('srcHelpWin', 'App de escritorio en Windows: elige «Pantalla completa» y marca «Compartir audio del sistema».');
    ui.h3.textContent = tr('srcHelpMac', 'App de escritorio en Mac: el navegador no puede capturar el audio del sistema. Usa la llamada en el navegador, o un cable de audio virtual (BlackHole) y elígelo como micrófono.');
    ui.h4.textContent = tr('srcHelpWho', 'Se capta lo que suena en la llamada (la voz de tu paciente), no tu micrófono.');
    ui.priv.textContent = tr('srcPrivacy', 'El audio se analiza solo en tu navegador; no se envía ni se guarda en ningún servidor.');
    ui.btn.style.display = m === 'display' ? 'block' : 'none';
    ui.btn.textContent = on ? tr('srcDisconnect', 'Desconectar') : tr('srcConnect', 'Conectar audio de la llamada');
    var st;
    if (m === 'mic') st = tr('srcStatusMic', 'Las herramientas usan tu micrófono.');
    else if (on) st = tr('srcStatusOn', 'Conectado') + (trackLabel ? ': ' + trackLabel : '') + ' ✓';
    else st = tr('srcStatusIdle', 'Sin conectar: pulsa el botón y elige la pestaña de la llamada.');
    ui.status.textContent = st;
    ui.note.textContent = tr('srcApplyNext', 'Si un ejercicio ya está en marcha, el cambio se aplica al iniciarlo de nuevo.');
    if (!supported() && m === 'display') ui.status.textContent = tr('srcUnsupported', 'Este navegador no puede capturar audio de pestañas o del sistema. Usa Chrome o Edge en un computador.');
  }
  function build(){
    if (!document.body || document.getElementById('cv-source-fab')) return;
    var css = document.createElement('style');
    css.textContent = [
      '#cv-source-fab{position:fixed;bottom:18px;right:198px;z-index:9999;width:50px;height:50px;border-radius:50%;border:none;cursor:pointer;',
      'background:linear-gradient(135deg,#5bb3e0,#9b7bd9);color:#fff;font-size:20px;box-shadow:0 8px 24px rgba(60,80,130,.35);display:flex;align-items:center;justify-content:center;transition:transform .18s ease}',
      '#cv-source-fab:hover{transform:scale(1.08)}',
      '#cv-source-dot{position:absolute;top:4px;right:4px;width:12px;height:12px;border-radius:50%;border:2px solid #fff}',
      '#cv-source-panel{position:fixed;bottom:78px;right:198px;z-index:9999;background:#fff;color:#2b2236;border-radius:16px;padding:14px;width:300px;max-width:calc(100vw - 28px);',
      'box-shadow:0 16px 44px rgba(40,50,90,.28);font:13px/1.45 Inter,system-ui,sans-serif;display:none;border:1px solid rgba(150,170,210,.4)}',
      '#cv-source-panel.open{display:block}',
      '#cv-source-panel h4{margin:0 0 8px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:#5a7fa3;font-weight:700}',
      '#cv-source-panel label.cv-src-opt{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;cursor:pointer;font-weight:600}',
      '#cv-source-panel .cv-src-btn{width:100%;margin:8px 0 6px;padding:10px;border-radius:10px;border:none;background:#5bb3e0;color:#fff;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}',
      '#cv-source-panel .cv-src-status{margin:6px 0;color:#2b2236}',
      '#cv-source-panel details{margin-top:6px;color:#4d5a70}#cv-source-panel summary{cursor:pointer;font-weight:600}',
      '#cv-source-panel p{margin:6px 0}#cv-source-panel .cv-src-small{font-size:11.5px;color:#6b7690}',
      '@media (max-width:480px){#cv-source-fab{right:182px;bottom:14px;width:44px;height:44px;font-size:18px}#cv-source-panel{right:14px;bottom:70px}}'
    ].join('');
    document.head.appendChild(css);

    var fab = document.createElement('button'); fab.id = 'cv-source-fab'; fab.type = 'button'; fab.textContent = '🎧';
    fab.setAttribute('aria-haspopup', 'true'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'cv-source-panel');
    var dot = document.createElement('span'); dot.id = 'cv-source-dot'; dot.setAttribute('aria-hidden', 'true'); fab.appendChild(dot);

    var panel = document.createElement('div'); panel.id = 'cv-source-panel'; panel.setAttribute('role', 'group');
    var title = document.createElement('h4'); panel.appendChild(title);
    function opt(val){
      var l = document.createElement('label'); l.className = 'cv-src-opt';
      var r = document.createElement('input'); r.type = 'radio'; r.name = 'cv-src'; r.value = val;
      r.addEventListener('change', function(){ if (r.checked) setMode(val); });
      var s = document.createElement('span'); l.appendChild(r); l.appendChild(s); panel.appendChild(l);
      return { r: r, s: s };
    }
    var o1 = opt('mic'), o2 = opt('display');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cv-src-btn';
    btn.addEventListener('click', function(){
      if (live()){ disconnect(); return; }
      connect().catch(function(e){ notify(explain(e)); });
    });
    panel.appendChild(btn);
    var status = document.createElement('div'); status.className = 'cv-src-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); panel.appendChild(status);
    var help = document.createElement('details'); var sum = document.createElement('summary'); help.appendChild(sum);
    var h1 = document.createElement('p'), h2 = document.createElement('p'), h3 = document.createElement('p'), h4 = document.createElement('p');
    [h1, h2, h3, h4].forEach(function(p){ help.appendChild(p); }); panel.appendChild(help);
    var note = document.createElement('p'); note.className = 'cv-src-small'; panel.appendChild(note);
    var priv = document.createElement('p'); priv.className = 'cv-src-small'; panel.appendChild(priv);
    document.body.appendChild(fab); document.body.appendChild(panel);

    ui = { fab: fab, dot: dot, title: title, rMic: o1.r, rDisp: o2.r, lMic: o1.s, lDisp: o2.s, btn: btn, status: status, help: help, h1: h1, h2: h2, h3: h3, h4: h4, note: note, priv: priv };
    function open(v){ panel.classList.toggle('open', v); fab.setAttribute('aria-expanded', String(v)); }
    fab.addEventListener('click', function(){ open(!panel.classList.contains('open')); });
    document.addEventListener('click', function(e){ if (!panel.contains(e.target) && !fab.contains(e.target)) open(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && panel.classList.contains('open')){ open(false); fab.focus(); } });
    window.addEventListener('cv-lang-changed', refresh);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();

  window.CVAudioSource = { mode: mode, setMode: setMode, connect: connect, disconnect: disconnect, get connected(){ return live(); } };
})();
