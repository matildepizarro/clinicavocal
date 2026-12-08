/* ============================================================
   Whisper local (Transformers.js) en un Web Worker (module worker).
   WebGPU si existe, si no WASM. El audio no sale del equipo.
   Antes corría en el hilo principal: cada transcripción (cada ~0,7 s)
   congelaba la página varios cientos de milisegundos. Aquí el hilo
   principal solo reenvía audio y recibe palabras.
   Actualiza TF si cambia la API de Transformers.js.
   ============================================================ */
const TF = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2';
const CAP = 16000 * 6;          // anillo de 6 s
const WINDOW = 16000 * 5;       // se transcriben los últimos 5 s

let asr = null, cur = '', loading = null, lg = 'spanish';
let timer = null, busy = false, dirty = false;
const ring = new Float32Array(CAP);
let wr = 0, filled = 0;

function pushAudio(c) {
  const n = c.length;
  if (n >= CAP) { ring.set(c.subarray(n - CAP)); wr = 0; filled = CAP; return; }
  const first = Math.min(n, CAP - wr);
  ring.set(c.subarray(0, first), wr);
  if (first < n) ring.set(c.subarray(first), 0);
  wr = (wr + n) % CAP;
  filled = Math.min(CAP, filled + n);
}
function lastSamples(n) {
  n = Math.min(n, filled);
  const out = new Float32Array(n), start = (wr - n + CAP) % CAP, first = Math.min(n, CAP - start);
  out.set(ring.subarray(start, start + first), 0);
  if (first < n) out.set(ring.subarray(0, n - first), first);
  return out;
}

async function dec(force) {
  if (busy || !asr || filled < 8000) return null;
  const W = lastSamples(WINDOW);
  if (!force) {
    // Si lleva rato en silencio no se transcribe (pero se deja pasar una última vez tras el silencio)
    let s = 0; const t = W.subarray(W.length - 24000);
    for (let i = 0; i < t.length; i++) s += t[i] * t[i];
    if (Math.sqrt(s / t.length) < .002) { if (!dirty) return null; dirty = false; } else dirty = true;
  }
  busy = true;
  try {
    // Recorta el silencio inicial
    let st = -1;
    for (let i = 0; i + 1600 <= W.length; i += 1600) {
      let q = 0; for (let j = i; j < i + 1600; j++) q += W[j] * W[j];
      if (Math.sqrt(q / 1600) > .0015) { st = Math.max(0, i - 3200); break; }
    }
    if (st < 0) return null;
    const w = W.slice(st);
    if (w.length < 6400) return null;
    // Normaliza el nivel (hasta ×30)
    let pk = 0; for (let i = 0; i < w.length; i++) pk = Math.max(pk, Math.abs(w[i]));
    if (pk > 0) { const k = Math.min(30, .9 / pk); for (let i = 0; i < w.length; i++) w[i] *= k; }

    const TS = /timestamped/.test(cur), tn = performance.timeOrigin + performance.now(), opt = { language: lg, task: 'transcribe' };
    let o;
    try { o = await asr(w, TS ? { ...opt, return_timestamps: 'word' } : opt); }
    catch (x) { if (!TS) throw x; o = await asr(w, opt); }

    let tok, tm = null;
    if (TS && o.chunks && o.chunks.length) {
      const c = o.chunks.filter(q => q.text.trim() && !/^[\[\(].*[\]\)]$/.test(q.text.trim())), t0 = tn - w.length / 16;
      tok = c.map(q => q.text.trim());
      // tiempos en "epoch" (ms); el hilo principal los pasa a su propio reloj
      tm = c.map(q => [t0 + q.timestamp[0] * 1000, t0 + (q.timestamp[1] ?? q.timestamp[0] + .3) * 1000]);
    } else {
      const tx = o.text.replace(/[\[\(].*?[\]\)]/g, ' ').trim();
      tok = tx ? tx.split(/\s+/) : [];
    }
    if (!tok.length) return null;
    return { tok, tm };
  } catch (x) { console.warn(x); return null; }
  finally { busy = false; }
}

async function load(model) {
  if (asr && cur === model) return;
  const { pipeline } = await import(TF), gpu = !!self.navigator.gpu;
  asr = await pipeline('automatic-speech-recognition', model, {
    device: gpu ? 'webgpu' : 'wasm',
    dtype: (gpu || /timestamped/.test(model)) ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
    progress_callback: p => { if (p.status === 'progress') postMessage({ type: 'progress', p: Math.round(p.progress) }); }
  });
  cur = model;
}

self.onmessage = async e => {
  const m = e.data;
  if (m.type === 'load') {
    try { await (loading = loading || load(m.model)); loading = null; postMessage({ type: 'loaded', id: m.id }); }
    catch (err) { loading = null; postMessage({ type: 'error', id: m.id, msg: String((err && err.message) || err) }); }
  } else if (m.type === 'start') {
    lg = m.lang || 'spanish'; wr = 0; filled = 0; dirty = false;
    clearInterval(timer);
    timer = setInterval(async () => {
      const x = await dec(false);
      if (x) postMessage({ type: 'tokens', tok: x.tok, tm: x.tm });
    }, 700);
  } else if (m.type === 'chunk') {
    pushAudio(m.c);
  } else if (m.type === 'stop') {
    clearInterval(timer); timer = null;
  } else if (m.type === 'flush') {
    for (let i = 0; i < 60 && busy; i++) await new Promise(r => setTimeout(r, 250));
    let pk = 0; const l = lastSamples(80000);
    for (let i = 0; i < l.length; i++) pk = Math.max(pk, Math.abs(l[i]));
    const x = await dec(true);
    postMessage({ type: 'flushed', id: m.id, tok: x && x.tok, tm: x && x.tm, info: { seg: +(filled / 16000).toFixed(1), pico: +pk.toFixed(3) } });
  }
};
