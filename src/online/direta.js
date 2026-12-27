// Transporte por ligação direta. O jogo só usa: entrar(), sair(), enviar(mensagem, rapida) e as funções receber(mensagem) e mudou(modo).
// Um mundo tem endereço fixo no servidor público. Quem consegue o endereço vira anfitrião e roda a sala; os outros se ligam a ele.
// O servidor nunca dá o mesmo endereço a dois, então não há dois anfitriões no mesmo mundo.
import { MUNDOS, VERSAO, idValido, novoId, objeto, inteiro } from './mensagens.js';
import { Sala, ordemValida } from './sala.js';
import { Porta, visitante } from './porta.js';
import { LigacaoNuvem, temNuvem } from './nuvem.js';
import { Ligacao, podeLigar } from './ligacao.js';

const espera = ms => new Promise(r => setTimeout(r, ms)), MUDO = 4000, LENTOS = 4, REPETE = [6, 12, 25, 45, 60];
export class RedeDireta {
  /** mundo: nome do mundo. apresentar(): o "oi" de agora. ocupado(): estou em duelo. */
  constructor({ mundo, apresentar, receber, mudou, celular = false }) { Object.assign(this, { mundo, apresentar, receber, mudou, celular }); this.modo = 'fora'; this.k = 0; this.vez = 0; this.falhas = 0; this.evitar = new Map(); this.ordem = []; this.meuId = null; this.quer = false; }
  /** Estou pela nuvem: mandar pouco, e sem duelo ao vivo. */
  get lento() { return !!this.host?.lento; }
  get dentro() { return this.modo === 'anfitriao' || this.modo === 'hospede'; }
  #endereco(k) { return `vinkou-${this.mundo}-${k}`; }
  #modo(m) { if (this.modo !== m) { this.modo = m; this.mudou?.(m); } }

