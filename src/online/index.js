// O mundo com outras pessoas: mostra quem está por perto, manda onde eu estou e cuida dos nomes.
// A rede fica em direta.js (dá para trocar por outra com entrar, sair, enviar, receber). Sem rede, o jogo é o de sempre.
import * as THREE from 'three';
import { chao } from '../regras/colisao.js';
import { CONVES, noMar, novoBarco } from '../regras/barco.js';
import { MAGIA } from '../visual/magia.js';
import { DE_TOQUE } from '../toque.js';
import { RedeDireta } from './direta.js';
import { podeLigar } from './ligacao.js';
import { Convites } from './convites.js';
import { formaNoMundo } from '../luta/index.js';
import { ESTADO, FAZENDO, VERSAO, aproveitar, idValido, lerPerfil, lerPessoa, lerPosicao, nomeSorteado, nomeValido, novoId, objeto, problemaNoNome } from './mensagens.js';
export { aproveitar, nomeSorteado, nomeValido, problemaNoNome };

const $ = s => document.querySelector(s), S = Math.sin, volta = d => Math.atan2(S(d), Math.cos(d)), dois = v => Math.round(v * 100) / 100;
const PASSO = 150, PASSO_LENTO = 500, FOLGA = 110, SOBRA = 7000; // ms entre posições; folga: os outros aparecem um pouco no passado, para o movimento sair liso; quanto alguém fica na tela enquanto o anfitrião troca
/** Os testes automáticos nunca entram no mundo de verdade: VINKOU_ONLINE é false ou o nome de um mundo de teste. */
const T = globalThis.VINKOU_ONLINE, busca = new URLSearchParams(location.search), DE_TESTE = typeof T === 'string' ? 'teste-' + T.replace(/[^a-z0-9]/g, '').slice(0, 20) : null;
export const PODE = podeLigar() && (!!DE_TESTE || T !== false && !busca.has('teste') && !busca.has('evolucao'));
const MUNDO = DE_TESTE || `mundo-v${VERSAO}`; // versões diferentes do jogo ficam em mundos separados: uma nunca vê a outra

