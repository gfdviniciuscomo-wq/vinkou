// Sons e músicas do Vinkou, todos feitos na hora por código. Nada gravado, nada copiado.
let C = null, saida, fimSom, musGanho, efGanho, eco, ruidoBuf, volume = { geral: .8, musica: .7 }, tocando = null, relogio = 0, pedida = null;
const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);

export const estadoSom = () => C?.state ?? 'desligado';
export function ligarSom() {
  if (!C) {
    try { C = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; saida = C.createGain(); fimSom = comp; saida.connect(comp).connect(C.destination);
    musGanho = C.createGain(); efGanho = C.createGain(); musGanho.connect(saida); efGanho.connect(saida); mudarVolume(volume);
    ruidoBuf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); { const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    eco = C.createConvolver(); { const n = C.sampleRate * 1.6 | 0, b = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v += ((Math.random() * 2 - 1) - v) * .5; d[i] = v * (1 - i / n) ** 3.2; } } eco.buffer = b; } const eg = C.createGain(); eg.gain.value = .32; eco.connect(eg).connect(saida);
    setInterval(agendar, 60);
  }
  if (C.state !== 'running') C.resume().catch(() => {}); if (pedida) { const p = pedida; pedida = null; musica(p); }
}
for (const ev of ['keydown', 'pointerdown', 'pointerup', 'touchend']) addEventListener(ev, ligarSom, { passive: true }); // no celular só vale quando o dedo sai da tela
export function mudarVolume(v) { Object.assign(volume, v); if (!C) return; const g = volume.geral ** 1.6; saida.gain.setTargetAtTime(g * .9, C.currentTime, .03); musGanho.gain.setTargetAtTime(volume.musica ** 1.4 * .5, C.currentTime, .1); efGanho.gain.setTargetAtTime(.8, C.currentTime, .03); }
addEventListener('visibilitychange', () => { if (!C) return; document.hidden ? C.suspend() : C.resume(); });

