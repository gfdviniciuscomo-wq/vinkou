// Só no celular: desenha menos sem mudar a aparência. Corta malhas grandes em pedaços (o que está fora da vista não é desenhado),
// tira da conta árvores e pedras que a câmera não vê e usa uma versão simples das que estão longe.
import * as THREE from 'three';
const v = new THREE.Vector3(), LADO = 20;

/** Divide a malha em quadrados de 20 m. Os pedaços usam os mesmos dados; muda só o trecho que cada um desenha. */
function fatiar(m) {
  const g = m.geometry, P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, q = new Map(), at = i => I ? I.getX(i) : i;
  for (let t = 0; t < n; t++) { const a = at(t * 3), k = (Math.floor(P.getX(a) / LADO) + 500) * 1000 + Math.floor(P.getZ(a) / LADO) + 500; let l = q.get(k); if (!l) q.set(k, l = []); l.push(t); } if (q.size < 2) return;
  const ordem = new Uint32Array(n * 3), partes = []; let o = 0; for (const l of q.values()) { const ini = o; for (const t of l) for (let k = 0; k < 3; k++) ordem[o++] = at(t * 3 + k); partes.push([ini, o - ini]); }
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
    this.m = m; this.n = m.count; this.M = m.instanceMatrix.array.slice(); this.C = m.instanceColor?.array.slice(); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere, t = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; this.E = new Float32Array(this.n * 4); const K = new THREE.Matrix4();
    for (let i = 0; i < this.n; i++) { K.fromArray(this.M, i * 16); v.copy(b.center).applyMatrix4(K).toArray(this.E, i * 4); this.E[i * 4 + 3] = b.radius * K.getMaxScaleOnAxis(); } this.some = b.radius * (this.E[3] / b.radius || 1) < .6 ? 38 : 1e9; // miudeza some de longe
    const folha = m.geometry.attributes.aFol, l = folha ? copaLonge(m.geometry) : t > 400 ? simples(m.geometry, b.radius / 9) : null; if (l) { const L = this.l = new THREE.InstancedMesh(l, m.material, this.n); L.castShadow = m.castShadow; L.receiveShadow = m.receiveShadow; L.frustumCulled = false; if (this.C) L.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3); m.parent.add(L); }
  }
  olhar(plan, x, z, perto) {
    const { m, l, E, M, C } = this, por = (o, k, i) => { const A = o.instanceMatrix.array; for (let j = 0; j < 16; j++) A[k * 16 + j] = M[i * 16 + j]; if (C) for (let j = 0; j < 3; j++) o.instanceColor.array[k * 3 + j] = C[i * 3 + j]; }; let a = 0, b = 0;
    for (let i = 0; i < this.n; i++) { const X = E[i * 4], Y = E[i * 4 + 1], Z = E[i * 4 + 2], r = E[i * 4 + 3], d = Math.hypot(X - x, Z - z); if (d > this.some) continue; if (d > 13) { let fora = false; for (const p of plan) if (p.normal.x * X + p.normal.y * Y + p.normal.z * Z + p.constant < -r - 2.5) { fora = true; break; } if (fora) continue; } if (l && d > perto) por(l, b++, i); else por(m, a++, i); }
    for (const [o, k] of [[m, a], [l, b]]) if (o) { o.count = k; o.visible = k > 0; for (const t of [o.instanceMatrix, C && o.instanceColor]) if (t) { t.clearUpdateRanges(); t.addUpdateRange(0, k * t.itemSize); t.needsUpdate = true; } }
  }
}
/** Prepara as peças do mundo e devolve a função que, a cada poucos quadros, refaz a conta do que aparece. */
export function aliviar(...grupos) {
  const bandos = []; for (const g of grupos) { const l = []; g.updateWorldMatrix(true, true); g.traverse(o => { if (o.isMesh) l.push(o); }); for (const o of l) { if (o.isInstancedMesh) { if (o.instanceMatrix.usage !== THREE.DynamicDrawUsage && o.count > 2 && o.material.type === 'MeshToonMaterial') bandos.push(new Bando(o)); } else if (!o.geometry.isInstancedBufferGeometry && !o.isSkinnedMesh && o.matrixWorld.equals(new THREE.Matrix4()) && (o.geometry.index?.count ?? o.geometry.attributes.position.count) > 24000) fatiar(o); } }
  const F = new THREE.Frustum(), K = new THREE.Matrix4(), dir = new THREE.Vector3(), da = new THREE.Vector3(), pa = new THREE.Vector3(1e9, 0, 0); let n = 9;
  return (cam, longe = 24) => { cam.getWorldDirection(dir); const mexeu = dir.dot(da) < .9995 || cam.position.distanceToSquared(pa) > .25; if (n++ < 3 && dir.dot(da) > .985 && cam.position.distanceToSquared(pa) < 9 || !mexeu) return; n = 0; da.copy(dir); pa.copy(cam.position); F.setFromProjectionMatrix(K.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert())); const pl = F.planes.slice(0, 4); for (const b of bandos) b.olhar(pl, cam.position.x, cam.position.z, longe); };
}
