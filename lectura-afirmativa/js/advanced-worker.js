/* ============================================================
   Motor avanzado de voz, en un Web Worker (module worker):
   SwiftF0 (tono + confianza) y Silero VAD (¿hay voz?), ambos con
   ONNX Runtime Web (WASM, el audio no sale del equipo).
   SwiftF0 (c) Lars Nieradzik, MIT · Silero VAD (c) Silero Team, MIT
   ONNX Runtime Web 1.22.0 (Microsoft, MIT)
   Correr la inferencia fuera del hilo principal evita que la interfaz
   se congele mientras se lee.
   ============================================================ */
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const HOP = 256, LEFT = 11, LOOK = 4, FMIN = 60, FMAX = 450;

const cat = (a, b) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };

class Engine {
  constructor(ort, sw, sv) { this.ort = ort; this.sw = sw; this.sv = sv; this.reset(); }
  reset() {
    this.b = new Float32Array(0); this.base = 0; this.em = 0;
    this.vb = new Float32Array(0); this.cx = new Float32Array(64); this.st = new Float32Array(256);
    this.vn = 0; this.speech = false; this.n = 0;
    this.out = { f: [], v: [] }; this.q = Promise.resolve(); this.pend = 0;
  }
  // ta = instante (reloj del hilo principal) en que llegó el bloque; así los tiempos
  // de salida quedan en la misma base de tiempo que usa la interfaz.
  push(c, ta) {
    this.n += c.length; this.b = cat(this.b, c); this.vb = cat(this.vb, c);
    if (this.pend > 6) return; // si se atrasa, se descarta inferencia (no audio)
    const N = this.n; this.pend++;
    this.q = this.q.then(() => this.step(ta, N)).catch(e => console.warn('Adv', e)).then(() => { this.pend--; });
    return this.q;
  }
  async step(ta, N) {
    const T = this.ort.Tensor, tm = s => ta - (N - s) / 16;
    const avail = this.base + Math.floor(this.b.length / HOP), last = avail - LOOK, first = this.em;
    if (last > first) {
      const left = Math.max(this.base, first - LEFT), w = this.b.slice((left - this.base) * HOP, avail * HOP);
      const o = await this.sw.run({
        audio: new T('float32', w, [1, w.length]),
        fmin: new T('float32', Float32Array.of(FMIN), []),
        fmax: new T('float32', Float32Array.of(FMAX), [])
      });
      const P = o.pitch.data, C = o.confidence.data;
      for (let k = first; k < last; k++) {
        const j = k - left; let pk = 0;
        for (let i = 0; i < HOP; i++) pk = Math.max(pk, Math.abs(w[j * HOP + i]));
        this.out.f.push({ t: tm(k * HOP + HOP / 2), f: Number(P[j]), c: pk < 1e-3 ? 0 : C[j] });
      }
      this.em = last;
      const nb = Math.max(this.base, last - LEFT);
      if (nb > this.base) { this.b = this.b.slice((nb - this.base) * HOP); this.base = nb; }
    }
    while (this.vb.length >= 512) {
      const x = new Float32Array(576); x.set(this.cx); x.set(this.vb.subarray(0, 512), 64);
      this.cx = x.slice(512); this.vb = this.vb.slice(512);
      const o = await this.sv.run({
        input: new T('float32', x, [1, 576]),
        state: new T('float32', this.st, [2, 1, 128]),
        sr: new T('int64', BigInt64Array.of(16000n), [])
      });
      this.st = Float32Array.from(o.stateN.data);
      const p = o.output.data[0];
      if (p >= .5) this.speech = true; else if (p < .35) this.speech = false;
      this.out.v.push({ t: tm(this.vn + 256), p, s: this.speech });
      this.vn += 512;
    }
  }
  drain() { const o = this.out; this.out = { f: [], v: [] }; return o; }
}

let eng = null, loading = null;

async function load() {
  const ort = await import(ORT + 'ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1;
  const get = async rel => {
    const u = new URL(rel, import.meta.url);
    const r = await fetch(u);
    if (!r.ok) throw new Error('no se pudo descargar ' + rel);
    return new Uint8Array(await r.arrayBuffer());
  };
  const o = { executionProviders: ['wasm'] };
  postMessage({ type: 'progress', p: 10 });
  const a = await get('../models/swiftf0.onnx'); postMessage({ type: 'progress', p: 40 });
  const b = await get('../models/silero_vad.onnx'); postMessage({ type: 'progress', p: 70 });
  eng = new Engine(ort, await ort.InferenceSession.create(a, o), await ort.InferenceSession.create(b, o));
  postMessage({ type: 'progress', p: 100 });
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      if (!eng) await (loading = loading || load());
      postMessage({ type: 'loaded' });
    } else if (m.type === 'reset') {
      if (eng) eng.reset();
    } else if (m.type === 'chunk' && eng) {
      const q = eng.push(m.c, m.ta);
      if (q) q.then(() => {
        const o = eng.drain();
        if (o.f.length || o.v.length) postMessage({ type: 'out', f: o.f, v: o.v, speech: eng.speech });
      });
    }
  } catch (err) {
    loading = null;
    postMessage({ type: 'error', msg: String((err && err.message) || err) });
  }
};
