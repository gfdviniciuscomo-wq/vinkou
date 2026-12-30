// Desenha menos sem mudar a aparência: celular e computador. Na Alta de um PC forte só sai da conta o que está fora da vista; as peças continuam inteiras. Corta malhas grandes em pedaços (o que está fora da vista não é desenhado),
// tira da conta árvores e pedras que a câmera não vê e usa uma versão simples das que estão longe.
import * as THREE from 'three';
import { enxuta, empilhar, crua } from './enxuto.js';
import { ENXUTO } from '../enxuto.js';
const v = new THREE.Vector3(), LADO = 100, LADO_OBRA = 18; // chão: poucos triângulos, melhor em pedaços grandes; casas e cantos: menores, para trocar pela versão de longe
/** O que o degrau do gráfico pede (DEGRAUS em aparelho.js). Mudou: tudo é refeito no quadro seguinte. */
const ajuste = { vez: 0, perto: 24, miudo: 38, sombra: true, fino: 0, tudo: false }; export function ajustarLeve({ perto = 24, miudo = 38, sombra = 30, tudo = false }) { ajuste.vez++; ajuste.tudo = tudo; ajuste.perto = perto; ajuste.miudo = miudo; ajuste.sombra = sombra > 20; ajuste.fino = perto > 17 ? 0 : 1; }

