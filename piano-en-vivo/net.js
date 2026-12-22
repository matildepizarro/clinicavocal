/* Piano en vivo — utilidades de red compartidas (sala.html e index.html)
   · ICE: varios STUN + TURN público de respaldo (+ TURN propio opcional en localStorage['cv-turn'])
   · Servidor de señalización opcional: localStorage['cv-peer-server'] = {"host":"...","port":443,"path":"/","secure":true}
   · Diagnóstico de conexión (qué tipos de ruta ofrece esta red) */
(function(){
  'use strict';
  function jget(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  var STUN=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
  var TURN=[{urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp','turns:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}];
  function iceServers(){
    try{ if(localStorage.getItem('cv-ice')==='none') return []; }catch(e){}
    var own=jget('cv-turn'); var list=STUN.slice();
    if(Array.isArray(own)&&own.length) list=list.concat(own);
    return list.concat(TURN);
  }
  function peerOpts(){
    var o={debug:0,config:{iceServers:iceServers(),iceCandidatePoolSize:2}};
    var s=jget('cv-peer-server');
    if(s&&s.host){ o.host=s.host; if(s.port)o.port=+s.port; if(s.path)o.path=s.path; if('secure' in s)o.secure=!!s.secure; if(s.key)o.key=s.key; }
    return o;
  }
  function diag(ms){
    return new Promise(function(res){
      var out={rtc:!!window.RTCPeerConnection,peerjs:typeof window.Peer!=='undefined',online:navigator.onLine,host:0,srflx:0,relay:0,prflx:0,tcp:0,err:''};
      if(!out.rtc){ res(out); return; }
      var pc; try{ pc=new RTCPeerConnection({iceServers:iceServers()}); }catch(e){ out.err=String(e&&e.message||e); res(out); return; }
      var done=false; function fin(){ if(done)return; done=true; try{pc.close();}catch(e){} res(out); }
      pc.createDataChannel('d');
      pc.onicecandidate=function(e){
        if(!e.candidate){ fin(); return; }
        var m=/ typ (host|srflx|relay|prflx)/.exec(e.candidate.candidate); if(m) out[m[1]]++;
        if(/ tcp /i.test(e.candidate.candidate)) out.tcp++;
      };
      pc.createOffer().then(function(o){ return pc.setLocalDescription(o); }).catch(function(e){ out.err=String(e&&e.message||e); fin(); });
      setTimeout(fin, ms||5000);
    });
  }
  function explain(d){
    var t=[];
    if(!d.rtc) return 'Este navegador no admite WebRTC. Usa Chrome, Edge, Firefox o Safari actualizados.';
    if(!d.online) t.push('Sin conexión a internet.');
    if(!d.peerjs) t.push('No cargó la librería de salas (PeerJS). Recarga la página.');
    if(!d.srflx&&!d.relay) t.push('Esta red no devolvió rutas públicas (STUN/TURN bloqueados). Puede ser una red de empresa o un VPN: prueba con datos móviles u otra red.');
    else if(!d.relay) t.push('Hay ruta directa pero no de relevo (TURN). En la mayoría de las redes basta; si falla con un paciente concreto, pídele que use datos móviles.');
    else t.push('Rutas disponibles: directa y de relevo. Debería conectar en casi cualquier red.');
    return t.join(' ');
  }
  window.PVNet={iceServers:iceServers,peerOpts:peerOpts,diag:diag,explain:explain};
})();
