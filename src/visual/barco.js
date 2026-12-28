// O barco à vela na tela: casco, vela com o selo, o balanço nas ondas, a esteira de espuma e os respingos. As regras ficam em regras/barco.js.
import * as THREE from 'three';
import { CONVES, LEME, VELOCIDADE } from '../regras/barco.js';
import { FASES } from '../regras/missoes.js';
import { sorteio } from '../regras/ruido.js';
import { Obra, U, pintura, tela } from './materiais.js';
import { texturaDoSelo } from './selos.js';
import { F } from './magia.js';
const S = Math.sin, C = Math.cos, V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), Y = V(0, 1, 0), N = 34;
/** Meia largura do casco, da popa (0) à proa (1), e a altura da borda. */
const larg = t => .98 * Math.min(1, .74 + t * .9) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .42) / .58) ** 2.3)), borda = t => .74 + .5 * Math.max(0, t - .5) ** 1.6 * 2 + .1 * Math.max(0, .2 - t) * 5, zDe = t => -2.05 + t * 4.35;
let pecas = null;
function casco() {
  const P = [], K = [], c = new THREE.Color(), quad = (a, b, d, e, cor) => { c.set(cor); for (const p of [a, b, d, a, d, e]) { P.push(p.x, p.y, p.z); K.push(c.r, c.g, c.b); } }, n = 14, linhas = [[-.5, .3], [-.3, .66], [-.02, .86], [.26, .95], [.5, .985], [1, 1]], cores = [0x7a4a34, 0x8a5538, 0xa8693f, 0xf2e6cf, 0xb9794a];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
    const p = (t, [h, w], f = 1) => V(s * larg(t) * w * f, h < .6 ? h : borda(t), zDe(t)), t0 = i / n, t1 = (i + 1) / n, A = p(t0, linhas[j]), B = p(t1, linhas[j]), D = p(t1, linhas[j + 1]), E = p(t0, linhas[j + 1]); s < 0 ? quad(A, B, D, E, cores[j]) : quad(B, A, E, D, cores[j]);
    if (j > 2) { const g = .93, a = p(t0, linhas[j], g), b = p(t1, linhas[j], g), d = p(t1, linhas[j + 1], g), e = p(t0, linhas[j + 1], g); s < 0 ? quad(b, a, e, d, 0x9c6a45) : quad(a, b, d, e, 0x9c6a45); if (j === 4) s < 0 ? quad(E, D, d, e, 0xd7a35f) : quad(D, E, e, d, 0xd7a35f); }
  }
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, w = t => larg(t) * .955; quad(V(-w(t0), CONVES, zDe(t0)), V(-w(t1), CONVES, zDe(t1)), V(w(t1), CONVES, zDe(t1)), V(w(t0), CONVES, zDe(t0)), i % 2 ? 0xc89561 : 0xb98654); }
  const w = larg(0); quad(V(w, borda(0), zDe(0)), V(w * .3, -.5, zDe(0)), V(-w * .3, -.5, zDe(0)), V(-w, borda(0), zDe(0)), 0xa8693f); quad(V(-w * .95, CONVES, zDe(0) + .06), V(w * .95, CONVES, zDe(0) + .06), V(w * .95, borda(0), zDe(0) + .06), V(-w * .95, borda(0), zDe(0) + .06), 0x9c6a45);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}
