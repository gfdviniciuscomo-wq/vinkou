// Oficina das peças dos cantinhos: madeira com veios, nós e pontas lascadas, moirões, barris, caixotes, lã. Tudo vira uma malha só por canto.
import * as THREE from 'three';
import { DE_TOQUE } from '../toque.js';
import { RAMPA, CONTORNO, remendar } from './materiais.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const qq = new THREE.Quaternion(), ee = new THREE.Euler();
export const mt = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(ee.set(rx, ry, rz)), V(sx, sy, sz));
/** Leva a peça deitada em X (de -L/2 a L/2) de um ponto a outro. giro: em volta do próprio eixo. */
export const entre = (a, b, giro = 0) => { const d = b.clone().sub(a).normalize(), lado = Math.abs(d.y) > .999 ? V(0, 0, 1) : Y.clone().cross(d).normalize(), cima = d.clone().cross(lado).negate(), z = d.clone().cross(cima); const m = new THREE.Matrix4().makeBasis(d, cima.clone().applyAxisAngle(d, giro), z.applyAxisAngle(d, giro)); return m.setPosition(a.clone().lerp(b, .5)); };

/** Junta as peças. veio: 0 = liso; outro número = madeira, com desenho próprio. */
export class Monte {
  constructor() { this.p = []; this.n = []; this.c = []; this.v = []; }
  por(geo, m, cor, { veio = 0, tinta = 1, sujo = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.color, W = g.attributes.aV, v = V(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(m), k = new THREE.Color(cor), y0 = m.elements[13];
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); const f = tinta * (sujo ? 1 - sujo * Math.max(0, 1 - (v.y - y0) / .5) ** 2 : 1); this.c.push(k.r * f * (T ? T.getX(i) : 1), k.g * f * (T ? T.getY(i) : 1), k.b * f * (T ? T.getZ(i) : 1));
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); if (W) this.v.push(W.getX(i), W.getY(i), veio); else this.v.push(P.getX(i), P.getY(i) + P.getZ(i), veio);
    } return this;
  }
  malha(mat, sombra = true) { const g = new THREE.BufferGeometry(); for (const [a, l] of [['position', this.p], ['normal', this.n], ['color', this.c], ['aV', this.v]]) g.setAttribute(a, new THREE.Float32BufferAttribute(l, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = sombra; m.matrixAutoUpdate = false; return m; }
}
/** Pintura dos cantinhos: guarda a cor mesmo onde o campo ainda está cinza, e desenha os veios da madeira. */
export const pinturaDeCanto = () => remendar(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMPA }), { vivo: true, chave: 'canto', cabVert: 'attribute vec3 aV; varying vec3 vV;\n', cabFrag: 'varying vec3 vV;\n', vert: { begin_vertex: 'vV=aV;' }, frag: {
  color_fragment: `if(vV.z>.001){ float s=vV.z*17.3, perto=smoothstep(26.,9.,distance(vPosM,cameraPosition)); vec2 w=vV.xy; float on=rdf(vec2(w.x*.5+s,w.y*2.6+s*2.)); vec2 no=(w-vec2(fract(s*1.37)*1.4-.7,(fract(s*2.11)-.5)*.09))*vec2(1.,2.6); float dn=length(no);
    float veio=sin(w.y*62.+on*13.+s+.055/(dn*dn+.02)); float fio=smoothstep(.35,1.,veio)*perto, fino=rdf(vec2(w.x*1.5+s,w.y*46.)); diffuseColor.rgb*=(1.-.27*fio)*(.84+.32*mix(.5,fino,perto)); diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.42,.38),smoothstep(.075,.03,dn)*perto); diffuseColor.rgb*=.93+.16*rdf(vPosM.xz*.8+s); } else diffuseColor.rgb*=.94+.12*rdf(vPosM.xz*2.1+vPosM.y);`,
  opaque_fragment: '=' + CONTORNO(.35) + '\n#include <opaque_fragment>' } });

