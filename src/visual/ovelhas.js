// As ovelhas do pasto: andam devagar, pastam e fogem de quem corre, dos selvagens e das lutas. São só enfeite: ninguém esbarra nelas. Todas num desenho só.
import * as THREE from 'three';
import { ENXUTO } from '../enxuto.js';
import { altura } from '../regras/terreno.js';
import { PASTO, MOIROES } from '../regras/mundo.js';
import { RAMPA, CONTORNO, U, remendar } from './materiais.js';
import { enxuta } from './enxuto.js';
import { Monte, V, S, C, TAU, mt, la, macia, torno, tubo } from './oficina.js';
const LA = 0xfff9ec, CARA = 0x8a6a70, FOCINHO = 0xf0b9ae, CASCO = 0x3b2f3c;
/** O corpo inteiro. aV.x diz a parte: 1 corpo, 2 cabeça, 3 a 6 pernas, 7 rabo. */
function corpo() {
  const o = new Monte(), D = ENXUTO, p = (parte, g, m, cor) => { const a = o.v.length; o.por(g, m, cor); for (let i = a; i < o.v.length; i += 3) { o.v[i] = parte; o.v[i + 1] = o.v[i + 2] = 0; } }, b = macia(D ? 1 : 4), P = macia(D ? 0 : 2);
  p(1, la(D ? 7 : 13, 46, .24, .1), mt(0, .67, -.02, 0, 0, 0, .335, .31, .45), LA); p(1, la(D ? 4 : 7, 20, .24, .16, 2), mt(0, .82, .3, .5, 0, 0, .2, .2, .2), LA); p(7, la(D ? 3 : 5, 14, .16, .2, 4), mt(0, .72, -.53, -.5, 0, 0, .085, .085, .12), LA);
  // cabeça: testa larga, focinho comprido, tudo macio
  const cab = new THREE.IcosahedronGeometry(1, D ? 4 : 8), Q = cab.attributes.position, v = V(0, 0, 0), T = new Float32Array(Q.count * 3), a = new THREE.Color(CARA), f = new THREE.Color(FOCINHO), k = new THREE.Color(); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).normalize(); const t = Math.max(0, v.z), n = 1 - .4 * t * t, boch = Math.exp(-((v.z - .35) ** 2) * 9) * .1; k.copy(a).lerp(f, THREE.MathUtils.smoothstep(v.z - v.y * .25, .62, .82)); T.set([k.r, k.g, k.b], i * 3); Q.setXYZ(i, v.x * (.135 * n + boch * .22), v.y * .15 * (1 - .36 * t * t) - t * t * .055, v.z * (v.z > 0 ? .235 : .13)); } cab.setAttribute('color', new THREE.BufferAttribute(T, 3)); { const ix = new Map(), N = new Float32Array(Q.count * 3); cab.computeVertexNormals(); const F = cab.attributes.normal, ch = i => [Q.getX(i), Q.getY(i), Q.getZ(i)].map(x => Math.round(x * 2e3)).join(); for (let i = 0; i < Q.count; i++) { const c = ch(i), q = ix.get(c) || V(0, 0, 0); q.add(v.fromBufferAttribute(F, i)); ix.set(c, q); } for (let i = 0; i < Q.count; i++) { v.copy(ix.get(ch(i))).normalize(); N.set([v.x, v.y, v.z], i * 3); } cab.setAttribute('normal', new THREE.BufferAttribute(N, 3)); }
  const H = (x, y, z, rx, ry, rz, sx, sy, sz) => mt(x, y + .9, z + .5, rx, ry, rz, sx, sy, sz); p(2, cab, H(0, 0, 0, .28, 0, 0, 1), 0xffffff); p(2, la(D ? 5 : 8, 18, .24, .18, 1), H(0, .125, -.035, .2, 0, 0, .125, .085, .115), LA); for (const [x, y, z, s] of [[.08, .1, .03, .05], [-.075, .105, .035, .052], [0, .125, .06, .055]]) p(2, la(D ? 2 : 4, 9, .16, .3, x * 40), H(x, y, z, 0, 0, 0, s), LA);
  for (const s of [-1, 1]) {
    p(2, b, H(s * .098, .035, .083, 0, s * .75, 0, .044, .056, .032), 0xffffff); p(2, b, H(s * .108, .032, .107, 0, s * .75, 0, .029, .041, .014), 0x2a1d2b); p(2, P, H(s * .108, .05, .12, 0, 0, 0, .0115), 0xffffff); p(2, b, H(s * .099, .09, .082, .1, s * .75, s * -.18, .042, .011, .024), 0x6b4f58);
    p(2, b, H(s * .185, .045, -.03, .25, s * .25, s * -.42, .098, .03, .052), CARA); p(2, b, H(s * .192, .037, -.012, .25, s * .25, s * -.42, .068, .017, .036), 0xe9a5ad); p(2, P, H(s * .03, -.1, .205, 0, 0, 0, .0105, .0075, .008), 0x4b3340);
  }
  p(2, b, H(0, -.077, .216, .5, 0, 0, .034, .02, .016), 0x54394a); p(2, tubo([V(-.035, -.128, .175), V(-.012, -.136, .195), V(0, -.128, .2), V(.012, -.136, .195), V(.035, -.128, .175)], .0042, 10, 4), H(0, 0, 0), 0x4b3340);
  // sininho no pescoço
  p(1, new THREE.TorusGeometry(.128, .017, 6, 18), mt(0, .8, .425, .95, 0, 0, 1), 0xd84a3f); p(1, torno([[0, .05], [.03, .046], [.036, .01], [.05, -.022], [.046, -.026], [0, -.02]], 12), mt(0, .685, .51), 0xffcb45);
  const pe = [[-1, 1], [1, 1], [-1, -1], [1, -1]]; pe.forEach(([x, z], i) => { const q = 3 + i, X = x * .155, Z = z * .24; p(q, torno([[0, 0], [.047, 0], [.052, .02], [.045, .07], [0, .075]], D ? 7 : 11), mt(X, 0, Z + .008, 0, 0, 0, 1, 1, 1.15), CASCO); p(q, torno([[.036, .06], [.034, .14], [.043, .21], [.04, .3], [.06, .42], [0, .45]], D ? 7 : 11), mt(X, 0, Z), CARA); p(q, la(D ? 2 : 4, 11, .16, .26, i), mt(X, .4, Z, 0, 0, 0, .086, .09, .1), LA); });
  return o;
}
const GIRA = `mat2 giraO(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }\n`;
const mexe = (v, p) => `{ float q=floor(aV.x+.5); if(q>1.5&&q<2.5){ vec3 e=vec3(0.,.84,.36)*${p}; ${v}-=e; ${v}.yz=giraO(iA.z*1.12)*${v}.yz; ${v}.xz=giraO(iA.w)*${v}.xz; ${v}+=e; ${p > 0 ? `${v}.y-=iA.z*.23; ${v}.z+=iA.z*.1;` : ''} } else if(q>2.5&&q<6.5){ float f=iA.x+((q<3.5||q>5.5)?0.:3.14159); vec3 e=vec3(0.,.42,q<4.5?.24:-.24)*${p}; ${v}-=e; ${v}.yz=giraO(sin(f)*iA.y*.55)*${v}.yz; ${v}+=e; ${p > 0 ? `if(q<9.) ${v}.y+=max(0.,cos(f))*iA.y*.04*step(${v}.y,.36);` : ''} } else if(q>6.5){ ${v}.x+=${p > 0 ? 'sin(uTempo*7.+iA.x)*.02*(.4+iA.y)' : '0.'}; } }`;
export class Ovelhas {
  constructor(n = 6) {
    const g = corpo().malha(null).geometry, mat = remendar(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMPA }), { vivo: true, chave: 'ovelha', cabVert: 'attribute vec3 aV; attribute vec4 iA;\n' + GIRA, vert: { beginnormal_vertex: mexe('objectNormal', 0).replaceAll('*0', '*0.'), begin_vertex: mexe('transformed', 1).replaceAll(')*1;', ')*1.;') }, frag: { opaque_fragment: '=' + CONTORNO(.5) + '\n#include <opaque_fragment>' } });
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); this.geo = [g]; if (ENXUTO) { const l = enxuta(g, .075, null, 'aV'); l.setAttribute('iA', this.a); this.geo.push(l); } /* de longe, no celular: bem menos triângulos */ this.obj = new THREE.InstancedMesh(g, mat, n); this.obj.castShadow = this.obj.receiveShadow = true; this.obj.frustumCulled = false; this.m = new THREE.Matrix4(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion();
    this.l = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + .6, d = 3.2 + (i % 3) * 2.8; return { x: PASTO.x + S(a) * d, z: PASTO.z + C(a) * d, rumo: a * 3, v: 0, fase: i, cab: 1, lado: 0, t: 1 + i * .8, faz: 'pasta', alvo: 0, k: [1, .92, 1.08, .74, 1, .7][i % 6], medo: 0 }; }); this.som = 0;
  }
  /** corpos: quem está perto [{ x, z, corre, bicho }]. luta: centro da luta, ou null. bale(x, z): uma ovelha baliu. */
  quadro(dt, cam, corpos, luta, bale) {
    this.obj.visible = Math.hypot(cam.position.x - PASTO.x, cam.position.z - PASTO.z) < (ENXUTO ? 48 : 85); if (this.geo[1]) { const perto = this.l.some(o => Math.hypot(cam.position.x - o.x, cam.position.z - o.z) < 10); this.obj.geometry = this.geo[perto ? 0 : 1]; this.obj.castShadow = perto; } if (!this.obj.visible || !dt) return; dt = Math.min(dt, .05);
    this.l.forEach((o, i) => {
      let fx = 0, fz = 0, susto = 0; const foge = (x, z, r, f = 1) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || .01; if (d < r) { const k = (1 - d / r) * f; fx += dx / d * k; fz += dz / d * k; susto = Math.max(susto, k); } };
      for (const c of corpos) foge(c.x, c.z, c.bicho ? 2.6 : c.corre ? 4.4 : 1.25, c.corre || c.bicho ? 1.3 : .8); foge(cam.position.x, cam.position.z, 1.9, .7); if (luta) foge(luta.x, luta.z, 7.5, 2); for (const u of this.l) if (u !== o) { const dx = o.x - u.x, dz = o.z - u.z, d = Math.hypot(dx, dz) || .01; if (d < 1.15) { fx += dx / d * .35; fz += dz / d * .35; } }
      for (const [q, r] of [[PASTO.abrigo, 2.9], [PASTO.cocho, 1.7], [{ x: PASTO.feno[0][0], z: PASTO.feno[0][1] }, 2.4]]) foge(q.x, q.z, r, .5); { const dx = o.x - PASTO.x, dz = o.z - PASTO.z, d = Math.hypot(dx, dz), lim = PASTO.r - 1.7; if (d > lim) { fx -= dx / d * (d - lim) * 1.6; fz -= dz / d * (d - lim) * 1.6; } }
      if (susto > .12) { if (o.medo <= 0) bale?.(o.x, o.z); o.medo = 1.1; } o.medo -= dt; o.t -= dt; const f = Math.hypot(fx, fz); let quer = 0;
      if (o.medo > 0 && f > .05) { o.alvo = Math.atan2(fx, fz); quer = 2.7; } else if (f > .3) { o.alvo = Math.atan2(fx, fz); quer = .5; } else { if (o.t <= 0) { const r = Math.random(); o.faz = r < .5 ? 'pasta' : r < .8 ? 'anda' : 'olha'; o.t = o.faz === 'pasta' ? 4 + Math.random() * 7 : 1.6 + Math.random() * 3; if (o.faz === 'anda') o.alvo = o.rumo + (Math.random() - .5) * 2.4; o.vira = (Math.random() - .5) * .9; if (o.faz === 'olha' && Math.random() < .3) bale?.(o.x, o.z); } if (o.faz === 'anda') quer = .42; }
      const giro = Math.atan2(S(o.alvo - o.rumo), C(o.alvo - o.rumo)); if (quer) o.rumo += giro * Math.min(1, dt * (quer > 1 ? 7 : 2)); o.v += (quer - o.v) * Math.min(1, dt * 5); o.x += S(o.rumo) * o.v * dt; o.z += C(o.rumo) * o.v * dt; { const dx = o.x - PASTO.x, dz = o.z - PASTO.z, d = Math.hypot(dx, dz), m = PASTO.r - .9; if (d > m) { o.x = PASTO.x + dx / d * m; o.z = PASTO.z + dz / d * m; } }
      o.fase += dt * (3 + o.v * 6.5) * (o.v > .05 ? 1 : 0); const cab = quer ? 0 : o.faz === 'pasta' ? 1 : 0; o.cab += (cab - o.cab) * Math.min(1, dt * 3); o.lado += ((quer || cab ? 0 : o.vira || 0) - o.lado) * Math.min(1, dt * 3); const mast = o.cab > .8 ? S(U.uTempo.value * 9 + i * 2) * .035 : 0;
      const y = altura(o.x, o.z), e = .3, ry = o.rumo, inc = Math.atan2(altura(o.x + S(ry) * e, o.z + C(ry) * e) - altura(o.x - S(ry) * e, o.z - C(ry) * e), 2 * e), pulo = o.v > 1.2 ? Math.abs(S(o.fase * .5)) * .1 : 0, k = o.k; this.m.compose(V(o.x, y + pulo, o.z), this.q.setFromEuler(this.e.set(-inc, ry, 0, 'YXZ')), V(k, k, k)); this.obj.setMatrixAt(i, this.m); this.a.setXYZW(i, o.fase, Math.min(1, o.v * 1.3), o.cab + mast, o.lado);
    }); this.obj.instanceMatrix.needsUpdate = this.a.needsUpdate = true;
  }
}
