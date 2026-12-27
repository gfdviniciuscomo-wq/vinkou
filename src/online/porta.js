// O endereço de um mundo nos dois servidores de apresentação: 0.peerjs.com primeiro, Supabase de reserva.
// Principal no ar: quem o consegue é o anfitrião, e abre também a porta de reserva, para quem não alcança o principal.
// Principal fora: vale a reserva; quando ele volta, quem o conseguir ganha, e os dois grupos se juntam.
import { Sinal } from './sinal.js';
import { SinalNuvem, temNuvem } from './nuvem.js';
const espera = ms => new Promise(r => setTimeout(r, ms)); let foraAte = 0; // servidor principal sem responder: não esperar por ele a cada tentativa
const principal = async s => { if (performance.now() < foraAte) return 'fora'; const r = await s.abrir(); if (r === 'fora') foraAte = performance.now() + 25000; else foraAte = 0; return r; };
/** Um endereço só meu, para falar com o dono de um mundo. */
export async function visitante(via) { const s = via === 'nuvem' ? new SinalNuvem() : new Sinal(); if (await s.abrir() === 'aberto') return s; s.fechar(); return null; }

export class Porta {
  constructor(id) { this.id = id; this.viva = true; this.de = new Map(); this.via = null; }
  /** 'aberto', 'tomado' (via diz em qual servidor) ou 'fora'. */
  async abrir() {
    const a = this.a = new Sinal(this.id), r = await principal(a); if (!this.viva) { a.fechar(); return 'fora'; } if (r !== 'fora') { this.via = 'direto'; if (r === 'aberto') { this.#cuidarA(); this.#reserva(1500); } return r; }
    if (!temNuvem()) return 'fora'; this.via = 'nuvem'; const q = await this.#nuvem(false); if (q === 'aberto') this.#subir(); return q;
  }
  async #nuvem(forte) { const n = new SinalNuvem(this.id, true, forte), r = await n.abrir(); if (!this.viva || r !== 'aberto') { n.fechar(); return this.viva ? r : 'fora'; } this.n = n; n.aoChegar = m => this.#veio(m, n); n.aoCair = () => { if (!this.viva || this.n !== n) return; this.n = null; if (n.perdeu) { if (!this.a?.aberto) this.aoPerder?.(); } else this.#reserva(4000); }; return r; }
  /** Abre a porta de reserva sem pressa e tenta de novo se cair. */
  async #reserva(ms) { if (!temNuvem()) return; for (let i = 0; this.viva && !this.n; i++) { await espera(Math.min(120e3, ms * 2 ** i)); if (!this.viva || this.n) return; const r = await this.#nuvem(!!this.a?.aberto); if (r === 'tomado' && !this.a?.aberto) return this.aoPerder?.(); } }
  #cuidarA() { const a = this.a; a.aoChegar = m => this.#veio(m, a); a.aoCair = async () => { for (let i = 0; this.viva && this.a === a; i++) { await espera(Math.min(20000, 700 * 2 ** i)); if (!this.viva) return; const r = await a.abrir(); if (!this.viva) return a.fechar(); if (r === 'aberto') return; if (r === 'tomado' && i > 1) return this.aoPerder?.(); } }; } // o endereço caiu: pede de volta com a mesma senha; quem já está ligado não percebe
  /** Só tenho a reserva: de vez em quando tenta o principal. */
  async #subir() { while (this.viva) { await espera(30000 + Math.random() * 10000); if (!this.viva) return; const a = new Sinal(this.id), r = await principal(a); if (!this.viva) return a.fechar(); if (r === 'aberto') { this.a = a; this.#cuidarA(); if (this.n) this.n.forte = 1; return; } if (r === 'tomado') return this.aoPerder?.(); } }
  #veio(m, s) { if (typeof m.src === 'string' && m.src.length <= 64) { if (this.de.size > 200) this.de.clear(); this.de.set(m.src, s); } this.aoChegar?.(m); }
  mandar(tipo, dst, dado) { this.de.get(dst)?.mandar(tipo, dst, dado); }
  fechar() { this.viva = false; this.a?.fechar(); this.n?.fechar(); }
}
