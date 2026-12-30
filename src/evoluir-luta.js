// A transformação no meio da luta, na tela: símbolo do sentimento embaixo dele, matéria subindo, explosão e a forma nova.
// Quem decide quando evolui, para que forma e quanto dura é src/luta/motor.js; aqui só se desenha o que ele diz (evoT, evoFalta e forma).
import * as THREE from 'three';
import * as L from './luta/index.js';
import { MAGIA, F } from './visual/magia.js';
import { materia, nomeForma } from './evolucao.js';
import { cores } from './interface.js';
import { som, voz, abafar } from './som.js';
const M = THREE.MathUtils, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, N = 34, vai = (a, b, t) => M.clamp((t - a) / (b - a), 0, 1), solta = q => 1 - (1 - q) ** 3, E = L.EVOLUIR;
/** Tamanho de cada forma na luta. alt: altura; raio: largura do corpo; maior: aumento do modelo (as grandes encolhem um pouco, para os dois caberem na tela). */
export const CORPO_NA_LUTA = { bolinha: { alt: .48, raio: .27, maior: 1.65 }, filhote: { alt: .7, raio: .3, maior: 1.18 }, super: { alt: .95, raio: .37, maior: .95 }, suprema: { alt: 1.16, raio: .42, maior: .8 }, ultra: { alt: 1.3, raio: .46, maior: .72 }, lendaria: { alt: 1.43, raio: .5, maior: .72 } };
/** Chefe é um pouco maior que um Vinkou da mesma forma. */
export const corpoNaLuta = (id, forma) => { const c = CORPO_NA_LUTA[forma] || CORPO_NA_LUTA.filhote, k = L.CHEFES[id] ? forma === 'bolinha' ? 1.3 : 1.14 : 1; return k === 1 ? c : { alt: c.alt * k, raio: c.raio * k, maior: c.maior * k }; };
const VAZIO = { cores: [0x3c3648, 0x7a3ad0, 0xc9b8ff], tam: .12, voltas: .4, gira: 4, brilho: .3 };

/** Nome do lutador na tela: quem não tem apelido ganha o nome da forma em que está. */
export const nomeNaLuta = l => L.VINKOUS[l.sentimento] && ['bolinha', 'filhote'].some(f => l.nome === L.nomeDe(l.especie, f)) ? nomeForma(L, l.especie, l.forma) : l.nome;

