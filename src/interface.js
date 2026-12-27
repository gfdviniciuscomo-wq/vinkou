// Tudo que é texto e botão por cima do mundo. Não conhece as regras: só mostra e avisa o que foi escolhido.
import * as THREE from 'three';
import { SENTIMENTOS } from './regras/mundo.js';
import { som } from './som.js';
const $ = s => document.querySelector(s), hex = n => '#' + n.toString(16).padStart(6, '0'), NS = id => SENTIMENTOS.findIndex(s => s.id === id);
const PADRAO = { cor: '#8a7fb8', c2: '#5d5290' }, FUNDO = { alegria: 0xb98a00, paz: 0x4d8fc4, esperanca: 0xd98a1e, liberdade: 0x1c9484, sabedoria: 0x5a6784 };
export const simbolo = id => simb(id);
export const cores = id => { const s = SENTIMENTOS[NS(id)]; return s ? { cor: hex(s.cor), c2: hex(FUNDO[id] ?? s.cor) } : PADRAO; };
const simb = id => `<span class="simb" style="--i:${Math.max(0, NS(id))};--c:${cores(id).c2}${NS(id) < 0 ? ';filter:grayscale(1)' : ''}"></span>`;
const SVG = p => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONE = { projetil: SVG('<circle cx="20" cy="16" r="8" fill="currentColor" stroke="none"/><path d="M3 9h7M2 16h6M3 23h7"/>'), investida: SVG('<path d="M4 16h16"/><path d="M15 6l11 10-11 10z" fill="currentColor"/>'), area: SVG('<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M10 22l-4 4"/>'), protecao: SVG('<path d="M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7z" fill="currentColor" stroke="none"/><path d="M11 16l4 4 7-8" stroke="#fff"/>'), desvia: SVG('<path d="M26 12a11 11 0 1 0 1 8"/><path d="M28 4v9h-9"/>'), rebate: SVG('<circle cx="8" cy="23" r="5" fill="currentColor" stroke="none"/><path d="M13 17L25 6M17 5h9v9"/><path d="M18 25l4-1M16 29l6 0"/>'), trava: SVG('<rect x="7" y="14" width="18" height="14" rx="3" fill="currentColor" stroke="none"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>') };
export const TECLAS = { teclado: { g: ['1', '2', '3', '4'], desvia: 'Espaço', rebate: 'Q', mover: 'W A S D', especial: 'E', acao: 'F', fugir: 'X', ok: 'Enter' }, controle: { g: ['□', '△', 'R1', 'L1'], desvia: '✕', rebate: '○', mover: 'analógico esquerdo', especial: 'R2', acao: '○', fugir: 'Create', ok: '✕' }, toque: { g: ['', '', '', ''], desvia: 'Rolar', rebate: 'Rebater', mover: 'o círculo da esquerda', especial: 'o botão que brilha', acao: 'Toque aqui', fugir: '', ok: '' } };

