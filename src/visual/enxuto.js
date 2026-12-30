// Só no celular: malhas com menos triângulos e pinturas menores, feitas na hora de carregar a partir dos mesmos arquivos (nada a mais para baixar).
import * as THREE from 'three';
import { ENXUTO } from '../enxuto.js';
import { aparelho } from './aparelho.js';

const T2 = n => { let t = 1024; while (t < n * 2) t *= 2; return t; };
class Indice { // número da chave -> número em ordem de chegada (bem mais rápido que um Map)
  constructor(n) { const t = T2(n); this.m = t - 1; this.k = new Float64Array(t).fill(-1); this.v = new Uint32Array(t); this.n = 0; }
  de(k) { let h = (Math.imul(k % 4294967296 | 0, 0x9E3779B1) ^ Math.imul(k / 4294967296 | 0, 0x85EBCA6B)) >>> 0; h = (h ^ h >>> 15) & this.m; while (this.k[h] !== k) { if (this.k[h] === -1) { this.k[h] = k; return this.v[h] = this.n++; } h = h + 1 & this.m; } return this.v[h]; }
}
const cru = a => a.isInterleavedBufferAttribute ? [a.data.array, a.data.stride, a.offset] : [a.array, a.itemSize, 0];
function guarda(T, n, itens, norm) { const b = T.BYTES_PER_ELEMENT, S = Math.ceil(itens * b / 4) * 4 / b, d = new T(n * S); return [d, S, S === itens ? new THREE.BufferAttribute(d, itens, norm) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, S), itens, 0, norm)]; } // sempre em pedaços de 4 bytes, como a placa gosta
/** Junta os pontos que caem no mesmo cubinho. Quinas, cores e emendas da pintura continuam separadas, e a malha não abre fresta: a posição é uma só para o cubinho todo. ordem: usa só estes pontos (3 por triângulo). parte: atributo cujo x separa pedaços que mexem sozinhos. fora: para casas, cores diferentes não se misturam e fica o ponto mais de fora (com a média, o forro atravessava as telhas). */
export function enxuta(g, cubo, ordem = null, parte = null, fora = false) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color || g.attributes.aCor, V = g.attributes.uv, W = parte && g.attributes[parte], I = g.index, n = ordem ? ordem.length : I ? I.count : P.count, at = ordem ? i => ordem[i] : I ? i => I.getX(i) : i => i;
  const total = P.count, cel = new Int32Array(total).fill(-1), novo = new Uint32Array(total), q = v => Math.round(v / cubo) + 4096, casa = new Indice(Math.min(n, total)), chave = new Indice(Math.min(n, total)), soma = [], quem = [], pos = [];
  for (let i = 0; i < n; i++) {
    const p = at(i); if (cel[p] >= 0) continue; const x = P.getX(p), y = P.getY(p), z = P.getZ(p), c = cel[p] = casa.de(((W ? Math.round(W.getX(p)) * 8192 : fora ? ((C.getX(p) * 2.99 | 0) * 9 + (C.getY(p) * 2.99 | 0) * 3 + (C.getZ(p) * 2.99 | 0)) * 8192 : 0) + q(x)) * 67108864 + q(y) * 8192 + q(z)); if (pos[c * 5 + 3] === undefined) pos.push(0, 0, 0, 0, p); pos[c * 5] += x; pos[c * 5 + 1] += y; pos[c * 5 + 2] += z; pos[c * 5 + 3]++;
    let k = c; k = k * 27 + (N ? (Math.round(N.getX(p) * 1.2) + 1) * 9 + (Math.round(N.getY(p) * 1.2) + 1) * 3 + Math.round(N.getZ(p) * 1.2) + 1 : 0); k = k * 512 + (C ? Math.min(7, C.getX(p) * 8 | 0) * 64 + Math.min(7, C.getY(p) * 8 | 0) * 8 + Math.min(7, C.getZ(p) * 8 | 0) : 0); k = k * 256 + (V ? (V.getX(p) * 16 & 15) * 16 + (V.getY(p) * 16 & 15) : 0);
    const v = novo[p] = chave.de(k); if (quem[v] === undefined) { quem.push(p); soma.push(0, 0, 0, 0, 0, 0, 0); } const s = v * 7; if (N) { soma[s] += N.getX(p); soma[s + 1] += N.getY(p); soma[s + 2] += N.getZ(p); } if (C) { soma[s + 3] += C.getX(p); soma[s + 4] += C.getY(p); soma[s + 5] += C.getZ(p); } soma[s + 6]++;
  }
  if (fora) { const nc = pos.length / 5, d = new Float32Array(nc * 3), m = new Float32Array(nc).fill(-Infinity), f = new Float32Array(pos.length); for (let p = 0; p < total; p++) if (cel[p] >= 0) { const c = cel[p] * 3; d[c] += N.getX(p); d[c + 1] += N.getY(p); d[c + 2] += N.getZ(p); }
    for (let p = 0; p < total; p++) if (cel[p] >= 0) { const c = cel[p], n = pos[c * 5 + 3], x = P.getX(p), y = P.getY(p), z = P.getZ(p), s = x * d[c * 3] / n + y * (d[c * 3 + 1] / n + .3) + z * d[c * 3 + 2] / n; if (s > m[c]) { m[c] = s; f[c * 5] = x * n; f[c * 5 + 1] = y * n; f[c * 5 + 2] = z * n; } }
    for (let c = 0; c < nc; c++) for (let j = 0; j < 3; j++) pos[c * 5 + j] = f[c * 5 + j]; }
  const m = quem.length, r = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) {
    if (k === 'position') { const d = new Float32Array(m * 3); for (let v = 0; v < m; v++) { const c = cel[quem[v]] * 5; for (let j = 0; j < 3; j++) d[v * 3 + j] = pos[c + j] / pos[c + 3]; } r.setAttribute(k, new THREE.BufferAttribute(d, 3)); }
    else if (k === 'normal') { const [d, S, b] = guarda(Int8Array, m, 3, true); for (let v = 0; v < m; v++) { const x = soma[v * 7], y = soma[v * 7 + 1], z = soma[v * 7 + 2], l = Math.hypot(x, y, z) || 1; d[v * S] = Math.round(x / l * 127); d[v * S + 1] = Math.round(y / l * 127); d[v * S + 2] = Math.round(z / l * 127); } r.setAttribute(k, b); }
    else if (k === 'color') { const [d, S, b] = guarda(Uint16Array, m, 3, true); for (let v = 0; v < m; v++) for (let j = 0; j < 3; j++) d[v * S + j] = Math.round(Math.min(1, soma[v * 7 + 3 + j] / soma[v * 7 + 6]) * 65535); r.setAttribute(k, b); }
    else { const [A, s, o] = cru(a), junto = k.startsWith('skin'), [d, S, b] = guarda(A.constructor, m, a.itemSize, a.normalized); for (let v = 0; v < m; v++) { const p = junto ? pos[cel[quem[v]] * 5 + 4] : quem[v]; for (let j = 0; j < a.itemSize; j++) d[v * S + j] = A[p * s + o + j]; } r.setAttribute(k, b); } // os ossos são um só por cubinho, para nada se separar quando o corpo mexe
  }
  const J = []; for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (cel[a] !== cel[b] && cel[b] !== cel[c] && cel[a] !== cel[c]) J.push(novo[a], novo[b], novo[c]); }
  r.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(J) : new Uint16Array(J), 1)); return r;
}

