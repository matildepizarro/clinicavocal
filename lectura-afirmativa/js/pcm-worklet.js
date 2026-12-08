/* AudioWorklet: entrega el audio del micrófono en bloques de 1024 muestras
   (en vez de uno por cada cuadro de 128). Reduce ~8× los mensajes entre el
   hilo de audio y el principal. El bloque se transfiere, no se copia. */
class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = 1024;
    this.buf = new Float32Array(this.size);
    this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i];
      if (this.n === this.size) {
        const out = this.buf;
        this.buf = new Float32Array(this.size);
        this.n = 0;
        this.port.postMessage(out, [out.buffer]);
      }
    }
    return true;
  }
}
registerProcessor('pcm', PcmCapture);
