// Duelo ao vivo entre dois jogadores. Cada aparelho simula a luta inteira com o motor de sempre e só troca os comandos.
// O comando do outro que ainda não chegou é adivinhado (continua andando igual); se a aposta falha, a luta volta àquele
// passo e é refeita na hora, antes de desenhar. Assim o meu Vinkou responde na hora mesmo com 50 a 200 ms de atraso.
// O lado 0 (quem convidou) é o juiz: se as contas dos dois aparelhos se separarem, vale a dele.
import * as L from '../luta/index.js';
import { chaoDaLuta } from '../luta/chao.js';
import { DUELISTAS } from '../regras/mundo.js';
import { inteiro, lugar, num, objeto } from './mensagens.js';

export const ESPERA = 3, FRENTE = 30, CORPO = { raio: .21, alto: .6 };   // meu comando vale 3 passos depois (50 ms), nos dois aparelhos; no máximo 30 passos à frente do que chegou
const GUARDA = 240, MUDO = 9000, JUIZ = 30, PI2 = Math.PI * 2, ESTADOS = ['livre', 'preparo', 'investida', 'salto', 'recuo', 'defesa', 'desvio', 'tonto', 'caido', 'fase'];
/** Mostrar só quando os dois comandos são certos: o que se vê não pode ser desfeito. O resto aparece na hora. */
const CERTOS = new Set(['impacto', 'choque', 'esquivou', 'boaOrdem', 'vinculoCheio', 'evoCheia', 'tontura', 'efeito', 'cura', 'rebateu', 'sumiu']), FINAIS = new Set(['caiu', 'fim', 'comeco', 'fugiu']);
const FIXOS = new Set(['lado', 'tipo', 'especie', 'sentimento', 'nome', 'nivel', 'liberada', 'vidaMax', 'ataque', 'defesa', 'poder', 'velocidade', 'golpes', 'raio', 'passoVel', 'treinador', 'instinto', 'recargas']);

/** Duelo livre (dono, 29/12): cada um luta com o nível e a evolução que tem, no mínimo nível 5, para ter três golpes. Quem aceita vê o nível do outro no convite. */
export function comoLuta(q) { const liberada = q.liberada ?? q.forma ?? 'bolinha'; return { especie: q.especie, nivel: Math.max(5, q.nivel), forma: L.formaNoMundo(liberada), liberada }; }
/** Quanto a diferença de nível muda a experiência do duelo: contra alguém mais forte vale até 5 vezes, mesmo perdendo; contra alguém mais fraco, cada vez menos. */
export const pesoDoDuelo = (meu, dele) => { const d = dele - meu; return d >= 0 ? Math.min(5, 1 + d * .08) : Math.max(.1, 1 + d * .05); };

/** Comando num número só: direção em 64 partes, força em 8, golpe e botões. */
export function cifrar(o) { const m = Math.min(1, Math.hypot(o.mx || 0, o.mz || 0)), f = Math.round(m * 7), d = f ? Math.round((Math.atan2(o.mx, o.mz) + PI2) / PI2 * 64) & 63 : 0; return d | f << 6 | (o.golpe >= 1 && o.golpe <= 4 ? o.golpe : 0) << 9 | (o.desviar ? 1 : 0) << 12 | (o.defender ? 1 : 0) << 13 | (o.segurar ? 1 : 0) << 14 | (o.especial ? 1 : 0) << 15 | (o.evoluir ? 1 : 0) << 16; }
export function decifrar(n) { const a = (n & 63) / 64 * PI2, f = (n >> 6 & 7) / 7, g = n >> 9 & 7; return { mx: Math.sin(a) * f, mz: Math.cos(a) * f, golpe: g <= 4 ? g : 0, desviar: !!(n >> 12 & 1), defender: !!(n >> 13 & 1), segurar: !!(n >> 14 & 1), especial: !!(n >> 15 & 1), evoluir: !!(n >> 16 & 1), fugir: false }; }
const SEGUE = 511 | 1 << 14;                                           // o que se repete na aposta: direção e botão segurado

