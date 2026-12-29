// A Ilha dos Espelhos, primeira parte: a Praia de Vidro. Só números: forma do chão, lugares, pessoas, missões e colisores.
// A Floresta de Cristal e o Palácio dos Espelhos vêm depois, a oeste, atrás da passagem fechada (PASSAGEM_E).
import { ruido, fractal, suave, mistura, sorteio } from './ruido.js';

const PASSO = 1.25, X = -680, Z = 260; // o mesmo passo de terreno.js; o meio da ilha
const em = (dx, dz) => ({ x: X + dx, z: Z + dz });
/** Nível para poder desembarcar (o Pesadelo também tem de estar vencido). */
export const NIVEL_ESPELHOS = 100;
export const ESPELHOS = { x: X, z: Z, raio: 45, x0: X - 60, z0: Z - 55, larg: 120, comp: 110, nx: 96, nz: 88 };
/** O item de TERRAS (terreno.js). Fica longe e em outra direção: nunca se veem duas terras ao mesmo tempo. */
export const TERRA_ESPELHOS = { id: 'espelhos', nome: 'Ilha dos Espelhos', x: X, z: Z, some: [215, 330], alto: 30, preco: 300, cais: { ...em(41.6, 0), rot: Math.PI / 2, comp: 14.4, larg: 1.4, y: 1.25, lado: 1 } };
export const CHEGADA_E = { ...em(37.5, 0), raio: 5, y: 1.7, rumo: -Math.PI / 2 };
/** O salão de espelho no chão, onde a Mentira espera. */
export const ARENA_E = { id: 'mentira', ...em(-12, 4), raio: 9, y: 2.6 };
/** A passagem para as próximas partes: um espelho enorme encostado na falésia. rot: para onde ele olha. */
export const PASSAGEM_E = { ...em(-29.5, 4), rot: Math.PI / 2, y: 3.2, larg: 5.2, alto: 8 };
export const TRILHAS_E = [[[46, 0], [30, 0], [16, -1], [4, 2], [-3, 3]], [[25, 0], [24, -8]], [[24, 0], [23, 9]], [[8, 1], [-2, -8], [-5, -12]], [[-21, 4], [-28, 4]]].map(l => l.map(([a, b]) => { const p = em(a, b); return [p.x, p.z]; }));
/** Poças de vidro liso: chão plano que reflete o céu. */
export const POCAS_E = [[13, 21, 3.6], [2, 30, 3], [6, 18.5, 2.1], [17, 29, 2.3], [-20, 24, 6.4], [-9, 20, 2.4], [31, 9, 1.9], [12, -10, 2.6], [-24, -9, 2]].map(([a, b, r]) => ({ ...em(a, b), r, y: 0 }));

export const ZONAS_E = [
  { id: 'duna-cacos', nome: 'Duna de Cacos', ...em(9, -25), raio: 12, nivel: [100, 116], espelho: true },
  { id: 'pocas-espelho', nome: 'Poças de Espelho', ...em(8, 25), raio: 12.5, nivel: [114, 132], espelho: true },
  { id: 'jardim-prismas', nome: 'Jardim de Prismas', ...em(-20, -20), raio: 11.5, nivel: [130, 150], espelho: true },
];
export const CANTOS_E = [
  { id: 'vidraria', tipo: 'vidraria', ...em(23, -12.5), rot: .25 },
  { id: 'garrafa', tipo: 'garrafa', ...em(22, 13), rot: Math.PI - .35 },
  { id: 'farol', tipo: 'farol', ...em(-6, -15), rot: .5 },
];
/** O farol de cristal, atrás do Seu Íris, e a garrafa gigante, atrás da Capitã Marola. */
const atras = (c, l, f) => ({ x: c.x + Math.cos(c.rot) * l + Math.sin(c.rot) * f, z: c.z - Math.sin(c.rot) * l + Math.cos(c.rot) * f });
export const FAROL_E = { ...atras(CANTOS_E[2], .6, -4.2), raio: 1.7, alto: 11 }, GARRAFA_E = { ...atras(CANTOS_E[1], 1.2, -3.6), rot: CANTOS_E[1].rot + .18, comp: 7.4, r: 1.55 };

