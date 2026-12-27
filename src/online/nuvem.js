// Supabase Realtime por WebSocket, sem biblioteca e sem tabela. Duas utilidades:
//   SinalNuvem    apresenta os jogadores quando 0.peerjs.com não responde, com as mesmas funções do Sinal;
//   LigacaoNuvem  leva as mensagens quando a ligação direta não fecha (4G, por exemplo), com as mesmas funções da Ligacao.
// O plano grátis conta cada envio e cada entrega (100 por segundo, 2 milhões por mês): por aqui passa pouca coisa (ver "lento" em sala.js e index.js).
import { NUVEM } from './nuvem-config.js';
import { abrir as ler, novoId, objeto } from './mensagens.js';
export const temNuvem = () => !!(NUVEM.url && NUVEM.chave) && !globalThis.VINKOU_REDE?.semNuvem;
const PULSO = 25000, VEZ = 750, espera = ms => new Promise(r => setTimeout(r, ms));

/** Uma ligação com o Supabase, com vários canais. */
class Tomada {
  constructor() { this.canais = new Map(); this.ref = 0; this.esp = new Map(); }
  get aberta() { return this.ws?.readyState === 1; }
  abrir(tempo = 7000) {
    return new Promise(fim => {
      let ws; const t = setTimeout(() => { fim(false); ws?.close(); }, tempo); try { ws = this.ws = new WebSocket(`${NUVEM.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(NUVEM.chave)}&vsn=1.0.0`); } catch { clearTimeout(t); return fim(false); }
      ws.onopen = () => { clearTimeout(t); if (this.ws !== ws) return ws.close(); this.pulso = setInterval(() => this.manda('phoenix', 'heartbeat', {}), PULSO); fim(true); }; ws.onerror = () => { clearTimeout(t); fim(false); };
      ws.onclose = () => { clearTimeout(t); fim(false); if (this.ws !== ws) return; this.ws = null; clearInterval(this.pulso); for (const f of this.esp.values()) f(null); this.esp.clear(); const l = [...this.canais.values()]; this.canais.clear(); for (const c of l) c.caiu?.(); };
      ws.onmessage = e => {
        if (typeof e.data !== 'string' || e.data.length > 40000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!objeto(m) || !objeto(m.payload)) return;
        if (m.event === 'phx_reply') { const f = this.esp.get(m.ref); this.esp.delete(m.ref); f?.(m.payload); return; } const c = this.canais.get(m.topic); if (!c) return;
        if (m.event === 'broadcast') { if (objeto(m.payload.payload)) c.chegou(m.payload.payload); } else if (m.event === 'phx_close' || m.event === 'phx_error') { this.canais.delete(m.topic); c.caiu?.(); }
      };
    });
  }
  manda(topic, event, payload, join) { if (!this.aberta) return null; const ref = String(++this.ref); this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: join })); return ref; }
  /** Entra num canal. f: { chegou(dado), caiu() }. */
  async canal(nome, f) {
    const topic = 'realtime:' + nome, c = { ...f, topic, join: String(this.ref + 1) }; this.canais.set(topic, c); const r = await new Promise(ok => { const n = this.manda(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '', enabled: false }, postgres_changes: [], private: false } }, c.join); if (!n) return ok(null); const t = setTimeout(() => { this.esp.delete(n); ok(null); }, 6000); this.esp.set(n, x => { clearTimeout(t); ok(x); }); });
    if (r?.status !== 'ok') { this.canais.delete(topic); return null; } return c;
  }
  falar(c, dado) { this.manda(c.topic, 'broadcast', { type: 'broadcast', event: 'm', payload: dado }, c.join); }
  fechar() { const w = this.ws; this.ws = null; clearInterval(this.pulso); this.canais.clear(); w?.close(); }
}

/** Mesmas funções do Sinal. O endereço é um canal; quem quer ser dono pergunta, espera um instante e o dono (se houver) responde.
 *  forte: já é dono do mesmo endereço no servidor principal, e por isso ganha de quem só tem este. */