// ---------- instrumentos ----------
function env(t, a, d, pico, fim = .0001) { const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(fim, t + a + d); return g; }
function osc(tipo, f, t, dur, alvo, f2, curva = 'exp') { const o = C.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) curva === 'exp' ? o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur) : o.frequency.linearRampToValueAtTime(f2, t + dur); o.connect(alvo); o.start(t); o.stop(t + dur + .05); return o; }
function filtro(tipo, f, q = 1) { const b = C.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; }
function chiado(t, dur, alvo) { const s = C.createBufferSource(); s.buffer = ruidoBuf; s.loop = true; s.connect(alvo); s.start(t, Math.random()); s.stop(t + dur + .05); return s; }
const I = {
  sino(m, t, d, v, D) { const g = env(t, .004, Math.max(.5, d * 1.6), v * .5); g.connect(D); g.connect(eco); osc('sine', hz(m), t, d * 1.6 + .5, g); const h = env(t, .002, .22, v * .22); h.connect(D); osc('sine', hz(m) * 3.01, t, .25, h); },
  flauta(m, t, d, v, D) { const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .42, t + .05); g.gain.setValueAtTime(v * .36, t + d * .8); g.gain.linearRampToValueAtTime(.0001, t + d + .08); g.connect(D); g.connect(eco); const o = osc('triangle', hz(m), t, d + .1, g), l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * .008, t + .25); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + .15); },
  corda(m, t, d, v, D) { const f = filtro('lowpass', 2600, 1); f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + .35); const g = env(t, .003, Math.max(.28, d), v * .3); f.connect(g); g.connect(D); g.connect(eco); osc('sawtooth', hz(m), t, d + .3, f); osc('triangle', hz(m) * 1.003, t, d + .3, f); },
  baixo(m, t, d, v, D) { const f = filtro('lowpass', 520, 2), g = env(t, .008, d * .95, v * .62); f.connect(g).connect(D); osc('sawtooth', hz(m), t, d, f); osc('sine', hz(m), t, d, g); },
  cama(m, t, d, v, D) { const f = filtro('lowpass', 1100, .5), g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .1, t + d * .35); g.gain.linearRampToValueAtTime(.0001, t + d * 1.12); f.connect(g); g.connect(D); g.connect(eco); for (const q of [.996, 1.004]) osc('sawtooth', hz(m) * q, t, d * 1.12, f); },
  metal(m, t, d, v, D) { const f = filtro('lowpass', 1800, 2); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2900, t + .06); f.frequency.exponentialRampToValueAtTime(1300, t + d + .1); const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .26, t + .02); g.gain.setValueAtTime(v * .2, t + d * .75); g.gain.linearRampToValueAtTime(.0001, t + d + .06); f.connect(g); g.connect(D); g.connect(eco); osc('sawtooth', hz(m), t, d + .1, f); osc('square', hz(m) * .5, t, d + .1, f); },
  bumbo(_, t, d, v, D) { const g = env(t, .002, .22, v * .95); g.connect(D); osc('sine', 135, t, .2, g, 42); },
  caixa(_, t, d, v, D) { const f = filtro('highpass', 1300), g = env(t, .001, .13, v * .3); f.connect(g).connect(D); chiado(t, .15, f); const h = env(t, .001, .08, v * .3); h.connect(D); osc('triangle', 210, t, .08, h, 130); },
  prato(_, t, d, v, D) { const f = filtro('highpass', 7200), g = env(t, .001, .045, v * .13); f.connect(g).connect(D); chiado(t, .06, f); },
  tambor(m, t, d, v, D) { const g = env(t, .003, .4, v * .8); g.connect(D); g.connect(eco); osc('sine', hz(m) * 1.6, t, .35, g, hz(m) * .9); },
};
// ---------- músicas: cada letra é uma colcheia; número = grau da escala, "." segura, "-" silêncio ----------
const MAIOR = [0, 2, 4, 5, 7, 9, 11], MENOR = [0, 2, 3, 5, 7, 8, 10];
const T = {
  vila: { bpm: 92, tom: 60, esc: MAIOR, acordes: [0, 3, 4, 0, 5, 3, 1, 4], arp: '1-3-5-3-', arpI: 'corda', baixo: '1...5...',
    mel: ['5..36.5.', '4.6.8...', '7.5.4.2.', '3.....--', '8.7.6.5.', '6.4.6...', '4.3.2.4.', '5.....--', '5..36.5.', '4.6.8.9.', 'A.9.8.7.', '8.....--', '6.8.A.8.', '9.8.6.4.', '5.4.3.2.', '1.....--'], melI: 'flauta', prato: '--x---x-', cama: 1 },
  campo: { bpm: 116, tom: 55, esc: MAIOR, acordes: [0, 4, 5, 3, 0, 4, 3, 4, 5, 3, 0, 4, 5, 3, 4, 0], arp: '1-3-5-8-', arpI: 'corda', baixo: '1.1.5.1.',
    mel: ['8...5.8.', '9...7.5.', '8.A.C...', 'B.A.8...', '8...5.8.', '9.B.D...', 'C.B.A.8.', '9.....--', 'C...A.8.', 'B...A.6.', 'A.9.8.5.', '7.8.9...', 'C...A.8.', 'B.A.8.6.', '9.8.7.9.', '8.....--'], melI: 'flauta', prato: 'x-x-x-xx', bumbo: 'x---x---', caixa: '----x---', cama: 1 },
  luta: { bpm: 152, tom: 52, esc: MENOR, acordes: [0, 0, 5, 6, 0, 0, 3, 4, 5, 6, 0, 0, 5, 6, 4, 4], arp: '1-8-5-8-', arpI: 'corda', baixo: '11-11-15',
    mel: ['8.8-A.B.', 'C...B.A.', 'A.8-A.C.', 'D...B...', '8.8-A.B.', 'C.E.C...', 'D.C.B.A.', 'B.....--', 'E.D.C.A.', 'D.C.B.9.', 'C...A.8.', 'A.B.C...', 'E.D.C.A.', 'D.E.F...', 'E.D.C.B.', 'B.....--'], melI: 'metal', prato: 'x-xxx-xx', bumbo: 'x--x-x--', caixa: '--x---x-' },
  guardiao: { bpm: 126, tom: 45, esc: MENOR, acordes: [0, 0, 5, 4, 0, 0, 1, 4, 3, 3, 0, 0, 5, 5, 4, 4], arp: '8-9-8-5-', arpI: 'corda', baixo: '1-11-1-2',
    mel: ['C.....B.', 'C...9...', 'D.....C.', 'B.......', 'C.....E.', 'F...E...', 'D...B...', 'E.....--', 'F.....E.', 'D...F...', 'E.....C.', '9.......', 'D.....C.', 'B...D...', 'E.......', '7.....--'], melI: 'metal', prato: '--x---x-', bumbo: 'x-x---x-', caixa: '----x---', tambor: 'x--x--x-', cama: 1 },
  sombria: { bpm: 80, tom: 50, esc: MENOR, acordes: [0, 5, 0, 1, 3, 5, 4, 4], arp: '1---5---', arpI: 'sino', baixo: '1.......', mel: ['8.....7.', '6...5...', '8...9.8.', '6.......', 'A.....9.', '8...6...', '7...5...', '4.....--'], melI: 'flauta', cama: 1 },
  chefe: { bpm: 138, tom: 47, esc: MENOR, acordes: [0, 0, 1, 0, 5, 5, 4, 4, 0, 0, 1, 1, 3, 5, 4, 4], arp: '8-9-8-C-', arpI: 'corda', baixo: '1-1-12-1',
    mel: ['C...B.C.', 'D.....C.', 'F...E.D.', 'C.......', 'A...C.E.', 'F.E.D...', 'B...D...', 'E.....--', 'C.C.D.E.', 'F.....E.', 'D.E.D.B.', 'C.......', 'A.C.F...', 'E.D.C...', 'B...9...', '7.....--'], melI: 'metal', prato: 'x-x-x-xx', bumbo: 'x--xx---', caixa: '----x---', tambor: 'x-----x-', cama: 1 },
  sereno: { bpm: 72, tom: 62, esc: MAIOR, acordes: [0, 5, 3, 4], arp: '1-5-8-5-', arpI: 'sino', baixo: '1.......', mel: ['5...8...', 'C...A...', 'A...8...', '9.......'], melI: 'flauta', cama: 1 },
};
const grau = (s, g) => s.tom + s.esc[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7), num = c => parseInt(c, 16) - 1;
/** Troca a música com passagem suave. null = silêncio. */
export function musica(nome) {
  if (!C || C.state !== 'running') { pedida = nome; if (!C) return; }
  if (tocando?.nome === nome) return; const t = C.currentTime; if (tocando) { const g = tocando.g; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .7); setTimeout(() => g.disconnect(), 2500); }
  if (!nome || !T[nome]) { tocando = null; return; } const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + .5); g.connect(musGanho); tocando = { nome, s: T[nome], g, passo: 0, prox: t + .12 };
}
export const musicaAtual = () => tocando?.nome || pedida;
function agendar() {
  if (!tocando || C.state !== 'running') return; const m = tocando, s = m.s, c = 30 / s.bpm; if (m.prox < C.currentTime - .5) m.prox = C.currentTime + .05;
  while (m.prox < C.currentTime + .25) {
    const i = m.passo % 8, comp = m.passo >> 3, t = m.prox, D = m.g, ac = s.acordes[comp % s.acordes.length], volta = Math.floor(comp / s.mel.length), dur = (str, k) => { let n = 1; while (k + n < 8 && str[k + n] === '.') n++; return n * c; };
    if (i === 0 && s.cama) for (const g of [0, 2, 4]) I.cama(grau(s, ac + g) + (s.tom < 50 ? 12 : 0), t, c * 8, .8, D);
    const a = s.arp[i]; if (a !== '-' && a !== '.') I[s.arpI](grau(s, ac + num(a)) + (s.tom < 50 ? 12 : 0), t, c * 1.5, .42, D);
    const b = s.baixo[i]; if (b !== '-' && b !== '.') I.baixo(grau(s, ac + num(b)) - (s.tom > 56 ? 24 : s.tom > 50 ? 12 : 0), t, dur(s.baixo, i) * .92, .6, D);
    const l = s.mel[comp % s.mel.length], n = l[i]; if (n !== '-' && n !== '.' && !(volta % 3 === 2 && comp % 8 < 4)) I[s.melI](grau(s, num(n)) + (s.tom < 50 ? 12 : 0), t, dur(l, i) * .95, .62, D);
    for (const k of ['prato', 'bumbo', 'caixa', 'tambor']) if (s[k]?.[i] === 'x') I[k](40, t, c, i ? .75 : 1, D);
    m.passo++; m.prox += c;
  }
}
/** Abaixa a música por um instante para um momento especial. */
export function abafar(seg = 2, ate = .15) { if (!C || !tocando) return; const g = tocando.g.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(ate, t + .15); g.setValueAtTime(ate, t + seg); g.linearRampToValueAtTime(1, t + seg + .8); }

