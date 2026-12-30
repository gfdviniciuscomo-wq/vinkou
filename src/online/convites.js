// Chamar outra pessoa para duelar, responder, e o caminho do duelo do começo ao fim. O recado vai pela sala, só para a pessoa certa.
import * as L from '../luta/index.js';
import { acharLugar } from '../combate.js';
import { caisEm } from '../regras/terreno.js';
import { som, musica } from '../som.js';
import { MAGIA } from '../visual/magia.js';
import { Duelo, comoLuta, pesoDoDuelo } from './duelo.js';
import { ESTADO, inteiro, lerPerfil, lugar as noMundo, novoId, idValido, num, objeto } from './mensagens.js';

const $ = s => document.querySelector(s), S = Math.sin, PERTO = 3.2, VALE = 15000, K = .62;
const PREMIO = .6, PERDEU = .18; // parte da experiência de vencer um selvagem do meu nível
export class Convites {
  constructor(online) {
    this.o = online; this.meu = null; this.veio = null; this.calma = new Map(); this.vit = new Map(); this.semente = 1;
    document.body.insertAdjacentHTML('beforeend', '<div id="convite"><p></p><div class="bts"><button class="sim" data-b="1"></button><button class="nao leve" data-b="8"></button></div><div class="tempo"><i></i></div></div>'); $('#convite .sim').onclick = () => this.responder(true); $('#convite .nao').onclick = () => this.responder(false);
  }
  get h() { return this.o.h; } get ui() { return this.h.ui; }
  #diz(r, k, mais = {}) { this.o.rede?.enviar({ t: 'd', para: r.id, m: { k, ...mais } }); }
  #ficha() { return this.o.perfil(); }
  get #livre() { const h = this.h; return h.fase === 'mundo' && !h.ocupado && !h.k.ativo && !this.o.duelo && !!h.p && !!h.vk && !this.o.rede?.lento && !h.eu.barco && !(caisEm(h.eu.x, h.eu.z) && h.eu.y > 1); } // no mar e no meio do cais não há lugar para lutar
  #descanso(r, ms) { this.calma.set(r.marca || r.id, performance.now() + ms); } #calmo(r) { return (this.calma.get(r.marca || r.id) || 0) > performance.now(); }

