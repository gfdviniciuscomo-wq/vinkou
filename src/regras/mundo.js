// O que existe no mundo e onde. O visual desenha esta lista; as regras colidem com ela.
import { sorteio, ruido, fractal, suave } from './ruido.js';
import { altura, inclinacao, distCaminho, distLago, distClareira, distTrilha, distArena, naIlha, LAGO, TREINO, CAVERNA, CHAO_PASTO, ILHA, LONGE, TERRAS, CHEGADA, ARENAS, TRILHAS } from './terreno.js';
import { CANTOS_E, LUGARES_E, ZONAS_E, capimE, colisoresE, nosEspelhos } from './espelhos.js';

export const SENTIMENTOS = [
  { id: 'coragem', nome: 'Coragem', cor: 0xe8432f, luz: 0xffb13d },
  { id: 'verdade', nome: 'Verdade', cor: 0x2f8fe0, luz: 0x9be8ff },
  { id: 'amizade', nome: 'Amizade', cor: 0x4bab3c, luz: 0xc9f07a },
  { id: 'forca', nome: 'Força', cor: 0xb06f3c, luz: 0xf0c48a },
  { id: 'alegria', nome: 'Alegria', cor: 0xf5c21e, luz: 0xfff3a0 },
  { id: 'liberdade', nome: 'Liberdade', cor: 0x35c3b0, luz: 0xd0fff2 },
  { id: 'paz', nome: 'Paz', cor: 0x9fcdf5, luz: 0xffffff },
  { id: 'sabedoria', nome: 'Sabedoria', cor: 0x8792a8, luz: 0xe6d49a },
  { id: 'esperanca', nome: 'Esperança', cor: 0xf79ab0, luz: 0xfff0c8 },
  { id: 'sonho', nome: 'Sonho', cor: 0x7a52c7, luz: 0xdcb8ff },
];
const graus = g => g * Math.PI / 180;
const roda = (g, r, cx = 0, cz = 0) => ({ x: cx + Math.cos(graus(g)) * r, z: cz + Math.sin(graus(g)) * r });
const paraCentro = p => Math.atan2(-p.x, -p.z);

export const PEDESTAIS = SENTIMENTOS.map((s, i) => { const p = roda(-90 + 18 + i * 36, 8.6); return { ...p, y: 3, rot: paraCentro(p), sentimento: s.id }; });
export const CASAS = [
  { g: 8, r: 25, w: 6.6, d: 5.8, a: 2.7, telhado: 0xe2674a, parede: 0xfff1d8, porta: 0x3f8f8a },
  { g: 62, r: 26, w: 7.4, d: 6.0, a: 2.8, telhado: 0x3f9fa8, parede: 0xfbe6cf, porta: 0xc65a3c },
  { g: 119, r: 25, w: 6.0, d: 6.4, a: 2.9, telhado: 0x8a63c4, parede: 0xfdf3e4, porta: 0xe0a02e },
  { g: 186, r: 26, w: 7.0, d: 5.8, a: 2.7, telhado: 0xe9a530, parede: 0xeaf3ea, porta: 0x7a4fb0 },
  { g: 224, r: 27, w: 6.2, d: 6.0, a: 3.1, telhado: 0xd9566f, parede: 0xfff0dc, porta: 0x4c8a4a },
  { g: 297, r: 25, w: 7.6, d: 6.2, a: 2.8, telhado: 0x4f8fd0, parede: 0xfff4e0, porta: 0xd0603a },
].map(c => { const p = roda(c.g, c.r); return { ...c, ...p, y: altura(p.x, p.z), rot: paraCentro(p) }; });
export const BARRACA = { ...roda(271, 19.5), rot: 0, y: 3 };
export const POCO = { ...roda(21, 18.5), y: 3 };
export const LAMPIOES = [30, 75, 100, 140, 172, 210, 243, 263, 318, 352].map(g => ({ ...roda(g, 15.6), y: 3 }));
export const BANCOS = [50, 128, 200, 308].map(g => { const p = roda(g, 13.6); return { ...p, y: 3, rot: paraCentro(p) }; });
export const PIER = { x: 41.5, z: -17.8, rot: Math.atan2(LAGO.x - 41.5, LAGO.z + 17.8), larg: 2.2, comp: 11, y: 2.75 };
// Lugar de treino: bonecos em meia-lua, alvos no fundo e placa na entrada
const noTreino = (g, r) => { const p = roda(g, r, TREINO.x, TREINO.z); return { ...p, y: TREINO.y, rot: Math.atan2(TREINO.x - p.x, TREINO.z - p.z) }; };
export const BONECOS = [205, 160, 115, 250].map((g, i) => ({ ...noTreino(g, i ? 7.2 : 6.2), i }));
export const ALVOS = [228, 182, 137].map((g, i) => ({ ...noTreino(g, 11.2), i, alto: [1.25, 1.6, 1.25][i] }));
export const PLACA = { ...noTreino(12, 11.6), rot: Math.PI / 2 + .1 };
export const TOCOS = [20, 48, 72, -38, -62].map((g, i) => ({ ...noTreino(g + 18, 11.8), esc: .8 + (i % 3) * .14 }));

