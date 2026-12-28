// Vídeo de una partida: la vuelve a jugar fotograma a fotograma en un lienzo propio (vertical u horizontal), mezcla su sonido
// y lo guarda en MP4, todo en el dispositivo. Con WebCodecs va tan rápido como dé el equipo; si no los hay, graba en tiempo real.
(function () {
  'use strict';
  const { min, max, floor, ceil, round, sin, PI } = Math, { E, u01 } = FX, FPS = 30, LETRA = ' PNBRQK', VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  const TEX = { es: { vs: 'CONTRA', jaque: '¡JAQUE!', mate: 'CHECK M8', tablas: 'TABLAS', lema: ['Cada captura es', 'un duelo de anime'], gana: 'Ganan' }, en: { vs: 'VERSUS', jaque: 'CHECK!', mate: 'CHECK M8', tablas: 'DRAW', lema: ['Every capture is', 'an anime duel'], gana: 'Winner' } };
  // Duración máxima, segundos por jugada (mínimo y máximo) y tiempo para duelos según el formato elegido.
  const LARGO = { corto: { total: 55, paso: [0.24, 0.62], duelos: 25 }, completo: { total: 172, paso: [0.36, 0.95], duelos: 105 }, clip: { total: 24, paso: [0.5, 0.8], duelos: 9 } };

  class Pelicula {
    // o: { ucis, nombres, gana, tipo, escena, tema, idioma, vertical, largo, voces, emblemas, reducido }
    constructor(o, seco) {
      this.o = o; this.seco = !!seco; this.tx = TEX[o.idioma] || TEX.es; this.W = o.vertical ? 540 : 960; this.H = o.vertical ? 960 : 540; this.dpr = 2; this.t = 0; this.marca = 0; this.paso = 1 / FPS; this.fx = []; this.pistas = [];
      this.c = document.createElement('canvas'); this.c.width = this.W * 2; this.c.height = this.H * 2; this.g = this.c.getContext('2d', { alpha: false });
      this.reyes = new Portada(document.createElement('canvas')); this.tab = new Tablero(document.createElement('canvas')); this.mide();
    }
    mide() {
      const { o, W, H, tab, reyes } = this; reyes.zona = reyes.fija = o.vertical ? { a: 270, b: 580 } : { a: 120, b: 385 };   // los rivales quedan por encima de los nombres
       reyes.mide(W, H, 2); tab.margen = o.vertical ? { a: 214, b: 150, i: 0, d: 0 } : { a: 10, b: 8, i: 190, d: 190 };
      tab.vistaT = 'perspectiva'; tab.tema = o.tema; tab.medallas = !!o.medallas; tab.reducido = !!o.reducido; tab.mide(W, H, 2);
    }
    // Elige qué capturas llevan duelo y a qué ritmo va el resto para caber en el tiempo.
    plan() {
      const { o } = this, L = LARGO[o.largo] || LARGO.corto, j = new Ajedrez.Juego(o.fen, o.mazo), J = [], n = o.ucis.length;
      for (const [i, u] of o.ucis.entries()) { const m = j.deUci(u); if (!m) break; const pz = LETRA[Math.abs(j.b[Ajedrez.DE(m)])], cap = Ajedrez.CAP(m); J.push({ m, cap: cap && Ajedrez.FL(m) < 4 ? LETRA[cap] : '', pz, san: '' }); try { J[i].san = j.san(m, o.idioma !== 'en'); } catch (e) { J[i].san = u; } j.haz(m); }
      // cada pieza alterna su ataque con el remate especial de su reparto
      const usos = {}; J.forEach((x, i) => { if (!x.cap) return; const k = (i % 2) + x.pz; usos[k] = (usos[k] || 0) + 1; x.v = usos[k] % 2 ? 'P' : 'S'; x.nota = VAL[x.cap] * 1.4 + Math.abs(VAL[x.cap] - VAL[x.pz]) * 0.4 + (i / n) * 5 + (i === J.length - 1 ? 20 : 0); });
      // clip: solo la mejor jugada (el mate, si lo hubo) y las que llevan a ella
      let desde = 0; if (o.largo === 'clip' && J.length) { let k = J.length - 1; if (o.tipo !== 'mate') J.forEach((x, i) => { if ((x.nota || 0) > (J[k].nota || 0)) k = i; }); J.length = k + 1; desde = max(0, k - 3); J.forEach((x, i) => { if (i < k - 1) x.sinDuelo = true; }); }
      let quedan = L.duelos, k = 0; for (const x of J.filter((q) => q.cap && !q.sinDuelo).sort((a, b) => b.nota - a.nota)) { const corto = k >= 4, d = 3.85 - (corto ? 0.74 : 0) + 0.6; if (quedan < d) break; quedan -= d; k++; x.duelo = true; x.corto = corto; }
      const fijo = 2.2 + 2.6 + (o.gana ? 9 : 2), resto = L.total - fijo - (L.duelos - quedan), nm = J.filter((x) => !x.duelo).length; let salta = 0, paso = resto / max(1, nm); if (paso < L.paso[0]) { let sobran = nm - floor(resto / L.paso[0]); while (sobran > 0 && salta < J.length - 1) { if (!J[salta].duelo) sobran--; else J[salta].duelo = false; salta++; } paso = L.paso[0]; }
      return { J, salta: max(salta, desde), paso: min(L.paso[1], paso), clip: o.largo === 'clip' };
    }
    son(n, v, r, golpe, d) { this.fx.push([this.marca + (d || 0), n, v, r || 1, !!golpe]); }
    musica(n, dur, v, t) { this.pistas.push({ n, t: t == null ? this.marca : t, dur, v, desde: 0 }); }
    // Un tramo del guion: pinta hasta que se cumple su duración. El reloj es absoluto, así que imagen y sonido no se separan.
    *tramo(dur, fn, sin_) { const t0 = this.marca; this.marca += dur; while (this.t < this.marca - 1e-6) { if (!this.seco) { this.g.globalAlpha = 1; fn(this.t - t0); const z = sin_ ? 0 : max(0, 1 - (this.t - t0) / 0.16); if (z > 0 && !this.o.reducido) { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalAlpha = z * 0.85; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, this.c.width, this.c.height); this.g.globalAlpha = 1; } } yield; this.t += this.paso; } }

    *guion() {
      const { o, tab } = this, { J, salta, paso, clip } = this.plan(), j = new Ajedrez.Juego(o.fen, o.mazo), gana = o.gana && (!clip || o.tipo === 'mate'), seg = (x) => x + 50; this.reloj = seg;
      this.son('riser8', 0.7, 1, true, 0.4); this.son('impact6', 0.9, 1, true, 0.45); const ini = this.marca;
      yield* this.tramo(clip ? 1.4 : 2.2, (t) => this.cartel(t), true);
      for (let i = 0; i < salta; i++) j.haz(J[i].m); tab.pon(j); this.ult = i0(salta); this.pone(j, 0, true); this.san = salta ? J[salta - 1].san : ''; this.num = salta; tab.turno = j.t > 0 ? 'w' : 'b'; tab.animo[tab.turno] = 1;
      const A = Ajedrez.A, rey = (q) => { const z = tab.piezas.find((p) => p.t === 'K' && p.b === q); return z ? z.c : -1; }; function i0(n) { return n ? J[n - 1] : null; }
      yield* this.tramo(0.5, () => this.mesa()); let nd = o.ucis.length % 5;
      for (let i = salta; i < J.length; i++) {
        const x = J[i], m = x.m, de = Ajedrez.DE(m), a = Ajedrez.A(m), b = j.t > 0 ? 'w' : 'b', al = Ajedrez.FL(m), pz = tab.en(al === 5 || al === 7 ? A(m) : al === 6 ? rey(b) : de), cap = al === 2 ? a + (b === 'w' ? 16 : -16) : a, vic = x.cap ? tab.en(cap) : null, T = seg(this.marca); if (!pz) break;
        tab.jaque = -1; j.haz(m); this.san = x.san; this.num = i + 1;
        if (al > 3) { this.son('magic', 0.9); if (al === 5) this.son('glass21', 0.7); tab.poder(m, b, T); this.remata(j, x, pz, a, a, al === 4 ? de : a); yield* this.tramo(max(0.7, paso), () => this.mesa()); } else if (vic && x.duelo) {
          this.son('whoosh1', 0.7); yield* this.tramo(tab.mueve(pz, a, T, { asalto: true }), () => this.mesa(), true);
          const op = { tA: pz.t, bA: b, tV: vic.t, bV: vic.b, v: x.v, idioma: o.idioma, reducido: o.reducido, corto: x.corto, voces: o.voces }, D = new Duelo(Object.assign(op, this.seco ? { W: 96, H: 96, dpr: 1 } : { W: this.W, H: this.H, dpr: 2 })); nd = (nd + 1) % 2;
          for (const [t, n, v, r] of D.sonidos) this.fx.push([this.marca + t, n, v, r || 1, true]); this.musica('duelo_' + Reparto.puesta[b] + (nd + 1), D.dur, 1.1); yield* this.tramo(D.dur, (t) => D.pinta(this.g, t));
          vic.muerta = true; pz.c = a; tab.pisa(pz, seg(this.marca), 1.3); tab.estalla(cap, vic.b, seg(this.marca)); this.son('thud', 0.8); this.remata(j, x, pz, a, cap, de); yield* this.tramo(0.5, () => this.mesa());
        } else {
          let d = tab.mueve(pz, a, T); const k = min(1, paso * 0.86 / d); if (al === 3) { const r = a > de ? [a + 1, a - 1] : [a - 2, a + 1], to = tab.en(r[0]); if (to) { d = max(d, tab.mueve(to, r[1], T)); if (to.anim) { to.anim.pre *= k; to.anim.dur *= k; } } } if (pz.anim) { pz.anim.pre *= k; pz.anim.dur *= k; } d *= k;
          if (pz.t === 'N') this.son('whoosh4', 0.4); yield* this.tramo(d, () => this.mesa(), true);
          if (vic) { vic.muerta = true; tab.estalla(cap, vic.b, seg(this.marca)); this.son('hit2', 0.9); this.son('glass21', 0.6); } else this.son(pz.t === 'N' || pz.t === 'R' ? 'thud' : 'bamboo', 0.7, 0.94 + 0.03 * (a % 5)); this.remata(j, x, pz, a, a, de);
          yield* this.tramo(max(0.04, paso - d), () => this.mesa(), true);
        }
      }
      tab.turno = null; yield* this.tramo(gana ? 0.6 : 0.8, () => this.mesa(), true); this.musica('mus_' + Reparto.puesta[o.mio || 'w'], this.marca - ini, 0.62, ini);
      if (gana) {
        const V = new Victoria(Object.assign({ bando: o.gana, motivo: o.tipo, idioma: o.idioma, reducido: o.reducido }, this.seco ? { W: 96, H: 96, dpr: 1 } : { W: this.W, H: this.H, dpr: 2 })); if (!this.seco) V.hornea(); const fin = V.grupo + 1.6;
        for (const [t, n, v, r] of V.sonidos) if (t < fin) this.fx.push([this.marca + t, n, v, r || 1, true]); this.musica('mus_final', V.desfile, 0.9); this.pistas.push({ n: 'mus_victoria', t: this.marca + V.desfile, dur: fin - V.desfile + 2.6, v: 0.95, desde: 0, cola: 1.2 }); yield* this.tramo(fin, (t) => V.pinta(this.g, t));
      } else if (clip) this.musica('mus_final', 2.6, 0.6); else { this.musica('mus_final', 4.6, 0.6); this.son('bell', 0.8); yield* this.tramo(2, (t) => { this.mesa(); this.golpe(o.tipo ? this.tx.tablas : 'CHESS M8', t, this.H * 0.5); }); }
      yield* this.tramo(2.6, (t) => this.cartel(t, true));
    }
    // Tras cada jugada: coronación, marcas, turno, jaque y fase del escenario.
    remata(j, x, pz, a, cap, de) { const { tab } = this, p = Ajedrez.PRO(x.m); if (p) { pz.t = LETRA[p]; this.son('magic', 0.9); tab.brilla(a, this.reloj(this.marca)); } this.pone(j, 0); tab.ultima = [de, a]; tab.turno = j.t > 0 ? 'w' : 'b'; if (j.jaque()) { const r = tab.piezas.find((q) => !q.muerta && q.t === 'K' && q.b === tab.turno); tab.jaque = r ? r.c : -1; if (j.legales().length) { this.hayJaque = this.marca; this.son('dabell', 0.7); } } }
    pone(j, _, ya) { let n = -2; for (let c = 0; c < 128; c++) if (!(c & 136) && j.b[c]) n++; this.tab.ponEscena(this.o.escena, Escenas.fase(n), ya ? null : this.reloj(this.marca)); }

    // ---- Dibujo ----
    letra(s, x, y, t, op) { const g = this.g; op = op || {}; g.save(); g.setTransform(2, 0, 0, 2, 0, 0); g.translate(x, y); if (op.rot) g.rotate(op.rot); if (op.e != null) g.scale(op.e, op.e); g.font = op.fina ? `900 ${t}px "Zen Kaku Gothic New",sans-serif` : `400 ${t}px "Dela Gothic One","Zen Kaku Gothic New",sans-serif`; const an = g.measureText(s).width, k = op.cabe && an > op.cabe ? op.cabe / an : 1; g.scale(k, k); g.textAlign = op.al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (op.sombra) { g.fillStyle = g.strokeStyle = op.sombra; g.lineWidth = t * 0.2; g.strokeText(s, 0, t * 0.09); } g.strokeStyle = '#13122e'; g.lineWidth = t * (op.fina ? 0.26 : 0.2); g.strokeText(s, 0, 0); g.fillStyle = op.col || '#fff'; g.fillText(s, 0, 0); g.restore(); }
    logo(x, y, t, e) { this.letra('CHESS M8', x, y, t, { rot: -0.07, sombra: '#d8202c', e }); }
    golpe(s, t, y) { const k = E.saleF(u01(t, 0, 0.18)), z = 1 - u01(t, 0.62, 0.8); this.g.save(); this.g.globalAlpha = z; this.letra(s, this.W / 2, y, this.W * (this.o.vertical ? 0.15 : 0.1), { rot: -0.06, sombra: '#d8202c', e: 2.2 - 1.2 * k, cabe: this.W * 0.9 }); this.g.restore(); }
    cartel(t, fin) {
      const { W, H, o, tx, g } = this, v = o.vertical, r = this.reyes, k = E.saleF(u01(t, 0.08, 0.42)); r.pinta(t + (fin ? 9 : 0), fin ? 9 : t + 0.1); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(r.c, 0, 0);
      this.logo(W / 2, v ? 210 : 84, v ? 72 : 62, 1.7 - 0.7 * k);
      if (fin) { const y = v ? 640 : 420, tam = v ? 38 : 34; tx.lema.forEach((s, i) => { const q = E.sale(u01(t, 0.25 + i * 0.1, 0.55 + i * 0.1)); g.save(); g.globalAlpha = q; this.letra(s, W / 2, y + i * tam * 1.3 + (1 - q) * 30, tam, { fina: true, cabe: W * 0.86 }); g.restore(); }); return; }
      const n = E.sale(u01(t, 0.3, 0.6)), N = o.nombres; g.save(); g.globalAlpha = n;
      if (v) { this.letra(N.w, W / 2 - (1 - n) * 80, 640, 44, { cabe: W * 0.84, col: '#dbe6ff' }); this.letra(tx.vs, W / 2, 694, 24, { fina: true, col: '#ffd34d' }); this.letra(N.b, W / 2 + (1 - n) * 80, 748, 44, { cabe: W * 0.84, col: '#c9b5ff' }); }
      else { this.letra(N.w, W * 0.25 - (1 - n) * 80, 440, 40, { cabe: W * 0.35, col: '#dbe6ff' }); this.letra(tx.vs, W / 2, 440, 24, { fina: true, col: '#ffd34d' }); this.letra(N.b, W * 0.75 + (1 - n) * 80, 440, 40, { cabe: W * 0.35, col: '#c9b5ff' }); } g.restore();
    }
    mesa() {
      const { g, tab, W, H, o } = this, v = o.vertical, T = this.reloj(this.t); tab.pinta(T); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(tab.c, 0, 0); g.setTransform(2, 0, 0, 2, 0, 0);
      const ficha = (b, x, y, an, al) => { const s = tab.turno === b; g.fillStyle = s ? (b === 'w' ? '#2f55c4' : '#5b2c98') : 'rgba(19,18,46,.88)'; FX.poli(g, [x + 10, y, x + an, y, x + an - 10, y + 36, x, y + 36]); g.fill(); this.letra(o.nombres[b], al === 'right' ? x + an - 18 : x + 18, y + 18, 18, { fina: true, al, cabe: an - 34 }); };
      const n = this.num ? `${ceil(this.num / 2)}${this.num % 2 ? '.' : '…'} ${this.san}` : '';
      if (v) { this.logo(W / 2, 84, 44, 1); ficha('w', 16, 134, 246, 'left'); ficha('b', W - 262, 134, 246, 'right'); if (n) this.letra(n, W / 2, H - 112, 36, { cabe: W * 0.6 }); }
      else { this.logo(98, 52, 25, 1); ficha('b', 10, 96, 178, 'left'); ficha('w', 10, H - 52, 178, 'left'); if (n) this.letra(n, W - 98, 60, 32, { cabe: 176 }); }
      if (this.hayJaque != null && this.t >= this.hayJaque - 1e-6 && this.t - this.hayJaque < 0.8) this.golpe(this.tx.jaque, this.t - this.hayJaque, H * 0.5);
    }
  }

  // ---- Grabación ----
  const guion = (d) => { const s = document.createElement('script'); s.src = Ruta(d); return new Promise((ok, mal) => { s.onload = ok; s.onerror = () => mal(new Error('sin ' + d)); document.head.append(s); }); };
  const respira = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  async function elige(L, C) { for (const x of L) try { const r = await C.isConfigSupported(x); if (r.supported) return x; } catch (e) { /* el siguiente */ } return null; }
  // Qué puede hacer este navegador: { modo: 'rapido' | 'directo', video, audio } o null.
  async function capaz(vertical) {
    const [w, h] = vertical ? [1080, 1920] : [1920, 1080], b = { width: w, height: h, framerate: FPS, bitrate: 6e6 }, tr = window.MediaRecorder && ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    if (window.VideoEncoder && window.VideoFrame) {
      const video = await elige([...['avc1.640028', 'avc1.4d0028', 'avc1.42e028'].map((codec) => Object.assign({ codec, avc: { format: 'avc' } }, b)), Object.assign({ codec: 'vp09.00.40.08' }, b)], VideoEncoder);
      const audio = window.AudioEncoder ? await elige(['mp4a.40.2', 'opus'].map((codec) => ({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })), AudioEncoder) : null;
      // sin AAC, un MP4 grabado en directo con AAC lo admiten más redes que uno con Opus
      if (video && !(tr && tr.includes('mp4a') && (!audio || audio.codec === 'opus'))) return { modo: 'rapido', video, audio };
    }
    return tr && HTMLCanvasElement.prototype.captureStream ? { modo: 'directo', tipo: tr } : null;
  }

  // Crea el vídeo. op: { avance(0..1), corta(): bool, muestra(canvas) }. Devuelve { blob, ext, dur, sinSonido }.
  async function crea(o, op) {
    const C = await capaz(o.vertical); if (!C) throw new Error('sin-codec'); const hz = [FX.hz, FX.hz2]; FX.hz = 30; FX.hz2 = 30;
    try {
      const S = new Pelicula(o, true); for (const _ of S.guion()) void _; const dur = S.marca, n = ceil(dur * FPS - 1e-6); if (op.corta()) return null;
      let son = null; try { son = await Sonido.mezclaVideo(S.fx, S.pistas, dur); } catch (e) { console.warn('El vídeo va sin sonido:', e); } if (op.corta()) return null;
      const P = new Pelicula(o); P.mide(); if (op.muestra) op.muestra(P.c); const r = await (C.modo === 'rapido' ? rapido : directo)(P, C, son, n, dur, op); return r && Object.assign(r, { dur, sinSonido: !son });
    } finally { [FX.hz, FX.hz2] = hz; }
  }
  async function rapido(P, C, son, n, dur, op) {
    if (!window.Mp4Muxer) await guion('js/lib/mp4-muxer.js'); const { video: V } = C, A = son && C.audio, hevc = V.codec.startsWith('avc') ? 'avc' : 'vp9'; let fallo = null; const mal = (e) => { fallo = fallo || e; };
    const M = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: hevc, width: V.width, height: V.height, frameRate: FPS }, audio: A ? { codec: A.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: 2, sampleRate: 48000 } : undefined });
    const ve = new VideoEncoder({ output: (c, m) => M.addVideoChunk(c, m), error: mal }); ve.configure(V); let ae = null, q = 0; if (A) { ae = new AudioEncoder({ output: (c, m) => M.addAudioChunk(c, m), error: mal }); ae.configure(A); }
    const suena = (hasta) => { const F = 4800, L = son.length; while (ae && q < L && q / 48000 < hasta) { const k = min(F, L - q), d = new Float32Array(k * 2); d.set(son.getChannelData(0).subarray(q, q + k), 0); d.set(son.getChannelData(1).subarray(q, q + k), k); const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: k, numberOfChannels: 2, timestamp: round(q / 48000 * 1e6), data: d }); ae.encode(x); x.close(); q += k; } };
    const G = P.guion(); let ya = performance.now();
    try {
      for (let i = 0; i < n; i++) {
        if (G.next().done) break; const f = new VideoFrame(P.c, { timestamp: round(i / FPS * 1e6), duration: round(1e6 / FPS) }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close(); suena((i + 1) / FPS + 0.2);
        while (ve.encodeQueueSize > 6 && !fallo) await new Promise((r) => setTimeout(r, 4)); if (fallo) throw fallo; if (performance.now() - ya > 24) { op.avance(i / n); await respira(); ya = performance.now(); if (op.corta()) return null; }
      }
      suena(dur + 1); await ve.flush(); if (ae) await ae.flush(); if (fallo) throw fallo; M.finalize(); op.avance(1); return { blob: new Blob([M.target.buffer], { type: 'video/mp4' }), ext: 'mp4', aac: !A || A.codec !== 'opus' };
    } finally { G.return(); for (const e of [ve, ae]) if (e && e.state !== 'closed') e.close(); }
  }
  // Tiempo real: la página debe seguir a la vista mientras graba.
  function directo(P, C, son, n, dur, op) {
    return new Promise((ok, mal) => {
      const st = P.c.captureStream(FPS), ctx = son && Sonido.contexto(); let fuente = null; if (ctx) { const d = ctx.createMediaStreamDestination(); fuente = ctx.createBufferSource(); fuente.buffer = son; fuente.connect(d); st.addTrack(d.stream.getAudioTracks()[0]); }
      const R = new MediaRecorder(st, { mimeType: C.tipo, videoBitsPerSecond: 8e6, audioBitsPerSecond: 160000 }), L = [], G = P.guion(); let corta = false; R.ondataavailable = (e) => { if (e.data.size) L.push(e.data); }; R.onerror = (e) => { corta = true; mal(e.error || new Error('grabadora')); };
      R.onstop = () => { G.return(); for (const x of st.getTracks()) x.stop(); if (fuente) try { fuente.stop(); } catch (e) { /* ya paró */ } ok(corta ? null : { blob: new Blob(L, { type: C.tipo.split(';')[0] }), ext: C.tipo.includes('mp4') ? 'mp4' : 'webm', aac: C.tipo.includes('mp4a') }); };
      G.next(); R.start(1000); if (fuente) fuente.start(); const t0 = performance.now(); const va = () => { if (R.state === 'inactive') return; const t = (performance.now() - t0) / 1000; if (op.corta() || document.hidden) { corta = true; R.stop(); return; } try { P.paso = max(0.001, t - P.t); if (t >= dur || G.next().done) { op.avance(1); R.stop(); return; } } catch (e) { corta = true; mal(e); R.stop(); return; } op.avance(t / dur); requestAnimationFrame(va); }; requestAnimationFrame(va);
    });
  }
  window.Video = { capaz, crea, Pelicula, FPS }; void sin; void PI;
})();
