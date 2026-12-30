// Audio: efectos con Web Audio (sincronizados por el instante del golpe) y música en streaming con cruces suaves.
(function () {
  'use strict';
  const BASE = 'audio/', M = window.SONIDOS;
  let ctx = null, bus = null, volFx = 0.9, volMus = 0.6, mudo = false;
  const bufs = {}, pistas = {};
  let actual = null, agachado = 1;

  function arranca() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.16;
      bus = ctx.createGain(); bus.connect(comp); comp.connect(ctx.destination);
      aplica();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  const aplica = () => { if (bus) bus.gain.setTargetAtTime(mudo ? 0 : volFx, ctx.currentTime, 0.02); if (actual) mezcla(); };

  async function carga(n) {
    if (bufs[n] || !M[n]) return bufs[n];
    bufs[n] = 'cargando';
    try {
      const r = await fetch(Ruta(BASE + n + '.mp3'));
      if (!r.ok) throw new Error(r.status);
      bufs[n] = await ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      const a = new Audio(Ruta(BASE + n + '.mp3')); a.preload = 'auto'; bufs[n] = { html: a };   // respaldo sin fetch
    }
    return bufs[n];
  }
  // Añade un sonido calculado en el momento (las voces): muestras mono, frecuencia, ganancia y pico.
  function registra(n, y, fm, g, p) { if (!ctx) return; const b = ctx.createBuffer(1, y.length, fm); b.getChannelData(0).set(y); bufs[n] = b; M[n] = { g, p, d: y.length / fm }; }
  // Carga todos los efectos en segundo plano tras el primer toque.
  async function precarga() { arranca(); if (!ctx) return; const L = Object.keys(M); for (let i = 0; i < L.length; i += 6) await Promise.all(L.slice(i, i + 6).map(carga)); }

  // Toca un efecto. `retraso` en s; con `golpe` el pico cae justo en ese retraso.
  function toca(n, op) {
    op = op || {};
    const m = M[n];
    if (!m || mudo || !ctx) return;
    const b = bufs[n], v = (op.v == null ? 1 : op.v) * m.g, rate = op.r || 1;
    if (!b || b === 'cargando') { carga(n); return; }
    let en = op.retraso || 0, desde = 0;
    if (op.golpe) { en -= m.p / rate; if (en < 0) { desde = -en * rate; en = 0; } }
    if (b.html) { const a = b.html.cloneNode(); a.volume = Math.min(1, v * volFx); a.playbackRate = rate; a.currentTime = desde; setTimeout(() => a.play().catch(() => {}), en * 1000); return; }
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = v;
    let fin = g;
    if (op.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = op.pan; g.connect(p); fin = p; }
    s.connect(g); fin.connect(bus); s.start(ctx.currentTime + en, desde);
    vivos.add(s); s.onended = () => vivos.delete(s);
  }
  const vivos = new Set();
  const calla = () => { for (const s of vivos) { try { s.stop(); } catch (e) { /* ya terminó */ } } vivos.clear(); };

  function pista(n) {
    if (pistas[n]) return pistas[n];
    const a = new Audio(Ruta(BASE + n + '.mp3')); a.preload = 'auto';
    return (pistas[n] = { a, v: 0, meta: 0, n });
  }
  let reloj = 0;
  function mezcla() {
    if (reloj) return;
    reloj = setInterval(() => {
      let quieto = true;
      for (const p of Object.values(pistas)) {
        const meta = p.meta * (p.fijo ? 1 : agachado), paso = p.fijo ? 0.2 : 0.045;
        p.v += Math.max(-paso, Math.min(paso, meta - p.v));
        p.a.volume = Math.max(0, Math.min(1, mudo ? 0 : p.v * volMus));
        if (p.v <= 0.001 && !p.meta && !p.a.paused) p.a.pause();
        if (Math.abs(meta - p.v) > 0.001 || (p.bucle && !p.a.paused)) quieto = false;
        // bucle con salto cruzado al principio de la pista
        const L = window.BUCLES[p.n]; if (p.bucle && p.meta && L && p.a.currentTime >= L + 0.1) p.a.currentTime -= L;
        else if (p.bucle && p.meta && !L && p.a.duration && p.a.currentTime > p.a.duration - 0.35) { p.a.currentTime = p.inicio || 0; p.a.play().catch(() => {}); }
      }
      if (quieto) { clearInterval(reloj); reloj = 0; }
    }, 50);
  }
  function musica(n, op) {
    op = op || {};
    if (actual === n && !op.reinicia) return;
    for (const p of Object.values(pistas)) p.meta = 0;
    actual = n;
    if (n) {
      const p = pista(n);
      p.meta = op.v == null ? 1 : op.v; p.bucle = op.bucle !== false; p.inicio = op.inicio || 0; p.fijo = !!op.ya;
      if (op.reinicia || p.a.paused) { try { p.a.currentTime = op.desde || 0; } catch (e) { /* aún sin metadatos */ } }
      if (op.ya) p.v = p.meta;
      p.a.volume = mudo ? 0 : p.v * volMus;
      p.a.play().catch(() => { if (actual === n) actual = null; });
    }
    mezcla();
  }
  // Baja la música del tablero mientras suena un duelo.
  const agacha = (v) => { agachado = v; mezcla(); };
  function golpeMusical(n, v) { const p = pista(n); p.meta = v == null ? 1 : v; p.fijo = true; p.bucle = false; p.v = p.meta; try { p.a.currentTime = 0; } catch (e) { /* aún sin metadatos */ } p.a.volume = mudo ? 0 : Math.min(1, p.v * volMus * 1.25); p.a.play().catch(() => {}); mezcla(); }
  const cortaGolpe = () => { for (const [n, p] of Object.entries(pistas)) if (n.startsWith('duelo')) { p.meta = 0; p.fijo = false; } mezcla(); };

  // Mezcla fuera de tiempo real el sonido de un vídeo. fx: [t, nombre, volumen, ritmo, golpe]; pistas: { n, t, dur, v, desde, cola }.
  async function mezclaVideo(fx, musicas, dur) {
    arranca(); const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C || !ctx) return null; const fm = 48000, o = new C(2, Math.ceil(dur * fm), fm), comp = o.createDynamicsCompressor(), sal = o.createGain(); comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.16; sal.gain.value = 0.68; sal.connect(comp); comp.connect(o.destination);
    const N = [...new Set(fx.map((f) => f[1]))]; for (const n of N) if (bufs[n] === 'cargando') bufs[n] = null; await Promise.all(N.map(carga));
    for (const [t, n, v, r, golpe] of fx) { const b = bufs[n], m = M[n]; if (!m || !b || !b.duration) continue; const s = o.createBufferSource(), g = o.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v * m.g; s.connect(g); g.connect(sal); const en = golpe ? t - m.p / r : t; s.start(Math.max(0, en), en < 0 ? -en * r : 0); }
    const duelos = musicas.filter((x) => x.n.startsWith('duelo')), B = {}; await Promise.all([...new Set(musicas.map((x) => x.n))].map(async (n) => { const r = await fetch(Ruta(BASE + n + '.mp3')); if (r.ok) B[n] = await ctx.decodeAudioData(await r.arrayBuffer()); }));
    for (const x of musicas) {
      if (!B[x.n]) continue; const s = o.createBufferSource(), g = o.createGain(), fin = x.t + x.dur, q = x.cola || 0.3; s.buffer = B[x.n]; s.loop = !x.n.startsWith('duelo'); if (window.BUCLES[x.n]) { s.loopStart = 0.2; s.loopEnd = 0.2 + window.BUCLES[x.n]; } s.connect(g); g.connect(o.destination); const v = x.v * 0.42, G = g.gain; G.setValueAtTime(v, x.t);
      if (window.BUCLES[x.n]) for (const d of duelos) { G.setValueAtTime(v, Math.max(x.t, d.t - 0.12)); G.linearRampToValueAtTime(v * 0.06, d.t); G.setValueAtTime(v * 0.06, d.t + d.dur - 0.1); G.linearRampToValueAtTime(v, d.t + d.dur + 0.35); }
      G.setValueAtTime(v, Math.max(x.t, fin - q)); G.linearRampToValueAtTime(0.0001, fin);
      s.start(x.t, x.desde); s.stop(Math.min(dur, fin));
    }
    return o.startRendering();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { for (const p of Object.values(pistas)) { p.sigue = !p.a.paused; p.a.pause(); } if (ctx) ctx.suspend(); }
    else { for (const p of Object.values(pistas)) if (p.sigue && p.meta) p.a.play().catch(() => {}); if (ctx) ctx.resume(); }
  });

  window.Sonido = {
    arranca, precarga, registra, toca, calla, musica, agacha, golpeMusical, cortaGolpe, mezclaVideo, contexto: () => ctx,
    precargaMusica: (L) => L.forEach(pista),
    volumen(fx, mus) { if (fx != null) volFx = fx; if (mus != null) volMus = mus; aplica(); mezcla(); },
    mudo(v) { if (v == null) return mudo; mudo = v; aplica(); mezcla(); return mudo; },
    get listo() { return !!ctx; }, get actual() { return actual; },
  };
})();