  entrar() {
    if (this.quer || !podeLigar()) return; this.quer = true; this.relogio = setInterval(() => this.#tique(), 50);
    this.aoVer = () => { if (document.hidden) { if (this.modo !== 'hospede') this.#largar(); } else if (!this.dentro && !this.buscando) this.#procurar(); }; this.aoSair = () => this.#largar(); this.aoLigar = () => { if (!this.dentro && !this.buscando) { this.falhas = 0; this.#procurar(); } };
    document.addEventListener('visibilitychange', this.aoVer); addEventListener('pagehide', this.aoSair); addEventListener('pageshow', this.aoVer); addEventListener('online', this.aoLigar); if (!document.hidden) this.#procurar();
  }
  sair() { if (!this.quer) return; this.quer = false; clearInterval(this.relogio); document.removeEventListener('visibilitychange', this.aoVer); removeEventListener('pagehide', this.aoSair); removeEventListener('pageshow', this.aoVer); removeEventListener('online', this.aoLigar); this.#largar(); }
  enviar(m, rapida = false) { if (this.modo === 'anfitriao') this.sala.receber(this.casa, m); else if (this.modo === 'hospede') this.host.enviar(m, rapida); }

  /** Solta tudo na hora: quem ficou recebe o aviso e outro assume. */
  #largar(avisa = { t: 'tchau' }) {
    this.vez++; this.buscando = false; clearTimeout(this.depois); const s = this.sinal, l = [...(this.ligs?.values() || [])]; this.sinal = null; this.ligs = null; this.sala = this.casa = null; this.meu?.fechar(); this.meu = null;
    for (const c of l) { c.f.fechou = null; c.enviar(avisa); } if (l.length) setTimeout(() => l.forEach(c => c.fechar()), 250); s?.fechar();
    if (this.host) { const h = this.host; this.host = null; h.f.fechou = null; h.enviar({ t: 'tchau' }); setTimeout(() => h.fechar(), 250); } this.k = 0; this.#modo('fora');
  }
  #marcar() { clearTimeout(this.depois); if (!this.quer) return; const s = REPETE[Math.min(this.falhas++, REPETE.length - 1)]; this.depois = setTimeout(() => { if (!document.hidden && !this.dentro && !this.buscando) this.#procurar(); }, s * 1000 * (.8 + Math.random() * .4)); }

  // ---------- achar um mundo ----------
  /** primeiro: por onde começar. atraso: para o próximo da fila assumir antes dos outros. */
  async #procurar(primeiro = 1, atraso = 0, vezes = 2) {
    if (!this.quer) return; const vez = ++this.vez, vale = () => this.vez === vez && this.quer; clearTimeout(this.depois); this.buscando = true; this.#modo('entrando');
    if (atraso) await espera(atraso); const lista = [primeiro, ...Array.from({ length: MUNDOS }, (_, i) => i + 1).filter(k => k !== primeiro)];
    for (const k of lista) {
      if ((this.evitar.get(k) || 0) > performance.now() && k !== primeiro) continue;
      for (let n = 0, sumiu = 0; n < (k === primeiro ? vezes : 2);) {
        if (!vale()) return; let r; try { r = await this.#tentar(k, vale); } catch (e) { console.warn('online:', e?.message); r = 'sem'; }
        if (!vale()) return; if (r === 'dentro') { this.buscando = false; this.falhas = 0; this.#modo(this.sala ? 'anfitriao' : 'hospede'); return; }
        if (r === 'fora') { this.buscando = false; this.#modo('fora'); this.#marcar(); return; } if (r === 'cheio') break;
        if ((r === 'sumiu' || r === 'espera') && sumiu++ < 6) { await espera((r === 'espera' ? 900 : 150) + Math.random() * 350); continue; } n++; if (r === 'sem' && n === 2) this.evitar.set(k, performance.now() + 180e3);
      }
    }
    if (vale()) { this.buscando = false; this.#modo('fora'); this.#marcar(); }
  }
  /** 'dentro', 'cheio', 'mudo' (endereço tomado por quem não responde), 'sumiu', 'espera', 'sem' (respondeu, mas a ligação não fechou) ou 'fora'. */
  async #tentar(k, vale) {
    const s = new Porta(this.#endereco(k)), r = await s.abrir(); if (!vale()) { s.fechar(); return 'fora'; } if (r === 'aberto') { this.#hospedar(k, s); return 'dentro'; } s.fechar(); if (r === 'fora') return 'fora';
    if (!this.meu?.aberto || this.meuVia !== s.via) { this.meu?.fechar(); this.meu = null; const m = await visitante(s.via); if (!vale() || !m) { m?.fechar(); return 'fora'; } this.meu = m; this.meuVia = s.via; }
    let res = await this.#ligar(k, vale, false); if (res === 'sem' && vale() && temNuvem()) res = await this.#ligar(k, vale, true); // a ligação direta não fechou (algumas redes de celular): as mensagens vão pela nuvem, mais devagar
    const meu = this.meu; if (res === 'dentro') setTimeout(() => { if (this.meu === meu && this.dentro) { meu?.fechar(); this.meu = null; } }, 3000); return res; // já ligado: não ocupa mais o servidor
  }
  async #ligar(k, vale, nuvem) {
    const meu = this.meu, dst = this.#endereco(k), cod = 'dc_' + novoId(12), canal = 'vinkou-l-' + novoId(16), falar = (tipo, d) => meu.mandar(tipo, dst, { type: 'data', connectionId: cod, ...d }); let lig;
    const res = await new Promise(async fim => {
      let t = setTimeout(() => fim('mudo'), nuvem ? 9000 : 2500); const f = { candidato: c => falar('CANDIDATE', { candidate: c }), fechou: () => fim('sem'),
        abriu: l => { clearTimeout(t); t = setTimeout(() => fim('sem'), 4000); l.enviar({ ...this.apresentar(), t: 'oi', v: VERSAO, celular: this.celular }); },
        chegou: (m, l) => { if (l !== this.host) { if (m.t === 'nao') { fim(m.porque === 'cheio' ? 'cheio' : m.porque === 'repetido' ? 'espera' : 'sem'); return; } if (m.t !== 'bem' || !vale()) return; clearTimeout(t); l.f.fechou = () => this.#caiu(l, false); this.host = l; this.k = k; this.visto = performance.now(); fim('dentro'); } this.#daSala(m); } };
      meu.aoChegar = m => { const p = m.payload; if (m.src !== dst) return; if (m.type === 'EXPIRE') return fim('sumiu'); if (!objeto(p) || p.connectionId !== cod) return; if (m.type === 'ANSWER' && !nuvem) { clearTimeout(t); t = setTimeout(() => fim('sem'), 5000); lig.aceitar(p.sdp).catch(() => fim('sem')); } else if (m.type === 'CANDIDATE') { if (objeto(p.vinkou)) { if (p.vinkou.cheio) fim('cheio'); } else lig.candidato?.(p.candidate); } };
      meu.aoCair = () => {}; try { if (nuvem) { lig = new LigacaoNuvem(canal, 'b', f); falar('CANDIDATE', { candidate: { candidate: '' }, vinkou: { canal } }); } else { lig = new Ligacao(f); const sdp = await lig.oferecer(); falar('OFFER', { sdp, label: cod, reliable: true, serialization: 'raw', metadata: { v: VERSAO } }); } } catch { fim('sem'); }
    });
    meu.aoChegar = null; if (res !== 'dentro') { lig.f = { ...lig.f, chegou() {}, fechou: null }; lig.fechar(); } return res;
  }

  // ---------- ser o anfitrião ----------
  #hospedar(k, sinal) {
    this.k = k; this.sinal = sinal; this.ligs = new Map(); this.sala = new Sala(); this.vigia = performance.now() + 8000; const sala = this.sala; this.casa = sala.chegou(m => queueMicrotask(() => { if (this.sala === sala) this.#daSala(m); }), () => {}, true); this.meu?.fechar(); this.meu = null; this.#ouvir(sinal); this.modo = 'anfitriao';
    sala.receber(this.casa, { ...this.apresentar(), t: 'oi', v: VERSAO, celular: this.celular }); this.mudou?.('anfitriao');
  }
  #ouvir(sinal) {
    sinal.aoPerder = () => { if (this.sinal === sinal) this.#mudarTodos(this.k); }; // outro anfitrião ficou com este endereço: todos vão para o dele
    sinal.aoChegar = m => {
      const p = m.payload, src = m.src; if (typeof src !== 'string' || src.length > 64 || !objeto(p) || !this.sala) return; const cod = typeof p.connectionId === 'string' && p.connectionId.length < 40 ? p.connectionId : ''; if (!cod) return; const chave = src + ' ' + cod, cheio = () => sinal.mandar('CANDIDATE', src, { candidate: { candidate: '' }, type: 'data', connectionId: cod, vinkou: { cheio: 1 } });
      const ligar = (criar, lento) => { const sala = this.sala, ligs = this.ligs; if (ligs.has(chave)) return; if (sala.cheia || lento && [...ligs.values()].filter(l => l.lento).length >= LENTOS) { cheio(); return; } let g; const lig = criar({ chegou: x => sala.receber(g, x), fechou: () => { ligs.delete(chave); sala.sair(g); } }); ligs.set(chave, lig); g = sala.chegou((x, r) => lig.enviar(x, r), () => setTimeout(() => lig.fechar(), 300), false, lento); return lig; };
      if (m.type === 'CANDIDATE') { if (objeto(p.vinkou)) { if (p.vinkou.quantos) sinal.mandar('CANDIDATE', src, { candidate: { candidate: '' }, type: 'data', connectionId: cod, vinkou: { n: this.sala.gente.size, duelo: +this.sala.duelando() } }); else if (typeof p.vinkou.canal === 'string' && /^vinkou-l-\w{16}$/.test(p.vinkou.canal)) ligar(f => new LigacaoNuvem(p.vinkou.canal, 'a', f), true); } else this.ligs.get(chave)?.candidato(p.candidate); return; }
      if (m.type !== 'OFFER') return;
      ligar(f => new Ligacao({ ...f, candidato: c => sinal.mandar('CANDIDATE', src, { candidate: c, type: 'data', connectionId: cod }) }), false)?.responder(p.sdp).then(sdp => sinal.mandar('ANSWER', src, { sdp, type: 'data', connectionId: cod }), () => this.ligs?.get(chave)?.fechar());
    };
  }
  /** Leva todos daqui para o mundo k. */
  #mudarTodos(k) { this.#largar({ t: 'mudar', k }); this.#procurar(k, 100 + Math.random() * 300); }
  /** Anfitrião de um mundo que não é o 1: de vez em quando vê se dá para juntar todos num mundo de número menor. */
  async #juntar() {
    const sala = this.sala, k0 = this.k; if (k0 < 2 || sala.duelando()) return; const vale = () => this.sala === sala && this.k === k0;
    for (let k = 1; k < k0; k++) {
      if ((this.evitar.get(k) || 0) > performance.now()) continue; const s = new Porta(this.#endereco(k)), r = await s.abrir(); if (!vale() || r === 'fora') { s.fechar(); return; }
      if (r === 'aberto') { const velho = this.sinal; this.sinal = s; this.k = k; this.#ouvir(s); velho?.fechar(); this.mudou?.('anfitriao'); return; } // o endereço vagou: muda de placa sem mexer com ninguém
      s.fechar(); const m = await visitante(s.via); if (!m) return; const cod = 'dc_' + novoId(12), q = await new Promise(ok => { const t = setTimeout(() => ok(null), 2500); m.aoChegar = x => { if (x.src !== this.#endereco(k)) return; if (x.type === 'EXPIRE') { clearTimeout(t); ok(null); } const v = x.payload?.vinkou; if (x.payload?.connectionId === cod && objeto(v)) { clearTimeout(t); ok(v); } }; m.mandar('CANDIDATE', this.#endereco(k), { candidate: { candidate: '' }, type: 'data', connectionId: cod, vinkou: { quantos: 1 } }); }); m.fechar(); if (!vale()) return;
      if (q && inteiro(q.n, 0, 12) && q.n + sala.gente.size <= 12 && !sala.duelando()) { this.#mudarTodos(k); return; }
    }
  }

  // ---------- sempre ----------
  #daSala(m) {
    this.visto = performance.now(); if (m.t === 'pi') { this.host?.enviar({ t: 'po' }); return; }
    if (m.t === 'ordem') { if (ordemValida(m.l)) this.ordem = m.l; return; } if (m.t === 'tchau') return this.#caiu(this.host, true);
    if (m.t === 'mudar') { if (inteiro(m.k, 1, MUNDOS) && this.host) { this.#largar(); this.#procurar(m.k, 500 + Math.random() * 700); } return; }
    if (m.t === 'bem' && idValido(m.id)) this.meuId = m.id; this.receber(m);
  }
  /** O anfitrião saiu. O primeiro da fila assume na hora; os outros esperam a vez e se ligam a ele. */
  #caiu(l, limpo) { if (!this.host || l !== this.host) return; const k = this.k, n = this.ordem.indexOf(this.meuId); this.#largar(); if (this.quer) { if (document.hidden) return; this.#procurar(k, n < 0 ? 1800 : n * 600 + (limpo ? 60 : 0), limpo ? 2 : 1); } }
  #tique() {
    const t = performance.now(), salto = t - (this.ant || t); this.ant = t; if (this.sala) { this.sala.passo(); if (t > this.vigia) { this.vigia = t + 20000; this.#juntar(); } }
    if (this.host) { if (salto > 1200) this.visto = Math.max(this.visto, t - MUDO + 1500); if (t - this.visto > (this.host.lento ? 14000 : MUDO)) this.#caiu(this.host, false); }
  }
}
