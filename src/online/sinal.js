// Conversa com o servidor público do PeerJS (0.peerjs.com) por WebSocket. Ele só apresenta um navegador ao outro:
// por aqui passam o endereço do mundo e os dados da ligação (SDP e candidatos), nunca nome, posição ou luta.
// O servidor aceita OFFER e ANSWER (com sdp), CANDIDATE e HEARTBEAT; devolve OPEN, ID-TAKEN, EXPIRE (o outro não está lá).
import { novoId, objeto } from './mensagens.js';
const SERVIDOR = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PULSO = 5000;

export class Sinal {
  constructor(id = 'vinkou-' + novoId(16)) { this.id = id; this.senha = novoId(12); this.ws = null; this.aoChegar = null; this.aoCair = null; }
  get aberto() { return this.ws?.readyState === 1 && this.ok; }
  /** 'aberto', 'tomado' (outro já tem este endereço) ou 'fora' (servidor não respondeu). */
  abrir(espera = 8000) {
    return new Promise(fim => {
      let ws; this.ok = false; const acabou = r => { clearTimeout(t); fim(r); if (r !== 'aberto') { ws?.close(); if (this.ws === ws) this.ws = null; } }, t = setTimeout(() => acabou('fora'), espera);
      try { ws = this.ws = new WebSocket(`${SERVIDOR}&id=${this.id}&token=${this.senha}`); } catch { return acabou('fora'); }
      ws.onmessage = e => {
        if (typeof e.data !== 'string' || e.data.length > 20000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!objeto(m)) return;
        if (m.type === 'OPEN') { this.ok = true; this.pulso = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, PULSO); acabou('aberto'); }
        else if (m.type === 'ID-TAKEN') acabou('tomado'); else if (m.type === 'ERROR') acabou('fora'); else if (this.ok) this.aoChegar?.(m);
      };
      ws.onerror = () => acabou('fora'); ws.onclose = () => { clearInterval(this.pulso); acabou('fora'); if (this.ok && this.ws === ws) { this.ok = false; this.aoCair?.(); } };
    });
  }
  mandar(type, dst, payload) { if (this.aberto) this.ws.send(JSON.stringify({ type, dst, payload })); }
  fechar() { const w = this.ws; this.ws = null; this.ok = false; clearInterval(this.pulso); w?.close(); }
}