/** Outra pessoa: a criança, o Vinkou dela e as últimas posições recebidas. */
class Remoto {
  constructor(sim, q) {
    this.sim = sim; this.id = q.id; this.buf = []; this.off = null; this.ate = Infinity; this.passo = PASSO; this.lento = q.lento; const p = q.p || [0, 0, 3, 0, 0, 0, 0, 0, 1];
    this.ent = sim.adicionar({ tipo: 'remoto', visual: q.visual, x: p[1], y: p[2], z: p[3], rumo: p[7], vxr: 0, vzr: 0, alto: 1.45, naHora: true }); sim.acoes.set(this.ent.id, { companheiro: null }); this.mudar(q); if (q.p) this.posicao(q.p);
    this.el = document.createElement('div'); this.el.className = 'nomeR'; this.el.append(document.createElement('b'), document.createElement('small')); $('#nomes').append(this.el); this.rotulo();
  }
  get b() { return this.sim.bolinhaDe(this.ent.id); }
  mudar(q) {
    if (q.nome) this.nome = q.nome; if (q.marca !== undefined) this.marca = q.marca; this.p = { visual: q.visual, especie: q.especie, forma: q.forma, liberada: q.liberada, nivel: q.nivel, estado: q.estado, campeao: q.campeao === 1 }; let b = this.b;
    if (!q.especie) { if (b) this.sim.remover(b.id); } else if (!b) { const e = this.ent; b = this.sim.darVinkou(e.id, { especie: q.especie, forma: q.forma, x: e.x - S(e.rumo) * .9, z: e.z - Math.cos(e.rumo) * .9 }); } else { b.especie = q.especie; b.forma = q.forma; } if (this.el) this.rotulo();
  }
  rotulo() { const [n, s] = this.el.children; n.textContent = this.nome; const t = this.p.especie ? FAZENDO[this.p.estado] : ''; s.textContent = t; s.style.display = t ? '' : 'none'; this.el.classList.toggle('campeao', this.p.campeao); this.el.classList.toggle('duelo', this.p.estado === ESTADO.duelo); }
  posicao(p) {
    const agora = performance.now(), u = this.buf[this.buf.length - 1]; if (u && p[0] <= u[0]) { if (u[0] - p[0] < 5000) return; this.buf.length = 0; this.off = null; } // chegou fora de ordem; ou o relógio dele recomeçou
    if (u && p[0] - u[0] < 1300) this.passo += (Math.max(PASSO, p[0] - u[0]) - this.passo) * (p[0] - u[0] > this.passo ? .5 : .1); const d = agora - p[0]; this.off = this.off === null || d < this.off ? d : this.off + Math.min(2, (d - this.off) * .02); this.buf.push(p); if (this.buf.length > 14) this.buf.shift();
  }
  /** Onde ele estava há um instante, entre duas posições recebidas. preso: a luta comigo é que manda no corpo dele. */
  andar(dt, preso) {
    const e = this.ent, B = this.buf; if (preso || !B.length) return; const T = performance.now() - this.off - this.passo - FOLGA; while (B.length > 2 && B[1][0] <= T) B.shift(); let [a, b] = B, q;
    if (!b || T <= a[0]) { const f = !b ? Math.min(250, Math.max(0, T - a[0])) / 1000 : 0, para = !b && T - a[0] > 250 ? 0 : 1; q = [a[1] + a[4] * f, a[2], a[3] + a[6] * f, a[4] * para, a[5], a[6] * para, a[7], a[8]]; b = a; if (!a[8]) q[1] = Math.max(chao(q[0], q[2], a[2] + .3), a[2] + a[5] * f - 8 * f * f); }
    else { // curva que respeita a velocidade nas duas pontas: o pulo sai redondo
      const ini = Math.max(a[0], b[0] - this.passo * 2.5), h = b[0] - ini, u = Math.min(1, Math.max(0, (T - ini) / h)), s = h / 1000, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2, d0 = (6 * u2 - 6 * u) / s, d1 = 3 * u2 - 4 * u + 1, d3 = 3 * u2 - 2 * u, longe = Math.hypot(b[1] - a[1], b[3] - a[3]) > (noMar(b[1], b[3]) ? 45 : 12); // de barco se anda bem mais entre dois avisos
      const c = (i, v) => longe ? b[i] : a[i] * h0 + a[v] * s * h1 + b[i] * h2 + b[v] * s * h3, cv = (i, v) => longe ? 0 : (a[i] - b[i]) * d0 + a[v] * d1 + b[v] * d3; q = [c(1, 4), c(2, 5), c(3, 6), cv(1, 4), cv(2, 5), cv(3, 6), a[7] + volta(b[7] - a[7]) * u, a[8] && b[8] ? 1 : 0];
    }
    [e.x, e.y, e.z, e.vxr, e.vy, e.vzr, e.rumo] = q; e.vx = e.vxr; e.vz = e.vzr; if (this.vem) { const w = this.vem; w.t += dt / .6; if (w.t >= 1 || Math.hypot(w.x - e.x, w.z - e.z) > 8) this.vem = null; else { const k = w.t * w.t * (3 - 2 * w.t); e.x = w.x + (e.x - w.x) * k; e.z = w.z + (e.z - w.z) * k; } } { const mar = noMar(e.x, e.z); if (mar !== !!e.barco) { e.barco = mar ? novoBarco() : null; if (this.b && !mar) this.b.trilha.length = 0; } if (mar) { e.y = CONVES; e.noChao = true; e.barco.v = Math.hypot(e.vxr, e.vzr); e.vy = 0; if (this.b) this.b.solto = false; return; } } // em água funda só dá para estar de barco
    if (e.noChao !== !!q[7]) { e.noChao = !!q[7]; this.sim.avisar({ tipo: e.noChao ? 'pouso' : 'pulo', id: e.id, forca: 5 }); } if (e.noChao) e.y = Math.abs(chao(e.x, e.z, e.y + .3) - e.y) < .5 ? chao(e.x, e.z, e.y + .3) : e.y;
    const v = this.b; if (!v) return; const luta = b.length === 12; if (luta) { const w = a.length === 12 && b !== a ? Math.min(1, Math.max(0, (T - a[0]) / (b[0] - a[0]))) : 1, o = a.length === 12 ? a : b, k = v.solto ? 1 : 1 - Math.exp(-8 * dt); v.x += (o[9] + (b[9] - o[9]) * w - v.x) * k; v.z += (o[10] + (b[10] - o[10]) * w - v.z) * k; v.y = chao(v.x, v.z, Math.max(v.y, e.y) + .3); v.rumo += volta(o[11] + volta(b[11] - o[11]) * w - v.rumo) * .3; v.vy = 0; v.noChao = true; v.solto = true; } else if (v.solto) { v.solto = false; v.trilha.length = 0; } v.naHora = v.solto;
  }
  /** Depois do duelo: volta para onde ele está de verdade, deslizando. */
  voltar() { this.vem = { x: this.ent.x, z: this.ent.z, t: 0 }; }
  fim() { this.sim.sair(this.ent.id); this.el.remove(); }
}