export class SinalNuvem {
  constructor(id = 'vinkou-' + novoId(16), dono = false, forte = false) { Object.assign(this, { id, dono, forte: +forte, cod: novoId(12), t: new Tomada(), outros: new Map() }); }
  get aberto() { return !!this.ok && this.t.aberta; }
  async abrir() {
    if (!await this.t.abrir()) return 'fora'; if (!this.dono) { this.ok = true; return 'aberto'; } let perdi = false; const ganha = m => m.forte === 1 && !this.forte || (m.forte === 1) === !!this.forte && m.cod < this.cod, fala = q => this.t.falar(c, { q, cod: this.cod, forte: this.forte });
    const c = this.c = await this.t.canal(this.id, { caiu: () => { if (this.ok) { this.ok = false; this.aoCair?.(); } }, chegou: m => {
      if (typeof m.q === 'string') {
        if (m.q === 'quem') { if (this.ok) fala('tenho'); return; } if (typeof m.cod !== 'string' || m.cod === this.cod) return;
        if (!this.ok) { if (m.q === 'tenho' ? m.forte === 1 || !this.forte : ganha(m)) perdi = true; else if (m.q === 'quero') fala('quero'); }
        else if (m.q === 'quero' ? m.forte === 1 && !this.forte : m.q === 'tenho' && ganha(m)) { this.ok = false; this.perdeu = true; this.t.fechar(); this.aoCair?.(); } else fala('tenho'); return;
      }
      if (this.ok && m.para === this.id && typeof m.de === 'string') this.aoChegar?.({ type: m.type, src: m.de, payload: m.payload });
    } }); if (!c) { this.t.fechar(); return 'fora'; }
    fala('quero'); for (let i = 0; i < VEZ / 50 && !perdi; i++) await espera(50); if (!this.t.aberta) return 'fora'; if (perdi) { this.t.fechar(); return 'tomado'; } this.ok = true; fala('tenho'); return 'aberto';
  }
  async mandar(type, dst, payload) {
    if (!this.aberto) return; if (this.dono) return this.t.falar(this.c, { de: this.id, para: dst, type, payload });
    let p = this.outros.get(dst); if (!p) this.outros.set(dst, p = (async () => { let tem = false; const c = await this.t.canal(dst, { chegou: m => { if (m.q === 'tenho') tem = true; else if (m.para === this.id && m.de === dst) this.aoChegar?.({ type: m.type, src: dst, payload: m.payload }); } }); if (!c) return null; this.t.falar(c, { q: 'quem' }); for (let i = 0; i < 20 && !tem; i++) await espera(50); return tem ? c : null; })());
    const c = await p; if (c) this.t.falar(c, { de: this.id, para: dst, type, payload }); else this.aoChegar?.({ type: 'EXPIRE', src: dst });
  }
  fechar() { this.ok = false; this.t.fechar(); }
}

/** Mesmas funções da Ligacao, num canal de nome sorteado, só dos dois. lento: quem usa manda bem menos coisas por segundo. */
export class LigacaoNuvem {
  constructor(canal, lado, f) {
    this.f = f; this.l = lado; this.viva = this.lento = true; const t = this.t = new Tomada(), pronta = () => { if (!this.pronta) { this.pronta = true; clearTimeout(this.lim); this.f.abriu?.(this); } }; this.lim = setTimeout(() => this.fechar(), 12000);
    (async () => {
      if (!await t.abrir()) return this.fechar(); const c = await t.canal(canal, { caiu: () => this.fechar(), chegou: m => { if (!this.viva || m.l === lado) return; if (m.q === 'oi') { t.falar(c, { l: lado, q: 'ola' }); pronta(); } else if (m.q === 'ola') pronta(); else if (m.q === 'fim') this.fechar(); else { const o = ler(m.x); if (o) this.f.chegou(o, this); } } });
      if (!c || !this.viva) return this.fechar(); this.c = c; for (let i = 0; i < 6 && this.viva && !this.pronta; i++) { t.falar(c, { l: lado, q: 'oi' }); await espera(900); }
    })();
  }
  enviar(m) { if (this.viva && this.c) this.t.falar(this.c, { l: this.l, x: JSON.stringify(m) }); }
  fechar() { if (!this.viva) return; if (this.c) this.t.falar(this.c, { l: this.l, q: 'fim' }); this.viva = false; clearTimeout(this.lim); setTimeout(() => this.t.fechar(), 50); this.f.fechou?.(this); }
}
