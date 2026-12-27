// Sons dos golpes das formas grandes: corte de lâmina, peso, chamado da arma, trovão e o final do Vínculo. Tudo por código.
// Usa a mesma saída de efeitos de som.js (oficina), então obedece ao volume. Sem ela, cai nos sons que já existem.
import * as S from './som.js';
const rnd = (a, b) => a + Math.random() * (b - a), ultimo = {};
const R = {
  corte: ({ tom, sopro }, t, f) => { sopro(t, .16, 900, 6200, .3 * f, 2.2); tom('triangle', 1500, 420, t + .02, .12, .1 * f); sopro(t + .07, .14, 5200, 1400, .16 * f, 3); },
  peso: ({ tom, sopro }, t, f) => { tom('sine', 105, 30, t, .5 + f * .2, .6 * f); sopro(t, .4, 900, 120, .34 * f, .6); tom('square', 180, 50, t, .07, .12 * f); },
  chama: ({ tom, sopro, nota }, t, f) => { sopro(t, .55, 300, 2600, .12 * f, 1.4); [0, 7, 12].forEach((n, i) => nota(50 + n, t + i * .05, .7, .22 * f, 'metal')); tom('sine', 60, 120, t, .5, .2 * f); },
  trovao: ({ tom, sopro }, t, f) => { for (let i = 0; i < 5; i++) { sopro(t + i * .045 + rnd(0, .02), .05, rnd(5000, 8000), 1200, .3 * f); tom('square', rnd(1400, 2600), 200, t + i * .05, .04, .07 * f); } tom('sine', 90, 34, t + .05, .8, .4 * f); },
  gelo: ({ nota, sopro }, t, f) => { [88, 95, 91, 98, 103].forEach((n, i) => nota(n, t + i * .045, .4, .13 * f)); sopro(t, .2, 6000, 2600, .16 * f, 2); },
  final: ({ tom, sopro, nota }, t, f) => { tom('sine', 78, 24, t, 1.5, .8 * f); tom('sawtooth', 120, 36, t, .5, .16 * f); sopro(t, 1.8, 8000, 250, .36 * f, .5); [48, 55, 60, 67, 72].forEach((n, i) => nota(n, t + .02 + i * .03, 1.4, .34 * f, 'metal')); for (let i = 0; i < 9; i++) nota(rnd(84, 101) | 0, t + .25 + i * .07, .4, .1 * f); },
};
const RESERVA = { corte: 'investida', peso: 'bate', chama: 'junta', trovao: 'alegria', gelo: 'brilho', final: 'estoura' };
/** Toca um som de golpe. f: força, 1 é o normal. */
export function somDeGolpe(nome, f = 1) {
  const o = S.oficina?.(); if (!o?.C) { if (!S.oficina) S.som(RESERVA[nome]); return; } if (o.C.state !== 'running') return; const t = o.C.currentTime; if (t - (ultimo[nome] || -1) < .05) return; ultimo[nome] = t; R[nome](o, t + .005, Math.min(1.5, f));
}
export { som } from './som.js';
