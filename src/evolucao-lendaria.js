// A última fase: a Transformação Lendária (nível 120). Continua a cena de evolucao.js depois que a Ultra aparece.
// silêncio -> chamado -> as peças chegam e encaixam uma a uma -> tridente -> coroa -> um instante parado -> explosão, asas e nome -> pose.
// Tudo é função de u, segundos desde INICIO. A música em som.js (LENDA) usa os mesmos números.
import * as THREE from 'three';
import { armaduraDe, TAMANHO } from './visual/armadura.js';
import { altura } from './regras/terreno.js';
import { F } from './visual/magia.js';
import { cores } from './interface.js';
import { som, voz } from './som.js';
const M = THREE.MathUtils, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), Y = altura(0, 0), B = .98;
const vai = (a, b, t) => M.clamp((t - a) / (b - a), 0, 1), liso = (a, b, t) => M.smootherstep(t, a, b), curva = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return M.lerp(P[i - 1][1], P[i][1], M.smoothstep(t, P[i - 1][0], P[i][0])); return P.at(-1)[1]; };
export const INICIO = 13.2;
/** Hora em que cada peça encaixa, e a força da pancada. */
const HORA = { pernaE: [4.2, .5], pernaD: [4.85, .55], cintura: [5.5, .65], bracoE: [6.1, .65], bracoD: [6.65, .7], peito: [7.5, 1.1], ombroE: [8.2, .85], ombroD: [8.6, .95], tridente: [9.9, 1.35], coroa: [12.2, .6] };
const L = { chama: 1.7, coroa: 10.5, quieto: 12.75, junta: 13.35, estouro: 14.1, nome: 15.2, fim: 21.4 };
export const FIM = INICIO + L.fim;
const PLANOS = [
  [0, 1.9, { az: .37, el: .36, d: 1.77, y: .62 }, { az: .12, el: .14, d: 1.45, y: .62 }],
  [1.9, 3.95, { az: -.75, el: -.02, d: 2.3, y: .8 }, { az: -.1, el: .2, d: 3.1, y: B - .06 }],
  [3.95, 5.2, { az: .6, el: .1, d: 1.2, y: B - .16 }, { az: -.15, el: .02, d: 1.0, y: B - .2 }],
  [5.2, 5.88, { az: -.45, el: .06, d: 1.05, y: B - .08 }, { az: -.15, el: .02, d: .95, y: B - .06 }, 'reto'],
  [5.88, 6.95, { az: .75, el: .1, d: 1.12, y: B }, { az: -.7, el: .06, d: 1.05, y: B }],
  [6.95, 7.95, { az: -.2, el: -.1, d: 1.5, y: B + .02 }, { az: .05, el: 0, d: .92, y: B + .06 }],
  [7.95, 8.95, { az: .6, el: .3, d: 1.2, y: B + .06 }, { az: -.45, el: .2, d: 1.1, y: B + .08 }],
  [8.95, 10.45, { az: -.35, el: -.32, d: 1.75, y: B + .3 }, { az: -.12, el: -.12, d: 1.55, y: B + .08 }],
  [10.45, 12.75, { az: .32, el: .06, d: 1.05, y: B + .27 }, { az: .02, el: .03, d: .72, y: B + .2 }],
  [12.75, 14.05, { az: 0, el: 0, d: 1.15, y: B + .02 }, { az: 0, el: -.04, d: 1.75, y: B }, 'reto'],
  [14.05, 16.5, { az: 0, el: -.05, d: 1.75, y: B + .05 }, { az: .2, el: .03, d: 1.62, y: B + .15 }],
  [16.5, 19.2, { az: .2, el: .03, d: 1.62, y: B + .15 }, { az: TAU - .14, el: .08, d: 1.5, y: B + .1 }],
  [19.2, 21.6, { az: -.14, el: .08, d: 1.5, y: B + .1 }, { az: .08, el: -.1, d: 1.26, y: B + .05 }],
];
const add = (vertexShader, fragmentShader, uniforms, mais) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: fragmentShader.replace('SAIDA', '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'), uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...mais }), UVV = 'varying vec2 q; varying vec3 n,v; void main(){ q=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=-normalize(p.xyz); gl_Position=projectionMatrix*p; }';