export class Interface {
  constructor() {
    document.body.insertAdjacentHTML('beforeend', `
<div id="escuro"></div><div id="faixas"></div>
<div id="hud"><div id="alvo"><svg viewBox="-12 -12 24 24"><path d="M0-10L8 8 0 4-8 8z" fill="#ffd257" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><span></span><small></small></div><div id="eu" class="ficha"></div><div id="acao"></div></div>
<div id="luta"><div class="ficha a"></div><div class="ficha b"></div><div id="fugir"></div><div id="ordens"></div></div>
<div id="nomeE"></div><div id="lugar" class="traco"></div><div id="ovo"></div><div id="fala"></div><div id="dica"></div><div id="chama" class="traco"></div><div class="balao"></div>
<div id="res" class="camada"><div class="q"></div></div><div id="preto"></div><div id="pular"></div>`);
    this.focos = null; this.i = 0; this.modo = 'teclado'; this.soltas = []; this.v = new THREE.Vector3(); this.balaoT = 0;
  }
  get ocupada() { return !!this.focos; }
  get T() { return TECLAS[this.modo]; }
  // ---------- foco: teclado, mouse e controle no mesmo lugar ----------
  focar(lista, i = 0, voltar) { this.pilha ??= []; const f = this.focos = { l: [...lista], i, voltar }; f.l.forEach((b, k) => { b.tabIndex = -1; b.onmouseenter = () => this.#ir(k, false); }); this.#ir(i, false); return f; }
  #ir(i, toca = true) { const f = this.focos; if (!f?.l.length) return; f.i = (i + f.l.length) % f.l.length; f.l.forEach((b, k) => b.classList.toggle('foco', k === f.i)); if (toca) som('foco'); }
  soltar() { this.focos?.l.forEach(b => b.classList.remove('foco')); this.focos = null; }
  /** Uma vez por quadro. Devolve true se a tela usou a tecla. */
  entrada(u) {
    const f = this.focos; if (!f) return false; if (u.cima || u.esquerda) this.#ir(f.i - 1); else if (u.baixo || u.direita) this.#ir(f.i + 1); else if (u.ok) f.l[f.i]?.click(); else if (u.voltar && f.voltar !== undefined) f.l[f.voltar]?.click(); return true;
  }
  camada(sel, v) { $(sel).classList.toggle('on', v); }
  // ---------- mundo ----------
  hud(v) { this.camada('#hud', v); }
  objetivo(t, seta, metros) { const a = $('#alvo'); if (this.obj !== t) { a.querySelector('span').textContent = this.obj = t; } const s = a.querySelector('svg'), m = a.querySelector('small'); s.style.display = seta === null ? 'none' : ''; if (seta !== null) s.style.transform = `rotate(${seta}rad)`; const q = metros == null ? '' : metros < 6 ? 'aqui!' : Math.round(metros) + ' m'; if (m.textContent !== q) m.textContent = q; m.style.display = q ? '' : 'none'; }
  eu(d) { const e = $('#eu'); e.classList.toggle('fora', !d); if (!d) return; const k = JSON.stringify(d); if (this.kEu === k) return; this.kEu = k; const c = cores(d.especie); e.style.setProperty('--c', c.cor); e.innerHTML = `<div class="l">${simb(d.especie)}<span class="n"></span><span class="nv">Nível ${d.nivel}</span></div><div class="xp"><i style="transform:scaleX(${d.xp})"></i></div>`; e.querySelector('.n').textContent = d.nome; }
  acao(t) { const e = $('#acao'); if (t) { const h = this.T.acao + '|' + t; if (this.ha !== h) { this.ha = h; e.innerHTML = `<kbd>${this.T.acao}</kbd>`; e.append(t); /* texto puro: pode ter nome de outra pessoa */ } } e.classList.toggle('on', !!t); }
  lugar(t, cor) { const e = $('#lugar'); e.textContent = t; e.style.color = cor || '#fff'; e.classList.add('vem'); clearTimeout(this.tl); this.tl = setTimeout(() => e.classList.remove('vem'), 2300); }
  dica(h, seg = 7, onde = '') { const e = $('#dica'); clearTimeout(this.td); if (!h) { e.classList.remove('on'); return; } e.innerHTML = h; e.className = 'on ' + onde; this.td = setTimeout(() => e.classList.remove('on'), seg * 1000); }
  ovo(id, dados) { const e = $('#ovo'); if (!id) { e.classList.remove('on'); this.ovoAt = null; return; } if (this.ovoAt !== id) { this.ovoAt = id; const c = cores(id); e.style.setProperty('--c', c.cor); e.style.setProperty('--c2', c.c2); e.innerHTML = `${simb(id)}<h3>${SENTIMENTOS[NS(id)].nome}</h3><em>${dados.nome}, ${dados.tipo.toLowerCase()}</em><p>${dados.frase}</p><div class="pede"><kbd>${this.T.acao}</kbd>Escolher este ovo</div>`; } e.classList.add('on'); }
  /** Pergunta ou fala com botões. Devolve o número do botão (e o texto digitado em .texto). */
  perguntar({ nome, titulo, texto, botoes = ['Continuar'], voltar, especie, campo, valor = '', max = 12 }) {
    return new Promise(ok => {
      const e = $('#fala'), c = especie ? cores(especie) : { cor: '#24386a', c2: '#24386a' }; e.style.setProperty('--c', c.cor); e.style.setProperty('--c2', c.c2);
      e.innerHTML = `${nome ? `<h3><span></span>${titulo ? '<small></small>' : ''}</h3>` : ''}<p></p>${campo ? `<input maxlength="${max}" placeholder="${campo}" spellcheck="false" autocomplete="off">` : ''}<div class="bts">${botoes.map((b, i) => `<button class="${i ? 'leve' : ''}">${b}</button>`).join('')}</div>`;
      if (nome) e.querySelector('h3 span').textContent = nome; if (titulo) e.querySelector('h3 small').textContent = titulo; e.querySelector('p').textContent = texto; const inp = e.querySelector('input'); if (inp) { inp.value = valor; if (this.modo !== 'toque') setTimeout(() => inp.focus(), 60); /* no celular o teclado só abre se a pessoa tocar no campo */ }
      const l = [...e.querySelectorAll('button')], fim = i => { this.soltar(); inp?.blur(); this.texto = inp?.value.trim().replace(/[<>&]/g, '') || ''; e.classList.remove('on'); som(i === voltar ? 'volta' : 'confirma'); ok(i); }; l.forEach((b, i) => { b.onclick = () => fim(i); }); e.classList.add('on'); this.focar(l, 0, voltar);
    });
  }
  chama(h) { const e = $('#chama'); if (h) e.innerHTML = h; e.classList.toggle('on', !!h); }
  preto(v, branco = false) { const e = $('#preto'); e.classList.toggle('branco', branco); e.classList.toggle('on', v); return new Promise(r => setTimeout(r, 540)); }
  /** Botão de pular a evolução, com a tecla ou o botão de quem está jogando. */
  pular() { const h = `<kbd>${this.T.ok}</kbd>Pular`; if (this.hp !== h) $('#pular').innerHTML = this.hp = h; }
  faixas(v) { this.camada('#faixas', v); }
  escuro(v) { this.camada('#escuro', v); }
  nomeGrande(t, sub, cor, seg = 1.3, alto = false) { const e = $('#nomeE'); e.classList.toggle('alto', alto); e.innerHTML = ''; e.append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.style.setProperty('--c', cor || '#24386a'); e.classList.add('on'); clearTimeout(this.tn); this.tn = setTimeout(() => e.classList.remove('on'), seg * 1000); }
  /** Pinta uma vez, por baixo da tela de carregar, os botões e letreiros da luta: a primeira pintura é a que engasga. */
  async aquecer(p, cam) {
    this.abrirLuta({ ...p, especie: 'coragem', xp: .5 }, { ...p, especie: 'paz' }, { fugir: true, ordem() {} }); this.vb.classList.add('cheio'); this.escuro(true); this.nomeGrande('Lutar!', 'Golpe do Vínculo', '#c33', .6); this.dica('Rolar e <b>rebater</b>', .6, 'lado'); this.balao('Oi!', 0, 4, 0, .5);
    ['alerta', 'alerta area', 'boa rebateu', 'boa', 'dano forte', 'dano', 'dano meu', 'txt', 'cura'].forEach((c, i) => this.solta('!Rebateu! -0123456789 Escapou', c, (i % 3 - 1) * 2, 3 + (i / 3 | 0), 0, .7));
    for (let i = 0; i < 30; i++) { await new Promise(requestAnimationFrame); this.atualizarLuta({ ...p, vida: p.vida * (1 - i / 32), vinculo: 1 }, p, .016, { perigo: i > 5, agora: i > 5, brilha: 1 }); if (i === 9) { this.apertou(1); this.apertou('d', false); this.tremer(0); } this.quadro(.025, cam); }
    this.fecharLuta(); this.escuro(false); this.dica(null); this.vb.classList.remove('cheio'); this.cheio = undefined;
  }
  // ---------- luta ----------
  abrirLuta(a, b, pode) {
    const f = (d, meu) => `<div class="l">${simb(d.especie)}<span class="n"></span><span class="nv">Nível ${d.nivel}</span></div><div class="barra"><u></u><i></i></div>${meu ? `<div class="xp"><i style="transform:scaleX(${d.xp})"></i></div><div class="num"><span>Experiência</span><span class="q"></span></div>` : ''}`;
    for (const [s, d, m] of [['.a', a, 1], ['.b', b, 0]]) { const e = $('#luta ' + s); e.className = 'ficha ' + s.slice(1) + (d.chefe ? ' chefe' : ''); e.innerHTML = f(d, m); e.querySelector('.n').textContent = d.nome; }
    const c = cores(a.especie); $('#fugir').style.display = pode.fugir ? '' : 'none'; this.sair = pode.sair || 'Fugir'; $('#fugir').onclick = () => pode.ordem({ fugir: true });
    const o = $('#ordens'); o.style.setProperty('--c', c.c2); o.innerHTML = [0, 1, 2, 3].map(i => { const g = a.golpes[i]; return g ? `<div class="ordem" data-g="${i + 1}"><kbd></kbd>${ICONE[g.visual]}<span>${g.nome}</span><div class="cd"></div></div>` : `<div class="ordem vazia">${ICONE.trava}<span>${i === 2 ? 'Nível 5' : 'Ao evoluir'}</span></div>`; }).join('') + `<div class="ordem desvia" data-g="d"><kbd></kbd>${ICONE.desvia}<span>Rolar</span></div><div class="ordem desvia rebate" data-g="r"><kbd></kbd>${ICONE.rebate}<span>Rebater</span></div><div id="vinc" style="--c:${c.cor}"><div><kbd></kbd><span class="t">Vínculo</span></div><div class="v"><i></i></div></div>`;
    this.bt = [...o.querySelectorAll('.ordem')]; this.bt.forEach(b => { b.onpointerdown = () => { const g = b.dataset.g; if (g) pode.ordem(g === 'd' ? { desviar: true } : g === 'r' ? { defender: true } : { golpe: +g }); }; }); this.vb = $('#vinc'); this.vb.onpointerdown = () => pode.ordem({ especial: true }); this.vidas = [1, 1]; this.esp = a.especial; this.modoB = null; this.camada('#luta', true);
  }
  fecharLuta() { this.camada('#luta', false); }
  atualizarLuta(pa, pb, dt, { perigo, agora, brilha }) {
    if (this.modoB !== this.modo) { this.modoB = this.modo; const T = this.T; this.bt.forEach((b, i) => { const k = b.querySelector('kbd'); if (k) k.textContent = b.dataset.g === 'd' ? T.desvia : b.dataset.g === 'r' ? T.rebate : T.g[i]; }); this.vb.querySelector('kbd').textContent = T.especial; $('#fugir').innerHTML = `<kbd>${T.fugir}</kbd>${this.sair}`; }
    [pa, pb].forEach((p, i) => { const e = $(i ? '#luta .b' : '#luta .a'), q = Math.max(0, p.vida / p.vidaMax), b = e.querySelector('.barra'); this.vidas[i] += (q - this.vidas[i]) * (1 - Math.exp(-(this.vidas[i] > q ? 2.6 : 12) * dt)); b.children[1].style.transform = `scaleX(${q})`; b.children[0].style.transform = `scaleX(${Math.max(q, this.vidas[i])})`; b.className = 'barra' + (q < .25 ? ' pouca' : q < .5 ? ' meia' : ''); const n = e.querySelector('.q'); if (n) { const t = `Vida ${p.vida} / ${p.vidaMax}`; if (n.textContent !== t) n.textContent = t; } });
    pa.golpes.forEach((g, i) => { const b = this.bt[i], ok = g.pronto >= 1; b.children[3].style.transform = `scaleY(${1 - g.pronto})`; if (ok && b.dataset.p === '0') som('pronto'); b.dataset.p = ok ? 1 : 0; b.classList.toggle('pronto', ok); b.classList.toggle('brilha', ok && brilha === i + 1); });
    this.bt[4].classList.add('pronto'); this.bt[5].classList.add('pronto'); this.bt[4].classList.toggle('perigo', !!perigo); this.bt[5].classList.toggle('perigo', !!agora);
    const c = pa.vinculo >= 1; this.vb.querySelector('.v i').style.transform = `scaleX(${pa.vinculo})`; if (c !== this.cheio) { this.cheio = c; this.vb.classList.toggle('cheio', c); this.vb.querySelector('.t').textContent = c ? this.esp : 'Vínculo'; }
  }
  apertou(qual, ok = true) { const b = qual === 'd' ? this.bt?.[4] : qual === 'r' ? this.bt?.[5] : qual === 'e' ? this.vb : this.bt?.[qual - 1]; if (!b) return; const c = ok ? 'foi' : 'nao'; b.classList.remove('foi', 'nao'); void b.offsetWidth; b.classList.add(c); setTimeout(() => b.classList.remove(c), 320); }
  tremer(i) { const e = $(i ? '#luta .b' : '#luta .a'); e.classList.remove('treme'); void e.offsetWidth; e.classList.add('treme'); }
  // ---------- textos soltos no mundo ----------
  solta(t, classe, x, y, z, dur = .9) { let e = this.soltas.find(s => !s.v); if (!e) { e = { el: document.body.appendChild(document.createElement('div')) }; this.soltas.push(e); } e.el.className = 'solta traco ' + classe; e.el.textContent = t; const n = classe.startsWith('alerta') ? 0 : this.soltas.filter(q => q.v && q !== e && !q.alerta && q.t < .7 && Math.hypot(q.x - x, q.z - z) < 1.2).length; y += Math.min(3, n) * .2; Object.assign(e, { v: true, t: 0, dur, x, y, z, dx: (Math.random() - .5) * 46, alerta: classe.startsWith('alerta') }); }
  balao(t, x, y, z, dur = 1.3) { this.bal = { t, x, y, z }; const e = $('.balao'); e.textContent = t; e.classList.add('on'); this.balaoT = dur; }
  quadro(dt, cam) {
    const W = innerWidth, H = innerHeight, P = (x, y, z) => { const v = this.v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; };
    for (const s of this.soltas) { if (!s.v) continue; s.t += dt; const q = s.t / s.dur; if (q >= 1) { s.v = false; s.el.style.opacity = 0; continue; } const [x, y, f] = P(s.x, s.y, s.z), e = s.alerta ? 1 + .25 * Math.sin(s.t * 26) : q < .18 ? .5 + q / .18 * .75 : Math.max(1, 1.25 - (q - .18) * 1.6); s.el.style.opacity = f ? q > .65 ? (1 - q) / .35 : 1 : 0; s.el.style.transform = `translate(${x + (s.alerta ? 0 : s.dx * q)}px,${y - (s.alerta ? 0 : q * H * .05)}px) translate(-50%,-50%) scale(${e})`; }
    if (this.balaoT > 0) { this.balaoT -= dt; const e = $('.balao'), [x, y] = P(this.bal.x, this.bal.y, this.bal.z), w = e.offsetWidth; e.style.transform = `translate(${Math.max(16, Math.min(W - w - 16, y - 66 < H * .19 ? x + H * .035 : x - 30))}px,${Math.max(H * .19, Math.min(H * .7, y - 66))}px)`; if (this.balaoT <= 0) e.classList.remove('on'); }
  }
  // ---------- resultado ----------
  /** avisos: lista de aplicarResultado. antes: {nivel, parte}. Enche a barra nível por nível. */
  async resultado({ titulo, texto, especie, antes, avisos, subiu, depois, botao = 'Continuar', acelera }) {
    const c = cores(especie), r = $('#res'), q = r.querySelector('.q'), xp = avisos.find(a => a.tipo === 'xp')?.xp || 0, esp = ms => new Promise(k => setTimeout(k, ms)); r.style.setProperty('--c', c.cor); r.style.setProperty('--c2', c.c2);
    q.innerHTML = `<h2></h2><div class="tx"></div><div class="nv">Nível <span>${antes.nivel}</span></div><div class="xp"><i style="transform:scaleX(${antes.parte})"></i></div><div class="ganho">+${xp} de experiência</div><div class="novos"></div><button>${botao}</button>`; q.querySelector('h2').textContent = titulo; q.querySelector('.tx').textContent = texto; const b = q.querySelector('button'), barra = q.querySelector('.xp i'), nv = q.querySelector('.nv span'); b.style.visibility = 'hidden'; this.camada('#res', true); this.soltar(); await esp(450);
    let parte = antes.parte, nivel = antes.nivel; const ate = async alvo => { const t0 = performance.now(), de = parte, d = Math.max(260, (alvo - de) * 950); for (;;) { const k = Math.min(1, (performance.now() - t0) / d); parte = de + (alvo - de) * k; barra.style.transform = `scaleX(${parte})`; som('xp', parte); if (k >= 1) break; await new Promise(requestAnimationFrame); } };
    for (const a of avisos) {
      if (a.tipo === 'nivel') { await ate(1); parte = 0; nivel = a.nivel; nv.textContent = nivel; const e = q.querySelector('.nv'); e.classList.remove('sobe'); void e.offsetWidth; e.classList.add('sobe'); som('nivel'); subiu?.(nivel); await esp(520); barra.style.transform = 'scaleX(0)'; }
      if (a.tipo === 'golpeNovo') { q.querySelector('.novos').insertAdjacentHTML('beforeend', `<div class="novo">Ataque novo: ${a.nome}!</div>`); som('golpeNovo'); await esp(600); }
    }
    if (depois.parte > parte + .002) await ate(depois.parte); await esp(120); b.style.visibility = ''; await new Promise(ok => { b.onclick = () => { this.soltar(); som('confirma'); ok(); }; this.focar([b]); }); this.camada('#res', false);
  }
}