// ---------- música da evolução ----------
// Uma peça só, escrita em segundos da cena: os três golpes caem em 3, 4 e 5 s, os detalhes em 7, 7,75 e 8,5 e o estouro em 10 s.
const EVO = (() => {
  const N = [], n = (t, i, m, d, v) => { for (const x of [m].flat()) N.push([t, i, x, d, v]); };
  n(0, 'cama', [38, 50, 57, 62], 2.1, .9); n(2, 'cama', [46, 53, 58, 65], 1.05, 1);
  [62, 69, 74, 77, 76, 81, 86, 89].forEach((m, k) => n(.35 + k * .2, 'sino', m, .5, .22 + k * .035)); n(2, 'sino', [74, 81, 86, 90], 1.4, .4); n(2, 'tambor', 38, .5, .9); n(2, 'bumbo', 0, 0, .7);
  [2.5, 2.75].forEach((t, k) => n(t, 'tambor', 38 + k * 2, .3, .5 + k * .2));
  // os três golpes: acordes que sobem um degrau
  [[3, [50, 57, 62, 65], 26], [4, [53, 60, 65, 69], 29], [5, [55, 62, 67, 71, 74], 31]].forEach(([t, ac, b], k) => { n(t, 'metal', ac, k > 1 ? .9 : .42, .6 + k * .16); n(t, 'bumbo', 0, 0, 1 + k * .12); n(t, 'tambor', b + 12, .5, .8 + k * .15); n(t, 'baixo', b + 12, .85, .7 + k * .1); if (k < 2) for (let j = 0; j < 6; j++) n(t + .25 + j * .125, 'corda', ac[j % ac.length] + 12, .12, .3 + j * .05); n(t + .75, 'tambor', 36 + k * 2, .2, .45); });
  // girando: cordas correndo, baixo e bumbo
  [[5.5, [58, 62, 65], 34], [6, [58, 62, 65], 34], [6.5, [60, 64, 67], 36], [7, [62, 65, 69], 38], [7.75, [65, 69, 72], 41], [8.5, [67, 71, 74], 43]].forEach(([t, ac, b], k) => { const d = k < 3 ? .5 : .75; n(t, 'baixo', b, d * .9, .7); n(t, 'bumbo', 0, 0, .8 + k * .04); if (k > 2) { n(t, 'metal', ac, .4, .62 + k * .04); n(t, 'sino', ac[2] + 24, .5, .32); n(t + .5, 'tambor', b + 5, .2, .6); } else n(t + .25, 'caixa', 0, 0, .55); for (let j = 0; j < d * 8; j++) n(t + j * .125, 'corda', ac[j % 3] + 12 + (j % 4 === 3 ? 12 : 0), .12, .36 + k * .035); });
  // a silhueta cresce em três ondas: tambores e um canto curto que sobe
  [[5.5, 70, 33], [6, 72, 36], [6.5, 76, 40]].forEach(([t, m, b], k) => { n(t, 'metal', [m - 12, m - 5], .42, .5 + k * .1); n(t, 'metal', m, .4, .5); n(t, 'tambor', b, .4, .85 + k * .1); n(t + .25, 'tambor', b + 3, .2, .55 + k * .1); n(t + .375, 'tambor', b + 5, .2, .5 + k * .1); n(t, 'cama', [m - 24, m - 12, m - 5], .55, 1.2); });
  [[7, 74, .45], [7.5, 77, .22], [7.75, 81, .45], [8.25, 79, .22], [8.5, 83, .6]].forEach(([t, m, d]) => n(t, 'metal', m, d, .5));
  // subida até o estouro e um instante de silêncio
  n(9.25, 'cama', [45, 57, 61, 64, 69], .62, 1.8); [9.25, 9.5, 9.75].forEach((t, k) => { n(t, 'tambor', 38 + k * 3, .25, .9 + k * .15); n(t, 'metal', [57 + k * 4, 64 + k * 4], .2, .5 + k * .1); }); for (let k = 0; k < 9; k++) { n(9.25 + k * .0625, 'caixa', 0, 0, .25 + k * .08); n(9.25 + k * .0625, 'corda', 69 + [0, 4, 7][k % 3] + (k / 3 | 0) * 4, .08, .3 + k * .04); }
  // estouro: tom maior, melodia da vitória
  n(10, 'bumbo', 0, 0, 1.3); n(10, 'tambor', 38, .8, 1.1); n(10, 'metal', [50, 57, 62, 66, 69], .9, .85); n(10, 'baixo', 38, .95, .9); n(10, 'cama', [50, 57, 62, 66], 1.1, 1.3); n(10, 'sino', [86, 90, 93], 1.2, .4);
  [[10, 78, .42], [10.5, 81, .23], [10.75, 83, .23], [11, 86, .7], [11.75, 85, .22], [12, 88, .22], [12.25, 90, 1.1]].forEach(([t, m, d]) => { n(t, 'metal', m, d, .62); n(t, 'metal', m - 12, d, .4); n(t, 'sino', m, d, .3); });
  [[11, [55, 59, 62, 67], 31], [11.75, [57, 61, 64, 69], 33], [12.25, [50, 57, 62, 66, 69], 38]].forEach(([t, ac, b], k) => { const d = [.7, .45, 1.5][k]; n(t, 'metal', ac, Math.min(1, d), .6); n(t, 'cama', ac, d, 1.3); n(t, 'baixo', b, d, .8); n(t, 'bumbo', 0, 0, 1); n(t, 'tambor', b + 7, .4, .8); }); for (let j = 0; j < 9; j++) n(10.25 + j * .25, 'prato', 0, 0, j % 2 ? .7 : 1);
  return N.sort((a, b) => a[0] - b[0]);
})();
// elo rápido da linha de formas: 3 s, pancada em 1 e forma nova em 2; cada um sobe um tom e ganha instrumentos
const ELO = (() => { const N = [], n = (t, i, m, d, v, min = 0) => { for (const x of [m].flat()) N.push([t, i, x, d, v, min]); };
  for (let j = 0; j < 24; j++) n(j * .125, 'corda', [62, 65, 69, 74, 69, 65][j % 6] + (j > 7 && j < 16 ? 5 : j > 15 ? 7 : 0), .12, .3 + (j % 4 ? 0 : .12)); for (let j = 0; j < 6; j++) { n(j * .5, 'bumbo', 0, 0, .75); n(j * .5 + .25, 'prato', 0, 0, .8, 1); n(j * .5 + .25, 'caixa', 0, 0, .45, 2); }
  n(0, 'baixo', 38, .9, .7); n(1, 'baixo', 43, .9, .8); n(2, 'baixo', 45, .9, .8); n(0, 'cama', [50, 57, 62], 1, 1.1); n(1, 'metal', [55, 62, 67, 70], .55, .65); n(1, 'tambor', 40, .5, 1); [1.5, 1.625, 1.75, 1.875].forEach((t, k) => n(t, 'tambor', 40 + k * 2, .2, .5 + k * .14)); n(2, 'metal', [57, 61, 64, 69], .8, .7); n(2, 'tambor', 45, .5, 1); n(2, 'sino', [81, 85, 88], .9, .35); [[2, 76, .22], [2.25, 81, .22], [2.5, 83, .45]].forEach(([t, m, d]) => { n(t, 'metal', m, d, .5); n(t, 'metal', m - 12, d, .35, 1); }); n(2.75, 'tambor', 42, .2, .7, 1);
  return N.sort((a, b) => a[0] - b[0]); })();