/** Matos onde aparecem os selvagens, do mais fraco (perto da vila) ao mais forte (perto da caverna). */
export const ZONAS_SELVAGENS = [
  { id: 'mato-vila', nome: 'Pasto da Dona Cida', x: 44, z: 12, raio: 13.5, nivel: [1, 7] },
  { id: 'campo-alto', nome: 'Campo Alto', x: 63, z: 34, raio: 26, nivel: [4, 7] },
  { id: 'mato-praia', nome: 'Mato da Praia', x: 36, z: 77, raio: 17, nivel: [5, 10] },
  { id: 'bosque-sul', nome: 'Bosque do Sul', x: -34, z: 60, raio: 21, nivel: [7, 10] },
  { id: 'colina-oeste', nome: 'Colina do Oeste', x: -48, z: -30, raio: 20, nivel: [9, 15] },
  { id: 'mato-caverna', nome: 'Mato da Caverna', x: 6, z: -58, raio: 18, nivel: [12, 15] },
  // na ilha do mal, do mais perto do cais ao mais fundo
  { id: 'mato-beira', nome: 'Beira Sombria', x: 26 + LONGE.x, z: 169 + LONGE.z, raio: 11, nivel: [18, 36], ilha: true },
  { id: 'mato-seco', nome: 'Mata Seca', x: -17 + LONGE.x, z: 205 + LONGE.z, raio: 13, nivel: [35, 62], ilha: true },
  { id: 'mato-breu', nome: 'Fundo do Breu', x: 29 + LONGE.x, z: 216 + LONGE.z, raio: 12.5, nivel: [60, 100], ilha: true },
];
/** Os cantinhos de quem dá missão, sempre na beirada do mato (menos de 5 segundos andando). rot: para onde a pessoa olha; o cenário fica atrás dela e aos lados. tipo: o desenho, em visual/cantos.js. */
export const CANTOS = [
  { id: 'cercado', tipo: 'cercado', x: 32.4, z: 22.4, rot: -1.15 },
  { id: 'pesca', tipo: 'pesca', x: 32, z: 95, rot: 3.05 },
  { id: 'mirante', tipo: 'acampamento', x: -47, z: -13, rot: 1.95 },
];
/** O pasto da Dona Cida: cerca redonda de raio r, com uma entrada só, onde ela quebrou. boca: para que lado (ângulo) e meia largura em metros. Os selvagens ficam lá dentro, com as ovelhas. */
export const PASTO = { ...CHAO_PASTO, boca: -1.047, meia: 1.8, abrigo: { x: 50, z: 3.2, rot: -.6, w: 3.6, d: 2.4 }, cocho: { x: 46.5, z: 22, rot: .2 }, feno: [[54, 14.6, 1.2], [53.4, 16.7, .9], [54.9, 12.7, .8]] };
export const ENTRADA = { x: PASTO.x + Math.sin(PASTO.boca) * (PASTO.r - 1.5), z: PASTO.z + Math.cos(PASTO.boca) * (PASTO.r - 1.5) };
const aoFio = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
/** Chão pisado nos cantinhos, de 0 a 1: o mapa do chão pinta de terra batida. */
export const pisado = (x, z) => { let k = 0; if (Math.hypot(x - PASTO.x, z - PASTO.z) < PASTO.r + 9) { k = suave(1.9, .7, aoFio(x, z, 27.5, 23, ENTRADA.x + 3, ENTRADA.z - 2)); for (const [q, r] of [[PASTO.abrigo, 2.5], [PASTO.cocho, 1.7], [CANTOS[0], 1.7]]) k = Math.max(k, suave(r, r * .45, Math.hypot(x - q.x, z - q.z))); } for (const c of [CANTOS[1], CANTOS[2]]) k = Math.max(k, suave(4.2, 2.2, Math.hypot(x - c.x + Math.sin(c.rot) * 1, z - c.z + Math.cos(c.rot) * 1))); return k; };
export const noPasto = (x, z, folga = 0) => Math.hypot(x - PASTO.x, z - PASTO.z) < PASTO.r - folga;
/** Os moirões da cerca, um a cada 2 metros, de uma ponta da entrada até a outra. */
export const MOIROES = (() => { const a0 = PASTO.boca + PASTO.meia / PASTO.r, tot = 6.2832 - 2 * PASTO.meia / PASTO.r, n = Math.round(tot * PASTO.r / 2); return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + tot * i / n, x = PASTO.x + Math.sin(a) * PASTO.r, z = PASTO.z + Math.cos(a) * PASTO.r; return { x, z, y: altura(x, z), a }; }); })();
/** Onde os selvagens podem nascer e andar: no mato alto, ou em qualquer lugar do pasto. */
export const toca = (x, z) => noPasto(x, z) ? noPasto(x, z, 1.6) ? 1 : 0 : matoAlto(x, z);
/** Em que mato alto este ponto está? (null fora dele) */
export function zonaEm(x, z) { if (noPasto(x, z)) return ZONAS_SELVAGENS[0]; if (matoAlto(x, z) < .3) return null; let m = null, d = 1; for (const q of ZONAS_SELVAGENS) { const t = Math.hypot(x - q.x, z - q.z) / q.raio; if (t < d) { d = t; m = q; } } return m; }
/** Quem chama para duelo. clareira = índice em CLAREIRAS onde a luta cabe (na vila, a própria praça). */
export const DUELISTAS = [
  { id: 'zeca', lugar: 'vila', x: 13.4, z: -2.2, rot: -1.7, nivel: 2 },
  { id: 'rosa', lugar: 'vila', x: -5.2, z: 12.6, rot: 2.8, nivel: 5 },
  { id: 'nino', lugar: 'lago', x: 27.6, z: -13.6, rot: .5, nivel: 8 },
  { id: 'dandara', lugar: 'caverna', x: -28.4, z: -48.2, rot: 1.1, nivel: 12 },
  { id: 'zico', lugar: 'ilha', x: 12.2 + LONGE.x, z: 161 + LONGE.z, rot: -1.9, nivel: 26 },
  { id: 'iara', lugar: 'ilha', x: 14.6 + LONGE.x, z: 187 + LONGE.z, rot: -1.4, nivel: 42 },
  { id: 'bento', lugar: 'ilha', x: 2.2 + LONGE.x, z: 197 + LONGE.z, rot: 1.2, nivel: 60 },
  { id: 'maia', lugar: 'ilha', x: 15.4 + LONGE.x, z: 210.5 + LONGE.z, rot: -1.6, nivel: 82 },
];
/** Onde o guardião espera, dentro da caverna. */
export const GUARDIAO = { x: CAVERNA.x, z: CAVERNA.fundo + 6, y: CAVERNA.y, rot: 0, nivel: 18 };