export class EvoluirNaLuta {
  constructor(k) { this.k = k; const g = k.c.magia; this.simb = g.marca(2); this.aro = g.marca(0); this.corpos = new Map(); this.O = new THREE.Object3D(); this.i = -1; this.junta = 0; this.gira = [0, 0]; this.p = Array.from({ length: N }, (_, i) => ({ a: i * 2.39996, o: (i + .5) / N, b: Math.random(), c: Math.random(), d: Math.random() })); }
  /** Os pedaços da matéria de um sentimento, com o mesmo material da cena de evolução. */
  materia(id) {
    let m = this.corpos.get(id); if (m) return m; const q = MAGIA[id], vazio = id === 'vazio', { geo, j: J } = materia(vazio ? 'forca' : id), j = vazio ? VAZIO : J, mat = this.k.c.palco.mm.clone(), u = mat.uniforms, K = new THREE.Color(); u.luz.value.set(q.luz); u.brilho.value = j.brilho; u.base.value.set(j.base ?? 0xffffff); u.uGrad.value = j.base ? .9 : 0;
    m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; m.visible = false; m.userData.j = j; for (let i = 0; i < N; i++) m.setColorAt(i, K.set(j.cores[i % 3])); this.corpos.set(id, m); this.k.c.cena.add(m); return m;
  }
  /** Começo da luta: carrega e aquece, durante a caminhada, tudo o que pode aparecer depois. */
  preparar() {
    this.i = -1; this.fim = 0; if (!E.ligado) return; this.k.luta.lutadores.forEach((l, i) => { if (l.liberada === l.forma) return; this.#pontos(this.materia(this.k.especies[i]), 0); const d = this.k.desenho(i); if (d?.guardar) for (const f of L.FORMAS.slice(0, L.FORMAS.indexOf(l.liberada) + 1)) d.guardar(f); });
  }
  aquecer() { this.simb.por(0, 0, 1, 0xffffff); this.aro.por(0, 0, 1, 0xffffff); this.#pontos(this.materia('coragem'), 0); }
  esconder() { this.simb.some(); this.aro.some(); for (const m of this.corpos.values()) m.visible = false; }
  #pontos(m, esc, f) { const O = this.O; m.visible = true; for (let n = 0; n < N; n++) { if (f) f(O, this.p[n], n); else { O.position.set(0, 4, 0); O.scale.setScalar(esc || 1e-5); } O.updateMatrix(); m.setMatrixAt(n, O.matrix); } m.instanceMatrix.needsUpdate = true; }

  // ---------- acontecimentos ----------
  comecou(e) {
    const k = this.k, { ui, magia: g } = k.c, i = e.lado, [x, y, z] = k.meio(i), sent = k.especies[i], q = MAGIA[sent], tr = i ? k.dono : k.eu, h = k.ents[i].y; clearTimeout(k.tno); this.i = i; this.ini = e.dura; this.velho = L.VINKOUS[sent] || L.CHEFES[sent] ? nomeForma(L, sent, e.de) : ''; k.preparos = [null, null]; k.licao = 0; k.lento = 1; k.foco = 1; k.focoI = i; ui.dica(null); ui.escuro(true); k.c.noite(.55); abafar(e.dura + .3, .3);
    if (!i) ui.apertou('v'); som('acende'); som('junta', 1); if (i && !k.chefe) { const a = k.ents[i].rumo; som('brilho'); for (const s of [-.07, .07]) { const f = Math.max(.24, k.raioV[i] * .8), w = L.CHEFES[sent] ? 1.7 : 1, Y = y + .06 + Math.max(0, k.alt[i] - .7) * .25, X = x + S(a) * f + C(a) * s * w, Z = z + C(a) * f - S(a) * s * w; g.clarao(X, Y, Z, 0xffffff, .24 * w, .4); g.clarao(X, Y, Z, q.luz, .42 * w, .5); } } voz(sent, 'forte', 1.2); g.onda(x, h, z, q.luz, 1.3, .45); g.p.solta({ x, y: h + .05, z, n: 26, esp: .7, sobe: 1.5, tam: .12, vida: .8, espera: .2, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.2, q.brilha), gira: 4 });
    if (tr) { ui.balao('Evolua!', tr.x, tr.y + (tr.alto || 1.45), tr.z, .9); k.c.desenhos.get(tr.id)?.gesto?.('levantar'); } if (i) ui.solta(k.chefe ? 'O Vazio está crescendo!' : L.CHEFES[sent] ? 'O olho dele acendeu!' : 'Ele vai evoluir!', 'txt', x, y + k.alt[i] * .5 + .5, z, .75);
  }
  virou(e) {
    const k = this.k, { ui, magia: g } = k.c, i = e.lado, d = k.desenho(i), sent = k.especies[i], q = MAGIA[sent], n = L.FORMAS.indexOf(e.forma), guarda = k.chefe && i; k.vestir(i); const [x, y, z] = k.meio(i), h = k.ents[i].y, f = guarda ? 2.2 : .8 + n * .18; if (d && !guarda) d.cresce = .42;
    if (!e.ultima) { som('bate', .8 + n * .2); som('vira'); k.tremor = Math.max(k.tremor, .5 + n * .06); g.clarao(x, y, z, 0xffffff, 1.3 * f, .14); g.clarao(x, y, z, q.luz, 2.2 * f, .35); g.onda(x, h, z, q.luz, 1.5 * f, .4); g.p.solta({ x, y, z, n: 20, esp: .2, vel: 3.6, sobe: 1.2, tam: .14, vida: .6, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.15, q.brilha), gira: 8, freia: 1.6 }); ui.nomeGrande(nomeForma(L, sent, e.forma), null, cores(sent).c2, .5, true); voz(sent, 'oi', 1.2); k.foco = 1; return; }
    som('estoura'); som(sent); k.tremor = 1.15; k.foco = .5; voz(sent, 'forte', 1.5); g.clarao(x, y, z, 0xffffff, 2.2 * f, .16); g.clarao(x, y, z, q.luz, 2.9 * f, .45); g.onda(x, h, z, q.luz, 2.6 * f, .6); g.onda(x, h, z, q.cor, 3 * f, .75); if (MAGIA[sent].i >= 0) g.poder(sent, null, x, z, .4 + n * .1);
    g.p.solta({ x, y, z, n: 46, esp: .25, espY: .2, vel: 5, sobe: 1.6, peso: 1.6, tam: .16, vida: 1, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.15, q.brilha), gira: 8, freia: 1.5 }); g.poeira(x, h, z, 14, 1.3); clearTimeout(k.tno); k.tno = setTimeout(() => { k.c.noite(0); ui.escuro(false); }, 420); d?.gestar(guarda ? 'rugir' : 'crescer', guarda ? 1.3 : .7);
    const o = 1 - i, [ox, , oz] = k.meio(o), dd = k.desenho(o); g.poeira(ox, k.ents[o].y, oz, 12, 1.1); if (dd?.empurrao) dd.empurrao(-7); k.dor[o] = .3; if (!guarda) ui.nomeGrande(nomeForma(L, sent, e.forma) + '!', `${i || !k.c.guardar.apelido || e.nome === nomeForma(L, sent, e.forma) ? this.velho : e.nome} evoluiu!`, cores(sent).c2, 1.25, true);
  }