export class Online {
  constructor(ctx, historia) {
    this.c = ctx; this.h = historia; this.outros = new Map(); this.nome = ''; this.sessao = novoId(); this.rede = null; this.ult = null; this.tEnv = 0; this.para = 0; this.kPerfil = ''; this.v = new THREE.Vector3(); this.tudo = 0;
    document.body.insertAdjacentHTML('beforeend', '<div id="nomes"></div>'); this.conv = new Convites(this); $('#hud').insertAdjacentHTML('beforeend', '<div id="mundo"><i></i><span></span></div>');
  }
  get g() { return this.c.guardar; } get ligado() { return PODE && this.g.online !== false; } get ativo() { return !!this.rede?.dentro; }
  /** Começa (ou para) conforme a escolha do menu. Não espera por nada: o jogo já está rodando. */
  conferir() {
    if (this.h.fase !== 'mundo') return; if (!this.ligado) { this.conv.desligar(); this.rede?.sair(); this.rede = null; for (const [id, r] of this.outros) if (r === this.duelo?.r) r.ate = 0; /* o rival só sai da tela quando a luta fechar */ else { r.fim(); this.outros.delete(id); } return; } if (this.rede) return;
    if (!idValido(this.g.aparelho, 16)) { this.g.aparelho = novoId(16); this.c.salvar(); } if (!nomeValido(this.g.usuario)) this.g.usuario = nomeSorteado(); let m = 0; for (const c of this.g.aparelho) m = Math.imul(m ^ c.charCodeAt(0), 16777619) >>> 0; this.marca = (m.toString(36) + '00000000').slice(0, 8); // aos outros vai só um resumo do ID do aparelho
    this.rede = new RedeDireta({ mundo: MUNDO, celular: DE_TOQUE, apresentar: () => ({ id: this.sessao, marca: this.marca, nome: this.g.usuario, como: this.nome || undefined, perfil: this.perfil(), p: this.posicao() }), receber: m => this.receber(m), mudou: modo => this.mudou(modo) }); this.rede.entrar();
  }
  estado() { const h = this.h; return this.duelo && h.k.ativo ? ESTADO.duelo : this.preparando ? ESTADO.duelo : h.evoluindo ? ESTADO.evolucao : h.k.ativo ? ESTADO.luta : h.ocupado ? ESTADO.conversa : this.c.menu() ? ESTADO.pausa : ESTADO.livre; }
  perfil() { const p = this.g.progresso; return { visual: this.g.crianca || 'menino', especie: p?.especie || null, forma: formaNoMundo(p?.forma || 'bolinha'), liberada: p?.forma || 'bolinha', nivel: p?.nivel || 1, estado: this.estado(), ...(this.h.campeao && { campeao: 1 }) }; }
  posicao() { const e = this.h.eu, l = [Math.round(performance.now()), dois(e.x), dois(e.y), dois(e.z), dois(e.vxr || 0), dois(e.noChao ? 0 : e.vy), dois(e.vzr || 0), dois(volta(e.rumo)), e.noChao ? 1 : 0], b = this.h.vk; if (b?.solto) l.push(dois(b.x), dois(b.z), dois(volta(b.rumo))); return l; }