/** 0..1: onde fica o mato alto. */
export function matoAlto(x, z) {
  if (nosEspelhos(x, z)) return capimE(x, z);
  if (naIlha(x, z)) { let q = 0; for (const o of ZONAS_SELVAGENS) if (o.ilha) q = Math.max(q, suave(o.raio, o.raio * .72, Math.hypot(x - o.x, z - o.z))); return q <= 0 ? 0 : q * suave(.24, .38, ruido((x - LONGE.x) / 8 + 3, (z - LONGE.z) / 8 + 8)) * suave(2.2, 3.4, distTrilha(x, z)) * suave(.4, 2, distArena(x, z)) * suave(.9, 1.3, altura(x, z)); }
  if (Math.hypot(x - PASTO.x, z - PASTO.z) < PASTO.r + 1) return .8 * suave(.56, .66, ruido(x / 4.5 + 3, z / 4.5 + 8)) * suave(1.5, 3, PASTO.r - Math.hypot(x - PASTO.x, z - PASTO.z)) * suave(3, 5, Math.hypot(x - ENTRADA.x, z - ENTRADA.z)); // no pasto, só uns tufos: as ovelhas comem o resto
  let zona = 0; for (const q of ZONAS_SELVAGENS) zona = Math.max(zona, suave(q.raio, q.raio * .72, Math.hypot(x - q.x, z - q.z)));
  return zona <= 0 ? 0 : zona * suave(.3, .44, ruido(x / 9 + 3, z / 9 + 8)) * suave(2, 3.2, distCaminho(x, z)) * suave(-.6, 1, distClareira(x, z)) * suave(27.5, 29.5, distLago(x, z)) * suave(31, 34, Math.hypot(x, z));
}