/** Tábua torta, de quinas gastas. L comprimento em X, H altura, E espessura. curva: barriga em metros. lasca: pontas quebradas [esquerda, direita] em metros. */
export function tabua(L, H, E, r, { curva = .02, lasca = [0, 0], segs = 4 } = {}) {
  const c = Math.min(H, E) * .3, sec = [[-H / 2 + c, E / 2], [H / 2 - c, E / 2], [H / 2, E / 2 - c], [H / 2, -E / 2 + c], [H / 2 - c, -E / 2], [-H / 2 + c, -E / 2], [-H / 2, -E / 2 + c], [-H / 2, E / 2 - c]], n = sec.length, P = [], W = [], T = [], aneis = [], b1 = (r() - .5) * 2 * curva, b2 = (r() - .5) * curva, tor = (r() - .5) * .07;
  for (let i = 0; i <= segs; i++) { const u = i / segs - .5, ponta = i === 0 ? 0 : i === segs ? 1 : -1, l = ponta < 0 ? 0 : lasca[ponta], gordo = 1 + (r() - .5) * .07, a = tor * u * 2; aneis.push(sec.map(([h, e], j) => { const y = (h + (r() - .5) * .006) * gordo, z = e, x = u * L + (l ? (ponta ? -1 : 1) * l * ((j * 7 + i) % 5 / 4) * (.55 + r() * .45) : (r() - .5) * .015); return [x, y * C(a) - z * S(a) + b1 * (1 - 4 * u * u) , y * S(a) + z * C(a) + b2 * (1 - 4 * u * u), h, e]; })); }
  const tri = (a, b, d, t) => { for (const q of [a, b, d]) { P.push(q[0], q[1], q[2]); W.push(q[0], q[3] + q[4] * .8, 0); T.push(t, t, t); } };
  for (let i = 0; i < segs; i++) for (let j = 0; j < n; j++) { const a = aneis[i][j], b = aneis[i + 1][j], d = aneis[i + 1][(j + 1) % n], e = aneis[i][(j + 1) % n], quina = j % 2 ? 1.13 : 1; tri(a, d, b, quina); tri(a, e, d, quina); }
  for (const [k, s] of [[0, 1], [segs, -1]]) { const m = [0, 0, 0, 0, 0]; for (const q of aneis[k]) q.forEach((v, i) => { m[i] += v / n; }); for (let j = 0; j < n; j++) { const a = aneis[k][j], b = aneis[k][(j + 1) % n]; s > 0 ? tri(m, b, a, 1.28) : tri(m, a, b, 1.28); } }
  return fechar(P, W, T);
}
function fechar(P, W, T) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (W) g.setAttribute('aV', new THREE.Float32BufferAttribute(W, 3)); if (T) g.setAttribute('color', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals(); return g; }
/** Moirão de tronco, em pé, da base (y 0) ao alto. ponta: topo cortado em bico. */
export function moirao(H, R, r, { lados = DE_TOQUE ? 7 : 9, segs = 4, bico = .05 } = {}) {
  const P = [], W = [], T = [], an = [], tx = (r() - .5) * .05, tz = (r() - .5) * .05; for (let i = 0; i <= segs; i++) { const u = i / segs, R1 = R * (1.1 - .16 * u) * (1 + (r() - .5) * .08); an.push(Array.from({ length: lados }, (_, j) => { const a = j / lados * TAU, q = R1 * (1 + S(j * 2.4 + H * 9) * .05); return [S(a) * q + tx * S(u * 3), u * H + (i === segs ? S(a) * bico : 0), C(a) * q + tz * S(u * 3), a * R]; })); }
  const tri = (a, b, d, t) => { for (const q of [a, b, d]) { P.push(q[0], q[1], q[2]); W.push(q[1], q[3], 0); T.push(t, t, t); } };
  for (let i = 0; i < segs; i++) for (let j = 0; j < lados; j++) { const a = an[i][j], b = an[i + 1][j], k = (j + 1) % lados, d = [...an[i + 1][k]], e = [...an[i][k]]; if (!k) d[3] = e[3] = TAU * R; tri(a, d, b, i ? 1 : .86); tri(a, e, d, i ? 1 : .86); } const m = [tx * S(3), H, tz * S(3), 0]; for (let j = 0; j < lados; j++) tri(an[segs][j], an[segs][(j + 1) % lados], m, 1.5); return fechar(P, W, T);
}
export const torno = (pontos, lados = DE_TOQUE ? 12 : 18) => new THREE.LatheGeometry(pontos.map(([x, y]) => new THREE.Vector2(x, y)), lados);
export const macia = (d = DE_TOQUE ? 3 : 5) => new THREE.IcosahedronGeometry(1, d);
/** Tubo que passa pelos pontos: cordas, varas, alças. */
export const tubo = (pts, R, n = 12, lados = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, R, lados);
/** Bola de lã: tufos redondos encostados, com o fundo de cada dobra mais escuro. */
export function la(det, n, fofo, larg, semente = 0) {
  const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, T = new Float32Array(P.count * 3), N = g.attributes.normal, pts = Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, a = i * 2.39996 + semente, q = Math.sqrt(1 - y * y), j = S(i * 12.9 + semente) * .1; return V(C(a + j) * q, y, S(a + j) * q); }), d = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
  const alto = v => { let h = 0; for (let i = 0; i < n; i++) { const q = 1 - (1 - v.dot(pts[i])) / larg; if (q > 0) h = Math.max(h, Math.sqrt(q) * (.86 + .14 * S(i * 5.1))); } return h; }, em = (v, o) => o.copy(v).multiplyScalar(1 + fofo * alto(v));
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); t1.set(-d.z, .01, d.x).cross(d).normalize(); t2.crossVectors(d, t1); const e = .03, h = alto(d), p0 = em(d, V(0, 0, 0)); em(a.copy(d).addScaledVector(t1, e).normalize(), a); em(b.copy(d).addScaledVector(t2, e).normalize(), b); a.sub(p0); b.sub(p0); a.cross(b).normalize(); if (a.dot(d) < 0) a.negate(); a.lerp(d, .12).normalize(); P.setXYZ(i, p0.x, p0.y, p0.z); N.setXYZ(i, a.x, a.y, a.z); const k = .62 + .4 * THREE.MathUtils.smoothstep(h, .3, .85); T[i * 3] = k; T[i * 3 + 1] = k * .985; T[i * 3 + 2] = k * (.94 + .06 * h); }
  g.setAttribute('color', new THREE.BufferAttribute(T, 3)); return g;
}
