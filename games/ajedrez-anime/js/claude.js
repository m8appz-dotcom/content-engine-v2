// Rival Claude: solo existe cuando el juego se abre como artifact y quien juega da permiso.
// Usa la capacidad `sample` de la página: cada jugada es una consulta con el uso de Claude de quien juega.
(function (raiz) {
  'use strict';
  // `tier` es el nivel de reserva si la cuenta no puede usar ese modelo.
  const MODELOS = [
    { id: 'claude-fable-5-2', nombre: 'Fable 5.2', tier: 'complex' },
    { id: 'claude-opus-5-6', nombre: 'Opus 5.6', tier: 'complex' },
    { id: 'claude-sonnet-5-6', nombre: 'Sonnet 5.6', tier: 'default' },
    { id: 'claude-haiku-5-5', nombre: 'Haiku 5.5', tier: 'quick' },
  ];
  const NEGADO = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  let sample = null, busca = null;

  // Promesa de si Claude puede jugar aquí. Puede tardar: el menú se dibuja sin esperar.
  function disponible() {
    return busca || (busca = (async () => { try { sample = raiz.claude && raiz.claude.use ? (await raiz.claude.use('sample')) || null : null; } catch (e) { sample = null; } return !!sample; })());
  }
  const modelo = (id) => MODELOS.find((m) => m.id === id) || MODELOS[1];
  // 'claude-opus-5-5' → 'Opus 5.5'. Devuelve '' si no parece un modelo.
  function nombre(id) {
    const m = MODELOS.find((x) => id && String(id).startsWith(x.id)); if (m) return m.nombre;
    const q = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(String(id || '')); return q ? q[1][0].toUpperCase() + q[1].slice(1) + ' ' + q[2] + (q[3] ? '.' + q[3] : '') : '';
  }

  function tablero(j) {
    const L = ['  a b c d e f g h'], n = ['', 'P', 'N', 'B', 'R', 'Q', 'K'];
    for (let r = 0; r < 8; r++) { let s = 8 - r + ' '; for (let c = 0; c < 8; c++) { const v = j.b[r * 16 + c]; s += (v ? (v > 0 ? n[v] : n[-v].toLowerCase()) : '.') + ' '; } L.push(s.trimEnd()); }
    return L.join('\n');
  }
  // j: partida en la posición actual. sans: jugadas en notación inglesa. idioma: el de la frase.
  function consigna(j, sans, idioma) {
    const blancas = j.t > 0, yo = blancas ? 'White' : 'Black', H = []; for (let i = 0; i < sans.length; i += 2) H.push(i / 2 + 1 + '. ' + sans[i] + (sans[i + 1] ? ' ' + sans[i + 1] : ''));
    return [
      `You are playing a game of chess as ${yo} against a person. Play to win. Before you choose, check what your opponent threatens, which of your pieces are undefended, and every check, capture and threat you have.`,
      `FEN: ${j.fen()}`, `Board (uppercase = White, lowercase = Black, rank 8 on top):\n${tablero(j)}`,
      `Moves so far: ${H.join(' ') || 'none, this is the first move.'}`,
      `Your legal moves, as UCI (SAN): ${j.legales().map((m) => `${j.uci(m)} (${j.san(m, false)})`).join(', ')}`,
      `Reply with only this JSON and nothing else: {"jugada":"<one UCI move copied from the list>","frase":"<one line of at most 12 words, in ${idioma === 'es' ? 'Spanish' : 'English'}, spoken by the commander of the ${blancas ? 'white' : 'black'} army of an anime chess game, reacting to the position; good sportsmanship, no move notation>"}`,
    ].join('\n\n');
  }
  // Busca la jugada en la respuesta: JSON, UCI suelto o SAN. Solo vale si es legal.
  function interpreta(texto, j) {
    let u = '', f = ''; const s = String(texto || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) try { const o = JSON.parse(s.slice(a, b + 1)); u = o.jugada; f = o.frase; } catch (e) { /* se intenta por texto */ }
    if (!u) { const q = /"jugada"\s*:\s*"([^"]+)"/.exec(s) || /\b([a-h][1-8][a-h][1-8][qrbn]?)\b/i.exec(s); u = q ? q[1] : ''; }
    u = String(u || '').trim(); const L = j.legales(), pela = (x) => x.replace(/[+#!?]/g, ''), uc = u.toLowerCase().replace(/[^a-h1-8qrbn]/g, '');
    const m = L.find((x) => j.uci(x) === uc) || L.find((x) => pela(j.san(x, false)) === pela(u)) || 0;
    return { m, dicho: u, frase: typeof f === 'string' ? f.replace(/\s+/g, ' ').trim().slice(0, 140) : '' };
  }
  // Pide una jugada. Devuelve { m, frase, aplicado } o { m: 0 } si falla dos veces. Rechaza con { code }.
  async function juega(j, sans, op) {
    const M = modelo(op.modelo), chat = [{ role: 'user', content: consigna(j, sans, op.idioma) }]; let aplicado = '';
    for (let i = 0; i < 2; i++) {
      const r = await sample(chat, { model: M.id, modelTier: M.tier, cache: false, signal: op.signal }); aplicado = r.modelApplied || aplicado;
      const q = interpreta(r.text, j); if (q.m) return { m: q.m, frase: q.frase, aplicado };
      chat.push({ role: 'assistant', content: r.text || '(empty)' }, { role: 'user', content: `"${q.dicho || 'That'}" is not one of your legal moves. Copy one UCI move from the list and reply with the same JSON.` });
    }
    return { m: 0, frase: '', aplicado };
  }
  // Le propone tablas. Devuelve { acepta, frase }.
  async function tablas(j, sans, op) {
    const M = modelo(op.modelo), mio = j.t > 0 ? 'Black' : 'White', H = []; for (let i = 0; i < sans.length; i += 2) H.push(i / 2 + 1 + '. ' + sans[i] + (sans[i + 1] ? ' ' + sans[i + 1] : ''));
    const r = await sample([{ role: 'user', content: [`You are playing a game of chess as ${mio} against a person, and they have just offered you a draw. Accept only if your position is not better than theirs or the game is heading for a draw. Decline if you have winning chances.`, `FEN: ${j.fen()}`, `Board (uppercase = White, lowercase = Black, rank 8 on top):\n${tablero(j)}`, `Moves so far: ${H.join(' ')}`, `Reply with only this JSON and nothing else: {"acepta":true or false,"frase":"<one line of at most 12 words, in ${op.idioma === 'es' ? 'Spanish' : 'English'}, spoken by the commander of the ${mio === 'White' ? 'white' : 'black'} army of an anime chess game, answering the offer; good sportsmanship>"}`].join('\n\n') }], { model: M.id, modelTier: M.tier, cache: false, signal: op.signal });
    return respuesta(r.text);
  }
  // Ante la duda, no hay tablas.
  function respuesta(texto) {
    const s = String(texto || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); let o = {}; if (a >= 0 && b > a) try { o = JSON.parse(s.slice(a, b + 1)) || {}; } catch (e) { o = {}; }
    return { acepta: o.acepta === true, frase: typeof o.frase === 'string' ? o.frase.replace(/\s+/g, ' ').trim().slice(0, 140) : '' };
  }
  const API = { MODELOS, tablas, respuesta, disponible, modelo, nombre, consigna, interpreta, juega, negado: (c) => NEGADO.includes(c), get lista() { return !!sample; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Claude = API;
})(typeof window !== 'undefined' ? window : globalThis);