export const ARVORES = [], PEDRAS = [], MOITAS = [];
{
  const r = sorteio(2612);
  const longe = (l, x, z, d) => l.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > d * d);
  const livre = (x, z, folga) => Math.hypot(x, z) > 34 + folga && distCaminho(x, z) > 2.6 + folga && distLago(x, z) > 28 + folga && distClareira(x, z) > 1.4 + folga
    && Math.hypot(x - TREINO.x, z - TREINO.z) > 17 + folga && !(Math.abs(x - CAVERNA.x) < 9 + folga && z < -52 && z > -102) && altura(x, z) > 1.5;
  for (let i = 0; i < 5200 && ARVORES.length < 235; i++) {
    const x = (r() - .5) * 236, z = (r() - .5) * 250, esc = .8 + r() * .5, y = altura(x, z), t = r(), rot = r() * 6.28;
    const g = inclinacao(x, z), ing = Math.hypot(g.x, g.z);
    if (!livre(x, z, .5) || ing > 1.5) continue;
    const morro = y > 8.5 || z < -74;
    const mata = fractal(x / 26 + 2, z / 26 + 7, 2);
    if (!morro && mata < .5 && t < .9) continue;
    if (!longe(ARVORES, x, z, morro ? 4.6 : 5.6)) continue;
    ARVORES.push({ x, z, y, rot, esc: morro ? esc * 1.15 : esc, tipo: morro ? 1 : mata > .62 && t < .4 ? 1 : t > .93 ? 2 : 0, tom: r() });
  }
  // árvores da vila, escolhidas à mão
  for (const [g, d] of [[34, 27], [92, 29], [150, 23], [205, 31], [250, 30], [280, 31], [348, 34], [168, 32]]) {
    const p = roda(g, d); if (distCaminho(p.x, p.z) > 2.4) ARVORES.push({ ...p, y: altura(p.x, p.z), rot: g, esc: .92 + (g % 5) * .05, tipo: g % 2 ? 0 : 2, tom: (g % 7) / 7 });
  }
  for (let i = 0, n = 0; i < 1500 && n < 22; i++) { // coqueiros na areia
    const a = r() * 6.28, d = 96 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d, y = altura(x, z);
    if (y < .75 || y > 1.7 || z < -40 || distCaminho(x, z) < 3 || !longe(ARVORES, x, z, 6)) continue;
    ARVORES.push({ x, z, y, rot: r() * 6.28, esc: .85 + r() * .4, tipo: 3, tom: r() }); n++;
  }
  for (let i = 0; i < 2600 && PEDRAS.length < 70; i++) {
    const x = (r() - .5) * 240, z = (r() - .5) * 240, y = altura(x, z), esc = .35 + r() ** 2 * 1.5;
    if (Math.hypot(x, z) < 36 || distCaminho(x, z) < 2 + esc || distClareira(x, z) < 1 + esc || Math.hypot(x - TREINO.x, z - TREINO.z) < 16 || y < -.2 || Math.hypot(inclinacao(x, z).x, inclinacao(x, z).z) > .8 || (Math.abs(x + 22) < 7 && z < -60)
      || (distLago(x, z) < 21) || !longe(ARVORES, x, z, 1.4 + esc) || !longe(PEDRAS, x, z, 7)) continue;
    PEDRAS.push({ x, z, y: y - esc * .18, rot: r() * 6.28, esc, forma: i % 3 });
  }
  for (let i = 0; i < 2200 && MOITAS.length < 90; i++) {
    const x = (r() - .5) * 220, z = (r() - .5) * 220, y = altura(x, z), g = inclinacao(x, z), esc = .6 + r() * .6;
    if (!livre(x, z, -.4) || Math.hypot(g.x, g.z) > .9 || !longe(ARVORES, x, z, 2) || !longe(PEDRAS, x, z, 2) || !longe(MOITAS, x, z, 4)) continue;
    MOITAS.push({ x, z, y, rot: r() * 6.28, esc, tom: r() });
  }
}

