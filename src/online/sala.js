// A sala de um mundo: quem está dentro, nomes sem repetir, repasse de posições e de recados de duelo.
// Roda no navegador do anfitrião. Não conhece tela nem WebRTC: um dia pode rodar num servidor próprio, sem mudar nada.
import { LOTACAO, VERSAO, Torneira, idValido, lerPerfil, lerPosicao, nomeLivre, nomeValido, objeto } from './mensagens.js';

const SILENCIO = 6000, LOTE = 100, LENTO = 500;       // ms sem dar sinal até sair; de quanto em quanto tempo as posições são repassadas
export class Sala {
  /** agora: relógio em ms. ordem mudou -> todos recebem a lista de quem assume se o anfitrião cair. */
  constructor(agora = () => performance.now()) { this.agora = agora; this.gente = new Map(); this.ult = 0; this.ping = 0; this.seq = 0; this.np = 0; }
  get quantos() { return [...this.gente.values()].filter(g => g.dentro).length; }
  get quantosLentos() { return [...this.gente.values()].filter(g => g.lento).length; }
  get cheia() { return this.gente.size >= LOTACAO; }
  duelando() { return [...this.gente.values()].some(g => g.perfil?.estado === 4); }

  /** Alguém ligou. enviar(mensagem, rapida): rapida pode se perder. Devolve quem é, para usar em receber() e sair(). */
  chegou(enviar, fechar = () => {}, casa = false, lento = false) { const t = this.agora(), g = { enviar, fechar, casa, lento, viu: 0, prox: 0, pi: 0, dentro: false, chave: ++this.seq, visto: t, desde: t, torneira: new Torneira(75, 160), barrado: 0, pos: null, npos: 0 }; this.gente.set(g.chave, g); return g; }
  receber(g, m) {
    if (!this.gente.has(g.chave)) return; const t = this.agora(); g.visto = t; if (!g.torneira.passa(t)) { if (++g.barrado > 600) this.expulsar(g); return; } if (!objeto(m)) return;
    if (!g.dentro) { if (m.t === 'oi') this.#entrar(g, m); return; }
    if (m.t === 'p') { const p = lerPosicao(m.p); if (p) { g.pos = p; g.npos = ++this.np; } }
    else if (m.t === 'eu') { const p = lerPerfil(m.perfil); if (p) { g.perfil = p; this.#todos({ t: 'eu', id: g.id, perfil: p }, g); } }
    else if (m.t === 'd') { const a = this.#achar(m.para); if (a && a !== g && objeto(m.m)) a.enviar({ t: 'd', de: g.id, m: m.m }, !!m.r); }
    else if (m.t === 'tchau') this.sair(g);
  }
  #achar(id) { for (const g of this.gente.values()) if (g.dentro && g.id === id) return g; }
  #todos(m, menos, rapida) { for (const g of this.gente.values()) if (g.dentro && g !== menos) g.enviar(m, rapida); }
  #entrar(g, m) {
    const perfil = lerPerfil(m.perfil); if (m.v !== VERSAO || !idValido(m.id) || !nomeValido(m.nome) || !perfil) { g.enviar({ t: 'nao', porque: 'dados' }); return this.expulsar(g); }
    const eu = this.#achar(m.id); if (eu) { if (this.agora() - eu.visto < 2500) { g.enviar({ t: 'nao', porque: 'repetido' }); return this.expulsar(g); } this.sair(eu); } // a mesma pessoa voltando: a ligação velha morreu
    g.id = m.id; g.marca = idValido(m.marca, 8) ? m.marca : ''; g.perfil = perfil; g.celular = !!m.celular; g.nome = nomeLivre(m.nome, [...this.gente.values()].filter(x => x.dentro).map(x => x.nome), m.como); g.dentro = true; g.pos = lerPosicao(m.p);
    g.enviar({ t: 'bem', id: g.id, nome: g.nome, gente: [...this.gente.values()].filter(x => x.dentro && x !== g).map(x => this.#ficha(x)) }); this.#todos({ t: 'chegou', quem: this.#ficha(g) }, g); this.#ordem();
  }
  #ficha(g) { return { id: g.id, nome: g.nome, marca: g.marca, lento: +g.lento, ...g.perfil, ...(g.pos ? { p: g.pos } : {}) }; }
  /** Quem assume primeiro: computador antes de celular (o celular dorme mais), depois quem chegou antes. */
  #ordem() { const l = [...this.gente.values()].filter(g => g.dentro && !g.casa).sort((a, b) => a.celular - b.celular || a.chave - b.chave).map(g => g.id); this.#todos({ t: 'ordem', l }); }
  sair(g) { if (!this.gente.delete(g.chave)) return; if (g.dentro) { this.#todos({ t: 'saiu', id: g.id }); this.#ordem(); } g.fechar(); }
  expulsar(g) { this.sair(g); }
  /** Chamar sempre (umas 20 vezes por segundo). */
  passo() {
    const t = this.agora(); if (t - (this.ant ?? t) > 1500) for (const g of this.gente.values()) g.visto = Math.max(g.visto, t - 3000); this.ant = t; // a tela travou aqui: não é culpa dos outros
    if (t - this.ping > 1000) { this.ping = t; for (const g of [...this.gente.values()]) { if (!g.casa && t - g.visto > (g.lento ? 16000 : SILENCIO) || !g.dentro && t - g.desde > 12000) { this.sair(g); continue; } if (!g.casa && t > g.pi) { g.pi = g.lento ? t + 5000 : 0; g.enviar({ t: 'pi' }); } } }
    if (t - this.ult < LOTE) return; this.ult = t; const l = [...this.gente.values()].filter(g => g.dentro && g.npos), nl = this.quantosLentos;
    for (const g of this.gente.values()) { if (!g.dentro || t < g.prox) continue; const k = l.filter(x => x !== g && x.npos > g.viu).map(x => [x.id, x.pos]); if (!k.length) continue; g.viu = this.np; if (g.lento) g.prox = t + LENTO * nl; g.enviar({ t: 'ps', l: k }, true); }
  }
}
/** Confere, do lado de quem joga, o que veio da sala. Devolve a mensagem limpa ou null. */
export const ordemValida = l => Array.isArray(l) && l.length <= LOTACAO && l.every(x => idValido(x));
