// sw.js — Lectura afirmativa: funciona sin conexión tras la primera visita.
// Scope acotado a esta carpeta (no interfiere con el resto del portal).
// Estrategias:
//  · Modelos ONNX (pesados, no cambian): cache-first.
//  · Resto del mismo origen: stale-while-revalidate (rápido y se actualiza solo).
// Los modelos de Whisper (Hugging Face) los guarda Transformers.js en su propia caché.
const CACHE = 'lectura-afirmativa-v2';
const SHELL = [
  './', './index.html', './i18n-dict.js', './manifest.webmanifest', './css/lectura.css?v=1',
  './js/text.js?v=1', './js/pitch.js?v=1', './js/capture.js?v=1', './js/advanced.js?v=1', './js/whisper.js?v=1', './js/app.js?v=1',
  './js/pcm-worklet.js', './js/advanced-worker.js', './js/whisper-worker.js', './data/ejercicios.json',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  '../assets/shared.css?v=2', '../assets/shared.js?v=2', '../assets/i18n-engine.js?v=2', '../assets/theme-switcher.js?v=2', '../assets/a11y-reader.js?v=2', '../assets/audio-source.js?v=1'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/models/')) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(CACHE).then(c => c.put(r, k)); } return res; })));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