export const FASE_ESPELHOS = { id: 'espelhos', nome: 'Praia de Vidro', libera: 'Floresta de Cristal', nivel: 150, vence: 'Vença a Mentira',
  chefe: { id: 'mentira', nome: 'Mentira', nivel: 140, selo: 'Selo de Cristal', desenho: 'espelho', cor: 0x4fb7d6,
    missao: { aPartir: 140, xp: 11000, lugar: 'Mentira, no salão de espelho', fala: 'A Mentira trancou a passagem para a Floresta de Cristal. Ela aparece em três, mas só uma é de verdade. Olhem bem para o chão! Vocês enfrentam ela?', outraVez: 'A Mentira prometeu parar de enganar os outros. Será? Vencem ela mais uma vez, só para conferir?' } },
  areas: [
    { id: 'cacos', desenho: 'caco', cor: 0x35a7b8, zonas: ['duna-cacos'], aPartir: 100, xp: 4500,
      pessoa: { canto: 'vidraria', nome: 'Mestre Vitório', titulo: 'o soprador de vidro', modelo: 'duelista_1', roupa: [[190, 262, 178, 1.1]], lugar: 'Vidraria do Mestre Vitório', oi: 'Cuidado com os cacos!' },
      missoes: [{ tipo: 'vencer', de: 5, fala: 'Os Reflexos pisam nas minhas garrafas e quebram tudo! Vocês vencem 5 deles para mim?' }, { tipo: 'vencer', de: 5, fala: 'Fiz garrafas novas, e lá vêm os Reflexos de novo! Vencem mais 5?' }, { tipo: 'vencer', de: 5, fala: 'Hoje vou soprar um peixe de vidro, mas os Reflexos fazem careta e eu erro tudo! Vencem 5 deles?' }, { tipo: 'vencer', de: 5, fala: 'Tem Reflexo dançando em cima do meu forno! Vocês vencem 5 antes que o vidro esfrie?' }] },
    { id: 'pocas', desenho: 'mare', cor: 0x5b7fe0, zonas: ['pocas-espelho'], aPartir: 115, xp: 5800,
      pessoa: { canto: 'garrafa', nome: 'Capitã Marola', titulo: 'a capitã da garrafa', modelo: 'duelista_2', roupa: [[70, 200, 225, 1]], lugar: 'Garrafa da Capitã Marola', oi: 'Homem ao vidro! Ajuda aqui!' },
      missoes: [{ tipo: 'vencer', de: 4, fala: 'Meu barco ficou preso nesta garrafa, e os Reflexos das poças não me deixam trabalhar. Vencem 4 deles?' }, { tipo: 'vencer', de: 4, fala: 'Falta pouco para soltar o meu barco! Vencem mais 4 Reflexos das poças?' }, { tipo: 'vencer', de: 4, fala: 'Um Reflexo se vestiu de capitão e quer mandar no meu barco! Vencem 4 deles para mostrar quem manda?' }, { tipo: 'vencer', de: 4, fala: 'Marujos, os Reflexos esconderam a minha âncora de novo! Vencem 4 deles, que eles devolvem?' }] },
    { id: 'prismas', desenho: 'prisma', cor: 0xb56be0, zonas: ['jardim-prismas'], aPartir: 130, xp: 7000,
      pessoa: { canto: 'farol', nome: 'Seu Íris', titulo: 'o faroleiro', modelo: 'duelista_4', roupa: [[330, 360, 285, 1], [0, 3, 285, 1], [170, 260, 45, 1]], lugar: 'Farol do Seu Íris', oi: 'Vocês viram a minha luz?' },
      missoes: [{ tipo: 'vencer', de: 3, fala: 'Os Reflexos do jardim embaralham a luz do farol, e os barcos se perdem. Vencem 3 deles? São os mais fortes!' }, { tipo: 'vencer', de: 3, fala: 'A luz está quase firme! Vencem mais 3 Reflexos do jardim?' }, { tipo: 'vencer', de: 3, fala: 'Esta noite chega um barco cheio de gente, e os Reflexos apagam o meu farol. Vencem 3 deles?' }, { tipo: 'vencer', de: 3, fala: 'Os Reflexos do jardim estão jogando luz nos meus olhos! Vencem 3 deles para eu enxergar o mar?' }] },
  ] };