/** Vela estufada: três lados, presa no mastro e na retranca. */
function vela() { const n = 9, P = [], T = [], I = [], id = (i, j) => i * (n + 1) + j; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const v = i / n, u = j / n * (1 - v * .93); P.push(S(Math.min(1, u) * Math.PI * .82) * S((.12 + v * .8) * Math.PI) * .42, v * 2.75, -u * 2.15); T.push(u, v); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
const flamula = () => { const g = new THREE.PlaneGeometry(.8, .26, 6, 1).translate(-.4, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + p.getX(i) * 1.05)); return g; };
function fazerPecas() {
  const cil = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), r = sorteio(9), o = new Obra(), v = new Obra(), cx = new THREE.BoxGeometry(1, 1, 1), por = (x, y, z, sx, sy, sz, cor) => o.por(cx, M4().compose(V(x, y, z), new THREE.Quaternion(), V(sx, sy, sz)), cor, { tinta: .9 + r() * .2 });
  o.por(cil(.055, .085, 3.7), M4().makeTranslation(0, CONVES + 1.8, .42), 0x8a5a3c); o.por(new THREE.SphereGeometry(.1, 10, 8), M4().makeTranslation(0, CONVES + 3.7, .42), 0xe8b23c); por(0, .62, -.35, 1.72, .07, .3, 0xd7a35f); por(0, .62, 1.15, 1.3, .07, .26, 0xd7a35f);
  por(0, .36, -2.13, .07, 1.15, .3, 0x8a5a3c); o.por(cil(.035, .045, .95), M4().makeRotationX(Math.PI / 2 - .22).setPosition(0, .98, -1.72), 0xd7a35f); // leme e a cana
  o.por(new THREE.TorusGeometry(.2, .055, 7, 18), M4().makeRotationY(Math.PI / 2).setPosition(.93, .62, -.9), 0xf05a4a); o.por(new THREE.SphereGeometry(.15, 12, 9), M4().makeTranslation(0, 1.28, 2.16), 0xe8b23c); // boia e a bola dourada da proa
  v.por(cil(.04, .05, 2.3), M4().makeRotationX(Math.PI / 2).setPosition(0, .02, -1.1), 0x8a5a3c); // retranca, que gira com a vela
  const madeira = pintura({ contorno: .45 }), pano = pintura({ contorno: .15, cores: false, lado: THREE.DoubleSide }); pano.map = tela(256, 256, (c, w, h) => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#ef6a4c'; for (const y of [.08, .3]) c.fillRect(0, h * (1 - y - .1), w, h * .1); const s = texturaDoSelo(FASES[0].chefe).image; if (s) c.drawImage(s, w * .1, h * .36, w * .3, h * .24); }); pano.emissive?.set(0x4a4030);
  const fita = pintura({ contorno: 0, cores: false, cor: 0xf05a4a, lado: THREE.DoubleSide }), f = fita.onBeforeCompile; fita.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*8.+uTempo*9.)*.1*-position.x;'); }; fita.customProgramCacheKey = () => 'flamula';
  const esteira = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uRuido: U.uRuido, uTempo: U.uTempo }, vertexShader: 'attribute vec3 dado; varying vec3 d; varying vec2 w; void main(){ d=dado; w=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uRuido; uniform float uTempo; varying vec3 d; varying vec2 w; void main(){ float n=texture2D(uRuido,w*.11).r*.6+texture2D(uRuido,w*.31+uTempo*.02).r*.4; float l=abs(d.x); float beira=smoothstep(.55,.9,l)*(1.-smoothstep(.9,1.,l)), meio=(1.-smoothstep(0.,.5,l))*smoothstep(.5,1.,d.y); float a=(beira*smoothstep(.3,.62,n+d.y*.25)+meio*smoothstep(.35,.7,n)*.9)*d.y*d.z; gl_FragColor=vec4(vec3(1.),clamp(a,0.,.85));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  return { casco: casco(), obra: o.malha(null).geometry, retranca: v.malha(null).geometry, vela: vela(), flamula: flamula(), madeira, pano, fita, esteira };
}