  // ---------- a cada quadro ----------
  quadro(dt) {
    const k = this.k, l = k.luta.lutadores; if (!E.ligado) return; if (k.fase === 'entrada') return; const i = l.findIndex(q => q.evoT > 0);
    if (i < 0) { if (this.i >= 0) { const d = k.desenho(this.i); if (d?.u.uSil) d.u.uSil.value = d.u.uBrasa.value = 0; this.i = -1; } this.esconder(); return; }
    const q = l[i], falta = q.evoFalta; if (this.i !== i || !this.ini || q.evoT > this.ini) { this.i = i; this.ini = q.evoT; } const t = this.ini - q.evoT, dep = falta ? 0 : E.resto - q.evoT, prox = falta ? q.evoT - E.resto - E.passo * (falta - 1) : 0, c = falta ? M.clamp(1 - prox / (t < E.estouro ? E.estouro : E.passo), 0, 1) : 0, sent = k.especies[i], mg = MAGIA[sent], e = k.ents[i], d = k.desenho(i), alt = k.alt[i], g = k.c.magia, x = e.x + (e.ox || 0), z = e.z + (e.oz || 0);
    if (falta) k.foco = Math.max(k.foco, .8); const some = falta ? 1 : 1 - vai(.25, E.resto, dep), r = (.62 + alt * .62) * (1 + (falta ? 0 : solta(vai(0, .5, dep)) * .35)); if (mg.i >= 0) this.simb.por(x, z, r, mg.luz, 1.15 * vai(0, .3, t), some, mg.i); else this.aro.por(x, z, r, 0xa040ff, vai(0, .3, t) * 1.6, some);
    if (d?.u.uSil) { d.u.uSil.value = falta ? .92 * (t < E.estouro ? c ** 1.6 : vai(.62, 1, c) ** 1.5) + (t < E.estouro ? 0 : .7 * (1 - vai(0, .22, c))) : .95 * (1 - vai(.04, .34, dep)); d.u.uBrasa.value = (i ? 2.4 : 1.3) * vai(0, .14, t) * (falta ? 1 : 1 - vai(.3, E.resto, dep)); } else if (d) d.u.uFlash.value = falta ? .75 * c ** 1.5 : Math.max(0, .9 - dep * 3);
    if (falta) { this.junta += dt * 70; while (this.junta > 1) { this.junta--; g.juntar(x, e.y + alt * .5, z, sent, 1, alt * .9 + .5); } }
    const m = this.materia(sent), j = m.userData.j, R = alt * .55 + .16, sobe = vai(0, E.estouro, t), ex = falta ? 0 : solta(vai(0, .55, dep)), T = U0(k.t), w = (alt / .6) ** .55 * .85;
    this.#pontos(m, 0, (O, p, n) => { const s = M.smootherstep(vai(p.b * .4, p.b * .4 + .6, sobe), 0, 1), a = p.a + (j.voltas + .4) * s * TAU + T * 4.2, raio = M.lerp(1.25, R * (1 + .25 * p.c), s) + ex * (1 + p.c * 1.6), y = e.y + M.lerp(.04, .08 + p.o * alt * 1.15, s) + ex * p.d * .5; O.position.set(x + C(a) * raio, y, z + S(a) * raio); O.rotation.set(j.gira * T * .5 + p.a, -a, j.gira * T * .7 * (p.c - .5)); O.scale.setScalar(Math.max(1e-5, j.tam * w * (.55 + p.d * .6) * Math.min(1, s * 3) * (1 - ex ** 2))); });
  }
  /** Mexida do corpo enquanto junta poder: abaixa, treme e estica no estouro. */
  /** Enquanto evolui ele se vira para a tela, para dar para ver o rosto; depois volta a olhar para o rival. */
  virar(i, dt) { const k = this.k, q = k.luta.lutadores[i], a = q.evoT > .25 ? k.giroCam - k.ents[i].rumo : 0; return this.gira[i] += (Math.atan2(S(a), C(a)) * .75 - this.gira[i]) * (1 - Math.exp(-12 * dt)); }
  pose(i, T, t) { const q = this.k.luta.lutadores[i]; if (!(q.evoT > 0)) return false; const falta = q.evoFalta, prox = falta ? q.evoT - E.resto - E.passo * (falta - 1) : 0, c = falta ? 1 - Math.min(1, prox / E.passo) : 0; if (falta) { T.amassa = -.22 * c; T.y = .1 * c; T.dobraX = S(t * 60) * .06 * c; T.rx = -.12; T.braco = -.2; T.asa = -.3 * c; } else { const w = vai(0, .4, E.resto - q.evoT); T.amassa = .16 * (1 - w); T.y = .14 * S(w * Math.PI); T.braco = 1 - w * .5; T.asa = .7 * (1 - w); T.rx = -.2 * (1 - w); } return true; }
}
const U0 = t => t % 1000;
