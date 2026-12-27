// O que existe no mundo e onde. O visual desenha esta lista; as regras colidem com ela.
import { sorteio, ruido, fractal, suave } from './ruido.js';
import { altura, inclinacao, distCaminho, distLago, distClareira, LAGO, TREINO, CAVERNA } from './terreno.js';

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
  { id: 'mato-vila', nome: 'Mato da Vila', x: 40, z: 6, raio: 13, nivel: [1, 4] },
  { id: 'campo-alto', nome: 'Campo Alto', x: 63, z: 34, raio: 26, nivel: [4, 7] },
  { id: 'mato-praia', nome: 'Mato da Praia', x: 36, z: 77, raio: 17, nivel: [5, 8] },
  { id: 'bosque-sul', nome: 'Bosque do Sul', x: -34, z: 60, raio: 21, nivel: [7, 10] },
  { id: 'colina-oeste', nome: 'Colina do Oeste', x: -48, z: -30, raio: 20, nivel: [9, 12] },
  { id: 'mato-caverna', nome: 'Mato da Caverna', x: 6, z: -58, raio: 18, nivel: [12, 15] },
];
/** Em que mato alto este ponto está? (null fora dele) */
export function zonaEm(x, z) { if (matoAlto(x, z) < .3) return null; let m = null, d = 1; for (const q of ZONAS_SELVAGENS) { const t = Math.hypot(x - q.x, z - q.z) / q.raio; if (t < d) { d = t; m = q; } } return m; }
/** Quem chama para duelo. clareira = índice em CLAREIRAS onde a luta cabe (na vila, a própria praça). */
export const DUELISTAS = [
  { id: 'zeca', lugar: 'vila', x: 13.4, z: -2.2, rot: -1.7, nivel: 2 },
  { id: 'rosa', lugar: 'vila', x: -5.2, z: 12.6, rot: 2.8, nivel: 5 },
  { id: 'nino', lugar: 'lago', x: 27.6, z: -13.6, rot: .5, nivel: 8 },
  { id: 'dandara', lugar: 'caverna', x: -28.4, z: -48.2, rot: 1.1, nivel: 12 },
];
/** Onde o guardião espera, dentro da caverna. */
export const GUARDIAO = { x: CAVERNA.x, z: CAVERNA.fundo + 6, y: CAVERNA.y, rot: 0, nivel: 16 };

/** 0..1: onde fica o mato alto. */
export function matoAlto(x, z) {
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

// ---------- colisores ----------
// redondo: {x,z,r,y0,y1}   caixa: {x,z,hx,hz,rot,y0,y1}   cam: 0 = câmera ignora, 1 = câmera para, 2 = só a câmera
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
];
