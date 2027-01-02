/* ============================================================
   Consultorio Vocal — generador de informes PDF profesional (compartido)
   ------------------------------------------------------------
   Uso:
     const r = await CVReport.create({ title:'Anamnesis vocal', subtitle:'Ficha de ingreso',
         tool:'Anamnesis', patient:'Ana', date: Date.now(), meta:[['Edad','34']] });
     r.h('Motivo de consulta'); r.p('texto…'); r.kv([['Inicio','hace 3 meses']]);
     r.table(['Tarea','F0 (Hz)'], [['/a/','210']], {widths:[60,30]});
     r.callout('Interpretación…', 'warn');   // info | ok | warn | alert
     r.scale({label:'F0', value:210, min:80, max:400, lo:180, hi:250, unit:'Hz'});
     r.chart({series:[{name:'F0',pts:[[0,200],[1,210]]}], xlabel:'Sesión', ylabel:'Hz', band:[180,220]});
     r.save('informe.pdf');
   - Todo texto pasa por clean(): jsPDF (Helvetica) solo dibuja Latin-1, así que los
     símbolos fuera de ese rango se reemplazan (→ ≤ ✓ …) o se quitan (emojis) para que
     NUNCA salgan caracteres rotos.
   - Pie con "Página x de y", confidencialidad y marca. Encabezado repetido en cada hoja.
   ============================================================ */