function trecho(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
export const distTrilhaE = (x, z) => { let d = 99; for (const c of TRILHAS_E) for (let i = 1; i < c.length; i++) d = Math.min(d, trecho(x, z, c[i - 1], c[i])); return d; };
export const distArenaE = (x, z) => Math.hypot(x - ARENA_E.x, z - ARENA_E.z) - ARENA_E.raio;
/** Distância até a beira da poça mais perto (negativa = dentro). */
export const distPocaE = (x, z) => POCAS_E.reduce((m, p) => Math.min(m, Math.hypot(x - p.x, z - p.z) - p.r), 99);
export const nosEspelhos = (x, z) => x > ESPELHOS.x0 && x < ESPELHOS.x0 + ESPELHOS.larg && z > ESPELHOS.z0 && z < ESPELHOS.z0 + ESPELHOS.comp;

const areia = (x, z) => 1.75 + (fractal(x / 23 + 31, z / 23 + 5, 2) - .35) * 3.4 + Math.sin(x * .21 + ruido(x / 14, z / 14) * 5) * .22; // dunas baixas
for (const p of POCAS_E) p.y = Math.max(1.35, areia(p.x, p.z) - .35);
for (const c of CANTOS_E) c.y = Math.max(1.9, areia(c.x, c.z));
function solo(x, z) {
  const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz) + (ruido(x / 14 + 7, z / 14 + 21) - .5) * 9, terra = suave(44, 33, d); let y = mistura(-8, Math.max(1.35, areia(x, z)), suave(53, 38, d));
  // a falésia de cristal, a oeste: é ela que fecha a praia
  const bico = Math.abs(fractal(x / 7 + 3, z / 7 + 9, 2) * 2 - 1); y += suave(-27.5, -33.5, dx + (ruido(x / 6, z / 6 + 40) - .5) * 5 * suave(3, 7, Math.abs(dz - 4))) * suave(51, 43, d) * (10 + bico * 7 - Math.abs(dz) * .09);
  const plano = (p, r0, r1) => { y = mistura(y, p.y, suave(r1, r0, Math.hypot(x - p.x, z - p.z))); };
  for (const p of POCAS_E) plano(p, p.r + .4, p.r + 3.6); for (const c of CANTOS_E) plano(c, 5, 9.5);
  const tri = distTrilhaE(x, z); if (tri < 5) { let s = 0, w = 0; for (const p of [CHEGADA_E, ARENA_E, PASSAGEM_E, ...CANTOS_E, { ...em(46, 0), y: .6 }, { ...em(16, -1), y: 2.1 }]) { const k = 1 / (Math.hypot(x - p.x, z - p.z) ** 3 + 1); s += p.y * k; w += k; } y = mistura(y, s / w, suave(5, 2, tri) * (terra * .7 + .3)); }
  plano(ARENA_E, ARENA_E.raio + 1, ARENA_E.raio + 6); plano(CHEGADA_E, 4, 8); if (dx > -31 && dx < -22 && Math.abs(dz - 4) < 7) y = mistura(y, PASSAGEM_E.y, suave(7, 3.6, Math.abs(dz - 4)) * suave(-22, -26, dx)); return y;
}
const IN = ESPELHOS.nx + 1; export const GRADE_E = new Float32Array(IN * (ESPELHOS.nz + 1));
for (let j = 0; j <= ESPELHOS.nz; j++) for (let i = 0; i <= ESPELHOS.nx; i++) GRADE_E[j * IN + i] = solo(ESPELHOS.x0 + i * PASSO, ESPELHOS.z0 + j * PASSO);
/** Altura do chão daqui, igual à malha desenhada (mesmos triângulos). */
export function alturaE(x, z) { const u = (x - ESPELHOS.x0) / PASSO, v = (z - ESPELHOS.z0) / PASSO, i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * IN + i, a = GRADE_E[k], b = GRADE_E[k + 1], c = GRADE_E[k + IN], d = GRADE_E[k + IN + 1]; return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz); }
/** 0 a 1: onde cresce o capim de cristal, que é onde nascem os Reflexos. */
export function capimE(x, z) { let q = 0; for (const o of ZONAS_E) q = Math.max(q, suave(o.raio, o.raio * .72, Math.hypot(x - o.x, z - o.z))); if (q <= 0) return 0; let c = 1; for (const o of CANTOS_E) c = Math.min(c, suave(4.4, 6, Math.hypot(x - o.x, z - o.z))); return q * c * suave(.2, .34, ruido(x / 8 + 3, z / 8 + 8)) * suave(2.2, 3.4, distTrilhaE(x, z)) * suave(.6, 2.2, distArenaE(x, z)) * suave(.1, .8, distPocaE(x, z)) * suave(.9, 1.3, alturaE(x, z)) * suave(5.2, 4, alturaE(x, z)) * suave(2.4, 3.4, Math.hypot(x - FAROL_E.x, z - FAROL_E.z)); }

