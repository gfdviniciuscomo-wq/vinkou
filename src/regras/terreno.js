// Forma do chão. Só números: nada de tela nem de three.js.
import { ruido, fractal, suave, mistura } from './ruido.js';

export const LADO = 300, CELULAS = 240, PASSO = LADO / CELULAS, MEIO = LADO / 2;
export const NIVEL_MAR = 0, NIVEL_LAGO = 2.25;
export const VILA = { x: 0, z: 0, raio: 15 };
export const LAGO = { x: 62, z: -28, raio: 25 };
export const TREINO = { x: -72, z: 30, raio: 13, y: 3.2 };
export const CAVERNA = { x: -22, boca: -77, fundo: -95, y: 4.2, meia: 2.7 };
/** Espaços planos e abertos ao lado dos caminhos, onde cabe uma luta (uns 12 m). */
export const CLAREIRAS = [[27, -21], [-24, -46], [-43, 6], [11, 50], [38, 38], [84, 44], [2, 80]].map(([x, z]) => ({ x, z, raio: 6.5 }));

export const CAMINHOS = [
  [[9, -5], [20, -10], [30, -10], [38, -14.5]],                              // lago
  [[-3, -11], [-7, -26], [-15, -42], [-17, -56], [-22, -68], [-22, -80]],     // caverna
  [[-11, 5], [-24, 11], [-38, 13], [-50, 22], [-62, 28]],                    // treino
  [[1, 12], [3, 28], [-3, 46], [4, 64], [8, 84], [8, 98]],                   // praia
  [[9, 8], [20, 18], [36, 27], [50, 44], [64, 52], [82, 50]],                // campo
];
function segmento(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  let t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
export function distCaminho(x, z) {
  let d = 99;
  for (const c of CAMINHOS) for (let i = 0; i < c.length - 1; i++) d = Math.min(d, segmento(x, z, c[i], c[i + 1]));
  return d;
}
export const distLago = (x, z) => Math.hypot((x - LAGO.x) * .92, z - LAGO.z) + (ruido(x / 11 + 5, z / 11) - .5) * 9;
/** Distância até a borda da clareira mais próxima (negativa = dentro). */
export const distClareira = (x, z) => CLAREIRAS.reduce((m, c) => Math.min(m, Math.hypot(x - c.x, z - c.z) - c.raio), 99);

function base(x, z) {
  const d = Math.hypot(x, z) + (ruido(x / 34 + 40, z / 34) - .5) * 26;
  let y = d > 118 ? mistura(0, -8, suave(118, 146, d)) : mistura(0, 2.6, suave(118, 98, d));
  const terra = suave(116, 88, d);
  y += terra * (fractal(x / 48 + 9, z / 48 + 3, 3) - .42) * 9;
  y = Math.max(y, terra * 1.9 + (1 - terra) * y);
  // morro do norte, que fecha o mundo
  const nx = x + (ruido(x / 16, z / 16 + 60) - .5) * 16, nz = z + (ruido(x / 13 + 80, z / 13) - .5) * 15;
  const e = 1 - Math.hypot((nx + 4) / 112, (nz + 113) / 38);
  const recuo = suave(13, 27, Math.hypot(x - CAVERNA.x, z + 82)); // o morro recua onde fica a boca da caverna
  y += recuo * suave(0, .5, e) * (19 + fractal(x / 22, z / 22 + 11, 4) * 26) + recuo * suave(.02, .3, e) * (1 - Math.abs(fractal(x / 9 + 5, z / 9, 2) * 2 - 1) - .6) * 9;
  const borda = Math.hypot(x, z); if (borda > 122) y = mistura(y, -8, suave(124, 142, borda)); // depois do morro também vem o mar
  // lugares planos
  const plano = (cx, cz, r0, r1, alt) => { y = mistura(y, alt, suave(r1, r0, Math.hypot(x - cx, z - cz))); };
  plano(VILA.x, VILA.z, 31, 50, 3);
  plano(TREINO.x, TREINO.z, 16, 30, TREINO.y);
  plano(CAVERNA.x, -67, 7, 17, CAVERNA.y);
  // lago
  const dl = distLago(x, z);
  y = mistura(y, 2.95, suave(38, 27, dl)); y -= 4.6 * suave(25.5, 9, dl);
  // corredor da caverna
  if (z < -66 && z > -101) {
    const t = suave(CAVERNA.meia + 2.2, CAVERNA.meia + .4, Math.abs(x - CAVERNA.x)) * suave(-98, -96, z);
    y = mistura(y, CAVERNA.y, t);
  }
  return y;
}
for (const c of CLAREIRAS) c.y = base(c.x, c.z);
function formula(x, z) {
  let y = base(x, z);
  for (const c of CLAREIRAS) { const d = Math.hypot(x - c.x, z - c.z); if (d < 14) y = mistura(y, c.y, suave(14, c.raio, d)); }
  return y;
}

const N = CELULAS + 1;
export const GRADE = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) GRADE[j * N + i] = formula(i * PASSO - MEIO, j * PASSO - MEIO);

/** Altura do chão, igual à malha desenhada (mesmos triângulos). */
export function altura(x, z) {
  let u = (x + MEIO) / PASSO, v = (z + MEIO) / PASSO;
  u = u < 0 ? 0 : u > CELULAS - .001 ? CELULAS - .001 : u; v = v < 0 ? 0 : v > CELULAS - .001 ? CELULAS - .001 : v;
  const i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * N + i;
  const a = GRADE[k], b = GRADE[k + 1], c = GRADE[k + N], d = GRADE[k + N + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
/** Quanto o chão sobe por metro, em x e z. */
export function inclinacao(x, z, s = { x: 0, z: 0 }) {
  const e = .6;
  s.x = (altura(x + e, z) - altura(x - e, z)) / (2 * e); s.z = (altura(x, z + e) - altura(x, z - e)) / (2 * e);
  return s;
}
export const nivelAgua = (x, z) => Math.hypot(x - LAGO.x, z - LAGO.z) < 40 ? NIVEL_LAGO : NIVEL_MAR;
export const profundidade = (x, z) => nivelAgua(x, z) - altura(x, z);