// Ilha do mal: árvores secas, pedras pontudas, cristais e as rodas dos chefes. Sorteio próprio, para não mexer no resto do mundo.
export const SECAS = [], DENTES = [], CRISTAIS = [], MARCOS = [], TOCHAS = [];
{
  const r = sorteio(666), longe = (l, x, z, d) => l.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > d * d), ponto = () => ({ x: ILHA.x + (r() - .5) * 92, z: ILHA.z + (r() - .5) * 92 });
  const duel = (x, z) => DUELISTAS.every(d => Math.hypot(x - d.x, z - d.z) > 4), livre = (x, z, f) => distTrilha(x, z) > 2.4 + f && distArena(x, z) > 2.2 + f && Math.hypot(x - CHEGADA.x, z - CHEGADA.z) > 5 + f && duel(x, z) && altura(x, z) > .7;
  for (let i = 0; i < 2600 && SECAS.length < 58; i++) { const { x, z } = ponto(), g = inclinacao(x, z); if (!livre(x, z, .4) || Math.hypot(g.x, g.z) > 1.1 || !longe(SECAS, x, z, 4.6)) continue; SECAS.push({ x, z, y: altura(x, z), rot: r() * 6.28, esc: .75 + r() * .75, tipo: i % 3, tom: r() }); }
  for (let i = 0; i < 1600 && DENTES.length < 46; i++) { const { x, z } = ponto(), esc = .5 + r() ** 2 * 1.4; if (!livre(x, z, esc) || matoAlto(x, z) > .3 && r() < .7 || !longe(SECAS, x, z, 1.4 + esc) || !longe(DENTES, x, z, 3.4)) continue; DENTES.push({ x, z, y: altura(x, z), rot: r() * 6.28, esc, tipo: i % 3 }); }
  for (let i = 0; i < 1600 && CRISTAIS.length < 34; i++) { const { x, z } = ponto(), esc = .35 + r() * .5; if (!livre(x, z, -.6) || !longe(SECAS, x, z, 1.5) || !longe(DENTES, x, z, 2) || !longe(CRISTAIS, x, z, 5)) continue; CRISTAIS.push({ x, z, y: altura(x, z), rot: r() * 6.28, esc }); }
  // cada roda tem nove pedras em pé, com a entrada aberta para o caminho
  for (const [i, a] of ARENAS.entries()) { const [px, pz] = TRILHAS[i].at(-1), e = Math.atan2(px - a.x, pz - a.z); for (let k = 0; k < 9; k++) { const g = e + .52 + k * (6.283 - 1.04) / 8, x = a.x + Math.sin(g) * (a.raio + .5), z = a.z + Math.cos(g) * (a.raio + .5); MARCOS.push({ x, z, y: altura(x, z), rot: g, arena: a.id, esc: .85 + r() * .4, k }); } }
  for (const c of TRILHAS) for (let i = 1; i < c.length; i++) { const [x0, z0] = c[i - 1], [x, z] = c[i], d = Math.hypot(x - x0, z - z0), s = i % 2 ? 1 : -1, q = { x: (x + x0) / 2 - (z - z0) / d * 2 * s, z: (z + z0) / 2 + (x - x0) / d * 2 * s }; if (longe(TOCHAS, q.x, q.z, 5) && altura(q.x, q.z) > .8 && distTrilha(q.x, q.z) > 1.3) TOCHAS.push({ ...q, y: altura(q.x, q.z) }); }
}
export const PLACA_ILHA = { x: 10.6, z: 107.4, rot: Math.PI + .35 }, FOGO = { x: 5.4 + LONGE.x, z: 157 + LONGE.z, y: altura(5.4 + LONGE.x, 157 + LONGE.z) };
/** Quem guarda os selos, parado na entrada do cais. O barco também é dele. */
export const SENHOR = { x: 5.3, z: 108.5, rot: 2.85 };
/** O portão dos selos, no começo do cais da praia, já entre os corrimãos: ali não há como dar a volta. */
export const CAIS = TERRAS[0].cais, PORTAO = { x: CAIS.x, z: 115.2, alto: 2.5, y: CAIS.y };
/** O corrimão da praia vai do metro 1 até aqui: depois a água já é funda e o barco encosta. */
export const CORRIMAO = 16.2;

