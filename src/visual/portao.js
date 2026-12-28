// O portão dos selos, na entrada do cais: duas folhas de madeira, correntes com cadeado e os lugar do selo na trave.
// A colisão fica em regras/mundo.js (fecharPortao); aqui é só o desenho e a cena de abrir.
import * as THREE from 'three';
import { altura } from '../regras/terreno.js';
import { CAIS, PORTAO, SENHOR } from '../regras/mundo.js';
import { sorteio } from '../regras/ruido.js';
import { FASES } from '../regras/missoes.js';
import { Obra, pintura } from './materiais.js';
import { texturaDoSelo } from './selos.js';
const S = Math.sin, C = Math.cos, V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), Q = () => new THREE.Quaternion(), Y = V(0, 1, 0);

export class Portao {
  constructor(magia) {
    this.magia = magia; const G = this.obj = new THREE.Group(), { x, y, z, alto } = PORTAO, r = sorteio(88), b = new THREE.BoxGeometry(1, 1, 1), cil = (a, c, h, n = 8) => new THREE.CylinderGeometry(a, c, h, n), madeira = pintura({ contorno: .4 }), por = (o, px, py, pz, sx, sy, sz, cor, rz = 0) => o.por(b, M4().compose(V(px, py, pz), Q().setFromEuler(new THREE.Euler(0, 0, rz)), V(sx, sy, sz)), cor, { tinta: .88 + r() * .2 });
    // pilares, trave e telhadinho
    const o = new Obra(), L = CAIS.larg + .3; for (const s of [-1, 1]) { const px = x + s * L, h0 = altura(px, z) - .4, h1 = y + alto + .1; o.por(cil(.2, .25, h1 - h0, 9), M4().makeTranslation(px, (h0 + h1) / 2, z), 0x7c5a48); for (const [k, w] of [[.12, .29], [alto - .25, .27]]) o.por(cil(w, w, .16, 9), M4().makeTranslation(px, y + k, z), 0xd9a441); o.por(new THREE.ConeGeometry(.3, .42, 9), M4().makeTranslation(px, y + alto + 1.05, z), 0xd9a441); o.por(cil(.2, .2, .9, 9), M4().makeTranslation(px, y + alto + .5, z), 0x7c5a48); }
    por(o, x, y + alto + .42, z, L * 2 + .1, .62, .24, 0x8a6550); for (const s of [-1, 1]) por(o, x, y + alto + .42 + s * .35, z, L * 2 + .5, .1, .34, 0x64483c);
    o.por(cil(.31, .31, .06, 24), M4().compose(V(this.#lugar.x, this.#lugar.y, z - .13), Q().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1, 1, 1)), 0x4a3630);
    // cajado do senhor dos selos, fincado ao lado dele, com uma lanterna
    { const a = SENHOR, px = a.x - .62, pz = a.z - .1, h = altura(px, pz); o.por(cil(.035, .05, 1.9, 6), M4().makeTranslation(px, h + .9, pz), 0x7c5a48); o.por(new THREE.TorusGeometry(.17, .03, 6, 18), M4().makeTranslation(px, h + 2, pz), 0xd9a441); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .78; o.por(new THREE.SphereGeometry(.052, 8, 6), M4().makeTranslation(px + C(g) * .17, h + 2 + S(g) * .17, pz), [...FASES[0].areas, FASES[0].chefe][i].cor); } }
    G.add(o.malha(madeira));
    // folhas: cada uma gira no seu pilar
    this.folhas = [-1, 1].map(s => { const f = new Obra(), w = CAIS.larg + .06, n = 5; for (let i = 0; i < n; i++) { const h = alto - .12 - Math.abs(i - 2 - s * 1.2) * .03, px = -s * (i + .5) * w / n; por(f, px, h / 2 + .05, 0, w / n - .025, h, .09, i % 2 ? 0x9a7156 : 0x8d6650); } for (const h of [.42, alto - .5]) por(f, -s * w / 2, h, -.07, w - .05, .15, .06, 0x64483c); por(f, -s * w / 2, alto / 2 - .02, -.065, Math.hypot(w - .2, alto - 1.1), .12, .05, 0x64483c, -s * Math.atan2(alto - 1.1, w - .2)); for (const h of [.42, alto - .5]) for (const k of [.12, w - .15]) f.por(new THREE.SphereGeometry(.05, 8, 6), M4().makeTranslation(-s * k, h, -.105), 0xd9a441);
      const m = f.malha(madeira); m.matrixAutoUpdate = true; m.position.set(x + s * (CAIS.larg + .06), y, z); m.userData.s = s; G.add(m); return m; });
    // correntes: elos soltos, para caírem um a um
    const elos = [], linha = (a, c, barriga) => { const n = Math.round(a.distanceTo(c) / .135); for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(c, t); p.y -= S(t * Math.PI) * barriga; const q = a.clone().lerp(c, Math.min(1, t + .02)); q.y -= S(Math.min(1, t + .02) * Math.PI) * barriga; elos.push({ p, q: Q().setFromUnitVectors(V(1, 0, 0), t < .98 ? q.sub(p).normalize() : c.clone().sub(a).normalize()).multiply(Q().setFromAxisAngle(V(1, 0, 0), i % 2 ? 1.2 : -.35)) }); } }, W = CAIS.larg + .1, F = z - .24;
    linha(V(x - W, y + alto - .25, F), V(x + W, y + .5, F), .1); linha(V(x + W, y + alto - .25, F - .05), V(x - W, y + .5, F - .05), .1); linha(V(x - W, y + 1.35, F - .1), V(x + W, y + 1.35, F - .1), .16);
    const elo = new THREE.TorusGeometry(.075, .024, 6, 12).scale(1.35, 1, 1); this.metal = pintura({ contorno: .7, cores: false, vivo: true, cor: 0xb9c0cf }); this.elos = elos.map(e => ({ ...e, p0: e.p.clone(), v: V((r() - .5) * 1.6, r() * 1.2, -.6 - r() * 1.2), w: V(r() - .5, r() - .5, r() - .5).normalize(), g: 4 + r() * 9, em: r() * .5 })); this.corrente = new THREE.InstancedMesh(elo, this.metal, elos.length); this.corrente.castShadow = true; this.corrente.frustumCulled = false; this.corrente.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(this.corrente);
    { const c = new Obra(); c.por(b, M4().makeScale(.44, .38, .16), 0xe0a92e); c.por(new THREE.TorusGeometry(.14, .038, 7, 14, Math.PI), M4().makeTranslation(0, .19, 0), 0xb9c0cf); c.por(cil(.055, .055, .02, 10), M4().compose(V(0, .03, -.085), Q().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1, 1, 1)), 0x4a3630); por(c, 0, -.06, -.085, .04, .13, .02, 0x4a3630); this.cadeado = c.malha(pintura({ contorno: .6, vivo: true })); this.cadeado.matrixAutoUpdate = true; this.cadeado.position.set(x, y + 1.06, F - .16); this.cad0 = this.cadeado.position.clone(); G.add(this.cadeado); }
    // o selo
    const m = this.selo = new THREE.Mesh(new THREE.CircleGeometry(.29, 32), new THREE.MeshBasicMaterial({ map: texturaDoSelo(FASES[0].chefe), transparent: true, side: THREE.DoubleSide })); this.cor = FASES[0].chefe.cor; m.visible = false; G.add(m);
    this.estado(false);
  }
  get #lugar() { return V(PORTAO.x, PORTAO.y + PORTAO.alto + .42, PORTAO.z - .185); }
  /** Direto ao ponto, sem cena: aberto (com o selo no lugar) ou fechado. */
  estado(aberto) { const m = this.selo; this.abrir(aberto ? 1 : 0); this.cair(aberto ? 9 : 0); m.visible = aberto; m.scale.setScalar(1); m.rotation.set(0, Math.PI, 0); m.position.copy(this.#lugar); }
  /** Leva o selo da mão até o lugar dele. k: 0 a 1. */
  levar(de, k) { const m = this.selo, a = this.#lugar, t = k * k * (3 - 2 * k), b = this.magia; m.visible = true; m.position.lerpVectors(de, a, t); m.position.y += S(t * Math.PI) * .5; m.position.z -= S(t * Math.PI) * .5; m.rotation.set(0, Math.PI + (1 - t) * 12.566, 0); m.scale.setScalar(k < 1 ? .6 + t * .4 + S(t * Math.PI) * .7 : 1); if (k < 1) { if (Math.random() < .5) b.brilhos(m.position.x, m.position.y, m.position.z, this.cor, 1, .06); } else { b.clarao(a.x, a.y, a.z - .1, this.cor, 2, .5); b.brilhos(a.x, a.y, a.z - .15, this.cor, 26, .2); } }
  /** As correntes t segundos depois de se soltarem. */
  cair(t) {
    const some = t > 2.6; this.corrente.visible = this.cadeado.visible = !some; if (some) return; const m = M4(), q = Q(), p = V(), e = V(1, 1, 1), piso = PORTAO.y + .04; for (const [i, l] of this.elos.entries()) { const s = Math.max(0, t - l.em); p.copy(l.p0).addScaledVector(l.v, Math.min(s, .9)); p.y -= 5.5 * s * s; const no = p.y < piso; if (no) p.y = piso; q.copy(l.q).premultiply(Q().setFromAxisAngle(l.w, Math.min(s, .7) * l.g)); e.setScalar(t > 2 ? Math.max(.001, (2.6 - t) / .6) : 1); this.corrente.setMatrixAt(i, m.compose(p, q, e)); } this.corrente.instanceMatrix.needsUpdate = true;
    const c = this.cadeado, s = t; c.position.copy(this.cad0); c.position.z -= Math.min(s, .6) * .8; c.position.y = Math.max(piso + .16, c.position.y - 5.5 * s * s); c.rotation.z = Math.min(s, .5) * 2.8; c.scale.setScalar(t > 2 ? Math.max(.001, (2.6 - t) / .6) : 1);
  }
  /** As folhas giram para o lado da ilha. k: 0 a 1. */
  abrir(k) { for (const f of this.folhas) f.rotation.y = -f.userData.s * k * 1.45; }
}