export class Lendaria {
  /** e: a cena (Evolucao). h: os efeitos dela { aro, onda, raios, atras }. */
  constructor(e, h, arm) {
    this.e = e; this.h = h; this.arm = arm; const { q } = e, z = this.g = new THREE.Group(); e.raiz.add(z); this.emp = V(); this.emV = V(); this.fl = 0; this.i = 0;
    this.pecas = Object.keys(HORA).filter(k => arm.pecas[k]).map((k, i, l) => ({ ...arm.pecas[k], p: arm.pecas[k], hora: HORA[k][0], f: HORA[k][1], i, a: i * TAU / l.length + .3, alto: [-.9, .5, -.3, .9, -.6, .2, 1.1, -.1, 1.3, .7][i % 10], eixo: V(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).normalize(), m: V(), luz: e.g.sprite(e.g.halo, q.luz) })); for (const p of this.pecas) { p.luz.visible = false; z.add(p.luz); }
    if (arm.pecas.asas) arm.pecas.asas.g.visible = false; arm.obj.visible = false; e.b.eixo.add(arm.obj);
    const cor = new THREE.Color(q.cor), luz = new THREE.Color(q.luz), u = v => ({ value: v }); this.ut = u(0);
    // fitas de água (ou da matéria dele) que sobem em espiral
    this.uf = { cor: u(cor), luz: u(luz), uT: this.ut, uOp: u(0), uTopo: u(0) }; const mf = add(UVV, `uniform vec3 cor,luz; uniform float uT,uOp,uTopo; varying vec2 q; varying vec3 n,v; void main(){ float f=1.-abs(dot(normalize(n),v)), w=.5+.5*sin(q.x*46.-uT*13.+sin(q.y*12.566)*1.6), w2=.5+.5*sin(q.x*91.-uT*21.); float x=(.16+.55*pow(w,4.)+.3*pow(w2,8.)+.8*f*f)*smoothstep(uTopo,uTopo-.12,q.x)*smoothstep(0.,.08,q.x); gl_FragColor=vec4(mix(cor,luz,f*.7+w*.3),1.); SAIDA gl_FragColor.a=clamp(x*uOp,0.,1.); }`, this.uf);
    this.fitas = [0, 1, 2].map(k => { const pts = Array.from({ length: 44 }, (_, i) => { const s = i / 43, a = k * TAU / 3 + s * TAU * 1.5, r = .8 - .22 * S(s * Math.PI * .9); return V(C(a) * r, s * 1.75, S(a) * r); }), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, .017 - k * .003, 8), mf); m.position.y = Y + .02; m.renderOrder = 8; m.frustumCulled = false; z.add(m); return m; });
    // coluna de luz: vem do céu no tridente e sobe na explosão
    this.uc = { cor: u(cor), luz: u(luz), uT: this.ut, uOp: u(0) }; this.coluna = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 48, 1, true), add(UVV, `uniform vec3 cor,luz; uniform float uT,uOp; varying vec2 q; varying vec3 n,v; void main(){ float f=abs(dot(normalize(n),v)), r=.6+.25*sin(q.x*56.+uT*3.)+.25*sin(q.x*31.-uT*5.); gl_FragColor=vec4(mix(cor,luz,f),1.); SAIDA gl_FragColor.a=clamp(smoothstep(0.,.8,f)*r*uOp*smoothstep(1.,.75,q.y)*smoothstep(0.,.06,q.y),0.,1.); }`, this.uc)); this.coluna.position.y = Y + 4.5; this.coluna.renderOrder = 5; this.coluna.frustumCulled = false; z.add(this.coluna);
    // o símbolo dele, enorme, em pé atrás do corpo
    this.uo = u(0); this.emblema = new THREE.Mesh(e.gPlano, e.folhas[0].material.clone()); this.emblema.material.uniforms = { ...e.us, uOp: this.uo, uAng: u(0), uDes: u(1), uAceso: u(.5), uAneis: u(1.05), uCarga: u(0) }; this.emblema.renderOrder = -2; z.add(this.emblema);
    this.olhos = [-1, 1].map(s => { const o = e.g.sprite(e.g.halo, q.luz); o.visible = false; o.userData.s = s; z.add(o); return o; }); this.branco = document.createElement('div'); this.branco.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4'; document.body.append(this.branco);
  }
  sumir() { this.g.removeFromParent(); this.g.traverse(o => { if (o.isMesh && o.geometry !== this.e.gPlano) o.geometry.dispose(); }); this.arm.obj.removeFromParent(); this.arm.obj.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.branco.remove(); }
  #uma(k, a, f) { if (this.u >= a && !e_tem(this.e, k)) { this.e.feitos.add('l' + k); f(); } }
  #aro(p, cor, raio, dura, inc) { const m = this.h.aro(cor, raio, dura, inc); if (p) m.position.copy(p); return m; }
  #encaixa(p) {
    const { e } = this, { g, q } = e, f = p.f, P = p.meio.clone().applyMatrix4(e.b.eixo.matrixWorld), fora = P.clone().sub(e.olho).normalize().multiplyScalar(-.12).add(P); som('bate', f * .75); som('rebate', .35 + f * .4); if (p.nome === 'coroa') { som('vinculo'); som('brilho'); }
    this.fl = Math.max(this.fl, .3 + f * .3); e.trauma = Math.max(e.trauma, .28 + f * .5); e.b.u.uFlash.value = .08 + f * .12; this.emV.addScaledVector(p.vem, -(.35 + f * .5)); // o corpo sente a pancada
    const atras = P.clone().sub(e.olho).normalize().multiplyScalar(.35).add(P), c = p.nome === 'coroa' ? .55 : 1; g.clarao(fora.x, fora.y, fora.z, 0xffffff, (.22 + f * .2) * c, .1); g.clarao(fora.x, fora.y, fora.z, q.luz, (.4 + f * .35) * c, .22); g.clarao(atras.x, atras.y, atras.z, q.luz, 1 + f * 1.1, .4); this.#aro(P, 0xffffff, .3 + f * .35, .3, .3); this.#aro(P, q.luz, .5 + f * .6, .5, 1.1); this.h.onda(q.luz, .9 + f * .8, .55); if (f > .8) { this.h.raios(q.luz, 1.1 * f, .35); this.#aro(null, q.cor, 1.2 * f, .7, -.5); }
    g.p.solta({ x: P.x, y: P.y, z: P.z, n: 14 + f * 18 | 0, esp: .05, vel: 3.2 + f * 2, sobe: .8, peso: 2.4, tam: .07, vida: .55, cor: [0xffffff, 0xffd46a], frame: F.faisca, freia: 3, gira: 9 }); g.p.solta({ x: P.x, y: P.y, z: P.z, n: 10 + f * 14 | 0, esp: .08, vel: 2.4 + f, sobe: .8, peso: 2, tam: .1, vida: .8, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.15, q.brilha), gira: 7, freia: 1.6 });
    if (f > 1) voz(e.id, 'forte', 1.2);
  }
  #eventos(u) {
    const { e, h } = this, { g, q, id, pos: p } = e;
    [.35, 1.15, 1.95, 2.7, 3.35].forEach((a, i) => this.#uma('co' + i, a, () => { this.pulso = 1; if (i) h.onda(q.luz, .8 + i * .25, .8); }));
    this.#uma('some', .75, () => document.querySelector('#nomeE').classList.remove('on')); this.#uma('some2', 17.5, () => document.querySelector('#nomeE').classList.remove('on'));
    this.#uma('chama', L.chama, () => { som('desenha'); som(id); h.onda(q.luz, 2, 1.1); this.#aro(null, q.luz, 1.2, .9, .2); }); this.#uma('chega', 2.5, () => som('junta', .6));
    for (const c of this.pecas) { this.#uma('v' + c.nome, c.hora - .62, () => { if (c.nome !== 'coroa') som('vira'); if (c.f > 1) som('junta', 1.1); }); this.#uma(c.nome, c.hora, () => { this.#encaixa(c); if (c.nome === 'tridente') { som(id); this.ceu = 1; } if (c.nome === 'coroa') this.brilha = 1; }); }
    this.#uma('junta', L.junta, () => { som('junta', 1.5); }); this.#uma('e', L.estouro, () => {
      som('estoura'); som('bate', 1.6); e.trauma = 1.5; this.fl = 1.6; this.bc = 1; e.cacos.visible = true; const w = h.atras(.5); g.clarao(p.x, p.y, p.z, 0xffffff, 1.6, .16); g.clarao(w.x, w.y, w.z, q.luz, 4, .8); h.raios(q.luz, 3.4, .7); h.raios(0xffffff, 2.4, .45); [[2.2, .7, .1], [2.8, .95, .7], [3.2, 1.15, -.6], [3.8, 1.4, 1.4]].forEach(([r, d, i], n) => this.#aro(null, n % 2 ? q.cor : q.luz, r, d, i)); h.onda(q.luz, 3.4, 1); h.onda(0xffffff, 2.4, .7);
      g.p.solta({ x: p.x, y: p.y, z: p.z, n: 110, esp: .25, espY: .35, vel: 5.8, sobe: 1.6, peso: 1.6, tam: .15, vida: 1.5, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.1, q.brilha), gira: 8, freia: 1.4 }); g.p.solta({ x: p.x, y: p.y, z: p.z, n: 60, vel: 6.5, sobe: 1.5, tam: .09, vida: .9, cor: [0xffffff, 0xffd46a], frame: F.faisca, freia: 2.5, gira: 9 }); g.brilhos(p.x, p.y, p.z, q.luz, 30, 1); });
    this.#uma('asa', L.estouro + .28, () => { som(id); som('vira'); h.raios(q.luz, 2.6, .8); });
    this.#uma('nome', L.nome, () => { som('bate', 1); voz(id, 'forte', 1.5); e.trauma = .6; h.onda(q.luz, 2.6, 1); this.#aro(null, q.luz, 2, .9, .15); document.querySelector('#nomeE').classList.remove('menor'); e.ui.nomeGrande(e.lendaria + '!', 'Transformação Lendária!', cores(id).c2, e.lento || 2.3, true); document.querySelector('#nomeE').classList.add('longo'); });
    this.#uma('fim', 19.7, () => { som(id); som('bate', .9); voz(id, 'feliz', 1.3); e.trauma = .5; this.fl = .7; this.ceu = .9; h.raios(q.luz, 2.4, .8); h.onda(q.luz, 2.6, 1); this.#aro(null, q.luz, 2.2, 1, .2); this.#aro(null, q.cor, 2.6, 1.1, .8); });
  }
  quadro(t, dt) {
    const { e, h, arm } = this, u = this.u = t - INICIO, { g, q, b } = e, p = e.pos; this.ut.value += dt; if (this.i === 0) { this.i = 1; this.y0 = p.y; this.ru = b.s.rumo; arm.obj.visible = true; }
    this.#eventos(u); const boom = vai(L.estouro, L.estouro + .55, u), carga = vai(L.junta, L.estouro, u) * (u < L.estouro ? 1 : 0), gr = 1 + (TAMANHO - 1) * (boom ? 1 - Math.exp(-boom * 6) * C(boom * 11) : 0);
    // ---- corpo
    if (dt) { this.emV.addScaledVector(this.emp, -150 * dt).multiplyScalar(Math.exp(-9 * dt)); this.emp.addScaledVector(this.emV, dt); this.fl *= Math.exp(-(u < L.estouro + .1 ? 5 : 2.4) * dt); this.pulso = (this.pulso || 0) * Math.exp(-5 * dt); this.ceu = (this.ceu || 0) * Math.exp(-1.8 * dt); this.brilha = (this.brilha || 0) * Math.exp(-1.1 * dt); this.bc = (this.bc || 0) * Math.exp(-4.2 * dt); }
    const sobe = liso(L.chama, 3.9, u), e0 = e.k * 1.07 * gr * (1 - .03 * carga) * (1 + .012 * (this.pulso || 0)), treme = (e.trauma ** 2 * .012 + carga * .008); p.set(this.emp.x * .3, M.lerp(this.y0, Y + B, sobe) + S(u * 1.7) * .014 * sobe + this.emp.y * .3 + .03 * boom, this.emp.z * .3);
    b.gr.visible = true; b.gr.scale.setScalar(e0); b.u.uSil.value = u < L.estouro ? carga * .25 : 1 - vai(L.estouro + .05, L.estouro + .4, u); b.u.uBorda.value = Math.max(this.fl * .35, carga * .7, .3 * sobe * (1 - boom)); b.u.uRacha.value = carga; b.u.uBolo.value = 0; b.u.uCorte.value.set(.5, 0);
    b.pose = { y: 0, rx: -.05 - this.emp.z * 1.2 - .06 * carga - .07 * boom * Math.exp(-(u - L.estouro) * 1.2), rz: this.emp.x * 1.2, ry: S(u * .9) * .03, amassa: 0, braco: 0, asa: 0, asaF: 0, humor: 'bravo' }; b.humor = u > 19.6 ? 'feliz' : 'bravo'; b.s.rumo = M.lerp(this.ru, 0, liso(0, 2, u)); b.atualizar(b.s, dt); b.eixo.position.y = 0; b.gr.position.copy(p); b.gr.position.y -= b.alt * e0 / 2; b.gr.position.x += S(t * 67) * treme; b.gr.updateMatrixWorld(true);
    // ---- peças: chegam de longe, giram em volta dele e cada uma sai da roda para encaixar
    const inv = b.eixo.matrixWorld.clone().invert(), alvo = V(), roda = V(), Q = new THREE.Quaternion(), um = e0; for (const c of this.pecas) {
      const o = c.p.g, coroa = c.nome === 'coroa', tri = c.nome === 'tridente', sai = c.hora - (coroa ? 1.75 : tri ? 1.0 : .72), chega = liso(2.0 + c.i * .1, 3.5 + c.i * .1, u), a = c.a + u * .85, R = M.lerp(7, 1.62, chega); o.visible = u > 2; if (u >= c.hora) { o.position.copy(c.meio); o.quaternion.identity(); o.scale.setScalar(1); c.luz.visible = false; continue; } if (!o.visible) continue;
      roda.set(C(a) * R, Y + B + c.alto * .5 + S(u * 1.6 + c.i) * .05, S(a) * R).applyMatrix4(inv); if (!coroa && !tri) roda.sub(V(0, 0, 0)); const k = vai(sai, c.hora, u);
      if (k > 0) { // sai da roda, para um instante perto do lugar e crava
        const perto = V().copy(c.meio).addScaledVector(c.vem, coroa ? .85 : tri ? 3.6 : .75); if (coroa) { const d = vai(0, .9, k), s = M.smoothstep(d, .12, 1); perto.copy(c.meio).addScaledVector(c.vem, M.lerp(.95, .13, s)); o.position.lerpVectors(roda, perto, liso(0, .16, d)).lerp(c.meio, vai(.94, 1, k) ** 2); }
        else { const s = M.smootherstep(k, 0, tri ? .45 : .66); alvo.lerpVectors(roda, perto, s); alvo.addScaledVector(V(-C(a), .4, S(a)), S(s * Math.PI) * .5); o.position.copy(alvo).lerp(c.meio, vai(tri ? .55 : .74, 1, k) ** 2.6); }
      } else o.position.copy(roda);
      const solto = 1 - (coroa ? liso(.1, .5, k) : liso(.25, .74, k)); Q.setFromAxisAngle(c.eixo, (u * 1.9 + c.i) * 1); o.quaternion.identity().slerp(Q, solto); if (coroa) o.rotateY((1 - liso(.1, .92, k)) * TAU); if (tri && k > 0) o.quaternion.setFromAxisAngle(V(0, 1, 0), (1 - k) ** 1.4 * TAU * 4); o.scale.setScalar((.9 + .1 * k) * liso(2, 2.6, u)); o.updateWorldMatrix(true, false);
      o.getWorldPosition(c.m); c.luz.visible = true; c.luz.position.copy(c.m); c.luz.scale.setScalar(.34 + .3 * S(k * Math.PI)); c.luz.material.opacity = (.2 + .4 * k) * liso(2, 3, u); if (dt && Math.random() < (k > 0 ? 1 : .3)) g.p.solta({ x: c.m.x, y: c.m.y, z: c.m.z, n: k > .1 && !coroa ? 4 : 1, esp: .05, vel: .2, sobe: .1, tam: k > 0 ? .1 : .06, vida: .5, cor: [q.cor, q.luz], frame: Math.random() < .5 ? q.det : F.faisca, adit: Math.max(.3, q.brilha), gira: 5 });
    }
    const asas = arm.pecas.asas; if (asas) { asas.g.visible = u >= L.estouro; arm.abre = M.clamp(curva([[L.estouro + .1, .02], [L.estouro + .75, 1.12], [L.estouro + 1.1, .95], [L.estouro + 1.5, 1]], u) + (u > 19.5 ? .1 * Math.exp(-Math.abs(u - 19.9) * 3) : 0), 0, 1); }
    arm.brilho = this.fl * .55 + carga * .9 + .05 * S(u * 3); arm.atualizar(u, dt); b.gr.updateMatrixWorld(true);
    // ---- fitas, coluna, emblema, olhos
    const fita = curva([[L.chama, 0], [3.2, .95], [4.1, .38], [8.8, .38], [10.4, .3], [11.2, .12], [12.8, .1], [13.4, .5], [14, 1.3], [14.15, 0], [15, .4], [16.2, .12], [17, 0]], u); this.uf.uOp.value = fita; this.uf.uTopo.value = u < L.estouro ? 1.15 * liso(L.chama, 3.4, u) : 1.15 * liso(14.5, 16, u); this.fitas.forEach((m, k) => { m.visible = fita > .01; m.rotation.y = -(u * (1.5 + k * .25) + carga * carga * 6); const r = 1 - .35 * carga; m.scale.set(r, 1, r); });
    const col = Math.max((this.ceu || 0) * .7, u > 9 && u < 9.9 ? vai(9, 9.8, u) * .5 : 0, curva([[L.estouro, 0], [L.estouro + .08, 1.5], [L.estouro + 1.1, .55], [16.4, .05], [21, .05]], u)); this.uc.uOp.value = col; this.coluna.visible = col > .01; const rc = u < L.estouro ? .3 + .15 * (this.ceu || 0) : .35 + .5 * liso(L.estouro, L.estouro + .6, u); this.coluna.scale.set(rc, 1, rc);
    const em = this.emblema, olha = V().copy(p).sub(e.olho).normalize(); em.position.copy(p).addScaledVector(olha, .75); em.position.y = p.y + .1; em.quaternion.copy(e.cam.quaternion); em.scale.setScalar(1.18 * (.6 + .4 * (1 - (1 - vai(L.estouro + .2, L.estouro + 1.1, u)) ** 3))); this.uo.value = .26 * liso(L.estouro + .25, L.estouro + 1, u); em.visible = this.uo.value > .01; em.material.uniforms.uAng.value = u * .12;
    for (const o of this.olhos) { o.visible = (this.brilha || 0) > .03; if (o.visible) { o.position.set(o.userData.s * .072, 1.345, .29).applyMatrix4(b.eixo.matrixWorld); o.scale.set(.2 + .34 * this.brilha, .05 + .1 * this.brilha, 1); o.material.opacity = Math.min(1, this.brilha * 1.2); } } this.branco.style.opacity = Math.min(.92, (this.bc || 0) * .95).toFixed(3);
    e.cacos.position.copy(p); if (u >= L.estouro) { e.uc.uTam.value = .06; e.uc.uQ.value = (u - L.estouro) * .8; e.cacos.visible = u < L.estouro + 2.8; }
    if (!dt) return; const ch = n => Math.random() < n * dt * 60;
    if (sobe > .3 && u < L.quieto && ch(.7)) { const a = Math.random() * TAU, r = rnd(.5, .95); g.p.solta({ x: C(a) * r, y: Y + .05, z: S(a) * r, sobe: 1.7, tam: .11, vida: 1, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.15, q.brilha), gira: 4, freia: .4 }); } if (carga && ch(1)) g.juntar(p.x, p.y, p.z, e.id, 5, 1.6);
    if (u > L.estouro && u < 16.4) for (let i = 0; i < 8; i++) if (ch(.5)) { const a = i * TAU / 8 + .4; g.p.solta({ x: C(a) * .95, y: Y + .02, z: S(a) * .95, esp: .05, sobe: 3.6 * (1 - .25 * (u - L.estouro)), peso: 2.6, tam: .13, vida: 1.2, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.2, q.brilha), gira: 5 }); } // chafarizes na roda do símbolo
    if (u > L.nome && ch(.8)) g.p.solta({ x: 0, y: Y + 2.1, z: 0, esp: 1.5, sobe: -.35, tam: rnd(.03, .07), vida: 2.2, cor: [0xffffff, q.luz], frame: F.faisca, gira: 2, freia: .1 });
  }
  /** Depois das luzes normais da cena: aqui elas obedecem à última fase. */
  luzes(dt) {
    const { e, u } = this, carga = vai(L.junta, L.estouro, u) * (u < L.estouro ? 1 : 0), esc = curva([[0, 1], [1.3, .3], [2.6, .42], [7.5, .7], [9.8, .8], [10.6, .4], [12.8, .22], [14, .5], [14.12, 1.3], [16, .62]], u), pul = this.pulso || 0;
    e.uf.uForca.value = .75 * esc * esc + this.fl * .3 + pul * .12; e.uf.uRaios.value = curva([[0, .7], [1.2, 0], [4, .1], [9.9, .5], [10.6, .05], [14, .1], [14.2, 1.6], [16, .55], [21, .5]], u); e.ut.uOp.value = curva([[0, .06], [2, 0], [4, .35], [9.9, .8], [10.7, .05], [13, .05], [14, .9], [14.6, .25], [21, .12]], u); const claro = Math.min(1, esc + .4 * vai(14.1, 15, u)); e.sol.intensity = 2.5 * (.35 + .65 * claro) + this.fl * .8; e.hemi.intensity = 1.25 * (.45 + .55 * claro); e.contra.intensity = 2.2 + this.fl * 2.5 + carga * 3; e.baixo.intensity = 1.2 + pul * 4 + carga * 5 + this.fl * 2;
    e.us.uAceso.value = .35 + .45 * esc + pul * .6 + this.fl * .3; e.us.uCarga.value = carga; e.folhas.forEach(f => f.scale.setScalar(M.lerp(.62, 1.05, liso(L.chama, 3.4, u)))); e.disco.scale.setScalar(1.02 * M.lerp(.62, 1.05, liso(L.chama, 3.4, u))); for (const f of [e.fx, e.fx2, e.casca]) f.m.visible = false; const ca = carga * .8; e.casca.m.visible = ca > .01; e.casca.k.uOp.value = ca; e.casca.m.position.copy(e.pos); e.casca.m.scale.setScalar(.62 - .2 * carga); e.cab.visible = e.cab2.visible = false;
  }
  get planos() { return PLANOS; }
}
const e_tem = (e, k) => e.feitos.has('l' + k);
export const preparar = async (e, h) => { const a = await armaduraDe(e.id); return a && new Lendaria(e, h, a); };