/** Malha construída em peças (casas, pedras, caverna): cada pedaço tem quatro versões: duas de perto, já com menos recortes, a de longe e a do horizonte. Devolve os pedaços. */
function fatiarObra(m) {
  const g = m.geometry, P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, q = new Map(), at = i => I ? I.getX(i) : i, K = m.material.customProgramCacheKey?.() || '', rocha = K.startsWith('rochosa');
  for (let t = 0; t < n; t++) { const a = at(t * 3), k = Math.floor(P.getX(a) / LADO_OBRA) * 1000 + Math.floor(P.getZ(a) / LADO_OBRA); let l = q.get(k); if (!l) q.set(k, l = []); l.push(a, at(t * 3 + 1), at(t * 3 + 2)); }
  const r = []; for (const l of q.values()) {
    const o = r.length ? new THREE.Mesh(undefined, m.material) : m, v = [ENXUTO ? enxuta(g, rocha ? .002 : .022, l) : crua(g, l)]; for (const c of rocha ? [.12, .3, .8] : [.06, .12, .2]) v.push(enxuta(v.at(-1), c, null, null, !rocha && c > .1)); const u = empilhar(v), ver = i => u.setDrawRange(...u.trechos[i]); for (const x of v) x.dispose(); u.computeBoundingBox(); u.computeBoundingSphere(); u.boundingSphere.radius += .4; o.geometry = u; o.frustumCulled = true;
    const p = { o, ver, i: 0, sombra: m.castShadow }; ver(0); o.onBeforeShadow = () => { if (!ajuste.sombra) ver(Math.max(2, p.i)); }; o.onAfterShadow = () => ver(p.i); // a sombra não precisa dos recortes finos
    if (o !== m) { o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.renderOrder = m.renderOrder; o.matrixAutoUpdate = false; } r.push(p);
  }
  for (const p of r) if (p.o !== m) m.add(p.o); g.dispose(); return r;
}
/** Divide a malha (o chão) em quadrados de 100 m, sem o fundo do mar que a água já esconde. Os pedaços usam os mesmos dados; muda só o trecho que cada um desenha. */
function fatiar(m) {
  const g = m.geometry, P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, q = new Map(), at = i => I ? I.getX(i) : i;
  for (let t = 0; t < n; t++) { const a = at(t * 3); if (P.getY(a) < -7 && P.getY(at(t * 3 + 1)) < -7 && P.getY(at(t * 3 + 2)) < -7) continue; const k = (Math.floor(P.getX(a) / LADO) + 500) * 1000 + Math.floor(P.getZ(a) / LADO) + 500; let l = q.get(k); if (!l) q.set(k, l = []); l.push(t); } if (q.size < 2) return;
  const partes = [], ordem = new Uint32Array([...q.values()].reduce((s, l) => s + l.length * 3, 0)); let o = 0; for (const l of q.values()) { const ini = o; for (const t of l) for (let k = 0; k < 3; k++) ordem[o++] = at(t * 3 + k); partes.push([ini, o - ini]); }
  const base = new THREE.BufferGeometry(); if (I) { for (const k in g.attributes) base.setAttribute(k, g.attributes[k]); base.setIndex(new THREE.BufferAttribute(ordem, 1)); }
  else for (const k in g.attributes) { // cor e direção em números menores: metade da memória
    const a = g.attributes[k], s = a.itemSize, c = a.array instanceof Float32Array && (k === 'normal' ? [Int8Array, 127, 4] : k === 'color' ? [Uint16Array, 65535, 4] : null), T = c ? c[0] : a.array.constructor, S = c ? c[2] : s, d = new T(ordem.length * S); for (let i = 0; i < ordem.length; i++) for (let j = 0; j < s; j++) { const x = a.array[ordem[i] * s + j]; d[i * S + j] = c ? Math.round(Math.max(-1, Math.min(1, x)) * c[1]) : x; }
    const B = c ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, S), s, 0, true) : new THREE.BufferAttribute(d, s, a.normalized); base.setAttribute(k, B);
  }
  const pos = base.attributes.position, idx = base.index; partes.forEach(([ini, conta], i) => {
    const p = new THREE.BufferGeometry(), cx = new THREE.Box3(); for (const k in base.attributes) p.setAttribute(k, base.attributes[k]); if (idx) p.setIndex(idx); p.setDrawRange(ini, conta); for (let j = ini; j < ini + conta; j++) cx.expandByPoint(v.fromBufferAttribute(pos, idx ? idx.getX(j) : j)); p.boundingBox = cx; p.boundingSphere = cx.getBoundingSphere(new THREE.Sphere()); p.boundingSphere.radius += .4;
    if (!i) { m.geometry = p; m.frustumCulled = true; return; } const f = new THREE.Mesh(p, m.material); f.castShadow = m.castShadow; f.receiveShadow = m.receiveShadow; f.renderOrder = m.renderOrder; f.matrixAutoUpdate = false; m.add(f);
  }); g.dispose();
}
/** Versão simples: junta os pontos que caem no mesmo cubinho. */
export function simples(g, cubo) {
  const P = g.attributes.position, chave = new Map(), novo = new Uint32Array(P.count), soma = [], A = Object.entries(g.attributes); for (let i = 0; i < P.count; i++) { const k = ((Math.round(P.getX(i) / cubo) + 512) * 1024 + Math.round(P.getY(i) / cubo) + 512) * 1024 + Math.round(P.getZ(i) / cubo) + 512; let n = chave.get(k); if (n === undefined) { chave.set(k, n = soma.length); soma.push([]); } soma[n].push(i); novo[i] = n; }
  const r = new THREE.BufferGeometry(); for (const [k, a] of A) { const d = new Float32Array(soma.length * a.itemSize); soma.forEach((l, n) => { for (let c = 0; c < a.itemSize; c++) { let s = 0; for (const i of l) s += a.getComponent(i, c); d[n * a.itemSize + c] = s / l.length; } if (k === 'normal') { v.fromArray(d, n * a.itemSize).normalize().toArray(d, n * a.itemSize); } }); r.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize)); }
  const I = [], n = g.index ? g.index.count : P.count, at = i => novo[g.index ? g.index.getX(i) : i]; for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (a !== b && b !== c && a !== c) I.push(a, b, c); } r.setIndex(I); return r;
}
/** Copa de longe: um cartão de folhas em cada três, maior. */
function copaLonge(g) {
  const r = new THREE.BufferGeometry(), n = g.attributes.position.count / 4, usa = []; for (let i = 0; i < n; i += 3) usa.push(i);
  for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize, d = new Float32Array(usa.length * 4 * s); usa.forEach((q, j) => { for (let c = 0; c < s; c++) { let m = 0; for (let p = 0; p < 4; p++) m += a.array[(q * 4 + p) * s + c] / 4; for (let p = 0; p < 4; p++) { const x = a.array[(q * 4 + p) * s + c]; d[(j * 4 + p) * s + c] = k === 'position' ? m + (x - m) * 1.62 : x; } } }); r.setAttribute(k, new THREE.BufferAttribute(d, s)); }
  const I = []; for (let j = 0; j < usa.length; j++) { const b = j * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); } r.setIndex(I); return r;
}
class Bando { // muitas cópias da mesma peça: só entram na conta as que aparecem
  constructor(m) {
    this.m = m; this.n = m.count; this.M = m.instanceMatrix.array.slice(); this.C = m.instanceColor?.array.slice(); if (m.userData.miolo && ENXUTO) { const g = m.geometry; g.computeBoundingSphere(); m.geometry = simples(g, g.boundingSphere.radius / 3.6); g.dispose(); } m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere, t = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; this.E = new Float32Array(this.n * 4); const K = new THREE.Matrix4();
    for (let i = 0; i < this.n; i++) { K.fromArray(this.M, i * 16); v.copy(b.center).applyMatrix4(K).toArray(this.E, i * 4); this.E[i * 4 + 3] = b.radius * K.getMaxScaleOnAxis(); } this.some = b.radius * (this.E[3] / b.radius || 1) < .6 ? 1 : 0; // miudeza some de longe
    this.sombra = m.castShadow; // celular fraco: só o que está perto faz sombra, e a da copa vem do miolo, que tem bem menos triângulos
    const folha = m.geometry.attributes.aFol, l = folha ? copaLonge(m.geometry) : m.userData.inteira ? null : t > 400 && !m.userData.miolo ? simples(m.geometry, b.radius / (m.userData.fino ? 20 : 6)) : m.userData.miolo && !ENXUTO ? simples(m.geometry, b.radius / 3.6) : null; if (l) { const L = this.l = new THREE.InstancedMesh(l, m.material, this.n); L.castShadow = m.castShadow; L.receiveShadow = m.receiveShadow; L.frustumCulled = false; if (this.C) L.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3); m.parent.add(L); }
  }
  olhar(plan, x, z, perto) {
    const { m, l, E, M, C } = this, por = (o, k, i) => { const A = o.instanceMatrix.array; for (let j = 0; j < 16; j++) A[k * 16 + j] = M[i * 16 + j]; if (C) for (let j = 0; j < 3; j++) o.instanceColor.array[k * 3 + j] = C[i * 3 + j]; }; let a = 0, b = 0; if (this.vez !== ajuste.vez) { this.vez = ajuste.vez; const s = ajuste.sombra, folha = !!m.geometry.attributes.aFol; m.castShadow = m.userData.miolo ? !s : this.sombra && (s || !folha); if (l) l.castShadow = this.sombra && s; }
    for (let i = 0; i < this.n; i++) { const X = E[i * 4], Y = E[i * 4 + 1], Z = E[i * 4 + 2], r = E[i * 4 + 3], d = Math.hypot(X - x, Z - z); if (this.some && d > ajuste.miudo) continue; if (d > 13) { let fora = false; for (const p of plan) if (p.normal.x * X + p.normal.y * Y + p.normal.z * Z + p.constant < -r - (ajuste.tudo ? 7 : 2.5)) { fora = true; break; } if (fora) continue; } if (l && d > perto) por(l, b++, i); else por(m, a++, i); }
    for (const [o, k] of [[m, a], [l, b]]) if (o) { o.count = k; o.visible = k > 0; for (const t of [o.instanceMatrix, C && o.instanceColor]) if (t) { t.clearUpdateRanges(); t.addUpdateRange(0, k * t.itemSize); t.needsUpdate = true; } }
  }
}
/** Prepara as peças do mundo e devolve a função que, a cada poucos quadros, refaz a conta do que aparece. */
export function aliviar(...grupos) {
  const bandos = [], obras = [], enfeites = []; for (const g of grupos) { const l = []; g.updateWorldMatrix(true, true); g.traverse(o => { if (o.isMesh) l.push(o); }); for (const o of l) { if (o.isInstancedMesh) { if (o.instanceMatrix.usage !== THREE.DynamicDrawUsage && o.count > 2 && o.material.type === 'MeshToonMaterial') bandos.push(new Bando(o)); } else if (!o.geometry.isInstancedBufferGeometry && !o.isSkinnedMesh && o.matrixWorld.equals(new THREE.Matrix4()) && o.material.type !== 'ShaderMaterial' && (o.geometry.index?.count ?? o.geometry.attributes.position.count) > 24000) { if (o.material.type === 'MeshToonMaterial' && !Array.isArray(o.material)) obras.push(...fatiarObra(o)); else fatiar(o); } else if (!o.castShadow && !o.isSkinnedMesh && o.frustumCulled && o.material.transparent) { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r < 1.4) enfeites.push([o, v.setFromMatrixPosition(o.matrixWorld).clone(), r, o.geometry.type === 'PlaneGeometry' && o.material.side === THREE.FrontSide && o.material.blending === THREE.NormalBlending ? new THREE.Vector3().setFromMatrixColumn(o.matrixWorld, 2).normalize() : null]); } } } // símbolos e brilhos pequenos: de longe não dá para ver, e cada um é um desenho a mais
  const F = new THREE.Frustum(), K = new THREE.Matrix4(), dir = new THREE.Vector3(), da = new THREE.Vector3(), pa = new THREE.Vector3(1e9, 0, 0); let n = 9;
  let vez = -1; return (cam, longe = ajuste.perto) => { cam.getWorldDirection(dir); if (vez !== ajuste.vez) { vez = ajuste.vez; n = 9; pa.x = 1e9; } const mexeu = dir.dot(da) < .9995 || cam.position.distanceToSquared(pa) > .25; if (n++ < 3 && dir.dot(da) > .985 && cam.position.distanceToSquared(pa) < 9 || !mexeu) return; n = 0; da.copy(dir); pa.copy(cam.position); F.setFromProjectionMatrix(K.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert())); const pl = F.planes.slice(0, 4); for (const b of bandos) b.olhar(pl, cam.position.x, cam.position.z, longe);
    for (const [o, p, r, f] of enfeites) { const x = cam.position.x - p.x, z = cam.position.z - p.z; o.layers.mask = ajuste.tudo || Math.hypot(x, z) < (r < .3 ? 16 : 28) && (!f || x * f.x + z * f.z > -.6) ? 1 : 0; } // longe ou de costas: sai da camada 0 e a câmera não vê; `visible` continua sendo da história
    for (const p of obras) { const d = p.o.geometry.boundingBox.distanceToPoint(cam.position), folga = i => p.i > i ? .92 : 1.05; p.ver(p.i = d > longe * 3 * folga(2) ? 3 : d > longe * folga(1) ? 2 : ajuste.fino); p.o.castShadow = p.sombra && (ajuste.sombra || p.i < 2); } };
}