// cada sentimento toca no seu tom e com o seu instrumento cantando por cima
const EVO_JEITO = { coragem: [0, 'metal'], verdade: [-2, 'flauta'], amizade: [3, 'corda'], forca: [-4, 'metal'], alegria: [5, 'corda'], liberdade: [2, 'flauta'], paz: [-1, 'sino'], sabedoria: [1, 'sino'], esperanca: [4, 'flauta'], sonho: [-3, 'sino'] };
/** Música que segue o relógio da cena: chame passo(t) a cada quadro. Se a cena para, ela para junto. */
export function trilhaEvolucao(id) {
  musica(null); let i = 0, g = null, e = 0, en = -1; const [tomE, canta] = EVO_JEITO[id] || EVO_JEITO.coragem;
  return {
    /** Elo n (de total) da linha de formas, no segundo s dele. */
    elo(n, s, total) {
      if (!C || C.state !== 'running') return; if (!g) { g = C.createGain(); g.gain.value = 1.15; g.connect(musGanho); } if (n !== en) { en = n; e = 0; }
      for (; e < ELO.length && ELO[e][0] < s + .12; e++) { const [q, ins, m, d, v, min] = ELO[e]; if (n < min || q < s - .3) continue; const c = ins === 'metal' && m > 72 && canta !== 'metal' ? canta : ins; I[c](m + tomE - (total - 1 - n) * 2 - 2, C.currentTime + Math.max(.004, q - s), d, v * (.8 + n * .12) * (c === 'sino' && c !== ins ? 1.5 : 1), g); }
    },
    passo(t) {
      if (!C || C.state !== 'running') { while (i < EVO.length && EVO[i][0] < t) i++; return; } if (!g) { g = C.createGain(); g.gain.value = 1.15; g.connect(musGanho); }
      for (; i < EVO.length && EVO[i][0] < t + .12; i++) { const [q, ins, m, d, v] = EVO[i], quando = C.currentTime + Math.max(.004, q - t); if (q < t - .3) continue; const s = ins === 'metal' && m > 72 && canta !== 'metal' ? canta : ins; I[s](m + tomE, quando, d, v * (s === 'sino' && s !== ins ? 1.5 : 1), g); }
    },
    parar(seg = .5) { if (!g) return; const t = C.currentTime, x = g; g = null; i = EVO.length; x.gain.setValueAtTime(x.gain.value, t); x.gain.linearRampToValueAtTime(0, t + seg); setTimeout(() => x.disconnect(), seg * 1000 + 400); },
  };
}