// ---------- colisores ----------
// redondo: {x,z,r,y0,y1}   caixa: {x,z,hx,hz,rot,y0,y1}   cam: 0 = câmera ignora, 1 = câmera para, 2 = só a câmera
for (const c of CANTOS) for (const l of [PEDRAS, MOITAS]) for (let i = l.length; i--;) if (Math.hypot(l[i].x - c.x, l[i].z - c.z) < 4.6 + (l[i].esc || 0)) l.splice(i, 1); // abre espaço
for (const c of CANTOS) for (let i = ARVORES.length; i--;) { const x = ARVORES[i].x - c.x, z = ARVORES[i].z - c.z, f = x * Math.sin(c.rot) + z * Math.cos(c.rot); if (Math.hypot(x, z) < (f > 0 ? 10 : 5)) ARVORES.splice(i, 1); } // nenhuma árvore tapa a pessoa
for (const l of [ARVORES, PEDRAS, MOITAS]) for (let i = l.length; i--;) if (Math.abs(Math.hypot(l[i].x - PASTO.x, l[i].z - PASTO.z) - PASTO.r) < 1.6 + (l === ARVORES ? .6 : l[i].esc) || l !== ARVORES && noPasto(l[i].x, l[i].z) || Math.hypot(l[i].x - PASTO.x, l[i].z - PASTO.z) < PASTO.r && l[i].x < 40) l.splice(i, 1); // nem fica no meio da cerca
export const COLISORES = [];
const redondo = (x, z, r, y0, y1, cam = 0) => COLISORES.push({ x, z, r, y0, y1, cam });
const caixa = (x, z, hx, hz, rot, y0, y1, cam = 0) => COLISORES.push({ x, z, hx, hz, rot, cos: Math.cos(rot), sen: Math.sin(rot), y0, y1, cam });
/** Ponto local de um objeto girado para o mundo. */
export const local = (o, lx, lz) => ({ x: o.x + lx * Math.cos(o.rot) + lz * Math.sin(o.rot), z: o.z - lx * Math.sin(o.rot) + lz * Math.cos(o.rot) });