  /** O que o botão de ação oferece aqui: texto, null, ou true se já foi usado. */
  acao(i) {
    if (this.meu) { const r = this.meu.r; return i.luta.fugir ? (this.cancelar(), true) : `Esperando ${r.nome}...`; } if (!this.#livre || !this.o.ativo) return null; const e = this.h.eu; let a = null, m = PERTO;
    for (const r of this.o.outros.values()) { const d = Math.hypot(r.ent.x - e.x, r.ent.z - e.z); if (d < m && r.ate === Infinity && !r.ent.barco && Math.abs(r.ent.y - e.y) < 1.5) { m = d; a = r; } } if (!a) return null; const n = a.nome;
    if (!a.p.especie) return `${n} ainda não tem um Vinkou`; if (a.lento) return `A ligação de ${n} está fraca para duelar`; if (a.p.estado !== ESTADO.livre) return null; if (this.#calmo(a)) return `Espere um pouco para chamar ${n}`; if (!i.agir) return `Duelar com ${n} (nível ${a.p.nivel})`; this.convidar(a); return true;
  }
  convidar(r) { this.meu = { r, q: novoId(8), t: performance.now() }; this.#diz(r, 'convite', { q: this.meu.q, p: this.#ficha() }); som('abre'); this.o.aviso(`Convite enviado para ${r.nome}.`); this.h.des(this.h.eu)?.gesto('chamar'); }
  cancelar() { if (!this.meu) return; this.#diz(this.meu.r, 'cancela', { q: this.meu.q }); this.#descanso(this.meu.r, 10000); this.meu = null; som('volta'); }
  /** Há um convite na tela? Botão de ação aceita, o de fugir recusa. */
  tela(i) { if (!this.veio) return false; if (i.agir) { this.responder(true); return true; } if (i.luta.fugir) { this.responder(false); return true; } return false; }
  #mostrar(r, p) { const T = this.ui.T; $('#convite p').textContent = `${r.nome}, nível ${p.nivel}, quer duelar! Você está no nível ${this.h.p.nivel}.${p.nivel - this.h.p.nivel >= 5 ? ' Ele é mais forte, mas você ganha mais experiência.' : ''}`; const b = $('#convite .sim'), n = $('#convite .nao'), k = (e, t, x) => { e.replaceChildren(); if (t) { const q = document.createElement('kbd'); q.textContent = t; e.append(q); } e.append(x); }, toque = this.ui.modo === 'toque'; k(b, toque ? '' : T.acao, 'Aceitar'); k(n, toque ? '' : T.fugir, 'Agora não'); this.ui.camada('#convite', true); som('aviso'); }
  #tirar() { this.veio = null; this.ui.camada('#convite', false); }
  responder(sim) {
    const v = this.veio; if (!v) return; this.#tirar(); if (!sim || !this.#livre) { this.#diz(v.r, sim ? 'ocupado' : 'recusa', { q: v.q }); if (!sim) { const n = v.r.recusei = (v.r.recusei || 0) + 1; this.#descanso(v.r, n > 1 ? 300e3 : 60e3); } som('volta'); return; }
    som('confirma'); this.aceito = { ...v, t: performance.now() }; this.h.prender(true); this.o.preparando = true; this.#diz(v.r, 'aceita', { q: v.q, p: this.#ficha() });
  }
  #soltar(texto) { this.aceito = null; this.o.preparando = false; if (!this.o.duelo) this.h.prender(false); if (texto) this.o.aviso(texto); }

  /** O online foi desligado no menu: avisa quem espera, tira o convite da tela e ninguém fica preso. O duelo acaba na hora. */
  desligar() {
    const v = this.veio, a = this.aceito, d = this.o.duelo; if (v) { this.#diz(v.r, 'ocupado', { q: v.q }); this.#tirar(); } if (this.meu) { this.#diz(this.meu.r, 'cancela', { q: this.meu.q }); this.meu = null; }
    if (a) { this.#diz(a.r, 'desiste'); this.#soltar(); } if (d && !d.d.fim) { this.#diz(d.r, 'desiste'); d.d.eu = d.d.desistiu = true; }
  }

  /** Recado de outra pessoa. Nada aqui é confiável. */
  recado(r, m) {
    if (typeof m.k !== 'string') return; const d = this.o.duelo; if (d && d.r === r && m.q === undefined && ['i', 'e', 'fim', 'E'].includes(m.k) || d?.r === r && m.k === 'q') { d.d.receber(m); return; } if (m.k === 'desiste') { if (d?.r === r) d.d.desistiu = true; return; } if (!idValido(m.q, 8)) return; const nosso = this.meu?.r === r && this.meu.q === m.q;
    if (m.k === 'convite') {
      const p = lerPerfil(m.p); if (!p?.especie || this.#calmo(r)) { this.#diz(r, 'recusa', { q: m.q }); return; } const e = this.h.eu, longe = Math.hypot(r.ent.x - e.x, r.ent.z - e.z) > 7;
      if (this.meu?.r === r) { if (this.o.sessao < r.id) return; this.meu = null; } // os dois se chamaram ao mesmo tempo: fica um convite só
      if (!this.#livre || this.veio || this.meu || longe || this.o.c.menu()) { this.#diz(r, 'ocupado', { q: m.q }); return; } this.veio = { r, q: m.q, p, t: performance.now() }; this.#mostrar(r, p);
    } else if (m.k === 'cancela') { if (this.veio?.r === r && this.veio.q === m.q) this.#tirar(); if (this.aceito?.r === r && this.aceito.q === m.q) this.#soltar(`${r.nome} não pode duelar agora.`); }
    else if (m.k === 'recusa' && nosso) { this.meu = null; this.#descanso(r, 60e3); this.o.aviso(`${r.nome} não quer duelar agora.`); som('volta'); }
    else if (m.k === 'ocupado' && nosso) { this.meu = null; this.#descanso(r, 8000); this.o.aviso(`${r.nome} está fazendo outra coisa.`); som('volta'); }
    else if (m.k === 'aceita' && nosso) {
      const p = lerPerfil(m.p); this.meu = null; if (!p?.especie || !this.#livre) { this.#diz(r, 'cancela', { q: m.q }); return; } const e = this.h.eu, x = (e.x + r.ent.x) / 2, z = (e.z + r.ent.z) / 2, c = acharLugar(x, z, 2.6), a = v => Math.round(v * 100) / 100, cfg = { c: [a(c.x), a(c.z)], r: a(Math.atan2(r.ent.x - e.x, r.ent.z - e.z)), s: Math.random() * 1e9 | 0 };
      this.#diz(r, 'comeca', { q: m.q, ...cfg }); this.duelar(r, p, 0, cfg);
    } else if (m.k === 'comeca' && this.aceito?.r === r && this.aceito.q === m.q) { const e = this.h.eu, p = this.aceito.p; if (!Array.isArray(m.c) || !noMundo(m.c[0], m.c[1]) || Math.hypot(m.c[0] - e.x, m.c[1] - e.z) > 30 || !num(m.r, -7, 7) || !inteiro(m.s, 0, 1e9)) { this.#diz(r, 'desiste'); return this.#soltar(); } this.aceito = null; this.duelar(r, p, 1, m); }
  }
  /** Tempo dos convites, a cada quadro. */
  quadro() {
    const t = performance.now(), du = this.o.duelo; if (du && du.r.ate === 0) du.d.desistiu = true; /* a sala avisou que ele saiu: não precisa esperar */ if (this.veio) { const q = (t - this.veio.t) / VALE, r = this.veio.r; $('#convite .tempo i').style.transform = `scaleX(${Math.max(0, 1 - q)})`; if (q >= 1 || !this.o.outros.has(r.id)) { if (q >= 1) this.#descanso(r, 30e3); this.#tirar(); } else if (!this.#livre) { this.#diz(r, 'ocupado', { q: this.veio.q }); this.#tirar(); } }
    if (this.meu && (t - this.meu.t > VALE + 1500 || !this.o.outros.has(this.meu.r.id) || !this.#livre)) { const r = this.meu.r; if (t - this.meu.t > VALE) { this.o.aviso(`${r.nome} não respondeu.`); this.#descanso(r, 30e3); this.meu = null; } else this.cancelar(); }
    if (this.aceito && t - this.aceito.t > 6000) this.#soltar('O duelo não começou. Tente de novo.');
  }

  /** O duelo inteiro, dos dois lados. pr: perfil do outro. lado 0: quem convidou. */
  async duelar(r, pr, lado, cfg) {
    const h = this.h, o = this.o, c = h.c, k = h.k, p = h.p, eb = r.b; if (!eb) { this.#diz(r, 'desiste'); return this.#soltar(); } const eu = comoLuta(p), ele = comoLuta(pr), centro = { x: cfg.c[0], z: cfg.c[1] };
    h.livrarPortao(); // no duelo o portão não existe para nenhum dos dois: as contas têm de ser iguais nos dois aparelhos
    const d = new Duelo({ lado, semente: cfg.s, centro, rumo: cfg.r, eu, ele, K, enviar: (m, rapida) => o.rede?.enviar({ t: 'd', para: r.id, m, r: rapida ? 1 : 0 }, rapida) });
    o.duelo = { r, d }; o.preparando = false; h.ocupado = true; h.ui.hud(false); h.ui.acao(null); h.ui.dica(null); c.soltarMouse(); musica('luta'); const antes = { nivel: p.nivel, parte: L.barraXp(p).parte }; h.camera = (cam, dt) => k.camera(cam, dt);
    h.ui.lugar(`Duelo: nível ${eu.nivel} contra nível ${ele.nivel}`); const luta = await k.comecar({ progresso: p, apelido: h.nome(), b: { tipo: 'jogador', ...ele }, eb, dono: r.ent, lugar: centro, rede: { d, rumo: cfg.r + (lado ? Math.PI : 0), nome: `${L.nomeDe(pr.especie, pr.forma)} de ${r.nome}`, pessoa: r.nome, desistir: () => { this.#diz(r, 'desiste'); d.eu = true; } } });
    const f = luta.fim, venceu = f.vencedor === 0; o.ultimo = { venceu, vencedor: f.vencedor, motivo: f.motivo, tempo: luta.tempo, passos: luta.passo, voltas: d.voltas, maior: d.maior, consertos: d.consertos || 0, vida: luta.lutadores.map(l => +l.vida.toFixed(2)), nivel: ele.nivel }; this.#descanso(r, 5000);
    if (f.vencedor !== null) { const xp = this.#premio(r, venceu, pesoDoDuelo(p.nivel, pr.nivel)), avisos = L.ganharXp(p, xp); h.salvar(); await h.placar({ ganhou: venceu, antes, avisos }, venceu ? 'Você venceu o duelo!' : 'Foi um belo duelo!', venceu ? `${r.nome} lutou muito bem.` : `${r.nome} venceu desta vez. Vocês não perderam nada!`); }
    o.duelo = null; r.voltar?.(); eb.solto = false; await h.acabar({ ganhou: true }); if (f.vencedor === null) { h.ui.dica(d.eu ? 'Você saiu do duelo.' : d.desistiu ? 'O duelo acabou: a outra pessoa saiu.' : 'A ligação caiu. O duelo acabou sem vencedor.', 5); } c.magia.brilhos(h.vk.x, h.vk.y + .3, h.vk.z, MAGIA[p.especie].luz, 10, .3);
  }
  /** Um pouco de experiência. Repetir com a mesma pessoa, ou lutar o dia todo, vale cada vez menos. */
  #premio(r, venceu, peso) {
    const g = this.o.g, hoje = new Date().toDateString(), k = r.marca || r.id, n = this.vit.get(k) || 0; if (g.duelosDia?.d !== hoje) g.duelosDia = { d: hoje, n: 0 }; const cansa = Math.min(n < 3 ? 1 : n < 6 ? .4 : .1, g.duelosDia.n < 15 ? 1 : .2); this.vit.set(k, n + 1); g.duelosDia.n++; return Math.round(L.xpDoRival(this.h.p.nivel) * (venceu ? PREMIO : PERDEU) * peso * cansa);
  }
}