/** Um pedaço da malha sem tirar nada, no mesmo formato de números que `enxuta` usa (para as duas caberem na mesma pilha). ordem: os pontos, 3 por triângulo. */
export function crua(g, ordem) {
  const novo = new Map(), quem = [], J = ordem.map(p => { let v = novo.get(p); if (v === undefined) { novo.set(p, v = quem.length); quem.push(p); } return v; }), m = quem.length, r = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, T = k === 'position' ? null : k === 'normal' ? [Int8Array, 127] : k === 'color' ? [Uint16Array, 65535] : [cru(a)[0].constructor, 0], [d, S, b] = T ? guarda(T[0], m, T[1] ? 3 : n, T[1] ? true : a.normalized) : [new Float32Array(m * 3), 3]; const [A, s, o] = cru(a); for (let v = 0; v < m; v++) for (let j = 0; j < Math.min(n, S); j++) d[v * S + j] = T?.[1] ? Math.round(Math.max(k === 'color' ? 0 : -1, Math.min(1, a.getComponent(quem[v], j))) * T[1]) : A[quem[v] * s + o + j]; r.setAttribute(k, T ? b : new THREE.BufferAttribute(d, 3)); }
  r.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(J) : new Uint16Array(J), 1)); return r;
}

/** Várias versões da mesma malha numa geometria só, uma depois da outra. g.trechos[i] = [começo, quantos]: escolher a versão é mudar o trecho desenhado, sem trocar de malha. */
export function empilhar(l) {
  const r = new THREE.BufferGeometry(), J = [], total = l.reduce((s, g) => s + g.attributes.position.count, 0); r.trechos = [];
  for (const k of Object.keys(l[0].attributes)) { const a = l[0].attributes[k], [A, S] = cru(a), d = new A.constructor(total * S); let o = 0; for (const g of l) { const B = cru(g.attributes[k])[0]; d.set(B, o); o += B.length; } r.setAttribute(k, a.isInterleavedBufferAttribute ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, S), a.itemSize, 0, a.normalized) : new THREE.BufferAttribute(d, S, a.normalized)); }
  let b = 0; for (const g of l) { const A = g.index.array; r.trechos.push([J.length, A.length]); for (let i = 0; i < A.length; i++) J.push(A[i] + b); b += g.attributes.position.count; } r.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(J) : new Uint16Array(J), 1)); return r;
}