  // ---------- o que chega ----------
  mudou(modo) { if (modo === 'fora' || modo === 'entrando') { const t = performance.now(); for (const r of this.outros.values()) r.ate = Math.min(r.ate, t + SOBRA); } }
  receber(m) {
    if (m.t === 'ps') { if (Array.isArray(m.l)) for (const x of m.l.slice(0, 12)) { if (!Array.isArray(x)) continue; const p = lerPosicao(x[1]), r = this.outros.get(x[0]); if (r && p) r.posicao(p); } }
    else if (m.t === 'bem') { if (!nomeValido(m.nome) || !Array.isArray(m.gente)) return; if (m.nome !== this.g.usuario && m.nome !== this.nome) this.aviso(`Já tem alguém com o seu nome. Aqui você aparece como ${m.nome}.`); this.nome = m.nome; this.kPerfil = ''; for (const q of m.gente.slice(0, 12)) this.#por(q); }
    else if (m.t === 'chegou') { const novo = this.#por(m.quem); if (novo && !this.h.ocupado) this.aviso(`${novo.nome} entrou no mundo.`); }
    else if (m.t === 'eu') { const r = this.outros.get(m.id), p = lerPerfil(m.perfil); if (r && p) { if (p.visual !== r.p.visual) p.visual = r.p.visual; r.mudar(p); } }
    else if (m.t === 'saiu') { const r = this.outros.get(m.id); if (r) r.ate = 0; }
    else if (m.t === 'd') { const r = this.outros.get(m.de); if (r && objeto(m.m)) this.conv.recado(r, m.m); }
  }
  #por(q0) { const q = lerPessoa(q0); if (!q || q.id === this.sessao || this.outros.size >= 12 && !this.outros.has(q.id)) return null; const p = lerPosicao(q0.p), r = this.outros.get(q.id); q.p = p; if (r) { r.ate = Infinity; r.lento = q.lento; r.mudar(q); if (p) { r.buf.length = 0; r.off = null; r.posicao(p); } return null; } const n = new Remoto(this.c.sim(), q); this.outros.set(q.id, n); return n; }
  /** Recado curto no canto. Sempre texto puro: pode ter nome de outra pessoa. */
  aviso(t, seg = 3.5) { const e = $('#mundo'); let a = e.querySelector('em'); if (!a) e.append(a = document.createElement('em')); a.textContent = t; a.classList.add('on'); clearTimeout(this.ta); this.ta = setTimeout(() => a.classList.remove('on'), seg * 1000); }

  /** O botão de ação perto de outra pessoa, e o convite na tela. */
  acao(i) { return this.rede ? this.conv.acao(i) : null; } tela(i) { return this.conv.tela(i); }
  // ---------- a cada quadro (tempo de verdade: a pausa de um não para os outros) ----------
  quadro(dt, cam) {
    if (!this.rede && !this.outros.size) { this.#placa(); return; } const t = performance.now(), rival = this.duelo?.r; this.conv.quadro();
    for (const [id, r] of this.outros) { if (t > r.ate && r !== rival) { const e = r.ent; if (Math.hypot(e.x - cam.position.x, e.z - cam.position.z) < 40) this.c.magia.brilhos(e.x, e.y + .6, e.z, r.p.especie ? MAGIA[r.p.especie].luz : 0xffffff, 16, .3); r.fim(); this.outros.delete(id); continue; } r.andar(dt, r === rival); }
    if (this.ativo) this.#mandar(t); this.#placas(cam); this.#placa();
  }
  #mandar(t) {
    const p = this.perfil(), k = JSON.stringify(p); if (k !== this.kPerfil) { this.kPerfil = k; this.rede.enviar({ t: 'eu', perfil: p }); } const q = this.posicao(), u = this.ult, d = t - this.tEnv;
    const mexeu = !u || q.length !== u.length || q[8] !== u[8] || [1, 2, 3].some(i => Math.abs(q[i] - u[i]) > .02) || [4, 6].some(i => Math.abs(q[i] - u[i]) > .15) || Math.abs(volta(q[7] - u[7])) > .06 || q.length > 9 && (Math.abs(q[9] - u[9]) > .02 || Math.abs(q[10] - u[10]) > .02); if (mexeu) this.para = 3; // parou: repete a última duas vezes, porque uma pode se perder
    if (this.para > 0 && (d > (this.rede.lento ? PASSO_LENTO : PASSO) || u && q[8] !== u[8] && d > 60 && !this.rede.lento) || d > 8000) { this.para--; this.ult = q; this.tEnv = t; this.rede.enviar({ t: 'p', p: q }, true); }
  }
  #placas(cam) {
    const some = this.h.camera || this.h.k.ativo || this.h.ocupado, W = innerWidth, H = innerHeight; for (const r of this.outros.values()) {
      const e = r.ent, d = Math.hypot(e.x - cam.position.x, e.z - cam.position.z); let on = !some && d < 34; if (on) { const v = this.v.set(e.x, e.y + 1.62, e.z).project(cam); on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; if (on) { const k = Math.max(.62, Math.min(1, 7 / d)); r.el.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; r.el.style.opacity = d > 26 ? (34 - d) / 8 : 1; } }
      if (on !== r.on) { r.on = on; r.el.style.display = on ? 'block' : 'none'; }
    }
  }
  /** Quantas pessoas estão aqui, contando eu. */
  #placa() { const e = $('#mundo'), n = this.outros.size + 1, a = this.ativo, t = !this.ligado ? '' : a ? n > 1 ? `${n} no mundo` : 'Só você no mundo' : this.rede?.modo === 'entrando' ? n > 1 ? `${n} no mundo` : 'Procurando o mundo...' : 'Sem ligação: jogando sozinho'; if (t === this.kPlaca) return; this.kPlaca = t; e.querySelector('span').textContent = t; e.classList.toggle('vivo', a); e.classList.toggle('on', !!t); }
}