for (const p of PEDESTAIS) redondo(p.x, p.z, .62, 2, 4.05), redondo(p.x, p.z, .36, 4, 4.95);
for (const c of CASAS) {
  caixa(c.x, c.z, c.w / 2 + .1, c.d / 2 + .1, c.rot, 1, c.y + c.a + 2.6, 1);
  caixa(c.x, c.z, c.w / 2 + .75, c.d / 2 + .6, c.rot, c.y + c.a - .5, c.y + c.a + 2.2, 2);
  for (const s of [-1, 1]) { const v = local(c, s * (c.w / 2 - .75), c.d / 2 + .45); caixa(v.x, v.z, .5, .28, c.rot, 1, c.y + .5); }
}
{ const b = BARRACA; caixa(b.x, b.z, 1.6, .55, 0, 2, 4.0); for (const s of [-1, 1]) redondo(b.x + s * 1.55, b.z - 1.2, .12, 2, 6); }
redondo(POCO.x, POCO.z, 1.0, 2, 3.85);
for (const l of LAMPIOES) redondo(l.x, l.z, .16, 2, 6.2);
for (const b of BANCOS) caixa(b.x, b.z, .85, .28, b.rot, 2, 3.45);
{ const p = PIER, m = local(p, 0, p.comp / 2); caixa(m.x, m.z, p.larg / 2, p.comp / 2, p.rot, 2.2, p.y); }
for (const b of BONECOS) redondo(b.x, b.z, .3, 2, b.y + 1.7);
for (const a of ALVOS) caixa(a.x, a.z, .55, .22, a.rot, 2, a.y + a.alto + .5);
caixa(PLACA.x, PLACA.z, .75, .1, PLACA.rot, 2, PLACA.y + 1.7);
for (const t of TOCOS) redondo(t.x, t.z, .42 * t.esc, 2, t.y + .48 * t.esc);
for (const a of ARVORES) redondo(a.x, a.z, [.42, .34, .4, .24][a.tipo] * a.esc, a.y - 2, a.y + 6);
for (const p of PEDRAS) redondo(p.x, p.z, p.esc * .86, p.y - 1, p.y + p.esc * .78, p.esc > 1.1 ? 1 : 0);
{ // caverna: duas paredes, teto (só câmera) e fundo
  const c = CAVERNA, zc = (c.boca + c.fundo) / 2, hz = (c.boca - c.fundo) / 2;
  for (const s of [-1, 1]) caixa(c.x + s * (c.meia + 1.9), zc, 2, hz, 0, 0, 14, 1);
  caixa(c.x, zc, c.meia + 3, hz - .6, 0, c.y + 3.35, 14, 2);
  caixa(c.x, c.fundo + 1.4, c.meia + 2, 2, 0, 0, 14, 1);
}

for (const c of CANTOS) { // lado e fundo em metros, com a pessoa no zero
  const q = (l, f, hx, hz, alto) => { const x = c.x + Math.cos(c.rot) * l + Math.sin(c.rot) * f, z = c.z - Math.sin(c.rot) * l + Math.cos(c.rot) * f, y = altura(x, z); caixa(x, z, hx, hz, c.rot, y - 1, y + alto); };
  if (c.tipo === 'cercado') { q(1.5, -.35, .3, .3, 1); } else if (c.tipo === 'pesca') { q(0, -1.75, 1.5, .42, 1.1); q(-2.3, -1.4, .4, .4, 1); } else { q(-.9, -2.9, 1.15, 1.3, 1.6); q(1.9, -1.2, .25, .8, .5); }
}
for (let i = 1; i < MOIROES.length; i++) { const a = MOIROES[i - 1], b = MOIROES[i], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = Math.min(a.y, b.y); caixa(x, z, .11, Math.hypot(b.x - a.x, b.z - a.z) / 2 + .05, Math.atan2(b.x - a.x, b.z - a.z), y - 1, y + 1.9); } // a cerca do pasto: mais alta que o pulo, para ninguém passar por cima
{ const q = PASTO.abrigo, c = PASTO.cocho, y = altura(q.x, q.z), P = (l, f, hx, hz, alto) => caixa(q.x + Math.cos(q.rot) * l + Math.sin(q.rot) * f, q.z - Math.sin(q.rot) * l + Math.cos(q.rot) * f, hx, hz, q.rot, y - 1, y + alto); P(0, -q.d / 2, q.w / 2, .1, 2.2); for (const s of [-1, 1]) P(s * q.w / 2, 0, .1, q.d / 2, 2.2); caixa(c.x, c.z, 1.15, .36, c.rot, altura(c.x, c.z) - 1, altura(c.x, c.z) + .6); for (const [x, z, k] of PASTO.feno) redondo(x, z, .72 * k, altura(x, z) - 1, altura(x, z) + 1.05 * k); }
{ // os cais: tablado com uma rampa curta na ponta de terra; o da praia tem corrimão, por causa do portão
  for (const { cais: c } of TERRAS) { const em = (l, f) => ({ x: c.x + Math.sin(c.rot) * f + Math.cos(c.rot) * l, z: c.z + Math.cos(c.rot) * f - Math.sin(c.rot) * l }), m = em(0, c.comp / 2); caixa(m.x, m.z, c.larg, c.comp / 2, c.rot, c.y - .3, c.y); if (c === CAIS) for (const s of [-1, 1]) { const q = em(s * (c.larg - .02), CORRIMAO / 2 + .6); caixa(q.x, q.z, .1, CORRIMAO / 2 - .4, c.rot, c.y - .8, c.y + 1.6); } }
}
{ // ilha do mal: árvores, pedras e as rodas
  redondo(PLACA_ILHA.x, PLACA_ILHA.z, .3, 0, altura(PLACA_ILHA.x, PLACA_ILHA.z) + 1.9); redondo(FOGO.x, FOGO.z, .55, FOGO.y - 1, FOGO.y + .8);
  for (const a of SECAS) redondo(a.x, a.z, .3 * a.esc, a.y - 2, a.y + 5); for (const p of DENTES) redondo(p.x, p.z, p.esc * .62, p.y - 1, p.y + p.esc * 1.9, p.esc > 1 ? 1 : 0);
  for (const c of CRISTAIS) redondo(c.x, c.z, c.esc * .5, c.y - 1, c.y + c.esc * 1.3); for (const m of MARCOS) redondo(m.x, m.z, .42 * m.esc, m.y - 1, m.y + 2.6 * m.esc); for (const t of TOCHAS) redondo(t.x, t.z, .12, t.y - 1, t.y + 1.5);
}
/** O portão fechado é um muro invisível bem mais alto que o desenho: nem pulo passa. Cada pessoa tem o seu. */
caixa(PORTAO.x, PORTAO.z, CAIS.larg + .2, .16, 0, PORTAO.y - .3, PORTAO.y + 8); const muro = COLISORES.at(-1);
export const fecharPortao = v => { muro.y1 = v ? PORTAO.y + 8 : -99; };
export const portaoFechado = () => muro.y1 > 0;
// Ilha dos Espelhos: entra só agora, depois de tudo sorteado, para não mexer em nada do resto (regras/espelhos.js)
ZONAS_SELVAGENS.push(...ZONAS_E); CANTOS.push(...CANTOS_E); COLISORES.push(...colisoresE());