/** Cristais grandes e pequenos, sorteados sempre do mesmo jeito. tom: 0 água, 1 rosa, 2 violeta. */
export const CRISTAIS_E = [], CACOS_E = [];
{
  const r = sorteio(1500), longe = (l, x, z, d) => l.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > d * d), livre = (x, z, f) => distTrilhaE(x, z) > 2.3 + f && distArenaE(x, z) > 2.4 + f && distPocaE(x, z) > .3 + f * .6 && Math.hypot(x - CHEGADA_E.x, z - CHEGADA_E.z) > 6 + f && CANTOS_E.every(c => Math.hypot(x - c.x, z - c.z) > 5.6 + f) && Math.hypot(x - FAROL_E.x, z - FAROL_E.z) > 3 + f && Math.hypot(x - GARRAFA_E.x, z - GARRAFA_E.z) > 5 + f && Math.hypot(x - PASSAGEM_E.x, z - PASSAGEM_E.z) > 5.5;
  // os grandes ficam na beira e na falésia, como moldura; os do meio, espalhados
  for (let i = 0; i < 3000 && CRISTAIS_E.length < 34; i++) { const a = r() * 6.283, d = 29 + r() * 14, x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d, esc = 1.5 + r() * 1.7; if (Math.abs(Math.sin(a / 2)) < .3 || !livre(x, z, esc * .5) || alturaE(x, z) < .1 || capimE(x, z) > .25 || !longe(CRISTAIS_E, x, z, 4.6)) continue; CRISTAIS_E.push({ x, z, y: alturaE(x, z), rot: r() * 6.283, esc, tom: Math.floor(ruido(x / 17, z / 17) * 2.99), tipo: i % 3 }); }
  for (let i = 0; i < 3000 && CRISTAIS_E.length < 76; i++) { const x = X + (r() - .5) * 80, z = Z + (r() - .5) * 80, esc = .4 + r() ** 2 * .9; if (!livre(x, z, esc * .4) || alturaE(x, z) < .8 || !longe(CRISTAIS_E, x, z, 3.6)) continue; CRISTAIS_E.push({ x, z, y: alturaE(x, z), rot: r() * 6.283, esc, tom: Math.floor(ruido(x / 17, z / 17) * 2.99), tipo: i % 3 }); }
  for (let i = 0; i < 4000 && CACOS_E.length < 150; i++) { const x = X + (r() - .5) * 84, z = Z + (r() - .5) * 84; if (distTrilhaE(x, z) < 1.2 || distArenaE(x, z) < .8 || distPocaE(x, z) < .2 || alturaE(x, z) < .5 || alturaE(x, z) > 6 || !longe(CACOS_E, x, z, 2)) continue; CACOS_E.push({ x, z, y: alturaE(x, z), rot: r() * 6.283, esc: .5 + r() * .8, tom: r() }); }
}
/** Os espelhos de pé em volta do salão. A entrada (leste) e a saída para a passagem (oeste) ficam livres. */
export const PES_E = [.72, 1.2, 1.94, 2.42, -.72, -1.2, -1.94, -2.42].map(a => ({ x: ARENA_E.x + Math.cos(a) * 10.1, z: ARENA_E.z + Math.sin(a) * 10.1, y: ARENA_E.y, rot: Math.atan2(-Math.cos(a), -Math.sin(a)) }));
/** Atrás da falésia: as torres de cristal da próxima parte, só para ver de longe. O barco bate nelas. */
export const TORRES_E = [[-62, -6, 3.6, 33, 0], [-57, 14, 2.7, 24, 1], [-66, 24, 3.4, 29, 2], [-56, -22, 2.6, 21, 2], [-70, 6, 4.2, 42, 1], [-64, -34, 3, 25, 0], [-52, 36, 2.2, 16, 0], [-75, -18, 3.6, 34, 1], [-49, -42, 2, 14, 1]].map(([a, b, r, alto, tom]) => ({ ...em(a, b), r, alto, tom }));
/** Tudo em que se bate na ilha, no formato de COLISORES (mundo.js). */
export function colisoresE() {
  const l = [], redondo = (x, z, r, y0, y1, cam = 0) => l.push({ x, z, r, y0, y1, cam }), caixa = (x, z, hx, hz, rot, y0, y1, cam = 0) => l.push({ x, z, hx, hz, rot, cos: Math.cos(rot), sen: Math.sin(rot), y0, y1, cam }), q = (c, a, f, hx, hz, alto, rot = 0) => { const p = atras(c, a, f), y = alturaE(p.x, p.z); caixa(p.x, p.z, hx, hz, c.rot + rot, y - 1, y + alto); };
  for (const c of CRISTAIS_E) redondo(c.x, c.z, c.esc * .52, c.y - 1, c.y + c.esc * 2, c.esc > 1.4 ? 1 : 0);
  const [v, , i] = CANTOS_E; q(v, -1.7, -2.5, 1, .85, 2.4); q(v, 1.7, -1.9, 1.15, .45, 1.1); q(v, .5, -3.6, 1.3, .3, 1.9); redondo(FAROL_E.x, FAROL_E.z, FAROL_E.raio, 0, 16, 1); q(i, -2, -1.2, .45, .45, .8);
  const g = GARRAFA_E, y = alturaE(g.x, g.z); caixa(g.x, g.z, g.comp / 2, g.r * .86, g.rot, y - 1, y + g.r * 1.9, 0);
  for (const p of PES_E) redondo(p.x, p.z, .55, p.y - 1, p.y + 3.2); for (const t of TORRES_E) redondo(t.x, t.z, t.r, -12, t.alto, 1); const p = PASSAGEM_E; caixa(p.x - .3, p.z, p.larg / 2 + 1.2, .6, p.rot, 0, p.y + p.alto + 3, 1); return l;
}
export const LUGARES_E = [{ nome: 'Salão de Espelho', x: ARENA_E.x, z: ARENA_E.z, r: 10 }, ...ZONAS_E.map(z => ({ nome: z.nome, x: z.x, z: z.z, r: z.raio })), { nome: 'Praia de Vidro', x: X, z: Z, r: 47 }];