// ---------- pessoas e Vinkous: malha completa, média e de longe ----------
const versoes = new WeakMap();
/** Prepara as malhas menores de um modelo. alto: altura dele em metros; finura: em quantos cubinhos a altura é dividida, na média e na de longe. */
let vez = Promise.resolve(); const jogando = () => document.body.classList.contains('pronto'), folego = () => new Promise(r => setTimeout(r, 12));
/** O mesmo de `versoesDe`, uma malha por quadro e um modelo de cada vez: com o jogo na tela, fazer os do rival todos juntos parava a imagem no começo da luta. */
function versoesAosPoucos(cena, alto, finura) { return vez = vez.then(async () => { const l = []; cena.traverse(o => { if (o.isMesh) l.push(o); }); for (const o of l) for (let n = 1; n <= finura.length; n++) { if (versoes.has(o.geometry)) break; await folego(); (o.userData.feitas ??= [o.geometry]).push(menorQue(o.geometry, o.userData.feitas.at(-1), alto / finura[n - 1])); if (n === finura.length) { registrar(o.geometry, o.userData.feitas); delete o.userData.feitas; } } }).catch(e => console.error(e)); }
const menorQue = (g, de, cubo) => { const v = de.index?.count > 900 ? enxuta(de, cubo) : de; if (v !== g) { v.boundingBox = g.boundingBox; v.boundingSphere = g.boundingSphere; } return v; };
function registrar(g, l) { for (const v of l) versoes.set(v, l); g.addEventListener('dispose', () => { for (const v of l) if (v !== g) v.dispose(); }); }
function versoesDe(cena, alto, finura) {
  cena.traverse(o => {
    if (!o.isMesh || versoes.has(o.geometry)) return; const g = o.geometry, l = [g]; for (const f of finura) { const v = l.at(-1).index?.count > 900 ? enxuta(g, alto / f) : l.at(-1); if (v !== g) { v.boundingBox = g.boundingBox; v.boundingSphere = g.boundingSphere; } l.push(v); versoes.set(v, l); }
    versoes.set(g, l); g.addEventListener('dispose', () => { for (const v of l) if (v !== g) v.dispose(); });
  });
}
const V3 = new THREE.Vector3(), menor = { fraco: { cor: 1024, rosto: 512, pequeno: 512 }, medio: { cor: 1024, rosto: 512, pequeno: 1024 }, forte: { cor: 1024, rosto: 1024, pequeno: 1024 } };
async function encolher(cena, pequeno) {
  const L = menor[aparelho()], feitas = new Map(); cena.traverse(o => { if (!o.isMesh) return; for (const m of [o.material].flat()) for (const n of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap']) { const t = m[n]; if (t?.image && !feitas.has(t.source)) feitas.set(t.source, [t, /rosto/.test(m.name + o.name) ? L.rosto : pequeno ? L.pequeno : L.cor]); } });
  for (const [s, [t, max]] of feitas) { const im = t.image, k = max / Math.max(im.width, im.height); if (!(k < 1)) continue; const w = Math.round(im.width * k), h = Math.round(im.height * k); try { const b = await createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (b.width !== w) { b.close(); continue; } s.data = b; s.needsUpdate = true; im.close?.(); } catch { /* navegador antigo: fica a grande */ } }
}
/** Modelo recém-aberto: no celular, pintura menor e malhas de longe. No PC não muda nada. gente: pessoa, que tem dedos e merece malha mais fina. */
export async function emagrecer(cena, gente = false) {
  if (!ENXUTO) return cena; const alto = gente ? 1.5 : new THREE.Box3().setFromObject(cena).getSize(V3).y || 1; await encolher(cena, !gente && alto < .45); if (jogando()) await versoesAosPoucos(cena, alto, gente ? [80, 34] : [52, 24]); else versoesDe(cena, alto, gente ? [80, 34] : [52, 24]); return cena;
}
/** O mesmo para o que não vem de arquivo de modelo (o guardião). */
export function afinavel(obj, alto) { if (ENXUTO) versoesDe(obj, alto, [70, 30]); return obj; }
/** Uma vez por quadro, para cada pessoa ou Vinkou na tela: escolhe a malha e a sombra pela distância. d: o desenho; dist: metros da câmera; A: o degrau do gráfico. */
export function afinar(d, dist, A) {
  const q = d.afina ??= { c: -1, s: null, v: Math.random() * 20 | 0 }, folga = (l, dentro) => dist < l * (dentro ? 1.12 : 1), c = !A || folga(A.bicho[0], q.c === 0) ? 0 : folga(A.bicho[1], q.c >= 0 && q.c < 2) ? 1 : 2, s = !A || folga(A.sombra, q.s); if (c === q.c && s === q.s && ++q.v % 20) return; q.c = c; q.s = s;
  d.obj.traverse(o => { if (!o.isMesh) return; const l = versoes.get(o.geometry); if (l && o.geometry !== l[c]) o.geometry = l[c]; const u = o.userData; u.fazSombra ??= o.castShadow; o.castShadow = u.fazSombra && s; }); // de tempo em tempo confere tudo de novo: o Vinkou pode ter trocado de forma
}
/** O que está escondido também não gasta conta de posição. */
export function dormir(o, visivel) { o.matrixWorldAutoUpdate = visivel; }
