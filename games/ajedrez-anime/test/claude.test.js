// Pruebas del rival Claude con una capacidad `sample` simulada: consigna, lectura de la respuesta y corrección.
'use strict';
const assert = require('assert'), Aj = require('../js/ajedrez.js'); let n = 0; const bien = (t) => { n++; console.log('ok', n, '-', t); };
let guion = [], vistas = [];
globalThis.claude = { use: async (c) => (c === 'sample' ? async (chat, op) => { vistas.push({ chat: JSON.parse(JSON.stringify(chat)), op }); const r = guion.shift(); if (r instanceof Error) throw r; return r; } : null) };
const Claude = require('../js/claude.js'), juego = (...U) => { const j = new Aj.Juego(), S = []; for (const u of U) { const m = j.deUci(u); assert(m, u); S.push(j.san(m, false)); j.haz(m); } return [j, S]; };
(async () => {
  assert.strictEqual(await Claude.disponible(), true); assert.strictEqual(Claude.lista, true); bien('detecta que Claude puede jugar');
  const [j, S] = juego('e2e4', 'e7e5', 'g1f3'), c = Claude.consigna(j, S, 'es');
  assert(c.includes(j.fen()) && c.includes('1. e4 e5 2. Nf3') && c.includes('b8c6 (Nc6)') && c.includes('as Black') && c.includes('Spanish')); for (const m of j.legales()) assert(c.includes(j.uci(m) + ' (')); bien('la consigna lleva posición, historial y todas las jugadas legales');
  const lee = (t, g = j) => { const q = Claude.interpreta(t, g); return [q.m ? g.uci(q.m) : '', q.frase]; };
  assert.deepStrictEqual(lee('{"jugada":"b8c6","frase":"¡A la carga!"}'), ['b8c6', '¡A la carga!']); assert.deepStrictEqual(lee('Claro:\n```json\n{"jugada":"B8C6","frase":" Ya \\n voy "}\n```'), ['b8c6', 'Ya voy']);
  assert.deepStrictEqual(lee('{"jugada":"Nc6"}'), ['b8c6', '']); assert.deepStrictEqual(lee('{"jugada":"b8-c6","frase":7}'), ['b8c6', '']); assert.deepStrictEqual(lee('Juego g8f6 y ya'), ['g8f6', '']);
  for (const t of ['', null, '{"jugada":"e2e4"}', '{"jugada":null}', 'no sé', '{"jugada":"b8']) assert.deepStrictEqual(lee(t)[0], '', String(t)); assert.strictEqual(lee('{"jugada":"b8c6","frase":"' + 'x'.repeat(400) + '"}')[1].length, 140);
  const k = new Aj.Juego('8/P6k/8/8/8/8/8/K7 w - - 0 1'); assert.strictEqual(lee('{"jugada":"a7a8q"}', k)[0], 'a7a8q'); assert.strictEqual(lee('{"jugada":"a8=N"}', k)[0], 'a7a8n'); bien('entiende JSON, UCI y SAN, y rechaza lo ilegal');
  guion = [{ text: '{"jugada":"e2e4","frase":"x"}' }, { text: '{"jugada":"d7d5","frase":"Ahora sí"}', modelApplied: 'claude-sonnet-5-6' }]; vistas = []; const ac = new AbortController();
  let r = await Claude.juega(j, S, { modelo: 'claude-fable-5-2', idioma: 'es', signal: ac.signal }); assert.strictEqual(j.uci(r.m), 'd7d5'); assert.strictEqual(r.frase, 'Ahora sí'); assert.strictEqual(Claude.nombre(r.aplicado), 'Sonnet 5.6');
  assert.strictEqual(vistas.length, 2); assert.deepStrictEqual(vistas[1].chat.map((x) => x.role), ['user', 'assistant', 'user']); assert.strictEqual(vistas[0].op.model, 'claude-fable-5-2'); assert.strictEqual(vistas[0].op.cache, false); assert.strictEqual(vistas[0].op.signal, ac.signal); bien('corrige una jugada ilegal una sola vez y dice qué modelo respondió');
  guion = [{ text: 'a' }, { text: 'b' }, { text: 'c' }]; vistas = []; r = await Claude.juega(j, S, { modelo: 'x', idioma: 'en' }); assert.strictEqual(r.m, 0); assert.strictEqual(vistas.length, 2); assert.strictEqual(vistas[0].op.model, 'claude-opus-5-6'); bien('tras dos respuestas imposibles se rinde sin insistir');
  guion = [Object.assign(new Error('x'), { code: 'rate_limited' })]; vistas = []; await assert.rejects(Claude.juega(j, S, { modelo: 'x', idioma: 'es' }), { code: 'rate_limited' }); assert.strictEqual(vistas.length, 1); assert(Claude.negado('not_granted') && !Claude.negado('rate_limited')); bien('un error de la cuenta no se reintenta solo');
  assert.strictEqual(Claude.nombre('claude-opus-5-5'), 'Opus 5.5'); assert.strictEqual(Claude.nombre('claude-haiku-4-5-20251001'), 'Haiku 4.5'); assert.strictEqual(Claude.nombre('claude-opus-5-6[1m]'), 'Opus 5.6'); assert.strictEqual(Claude.nombre(undefined), ''); assert.strictEqual(Claude.nombre('<b>'), ''); bien('nombres de modelo');
  assert.deepStrictEqual(Claude.respuesta('no sé').acepta, false); assert.strictEqual(Claude.respuesta('').acepta, false); guion = [{ text: '{"acepta":true,"frase":"Buen combate"}' }]; r = await Claude.tablas(j, S, { modelo: 'x', idioma: 'es' }); assert.deepStrictEqual(r, { acepta: true, frase: 'Buen combate' });
  guion = [{ text: '{"acepta":"true","frase":"x"}' }]; assert.strictEqual((await Claude.tablas(j, S, { modelo: 'x', idioma: 'es' })).acepta, false); guion = [Object.assign(new Error('x'), { code: 'rate_limited' })]; await assert.rejects(Claude.tablas(j, S, { modelo: 'x', idioma: 'es' }), { code: 'rate_limited' }); bien('Claude responde a las tablas y, ante la duda, no las acepta');
})().catch((e) => { console.error(e); process.exit(1); });