export class Barco {
  constructor(cena, magia) {
    pecas ??= fazerPecas(); const q = pecas, G = this.obj = new THREE.Group(), m = (g, mat, sombra = true) => { const o = new THREE.Mesh(g, mat); o.castShadow = sombra; o.receiveShadow = true; return o; }; this.magia = magia; G.rotation.order = 'YXZ';
    G.add(m(q.casco, q.madeira), m(q.obra, q.madeira)); this.pau = new THREE.Group(); this.pau.position.set(0, CONVES + .98, .42); this.pau.add(m(q.retranca, q.madeira), this.pano = m(q.vela, q.pano)); this.pano.position.y = .06; this.fita = m(q.flamula, q.fita, false); this.fita.position.set(0, CONVES + 3.5, .42); G.add(this.pau, this.fita);
    const g = this.geo = new THREE.BufferGeometry(), I = []; for (const k of ['position', 'dado']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I);
    this.rastro = new THREE.Mesh(g, q.esteira); this.rastro.frustumCulled = false; this.rastro.renderOrder = 3; this.rastro.visible = false; this.pontos = []; this.v = 0; this.incl = 0; this.abre = -.4; this.fase = Math.random() * 9; this.pinga = 0; cena.add(G, this.rastro);
  }
  ver(v) { this.obj.visible = v; if (!v) this.rastro.visible = false; }
  /** e: { x, z, rumo, v, giro }. */
  atualizar(e, dt) {
    const t = U.uTempo.value + this.fase, G = this.obj, g = e.giro || 0, k = 1 - Math.exp(-5 * dt), q = Math.min(1, e.v / VELOCIDADE); this.v += (e.v - this.v) * k; this.incl += (g * q * .3 - this.incl) * (1 - Math.exp(-3 * dt));
    const sobe = S(t * 1.25) * .055 + S(t * 2.1 + 1) * .03 * (1 + q), passo = S(t * 1.05 + .7) * .03 + S(t * 2.7) * .022 * q - q * .05; G.position.set(e.x, sobe + q * .05, e.z); G.rotation.set(passo, e.rumo, S(t * .9) * .035 + this.incl);
    // a vela abre para a esquerda quando o barco anda, cheia de vento e vista de trás; o lado direito fica livre para ver o rumo
    this.abre += (-(.4 + .8 * Math.min(1, q * 1.6) + g * .12) - this.abre) * (1 - Math.exp(-1.8 * dt)); this.pau.rotation.y = this.abre; this.pano.scale.x = .4 + q * 1.15 + S(t * 3) * .05; this.fita.rotation.y = -Math.PI / 2 + this.abre * .5; G.updateMatrixWorld(true);
    this.#esteira(e, dt, q);
    if (dt && q > .3 && this.magia && (this.pinga += dt * q * 26) > 1) { this.pinga = 0; const s = S(e.rumo), c = C(e.rumo); for (const l of [-1, 1]) this.magia.p.solta({ x: e.x + s * 1.7 + c * l * .55, y: .12, z: e.z + c * 1.7 - s * l * .55, n: 1, esp: .15, vel: .5, sobe: 1 + q * 1.4, peso: 5, tam: .24, fim: .5, vida: .55, cor: 0xffffff, frame: F.bola, adit: 0, alfa: .75 }); }
  }
  /** Espuma em V atrás do barco: uma fita que abre e some. */
  #esteira(e, dt, q) {
    const P = this.pontos, s = S(e.rumo), c = C(e.rumo), x = e.x - s * 1.5, z = e.z - c * 1.5; for (const p of P) p.t += dt; while (P.length && P.at(-1).t > 3.4) P.pop(); if (P[0] && Math.hypot(P[0].x - x, P[0].z - z) > 12) P.length = 0;
    if (!P.length || Math.hypot(P[0].x - x, P[0].z - z) > 1.3) { P.unshift({ x, z, s, c, t: 0, q }); if (P.length > N - 1) P.length = N - 1; } this.rastro.visible = P.length > 1 && this.obj.visible; if (!this.rastro.visible) return;
    const A = this.geo.attributes.position, D = this.geo.attributes.dado, l = [{ x, z, s, c, t: 0, q }, ...P]; for (let i = 0; i < N; i++) { const p = l[Math.min(i, l.length - 1)], w = .75 + p.t * 1.15 * (.4 + p.q), vida = i >= l.length - 1 ? 0 : Math.max(0, 1 - p.t / 3.4); for (const k of [0, 1]) { const m = k ? 1 : -1; A.setXYZ(i * 2 + k, p.x + p.c * w * m, .1, p.z - p.s * w * m); D.setXYZ(i * 2 + k, m, vida, p.q); } } A.needsUpdate = D.needsUpdate = true;
  }
  /** Onde fica um ponto do barco no mundo, já com o balanço. f: metros do meio para a proa; lado: para a esquerda. */
  ponto(f, alto, lado = 0, v = V(0, 0, 0)) { return v.set(lado, CONVES + alto, f).applyMatrix4(this.obj.matrixWorld); }
  sumir() { this.obj.removeFromParent(); this.rastro.removeFromParent(); this.geo.dispose(); }
}
/** O corpo de quem está no barco, no lugar certo e já com o balanço. */
export function sentar(e, barco, vinkou) {
  const p = vinkou ? barco.ponto(-.35, .33, -.52) : barco.ponto(LEME, 0, .1); // o Vinkou vai sentado no banco, do lado sem vela, para aparecer na câmera de trás
   return { ...e, x: p.x, y: p.y, z: p.z, rumo: barco.obj.rotation.y, vx: 0, vz: 0, vy: 0, vxr: 0, vzr: 0, noChao: true }; }
const volta = d => Math.atan2(S(d), C(d)), LONGE = 230;
/** Todos os barcos na tela: um para cada pessoa que navega e um amarrado no cais da terra onde o jogador está. */
export class Frota {
  constructor(cena, magia) { this.c = cena; this.m = magia; this.usos = new Map(); this.preso = new Barco(cena, magia); this.preso.ver(false); }
  /** Muda, na lista dos corpos, a posição de quem está num barco. cais: onde fica o barco amarrado, ou null. */
  quadro(dt, corpos, cam, cais) {
    const donos = new Map(); for (const [i, e] of corpos.entries()) { if (!e.barco) continue; let b = this.usos.get(e.id); if (!b) this.usos.set(e.id, b = new Barco(this.c, this.m)); const giro = b.rumo === undefined || !dt ? 0 : volta(e.rumo - b.rumo) / dt; b.rumo = e.rumo; b.giro = (b.giro || 0) + (Math.max(-1.3, Math.min(1.3, giro)) - (b.giro || 0)) * Math.min(1, dt * 8); b.ver(Math.hypot(e.x - cam.position.x, e.z - cam.position.z) < LONGE); b.atualizar({ x: e.x, z: e.z, rumo: e.rumo, v: e.barco.v, giro: b.giro }, dt); donos.set(e.id, b); corpos[i] = { ...sentar(e, b), meioX: e.x, meioZ: e.z }; }
    if (donos.size) for (const [i, e] of corpos.entries()) if (e.tipo === 'bolinha' && donos.has(e.dono)) corpos[i] = sentar(e, donos.get(e.dono), true);
    for (const [id, b] of this.usos) if (!donos.has(id)) { b.sumir(); this.usos.delete(id); }
    this.preso.ver(!!cais && Math.hypot(cais.vaga.x - cam.position.x, cais.vaga.z - cam.position.z) < 120); if (this.preso.obj.visible) this.preso.atualizar({ ...cais.vaga, v: 0 }, dt);
  }
}