(function () {
  'use strict';
  var COL = {
    brand: [79, 70, 229], brand2: [124, 58, 237], ink: [24, 24, 40], mute: [100, 104, 122], line: [222, 224, 235],
    zebra: [246, 247, 252], headBg: [79, 70, 229], info: [235, 240, 255], ok: [230, 247, 240], warn: [255, 244, 222], alert: [253, 232, 234],
    infoB: [79, 70, 229], okB: [16, 140, 100], warnB: [217, 140, 20], alertB: [200, 50, 60]
  };
  var MAP = { '→': '->', '←': '<-', '↑': '^', '↓': 'v', '≤': '<=', '≥': '>=', '≈': '~', '✓': 'OK', '✔': 'OK', '✗': 'x', '✘': 'x', '×': 'x', '−': '-', '–': '-', '—': '-', '•': '-', '·': '-', '…': '...', '‘': "'", '’': "'", '“': '"', '”': '"', '♯': '#', '♭': 'b', '°': 'o', 'σ': 'SD', 'µ': 'u', 'μ': 'u', 'Δ': 'Delta', '±': '+/-', '‰': '%', '№': 'No.', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ', '\u200b': '' };
  // Lo que Helvetica (WinAnsi) sí puede dibujar y se conserva tal cual: — – • · … ‘ ’ “ ” ° ± × µ además de Latin-1
  var KEEP = '—–•·…‘’“”°±×';
  function clean(t) {
    if (t === null || t === undefined) return '';
    t = String(t).normalize('NFC').replace(/[\u00b5\u03bc]/g, 'u');
    var o = '';
    for (var i = 0; i < t.length; i++) {
      var c = t[i], n = c.charCodeAt(0);
      if (n === 10 || n === 9) { o += c === '\t' ? '  ' : c; continue; }
      if (n < 32) continue;
      if (n <= 255 || KEEP.indexOf(c) >= 0) { o += c; continue; }
      if (MAP[c] !== undefined) { o += MAP[c]; continue; }
      if (n >= 0xD800 && n <= 0xDFFF) { if (n <= 0xDBFF) i++; continue; } // emoji / pares sustitutos
      var d = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (d.charCodeAt(0) <= 255 && d.length) o += d; // letra acentuada rara -> base
    }
    return o;
  }
  function loadScript(u) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  var libP = null;
  function ready() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(true);
    if (!libP) {
      var urls = ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'];
      libP = urls.reduce(function (p, u) { return p.catch(function () { return loadScript(u); }); }, Promise.reject()).then(function () { return !!(window.jspdf && window.jspdf.jsPDF); }).catch(function () { libP = null; return false; });
    }
    return libP;
  }
  function prof() { try { return localStorage.getItem('cv-report-prof') || 'Matilde Pizarro Toro · Fonoaudióloga'; } catch (e) { return 'Matilde Pizarro Toro · Fonoaudióloga'; } }
  function fdate(d) { try { return new Date(d).toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function fdt(d) { try { return new Date(d).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

  function Report(J, o) {
    this.o = o || {}; this.pdf = new J({ unit: 'mm', format: 'a4' });
    this.W = 210; this.H = 297; this.m = 16; this.top = 24; this.bot = 18; this.y = this.top; this.page = 1;
    this.cw = this.W - this.m * 2; this.pdf.setFont('helvetica', 'normal');
    this.drawHeader(true);
  }
  var P = Report.prototype;
  P.logo = function (x, y, s) {
    var p = this.pdf; p.setFillColor.apply(p, COL.brand); p.circle(x + s / 2, y + s / 2, s / 2, 'F');
    p.setDrawColor(255, 255, 255); p.setLineWidth(0.5);
    var hs = [0.25, 0.55, 0.9, 0.55, 0.3, 0.7, 0.35]; for (var i = 0; i < hs.length; i++) { var xx = x + s * 0.17 + i * s * 0.11, hh = s * hs[i] * 0.6; p.line(xx, y + s / 2 - hh / 2, xx, y + s / 2 + hh / 2); }
    p.setLineWidth(0.2);
  };
  P.drawHeader = function (first) {
    var p = this.pdf, o = this.o;
    if (first) {
      p.setFillColor.apply(p, COL.brand); p.rect(0, 0, this.W, 40, 'F');
      p.setFillColor.apply(p, COL.brand2); p.triangle(this.W - 70, 0, this.W, 0, this.W, 40, 'F');
      p.setFillColor(255, 255, 255); p.circle(this.m + 6, 13, 7, 'F'); this.logo(this.m - 1 + 1.2, 7.2, 11.6);
      p.setTextColor(255, 255, 255); p.setFont('helvetica', 'bold'); p.setFontSize(8.5);
      p.text(clean('CONSULTORIO VOCAL' + (o.tool ? '  |  ' + String(o.tool).toUpperCase() : '')), this.m + 17, 11.5);
      p.setFontSize(19); var tl = p.splitTextToSize(clean(o.title || 'Informe'), this.cw - 20); p.text(tl[0], this.m + 17, 21);
      p.setFont('helvetica', 'normal'); p.setFontSize(10);
      if (o.subtitle) p.text(p.splitTextToSize(clean(o.subtitle), this.cw - 20)[0], this.m + 17, 28);
      p.setFontSize(8.5); p.text(clean('Emitido el ' + fdate(o.date || Date.now())), this.m + 17, 34.5);
      this.y = 48;
      var rows = []; if (o.patient) rows.push(['Paciente', o.patient]); if (o.date) rows.push(['Fecha de la sesión', fdate(o.date)]);
      rows.push(['Profesional', o.professional || prof()]); (o.meta || []).forEach(function (r) { if (r && r[1] !== undefined && r[1] !== '') rows.push(r); });
      this.metaGrid(rows);
    } else {
      p.setFillColor.apply(p, COL.brand); p.rect(0, 0, this.W, 2.2, 'F');
      this.logo(this.m, 6, 6); p.setTextColor.apply(p, COL.mute); p.setFont('helvetica', 'normal'); p.setFontSize(8);
      p.text(clean('Consultorio Vocal' + (o.title ? '  |  ' + o.title : '')), this.m + 8, 10.2);
      if (o.patient) p.text(clean(o.patient), this.W - this.m, 10.2, { align: 'right' });
      p.setDrawColor.apply(p, COL.line); p.line(this.m, 14, this.W - this.m, 14); this.y = this.top;
    }
  };
  P.metaGrid = function (rows) {
    var p = this.pdf, cols = 2, cw = this.cw / cols, rh = 11, n = Math.ceil(rows.length / cols);
    p.setFillColor.apply(p, COL.zebra); p.setDrawColor.apply(p, COL.line); p.roundedRect(this.m, this.y, this.cw, n * rh + 4, 2, 2, 'FD');
    for (var i = 0; i < rows.length; i++) {
      var c = i % cols, r = Math.floor(i / cols), x = this.m + 4 + c * cw, y = this.y + 6 + r * rh;
      p.setFont('helvetica', 'bold'); p.setFontSize(7); p.setTextColor.apply(p, COL.mute); p.text(clean(rows[i][0]).toUpperCase(), x, y);
      p.setFont('helvetica', 'normal'); p.setFontSize(10); p.setTextColor.apply(p, COL.ink); p.text(p.splitTextToSize(clean(rows[i][1]), cw - 6)[0] || '', x, y + 4.6);
    }
    this.y += n * rh + 10;
  };
  P.ensure = function (h) { if (this.y + h > this.H - this.bot) { this.pdf.addPage(); this.page++; this.drawHeader(false); return true; } return false; };
  P.space = function (h) { this.y += h == null ? 3 : h; return this; };
  P.h = function (t, sub) {
    this.ensure(16); var p = this.pdf; this.y += 2;
    p.setFillColor.apply(p, COL.brand); p.rect(this.m, this.y - 4.2, 1.6, 6, 'F');
    p.setFont('helvetica', 'bold'); p.setFontSize(12.5); p.setTextColor.apply(p, COL.ink); p.text(clean(t), this.m + 4, this.y); this.y += 2;
    if (sub) { this.y += 3.6; p.setFont('helvetica', 'normal'); p.setFontSize(8.5); p.setTextColor.apply(p, COL.mute); p.text(p.splitTextToSize(clean(sub), this.cw - 4), this.m + 4, this.y); this.y += 0.5; }
    this.y += 5; return this;
  };
  P.p = function (t, o) {
    o = o || {}; var p = this.pdf, sz = o.size || 10, lh = sz * 0.42 + 1.1;
    p.setFont('helvetica', o.bold ? 'bold' : (o.italic ? 'italic' : 'normal')); p.setFontSize(sz); p.setTextColor.apply(p, o.color || COL.ink);
    var ls = p.splitTextToSize(clean(t), (o.w || this.cw) - (o.indent || 0)), self = this;
    ls.forEach(function (l) { self.ensure(lh); p.text(l, self.m + (o.indent || 0), self.y); self.y += lh; }); this.y += o.gap == null ? 1.5 : o.gap; return this;
  };
  P.note = function (t) { return this.p(t, { size: 8, color: COL.mute, italic: true }); };
  P.list = function (items, o) { var self = this; (items || []).forEach(function (t) { if (t === '' || t == null) return; self.ensure(6); self.pdf.setFillColor.apply(self.pdf, COL.brand); self.pdf.circle(self.m + 2, self.y - 1.2, 0.7, 'F'); self.p(t, { indent: 6, gap: .6 }); }); this.y += 1.5; return this; };
  P.kv = function (rows, o) {
    o = o || {}; var p = this.pdf, lw = o.lw || 52, self = this, i = 0;
    (rows || []).forEach(function (r) {
      if (r[1] === undefined || r[1] === null || r[1] === '') return;
      p.setFontSize(9.5); var ls = p.splitTextToSize(clean(r[1]), self.cw - lw - 4), h = Math.max(6, ls.length * 4.6 + 2);
      self.ensure(h); if (i % 2 === 0) { p.setFillColor.apply(p, COL.zebra); p.rect(self.m, self.y - 4.3, self.cw, h, 'F'); }
      p.setFont('helvetica', 'bold'); p.setTextColor.apply(p, COL.mute); p.setFontSize(8.8); p.text(p.splitTextToSize(clean(r[0]), lw - 3), self.m + 2, self.y);
      p.setFont('helvetica', 'normal'); p.setTextColor.apply(p, COL.ink); p.setFontSize(9.5); p.text(ls, self.m + lw, self.y); self.y += h; i++;
    }); this.y += 3; return this;
  };
  P.table = function (head, rows, o) {
    o = o || {}; var p = this.pdf, n = head.length, self = this, ws = o.widths;
    if (!ws) ws = head.map(function () { return self.cw / n; }); else { var s = ws.reduce(function (a, b) { return a + b; }, 0); ws = ws.map(function (w) { return w / s * self.cw; }); }
    var fs = o.size || 8.8, pad = 1.8;
    var drawHead = function () { self.ensure(10); p.setFillColor.apply(p, COL.headBg); p.rect(self.m, self.y - 4.6, self.cw, 7, 'F'); p.setFont('helvetica', 'bold'); p.setFontSize(fs); p.setTextColor(255, 255, 255); var x = self.m; head.forEach(function (h, i) { p.text(p.splitTextToSize(clean(h), ws[i] - pad * 2)[0] || '', x + pad, self.y); x += ws[i]; }); self.y += 6; };
    drawHead();
    (rows || []).forEach(function (r, ri) {
      p.setFont('helvetica', 'normal'); p.setFontSize(fs);
      var cells = r.map(function (c, i) { var isO = c && typeof c === 'object'; return { t: clean(isO ? c.t : c), color: isO ? c.color : null, bold: isO && c.bold, ls: p.splitTextToSize(clean(isO ? c.t : c), ws[i] - pad * 2) }; });
      var lines = Math.max.apply(null, cells.map(function (c) { return c.ls.length; })), h = lines * 4.1 + 2.4;
      if (self.y + h > self.H - self.bot) { self.ensure(1e4); drawHead(); }
      if (ri % 2 === 0) { p.setFillColor.apply(p, COL.zebra); p.rect(self.m, self.y - 4.2, self.cw, h, 'F'); }
      var x = self.m; cells.forEach(function (c, i) { p.setFont('helvetica', c.bold ? 'bold' : 'normal'); p.setFontSize(fs); p.setTextColor.apply(p, c.color || COL.ink); p.text(c.ls, x + pad, self.y); x += ws[i]; });
      p.setDrawColor.apply(p, COL.line); p.line(self.m, self.y - 4.2 + h, self.m + self.cw, self.y - 4.2 + h); self.y += h;
    }); this.y += 4; return this;
  };
  P.callout = function (t, kind, title) {
    kind = COL[kind] ? kind : 'info'; var p = this.pdf; p.setFontSize(9.5);
    var ls = p.splitTextToSize(clean(t), this.cw - 12), h = ls.length * 4.6 + (title ? 9 : 5);
    this.ensure(h + 2); p.setFillColor.apply(p, COL[kind]); p.roundedRect(this.m, this.y - 4, this.cw, h, 1.5, 1.5, 'F'); p.setFillColor.apply(p, COL[kind + 'B']); p.rect(this.m, this.y - 4, 1.8, h, 'F');
    var yy = this.y + 0.6; if (title) { p.setFont('helvetica', 'bold'); p.setFontSize(9.5); p.setTextColor.apply(p, COL[kind + 'B']); p.text(clean(title), this.m + 6, yy); yy += 5; }
    p.setFont('helvetica', 'normal'); p.setFontSize(9.5); p.setTextColor.apply(p, COL.ink); p.text(ls, this.m + 6, yy); this.y += h + 2.5; return this;
  };
  // Barra con zona de referencia: value sobre [min,max]; lo..hi = banda esperada
  P.scale = function (o) {
    var p = this.pdf, lab = 46, bx = this.m + lab, bw = this.cw - lab - 30, v = o.value, hasV = v !== null && v !== undefined && isFinite(v);
    this.ensure(9); var X = function (q) { return bx + Math.max(0, Math.min(1, (q - o.min) / (o.max - o.min))) * bw; };
    p.setFont('helvetica', 'normal'); p.setFontSize(8.8); p.setTextColor.apply(p, COL.ink); p.text(p.splitTextToSize(clean(o.label), lab - 2)[0], this.m, this.y);
    p.setFillColor(238, 239, 246); p.roundedRect(bx, this.y - 3.2, bw, 3.6, 1.2, 1.2, 'F');
    if (o.lo != null && o.hi != null) { p.setFillColor(176, 226, 205); p.rect(X(o.lo), this.y - 3.2, Math.max(.8, X(o.hi) - X(o.lo)), 3.6, 'F'); }
    var st = 'ok'; if (hasV && o.lo != null && o.hi != null) { if (v < o.lo || v > o.hi) st = o.warnAt && (Math.abs(v - (v < o.lo ? o.lo : o.hi)) > o.warnAt) ? 'alert' : 'warn'; }
    if (hasV) { var c = COL[st + 'B']; p.setFillColor.apply(p, c); p.triangle(X(v) - 1.6, this.y - 5.2, X(v) + 1.6, this.y - 5.2, X(v), this.y - 3, 'F'); p.setDrawColor.apply(p, c); p.setLineWidth(.6); p.line(X(v), this.y - 3.2, X(v), this.y + .4); p.setLineWidth(.2); }
    p.setFont('helvetica', 'bold'); p.setFontSize(9); p.setTextColor.apply(p, hasV ? COL[st + 'B'] : COL.mute); p.text(clean(hasV ? (Math.round(v * 100) / 100) + (o.unit ? ' ' + o.unit : '') : '-'), this.W - this.m, this.y, { align: 'right' });
    p.setFont('helvetica', 'normal'); p.setFontSize(6.5); p.setTextColor.apply(p, COL.mute); p.text(clean(String(o.min)), bx, this.y + 3.2); p.text(clean(String(o.max)), bx + bw, this.y + 3.2, { align: 'right' });
    if (o.lo != null) p.text(clean('ref. ' + o.lo + '-' + o.hi + (o.unit ? ' ' + o.unit : '')), bx + bw / 2, this.y + 3.2, { align: 'center' });
    this.y += 8.5; return this;
  };
  P.chart = function (o) {
    var p = this.pdf, w = this.cw, h = o.h || 52, x0 = this.m + 11, y0, pw = w - 15, ph = h - 14, ser = (o.series || []).filter(function (s) { return s.pts && s.pts.length; });
    this.ensure(h + 8); y0 = this.y - 2; if (!ser.length) { this.p('(sin datos para graficar)', { color: COL.mute, size: 8.5 }); return this; }
    var xs = [], ys = []; ser.forEach(function (s) { s.pts.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); }); if (o.band) ys.push(o.band[0], o.band[1]);
    var x1 = Math.min.apply(null, xs), x2 = Math.max.apply(null, xs), y1 = Math.min.apply(null, ys), y2 = Math.max.apply(null, ys); if (x2 === x1) x2 = x1 + 1; var pd = (y2 - y1) * .1 || 1; y1 -= pd; y2 += pd;
    var X = function (v) { return x0 + (v - x1) / (x2 - x1) * pw; }, Y = function (v) { return y0 + ph - (v - y1) / (y2 - y1) * ph; };
    p.setFillColor(252, 252, 255); p.setDrawColor.apply(p, COL.line); p.rect(x0, y0, pw, ph, 'FD');
    if (o.band) { p.setFillColor(205, 236, 222); p.rect(x0, Y(o.band[1]), pw, Y(o.band[0]) - Y(o.band[1]), 'F'); }
    p.setFontSize(6.8); p.setTextColor.apply(p, COL.mute); p.setFont('helvetica', 'normal');
    for (var i = 0; i <= 4; i++) { var yv = y1 + (y2 - y1) * i / 4, yy = Y(yv); p.setDrawColor(232, 233, 242); p.line(x0, yy, x0 + pw, yy); p.text(clean(String(Math.round(yv * 10) / 10)), x0 - 1.5, yy + 1, { align: 'right' }); }
    var pal = [COL.brand, [220, 80, 120], [16, 140, 100], [217, 140, 20]];
    ser.forEach(function (s, k) { var c = pal[k % pal.length]; p.setDrawColor.apply(p, c); p.setFillColor.apply(p, c); p.setLineWidth(.5); var pts = s.pts.slice().sort(function (a, b) { return a[0] - b[0]; }); for (var j = 0; j < pts.length; j++) { if (j && !s.dots) p.line(X(pts[j - 1][0]), Y(pts[j - 1][1]), X(pts[j][0]), Y(pts[j][1])); p.circle(X(pts[j][0]), Y(pts[j][1]), s.dots ? .7 : .9, 'F'); } p.setLineWidth(.2); });
    if (o.xlabels) { var n = o.xlabels.length, step = Math.ceil(n / 8); o.xlabels.forEach(function (l, i) { if (i % step === 0) p.text(clean(l), X(x1 + (x2 - x1) * (n > 1 ? i / (n - 1) : 0)), y0 + ph + 4, { align: 'center' }); }); }
    p.setFontSize(7.5); if (o.xlabel) p.text(clean(o.xlabel), x0 + pw / 2, y0 + ph + 8.5, { align: 'center' });
    if (o.ylabel) p.text(clean(o.ylabel), this.m, y0 - 1.6);
    var lx = x0; ser.forEach(function (s, k) { if (!s.name) return; var c = pal[k % pal.length]; p.setFillColor.apply(p, c); p.rect(lx, y0 + ph + 10, 3, 2, 'F'); p.setTextColor.apply(p, COL.ink); p.text(clean(s.name), lx + 4, y0 + ph + 11.7); lx += 8 + p.getTextWidth(clean(s.name)); });
    this.y = y0 + h + 4; return this;
  };
  P.image = function (dataUrl, wmm, hmm) { try { this.ensure(hmm + 3); this.pdf.addImage(dataUrl, 'PNG', this.m, this.y - 2, wmm, hmm); this.y += hmm + 3; } catch (e) { } return this; };
  P.disclaimer = function (t) { this.space(2); this.ensure(14); var p = this.pdf; p.setDrawColor.apply(p, COL.line); p.line(this.m, this.y, this.W - this.m, this.y); this.y += 4; return this.p(t || 'Este informe es un apoyo a la decisión clínica. Los valores de referencia son orientativos, dependen del método, equipo y población, y no reemplazan el juicio profesional.', { size: 7.8, color: COL.mute, italic: true }); };
  P.save = function (fn) {
    var p = this.pdf, n = p.getNumberOfPages(), o = this.o;
    for (var i = 1; i <= n; i++) {
      p.setPage(i); p.setDrawColor.apply(p, COL.line); p.line(this.m, this.H - 12, this.W - this.m, this.H - 12);
      p.setFont('helvetica', 'normal'); p.setFontSize(7.5); p.setTextColor.apply(p, COL.mute);
      p.text(clean('Consultorio Vocal  |  Documento confidencial con datos de salud  |  ' + (o.professional || prof())), this.m, this.H - 8);
      p.text(clean('Página ' + i + ' de ' + n), this.W - this.m, this.H - 8, { align: 'right' });
    }
    p.setProperties({ title: clean(o.title || 'Informe'), subject: clean(o.subtitle || ''), author: clean(o.professional || prof()), creator: 'Consultorio Vocal' });
    var safe = clean(fn || 'informe.pdf').replace(/[^\w.\- ]+/g, '_'); p.save(safe); return safe;
  };
  P.blob = function () { return this.pdf.output('blob'); };

  window.CVReport = {
    clean: clean, ready: ready, fdate: fdate, fdt: fdt, COL: COL,
    create: function (o) { return ready().then(function (ok) { if (!ok) throw new Error('No se pudo cargar la biblioteca de PDF (revisa tu conexión a internet).'); return new Report(window.jspdf.jsPDF, o); }); },
    file: function (tool, patient) { return (tool + '_' + (patient || 'paciente') + '_' + new Date().toISOString().slice(0, 10) + '.pdf').replace(/\s+/g, '_'); }
  };
})();