// ---------- efeitos ----------
const nota = (m, t, d = .2, v = .5, i = 'sino') => I[i](m, t, d, v, efGanho);
function sopro(t, d, f1, f2, v, q = 1.2, tipo = 'bandpass') { const f = filtro(tipo, f1, q); f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d); const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.exponentialRampToValueAtTime(.0001, t + d); f.connect(g); g.connect(efGanho); g.connect(eco); chiado(t, d, f); }
function tom(tipo, f1, f2, t, d, v) { const g = env(t, .006, d, v); g.connect(efGanho); osc(tipo, f1, t, d, g, f2); return g; }
// voz de cada Vinkou: altura e jeito
const VOZ = { coragem: [520, 1.35, 'square'], verdade: [700, .8, 'sine'], amizade: [600, 1.2, 'triangle'], forca: [240, .8, 'sawtooth'], alegria: [880, 1.6, 'square'], liberdade: [990, 1.4, 'triangle'], paz: [460, .92, 'triangle'], sabedoria: [420, 1.12, 'sine'], esperanca: [820, 1.25, 'sine'], sonho: [390, .7, 'sine'], vazio: [82, .6, 'sawtooth'], medo: [170, .7, 'triangle'], raiva: [105, .75, 'sawtooth'], pesadelo: [230, .6, 'sine'] };
const E = {
  clique: t => { tom('triangle', 660, 880, t, .07, .22); }, foco: t => { tom('triangle', 520, 560, t, .04, .1); }, volta: t => { tom('triangle', 620, 420, t, .09, .2); },
  confirma: t => { nota(72, t, .15, .5); nota(79, t + .09, .3, .5); }, abre: t => { nota(67, t, .12, .35); nota(74, t + .07, .2, .35); }, nega: t => { tom('triangle', 300, 210, t, .18, .25); },
  quique: (t, f = 1) => { tom('sine', rnd(300, 340) * f, 520 * f, t, .07, .06); }, passo: t => sopro(t, .05, 700, 300, .05), pouso: t => { sopro(t, .12, 500, 160, .16); tom('sine', 130, 60, t, .1, .18); }, pulo: t => { tom('sine', 260, 470, t, .11, .09); },
  mato: t => { sopro(t, .22, 3200, 5200, .1, .8); sopro(t + .14, .18, 4200, 2600, .07, .8); },
  balanca: t => { tom('triangle', 190, 240, t, .09, .35); tom('triangle', 240, 170, t + .13, .1, .3); sopro(t, .1, 1800, 900, .05); },
  racha: t => { for (let i = 0; i < 6; i++) sopro(t + i * .035 + rnd(0, .02), .03, rnd(2400, 5200), 1500, .3, 3); }, 
  nasce: t => { sopro(t, .5, 900, 7000, .22, .7); [72, 76, 79, 84, 88, 91].forEach((n, i) => nota(n, t + .05 + i * .06, .5, .4)); }, brilho: t => { [84, 88, 91, 96].forEach((n, i) => nota(n + (Math.random() > .5 ? 0 : 3), t + i * .05, .25, .16)); },
  preparo: t => { tom('sine', 170, 300, t, .22, .16); }, aviso: t => { tom('square', 440, 445, t, .09, .1); tom('square', 660, 665, t + .12, .13, .1); }, investida: t => { sopro(t, .22, 500, 2400, .26, 1); }, bola: t => { sopro(t, .2, 1100, 320, .32, 1.4); tom('sine', 230, 520, t, .16, .22); },
  impacto: (t, f = 1) => { tom('sine', 190, 46, t, .16 + f * .08, .55 * Math.min(1.5, f)); sopro(t, .1 + f * .05, 2600, 300, .42 * Math.min(1.4, f), .7); tom('square', 320, 90, t, .06, .12); }, fraco: t => { tom('sine', 260, 120, t, .09, .25); sopro(t, .06, 1400, 500, .16); },
  rebate: (t, f = 1) => { tom('square', 1500, 240, t, .05, .3 * f); tom('sine', 240, 52, t, .16, .75 * f); sopro(t, .06, 5200, 1400, .6 * f, .7); nota(86, t + .02, .35, .3, 'metal'); sopro(t + .05, .3, 900, 3600, .2, 2); }, defesa: t => { tom('triangle', 300, 420, t, .07, .14); sopro(t, .06, 1500, 900, .08); },
  desvia: t => { sopro(t, .2, 700, 3200, .22, 1.6); tom('triangle', 480, 920, t, .13, .15); }, errou: t => sopro(t, .16, 2400, 900, .12), tonto: t => { for (let i = 0; i < 4; i++) tom('sine', 720 - i * 60, 900 - i * 60, t + i * .11, .1, .12); }, cura: t => { [67, 71, 74, 79].forEach((n, i) => nota(n, t + i * .08, .4, .28)); }, escudo: t => { nota(62, t, .7, .35); nota(69, t + .03, .7, .3); nota(81, t + .08, .5, .15); }, pronto: t => { nota(91, t, .1, .12); }, vinculo: t => { [74, 78, 81, 86].forEach((n, i) => nota(n, t + i * .055, .5, .32)); },
  cai: t => { tom('triangle', 420, 90, t, .55, .3); tom('sine', 110, 50, t + .5, .2, .4); }, xp: (t, f = 0) => { tom('triangle', 420 + f * 480, 440 + f * 500, t, .05, .07); },
  nivel: t => { [67, 72, 76, 79].forEach((n, i) => { nota(n, t + i * .09, .3, .5); nota(n + 12, t + i * .09, .3, .2, 'flauta'); }); [72, 76, 79, 84].forEach(n => nota(n, t + .42, 1, .3)); }, golpeNovo: t => { [76, 83, 88].forEach((n, i) => nota(n, t + i * .1, .6, .4)); },
  vitoria: t => { [[60, 0], [64, .12], [67, .24], [72, .36], [69, .6], [71, .72], [72, .84], [76, .96]].forEach(([n, d]) => { nota(n + 12, t + d, d > .9 ? 1 : .16, .55, 'metal'); nota(n, t + d, d > .9 ? 1 : .16, .4, 'metal'); }); [60, 64, 67].forEach(n => nota(n, t + .96, 1.4, .8, 'cama')); I.bumbo(0, t, 0, .8, efGanho); I.bumbo(0, t + .96, 0, 1, efGanho); }, derrota: t => { [67, 64, 62, 60].forEach((n, i) => nota(n, t + i * .26, .5, .35, 'flauta')); },
  carga: t => { const d = 2.6; tom('sawtooth', 70, 420, t, d, .16); sopro(t, d, 200, 5200, .2, .9); for (let i = 0; i < 26; i++) nota(60 + [0, 4, 7, 12][i % 4] + Math.floor(i / 4) * 2, t + i * .1, .2, .1 + i * .012); }, vinkar: t => { [60, 67, 72, 76].forEach(n => { nota(n, t, 1.2, .6, 'metal'); nota(n + 12, t, 1.4, .35); }); I.bumbo(0, t, 0, 1.2, efGanho); sopro(t, .8, 6000, 500, .3, .6); },
  desenha: t => { sopro(t, 1.7, 700, 5200, .1, 3); tom('sine', 110, 330, t, 1.7, .1); }, acende: t => { sopro(t, .7, 5200, 500, .24, .6); tom('sine', 70, 48, t, .6, .45); }, junta: (t, f = 1) => { sopro(t, .42, 260, 3600, .2 * f, 1.1); tom('sawtooth', 80 * f, 300 * f, t, .4, .07); }, bate: (t, f = 1) => { E.impacto(t, 1 + f * .9); tom('sine', 88, 30, t, .55, .5 + f * .35); sopro(t + .03, .5, 1700, 220, .22 * f, .6); }, vira: t => { sopro(t, .3, 900, 5200, .14, 1.6); nota(90, t, .5, .16); }, estoura: t => { E.impacto(t, 2); tom('sine', 72, 26, t, 1.1, .8); sopro(t, 1.7, 9000, 400, .4, .5); for (let i = 0; i < 16; i++) nota(rnd(88, 104) | 0, t + .04 + i * .05 + rnd(0, .03), .3, .2 - i * .009); },
  evoluiu: t => { E.impacto(t, 1.8); sopro(t, 1.6, 8000, 300, .4, .5); [[60, 0], [67, 0], [72, 0], [64, .35], [71, .35], [76, .35], [67, .7], [74, .7], [79, .7], [72, 1.05], [76, 1.05], [79, 1.05], [84, 1.05]].forEach(([n, d]) => { nota(n, t + d, d > 1 ? 2.2 : .32, .5, 'metal'); nota(n + 12, t + d, 1.2, .25); }); },
  rugido: t => { const f = filtro('lowpass', 900, 4), g = env(t, .12, 1.5, .55); f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1200, t + .5); f.frequency.linearRampToValueAtTime(200, t + 1.6); f.connect(g); g.connect(efGanho); g.connect(eco); osc('sawtooth', 72, t, 1.6, f, 44); osc('sawtooth', 109, t, 1.6, f, 60); chiado(t, 1.6, f); }, passoPesado: t => { tom('sine', 90, 34, t, .3, .7); sopro(t, .25, 400, 90, .3, .7); },
  onda: t => { sopro(t, 5, 200, 4200, .22, .5); [48, 55, 60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { nota(n, t + i * .3, 3, .9, 'cama'); nota(n + 12, t + i * .3, 1.4, .3); }); },
  // poderes dos sentimentos
  coragem: t => { sopro(t, .9, 300, 1500, .5, .6); tom('sawtooth', 90, 190, t, .6, .16); }, verdade: t => { sopro(t, 1, 900, 280, .42, .8); for (let i = 0; i < 5; i++) tom('sine', rnd(400, 700), rnd(900, 1400), t + i * .09, .1, .14); }, amizade: t => { [67, 71, 74, 79, 83].forEach((n, i) => nota(n, t + i * .06, .3, .35, 'corda')); sopro(t, .6, 2500, 4200, .16); }, forca: t => { tom('sine', 80, 30, t, .8, .7); sopro(t, .8, 300, 80, .5, .5); for (let i = 0; i < 5; i++) sopro(t + i * .08, .08, rnd(500, 1200), 200, .25); }, alegria: t => { for (let i = 0; i < 7; i++) { tom('square', rnd(900, 2600), rnd(200, 600), t + i * .05, .05, .14); sopro(t + i * .05, .04, 6000, 2000, .25); } }, liberdade: t => { sopro(t, 1.1, 350, 1900, .5, 2.2); sopro(t + .1, 1, 700, 2600, .25, 3); }, paz: t => { [91, 88, 95, 86, 98].forEach((n, i) => nota(n, t + i * .07, .7, .3)); sopro(t, .7, 5000, 8000, .15); }, sabedoria: t => { for (let i = 0; i < 6; i++) { tom('triangle', 1250 - i * 40, 1200, t + i * .07, .09, .16); nota(76 + i * 2, t + i * .07, .2, .22); } }, esperanca: t => { [72, 76, 79, 84, 88].forEach((n, i) => { nota(n, t + i * .05, 1.1, .3); nota(n, t + i * .05, .8, .25, 'flauta'); }); }, sonho: t => { tom('sine', 330, 150, t, 1, .3); tom('sine', 335, 146, t, 1, .3); [63, 66, 69, 75].forEach((n, i) => nota(n, t + i * .11, .8, .22)); }, vazio: t => { tom('sawtooth', 60, 28, t, 1, .4); sopro(t, 1, 1200, 90, .4, .5); },
};
const ultimo = {};
/** Toca um efeito pelo nome. */
export function som(nome, a) { if (!C || C.state !== 'running' || !E[nome]) return; const t = C.currentTime; if (t - (ultimo[nome] || -1) < .035) return; ultimo[nome] = t; E[nome](t + .005, a); }
/** Voz do Vinkou: 'oi', 'forte', 'ai', 'feliz'. */
export function voz(especie, tipo = 'oi', alto = 1) {
  if (!C || C.state !== 'running') return; const [f, k, w] = VOZ[especie] || VOZ.coragem, t = C.currentTime + .005, v = (w === 'sine' || w === 'triangle' ? .26 : .09) * alto, filt = filtro('lowpass', f * 5, 1), g = C.createGain(); filt.connect(g).connect(efGanho); const s = (a, b, i, d) => { const e = env(t + i, .012, d, v); e.connect(filt); osc(w, f * a, t + i, d, e, f * b); };
  if (tipo === 'oi') { s(1, k, 0, .1); s(k, k * 1.25, .12, .13); } else if (tipo === 'forte') { s(.8, 1.5 * Math.max(1, k), 0, .2); } else if (tipo === 'ai') { s(1.5, .7, 0, .16); } else if (tipo === 'feliz') { s(1, 1.3, 0, .08); s(1.25, 1.6, .1, .08); s(1.6, 2, .2, .16); } else { s(1, .8, 0, .2); }
}
/** Saída dos efeitos e a caixa de instrumentos, para golpes-som.js. */
export const oficina = () => ({ C, efGanho, eco, tom, sopro, nota });
export const contexto = () => C, noFinal = () => fimSom; // noFinal: só para gravar o som nos testes