const copia = l => ({ ...l, recargas: [...l.recargas], instinto: { ...l.instinto } });
export class Duelo {
  /** lado: 0 quem convidou, 1 quem aceitou. eu, ele: { especie, nivel, forma, liberada }, cada um com o seu. enviar(m, rapida). */
  constructor({ lado, semente, centro, rumo, eu, ele, K, enviar, agora = () => performance.now() }) {
    Object.assign(this, { lado, enviar, agora }); const f = q => ({ tipo: 'jogador', especie: q.especie, nivel: q.nivel, forma: q.forma, liberada: q.liberada ?? q.forma }), gente = DUELISTAS.map(d => ({ x: d.x, z: d.z, r: .32 }));
    this.chao = chaoDaLuta(centro, K, [{ ...CORPO }, { ...CORPO }], () => gente); this.luta = L.criarLuta({ semente, centro, rumo, espelho: lado === 1, mundo: this.chao, a: f(eu), b: f(ele) }); for (const l of this.luta.lutadores) this.chao.passo(l);
    this.meus = new Map(); for (let i = 0; i < ESPERA; i++) this.meus.set(i, 0); this.dele = new Map(); this.usei = new Map(); this.tem = 0; this.viu = 0; this.errado = Infinity; this.fotos = new Map(); this.evs = new Map(); this.mostrou = 0; this.saiu = new Map();
    this.desvio = [{ x: 0, z: 0 }, { x: 0, z: 0 }]; this.frente = 0; this.delas = 0; this.pula = 0; this.n = 0; this.ouvi = agora(); this.fim = null; this.queda = false; this.parado = 0; this.voltas = 0; this.maior = 0; this.trocas = 0; this.pediu = -1e9; this.pend = 0;
  }
  get certo() { return Math.min(this.tem, this.luta.passo); }
  // ---------- guardar e voltar ----------
  #foto() { const u = this.luta; this.fotos.set(u.passo, { r: u.r, proximo: u.proximo, fim: u.fim && { ...u.fim }, l: u.lutadores.map(copia), p: u.projeteis.map(t => ({ ...t })), c: this.chao.corpos.map(c => [c.x, c.y, c.z]) }); this.fotos.delete(u.passo - GUARDA); this.usei.delete(u.passo - GUARDA); this.meus.delete(u.passo - GUARDA); this.dele.delete(u.passo - GUARDA); }
  #volta(n) { const u = this.luta, f = this.fotos.get(n); u.passo = n; u.tempo = n * L.DT; u.r = f.r; u.proximo = f.proximo; u.fim = f.fim && { ...f.fim }; u.projeteis = f.p.map(t => ({ ...t })); f.l.forEach((l, i) => Object.assign(u.lutadores[i], copia(l))); f.c.forEach((c, i) => { [this.chao.corpos[i].x, this.chao.corpos[i].y, this.chao.corpos[i].z] = c; }); }
  #um(saida) {
    const u = this.luta, n = u.passo; this.#foto(); let d = this.dele.get(n); if (d === undefined) d = this.tem ? this.dele.get(this.tem - 1) & SEGUE : 0; this.usei.set(n, d); L.avancar(u, [decifrar(this.meus.get(n) || 0), decifrar(d)]);
    const l = u.eventos.map(e => ({ ...e })); this.evs.set(n, l); for (const e of l) { if (CERTOS.has(e.tipo) || FINAIS.has(e.tipo)) continue; const k = e.tipo + e.lado + (e.golpe || ''), v = this.saiu.get(k); if (v !== undefined && Math.abs(n - v) <= 10) continue; this.saiu.set(k, n); saida.push(e); }
  }
  /** Um passo de 1/60 s. o: os meus comandos de agora. Devolve o que mostrar. */
  passo(o) {
    const u = this.luta, saida = [], t = this.agora(); if (this.fim || this.queda) return saida; if (t - this.ouvi > MUDO) { this.queda = true; return saida; }
    this.#conferir(); if (this.errado < u.passo) { const ate = u.passo, a = u.lutadores.map(l => [l.x, l.z]); this.voltas++; this.maior = Math.max(this.maior, ate - this.errado); this.#volta(this.errado); while (u.passo < ate && !u.fim) this.#um(saida); u.lutadores.forEach((l, i) => { const q = this.desvio[i]; q.x += a[i][0] - l.x; q.z += a[i][1] - l.z; if (Math.hypot(q.x, q.z) > 2.5) q.x = q.z = 0; }); } this.errado = Infinity;
    for (const q of this.desvio) { q.x *= .84; q.z *= .84; }
    const c = cifrar(o); this.pend |= c & ~SEGUE & 0x1F000 | (c >> 9 & 7 ? c & 7 << 9 : 0); const cheio = !this.tem || u.passo - this.tem >= FRENTE; // sem notícia do outro: espera, sem perder o botão apertado
    if (!u.fim) { if (cheio) this.parado++; else { this.parado = 0; const alem = (this.frente - this.delas) / 2; if (alem > .8 && ++this.pula % 5 === 0) { /* estou adiantado: deixo o outro chegar */ } else { this.meus.set(u.passo + ESPERA, c & SEGUE | this.pend); this.pend = 0; this.#um(saida); } } } else if (this.certo < u.passo) this.parado++;
    for (; this.mostrou < this.certo; this.mostrou++) { for (const e of this.evs.get(this.mostrou) || []) if (CERTOS.has(e.tipo)) saida.push(e); this.evs.delete(this.mostrou); }
    if (this.lado === 0) { if (u.fim && this.certo === u.passo) { this.enviar({ k: 'fim', v: u.fim.vencedor, m: u.fim.motivo, p: u.passo }); this.#mandar(); this.#acabar(u.fim.vencedor, u.fim.motivo, saida); return saida; } if (this.certo - this.trocas >= JUIZ) { this.trocas = this.certo; this.enviar({ k: 'e', ...this.#resumo(this.certo) }, true); } }
    else if (this.juizFim && (this.certo >= this.juizFim.p || t - this.juizFim.t > 1200)) { this.#acabar(1 - this.juizFim.v, this.juizFim.m, saida); return saida; } else if (u.fim && this.certo === u.passo) { this.fimEm ??= t; if (t - this.fimEm > 1500) this.#pedir(); } else this.fimEm = undefined;
    if (this.n++ % (cheio ? 6 : 2) === 0) this.#mandar(); return saida;
  }
  #acabar(v, motivo, saida) { const u = this.luta; u.projeteis.length = 0; u.fim = this.fim = { vencedor: v, motivo }; if (motivo === 'vida') { const c = u.lutadores[1 - v]; c.vida = 0; c.golpe = null; c.estado = 'caido'; saida.push({ tipo: 'caiu', lado: c.lado, x: c.x, z: c.z }); if (u.lutadores[v].vida <= 0) u.lutadores[v].vida = 1; if (u.lutadores[v].estado === 'caido') u.lutadores[v].estado = 'livre'; } saida.push({ tipo: 'fim', vencedor: v, motivo }); }
  #mandar() { const u = this.luta, ate = u.passo + ESPERA, de = Math.max(this.viu, ate - 60), l = []; for (let i = de; i < ate && this.meus.has(i); i++) l.push(this.meus.get(i)); this.enviar({ k: 'i', s: u.passo, n: de, l, a: this.tem, v: Math.round(this.frente * 10) / 10 }, true); }

  // ---------- o que chega (nada aqui é confiável) ----------
  receber(m) {
    if (!objeto(m) || this.fim || this.queda) return;
    if (m.k === 'i') {
      if (!inteiro(m.s, 0, 1e6) || !inteiro(m.n, 0, 1e6) || !inteiro(m.a, 0, 1e6) || !num(m.v, -400, 400) || !Array.isArray(m.l) || m.l.length > 64 || !m.l.every(x => inteiro(x, 0, 131071))) return; const u = this.luta; if (m.n > this.tem || m.n + m.l.length > u.passo + 400) return; this.ouvi = this.agora(); if (m.a <= u.passo + ESPERA) this.viu = Math.max(this.viu, m.a);
      this.frente += (u.passo - m.s - this.frente) * .1; this.delas = m.v; m.l.forEach((x, i) => { const n = m.n + i; if (n < this.tem) return; this.dele.set(n, x); this.tem = n + 1; if (n < u.passo && this.usei.get(n) !== x) this.errado = Math.min(this.errado, n); });
    } else if (this.lado === 1 && m.k === 'e') { if (inteiro(m.p, 0, 1e6) && inteiro(m.r, -2147483648, 2147483647) && Array.isArray(m.l) && m.l.length === 2 && m.l.every(q => Array.isArray(q) && q.length === 7 && q.every(x => num(x, -1e5, 1e5)))) this.juiz = m; }
    else if (this.lado === 1 && m.k === 'fim') { if (inteiro(m.p, 0, 1e6) && (m.v === 0 || m.v === 1) && ['vida', 'tempo'].includes(m.m)) { this.juizFim = { v: m.v, m: m.m, p: m.p, t: this.agora() }; this.ouvi = this.agora(); } }
    else if (this.lado === 0 && m.k === 'q') { const t = this.agora(); if (t - this.pediu > 300) { this.pediu = t; this.enviar({ k: 'E', ...this.#inteiro(this.certo) }); } }
    else if (this.lado === 1 && m.k === 'E') this.#adotar(m);
  }
  #canon(l) { return this.lado ? [l[1], l[0]] : l; }
  #em(n) { return n === this.luta.passo ? { r: this.luta.r, proximo: this.luta.proximo, l: this.luta.lutadores, p: this.luta.projeteis, c: this.chao.corpos.map(c => [c.x, c.y, c.z]) } : this.fotos.get(n); }
  #resumo(n) { const f = this.#em(n), a = v => Math.round(v * 1000) / 1000; return { p: n, r: f.r, l: this.#canon(f.l).map(l => [a(l.x), a(l.z), a(l.vida), a(l.vinculo), ESTADOS.indexOf(l.estado), a(l.evo), L.FORMAS.indexOf(l.forma)]) }; }
  /** Compara com o juiz, no mesmo passo. Diferença de verdade: pede o estado inteiro. */
  #conferir() { const j = this.juiz; if (!j || this.certo < j.p || this.errado <= j.p) return; this.juiz = null; if (!this.#em(j.p)) return; const m = this.#resumo(j.p); if (m.r !== j.r || m.l.some((q, i) => q.some((v, k) => k === 4 || k === 6 ? v !== j.l[i][k] : Math.abs(v - j.l[i][k]) > [.05, .05, .5, 1.5, 0, 1.5][k]))) this.#pedir(); }
  #pedir() { const t = this.agora(); if (t - this.pediu < 500) return; this.pediu = t; this.enviar({ k: 'q' }); }
  #chaves() { return Object.keys(this.luta.lutadores[0]).filter(k => !FIXOS.has(k)).sort(); }
  #inteiro(n) { const f = this.#em(n), a = v => typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v ?? null, ks = this.#chaves(); return { p: n, r: f.r, x: f.proximo, l: this.#canon(f.l).map(l => [ks.map(k => a(l[k])), l.recargas.map(a), Object.keys(l.instinto).sort().map(k => a(l.instinto[k]))]), t: f.p.map(q => ({ ...q, de: this.lado ? 1 - q.de : q.de })).slice(0, 12), c: this.#canon(f.c).map(c => c.map(a)) }; }
  /** O juiz mandou a luta inteira: confere campo por campo, troca a daquele passo e refaz o que veio depois. */
  #adotar(m) {
    const u = this.luta, f = inteiro(m.p, 0, 1e6) && this.fotos.get(m.p), ks = this.#chaves(); if (!f && m.p !== u.passo || !inteiro(m.r, -2147483648, 2147483647) || !inteiro(m.x, 1, 1e6) || !Array.isArray(m.l) || m.l.length !== 2 || !Array.isArray(m.c) || m.c.length !== 2 || !Array.isArray(m.t) || m.t.length > 12) return; if (!f) this.#foto(); const alvo = this.fotos.get(m.p);
    const vale = (meu, v, k, liberada) => k === 'golpe' || k === 'ordem' ? v === null || typeof v === 'string' && Object.hasOwn(L.GOLPES, v) : k === 'estado' ? ESTADOS.includes(v) : k === 'forma' ? L.FORMAS.includes(v) && L.FORMAS.indexOf(v) <= L.FORMAS.indexOf(liberada) : k === 'evoFalta' ? inteiro(v, 0, L.FORMAS.length - 1) : k === 'evoT' ? num(v, 0, 9) : typeof meu === 'boolean' ? typeof v === 'boolean' : typeof meu === 'number' ? num(v, -1e7, 1e10) || k === 'r' && inteiro(v, -2147483648, 2147483647) : v === null || typeof v === 'string' && v.length < 24 || num(v, -1e7, 1e7), novos = [];
    for (const [i, q] of this.#canon(m.l).entries()) { const l = copia(alvo.l[i]), ki = Object.keys(l.instinto).sort(); if (!Array.isArray(q) || !Array.isArray(q[0]) || q[0].length !== ks.length || !vale('', q[0][ks.indexOf('forma')], 'forma', l.liberada)) return; L.vestirForma(l, q[0][ks.indexOf('forma')]); if (!Array.isArray(q[1]) || q[1].length > 4 || q[1].length !== l.recargas.length || !q[1].every(v => num(v, 0, 60)) || !Array.isArray(q[2]) || q[2].length !== ki.length) return; if (!ks.every((k, j) => vale(l[k], q[0][j], k, l.liberada)) || !ki.every((k, j) => vale(l.instinto[k], q[2][j], k))) return; ks.forEach((k, j) => { l[k] = q[0][j]; }); l.recargas = [...q[1]]; ki.forEach((k, j) => { l.instinto[k] = q[2][j]; }); l.vida = Math.min(l.vida, l.vidaMax); novos.push(l); }
    if (!m.c.every(c => Array.isArray(c) && c.length === 3 && lugar(c[0], c[2]) && num(c[1], -30, 80)) || !m.t.every(q => objeto(q) && Object.hasOwn(L.GOLPES, q.golpe) && (q.de === 0 || q.de === 1) && ['id', 'golpeN', 'x', 'z', 'dx', 'dz', 'vel', 'raio', 'resta'].every(k => num(q[k], -1e6, 1e6)))) return;
    alvo.l = novos; alvo.r = m.r; alvo.proximo = m.x; alvo.fim = null; alvo.c = this.#canon(m.c).map(c => [...c]); alvo.p = m.t.map(q => { const o = { mandado: !!q.mandado, de: 1 - q.de, golpe: q.golpe }; for (const k of ['id', 'golpeN', 'x', 'z', 'dx', 'dz', 'vel', 'raio', 'resta']) o[k] = q[k]; if (q.rebatido === true && num(q.voo, 0, 99)) { o.rebatido = true; o.voo = q.voo; } if (q.passou === true) o.passou = true; return o; });
    this.consertos = (this.consertos || 0) + 1; if (m.p < u.passo) this.errado = Math.min(this.errado, m.p); else this.#volta(m.p);
  }
}
