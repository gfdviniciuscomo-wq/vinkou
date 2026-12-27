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

// ---------- ilha do mal ----------
// Fica no mar ao sul da praia, com uma grade de alturas só dela: o resto do mundo não muda em nada.
export const ILHA = { x: 8, z: 194, raio: 45, x0: -52, z0: 140, larg: 120, comp: 110, nx: 96, nz: 88 };
/** A ponte vai da praia (z0) até a ilha (z1). larg: metade da largura. */
export const PONTE = { x: 8, z0: 110, z1: 151, larg: 1.5 };
export const CHEGADA = { x: 8, z: 155.5, raio: 5, y: 1.7 };
/** Onde fica a roda de cada chefe (o resto dele está em luta/chefes.js). */
export const ARENAS = [{ id: 'medo', x: -17, z: 182, raio: 8.5, y: 2.5 }, { id: 'raiva', x: 34, z: 193, raio: 8.5, y: 3.3 }, { id: 'pesadelo', x: 7, z: 221, raio: 8.5, y: 4.8 }];
export const TRILHAS = [[[8, 148], [8, 163], [6, 171], [-3, 176], [-11, 180]], [[6, 171], [14, 178], [22, 186], [29, 191]], [[6, 171], [9, 186], [6, 200], [7, 215]]];
export const distTrilha = (x, z) => { let d = 99; for (const c of TRILHAS) for (let i = 0; i < c.length - 1; i++) d = Math.min(d, segmento(x, z, c[i], c[i + 1])); return d; };
export const distArena = (x, z) => ARENAS.reduce((m, c) => Math.min(m, Math.hypot(x - c.x, z - c.z) - c.raio), 99);
export const naIlha = (x, z) => z > ILHA.z0 && z < ILHA.z0 + ILHA.comp && x > ILHA.x0 && x < ILHA.x0 + ILHA.larg;
function soloDaIlha(x, z) {
  const dx = x - ILHA.x, dz = z - ILHA.z, d = Math.hypot(dx, dz) + (ruido(x / 13 + 70, z / 13 + 21) - .5) * 10; let y = mistura(1.9, -8, suave(37, 52, d));
  const terra = suave(43, 32, d), tri = distTrilha(x, z); y += terra * (fractal(x / 24 + 31, z / 24 + 5, 3) - .3) * 5; y = Math.max(y, terra * 1.3 + (1 - terra) * y);
  // dentes de pedra na beira do mar, menos na chegada
  const serra = suave(26, 35, d) * suave(47, 40, d) * suave(20, 34, Math.hypot(x - 8, z - 152)) * suave(.42, .62, ruido(x / 8 + 11, z / 8 + 90)); y += serra * (6 + fractal(x / 5, z / 5 + 7, 2) * 9) * suave(4, 8, tri);
  for (const a of ARENAS) y = mistura(y, a.y, suave(a.raio + 6, a.raio + .5, Math.hypot(x - a.x, z - a.z)));
  y = mistura(y, CHEGADA.y, suave(9, 5, Math.hypot(x - CHEGADA.x, z - CHEGADA.z))); if (tri < 5) y = mistura(y, trilhaY(x, z), suave(5, 2, tri)); return y;
}
/** Altura do caminho: sobe devagar entre a chegada e as arenas. */
function trilhaY(x, z) { let s = 0, w = 0; for (const p of [{ ...CHEGADA, raio: 0 }, ...ARENAS, { x: 6, z: 171, y: 2.1 }, { x: 8, z: 148, y: .5 }]) { const k = 1 / (Math.hypot(x - p.x, z - p.z) ** 3 + 1); s += p.y * k; w += k; } return s / w; }
const IN = ILHA.nx + 1; export const GRADE_ILHA = new Float32Array(IN * (ILHA.nz + 1));
for (let j = 0; j <= ILHA.nz; j++) for (let i = 0; i <= ILHA.nx; i++) GRADE_ILHA[j * IN + i] = soloDaIlha(ILHA.x0 + i * PASSO, ILHA.z0 + j * PASSO);

/** Altura do chão, igual à malha desenhada (mesmos triângulos). */
export function altura(x, z) {
  if (naIlha(x, z)) { const u = (x - ILHA.x0) / PASSO, v = (z - ILHA.z0) / PASSO, i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * IN + i, a = GRADE_ILHA[k], b = GRADE_ILHA[k + 1], c = GRADE_ILHA[k + IN], d = GRADE_ILHA[k + IN + 1]; return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz); }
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