const CEL = 8, mapa = new Map(); let marca = 0;
COLISORES.forEach(c => {
  const r = c.r ?? Math.hypot(c.hx, c.hz); c.marca = 0;
  for (let i = Math.floor((c.x - r) / CEL); i <= Math.floor((c.x + r) / CEL); i++)
    for (let j = Math.floor((c.z - r) / CEL); j <= Math.floor((c.z + r) / CEL); j++) {
      const k = i * 1000 + j; if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(c);
    }
});
const VAZIO = [];
/** Colisores perto de um ponto, sem repetir. */
export function perto(x, z, raio, saida = []) {
  saida.length = 0; marca++;
  for (let i = Math.floor((x - raio) / CEL); i <= Math.floor((x + raio) / CEL); i++)
    for (let j = Math.floor((z - raio) / CEL); j <= Math.floor((z + raio) / CEL); j++)
      for (const c of mapa.get(i * 1000 + j) || VAZIO) if (c.marca !== marca) { c.marca = marca; saida.push(c); }
  return saida;
}

export const LUGARES = [
  { nome: 'Praça dos Ovos', x: 0, z: 0, r: 17 }, { nome: 'Lago Claro', x: LAGO.x, z: LAGO.z, r: 34 },
  { nome: 'Treino', x: TREINO.x, z: TREINO.z, r: 16 }, { nome: 'Caverna', x: CAVERNA.x, z: -78, r: 17 },
  { nome: 'Praia', x: 8, z: 104, r: 20 }, { nome: 'Campo Alto', x: 66, z: 44, r: 24 },
  { nome: 'Clareira do Medo', x: ARENAS[0].x, z: ARENAS[0].z, r: 9 }, { nome: 'Cratera da Raiva', x: ARENAS[1].x, z: ARENAS[1].z, r: 9 }, { nome: 'Círculo do Pesadelo', x: ARENAS[2].x, z: ARENAS[2].z, r: 9 }, { nome: 'Ilha Sombria', x: ILHA.x, z: ILHA.z, r: 46 },
  ...LUGARES_E,
];
