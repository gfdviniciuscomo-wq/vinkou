// Uma ligação direta entre dois navegadores (WebRTC), com dois canais: um garantido e um rápido, em que mensagem pode se perder.
import { abrir, objeto } from './mensagens.js';
// O servidor STUN só responde "qual é o meu endereço visto de fora", para os dois se acharem. Nada do jogo passa por ele.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const SO_NUVEM = () => globalThis.VINKOU_REDE?.semDireta; // só nos testes: finge uma rede em que a ligação direta não fecha
export const podeLigar = () => typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function';

export class Ligacao {
  /** candidato(c): mandar ao outro lado. */
  constructor({ candidato, abriu, chegou, fechou }) {
    this.f = { abriu, chegou, fechou }; this.fila = []; this.viva = true; this.pronta = false; const pc = this.pc = new RTCPeerConnection(ICE);
    this.certo = pc.createDataChannel('c', { negotiated: true, id: 0 }); this.rapido = pc.createDataChannel('r', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    pc.onicecandidate = e => { if (e.candidate && !SO_NUVEM()) candidato(e.candidate.toJSON()); }; pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.fechar(); };
    for (const c of [this.certo, this.rapido]) { c.onopen = () => { if (!this.pronta && this.certo.readyState === 'open' && this.rapido.readyState === 'open') { this.pronta = true; this.f.abriu?.(this); } }; c.onclose = () => this.fechar(); c.onmessage = e => { if (!this.viva) return; const m = abrir(e.data); if (m) this.f.chegou(m, this); }; }
  }
  async oferecer() { await this.pc.setLocalDescription(); return this.#sdp(); }
  async responder(sdp) { await this.pc.setRemoteDescription(Ligacao.sdp(sdp, 'offer')); await this.#soltar(); await this.pc.setLocalDescription(); return this.#sdp(); }
  async aceitar(sdp) { await this.pc.setRemoteDescription(Ligacao.sdp(sdp, 'answer')); await this.#soltar(); }
  #sdp() { const d = this.pc.localDescription; return { type: d.type, sdp: SO_NUVEM() ? d.sdp.replace(/a=candidate.*\r\n/g, '') : d.sdp }; }
  static sdp(s, type) { if (!objeto(s) || s.type !== type || typeof s.sdp !== 'string' || s.sdp.length > 12000) throw Error('dados da ligação estranhos'); return { type, sdp: s.sdp }; }
  async #soltar() { this.tem = true; for (const c of this.fila.splice(0)) await this.candidato(c); }
  async candidato(c) { if (!this.viva || !objeto(c) || typeof c.candidate !== 'string' || c.candidate.length > 600) return; if (!this.tem) { if (this.fila.length < 40) this.fila.push(c); return; } try { await this.pc.addIceCandidate({ candidate: c.candidate, sdpMid: String(c.sdpMid ?? '0').slice(0, 8), sdpMLineIndex: c.sdpMLineIndex | 0 }); } catch { /* candidato que não serve */ } }
  enviar(m, rapida = false) {
    const teste = globalThis.VINKOU_REDE, texto = JSON.stringify(m), vai = () => { const c = rapida ? this.rapido : this.certo; if (!this.viva || c.readyState !== 'open') return; if (rapida && c.bufferedAmount > 65536) return; if (c.bufferedAmount > 2e6) return this.fechar(); try { c.send(texto); } catch { /* fechou agora */ } };
    if (!teste) return vai(); if (rapida && Math.random() < (teste.perda || 0)) return; const agora = performance.now(), t = agora + (teste.atraso || 0) + Math.random() * (teste.varia || 0); // só nos testes: rede ruim de mentira
    if (rapida) setTimeout(vai, t - agora); else { this.prox = Math.max(this.prox || 0, t); setTimeout(vai, this.prox - agora); }
  }
  fechar() { if (!this.viva) return; this.viva = false; try { this.pc.close(); } catch { /* já fechou */ } this.f.fechou?.(this); }
}
