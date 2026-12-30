// Tudo que é texto e botão por cima do mundo. Não conhece as regras: só mostra e avisa o que foi escolhido.
import { painelRivais } from './visual/painel-rivais.js';
import * as THREE from 'three';
import { CHEFES } from './luta/chefes.js';
import { imagemDoSimbolo } from './visual/simbolos.js';
import { SENTIMENTOS } from './regras/mundo.js';
import { milhar } from './regras/missoes.js';
import { medalha } from './visual/selos.js';
import { som } from './som.js';
const $ = s => document.querySelector(s), hex = n => '#' + n.toString(16).padStart(6, '0'), NS = id => SENTIMENTOS.findIndex(s => s.id === id);
const PADRAO = { cor: '#8a7fb8', c2: '#5d5290' }, FUNDO = { alegria: 0xb98a00, paz: 0x4d8fc4, esperanca: 0xd98a1e, liberdade: 0x1c9484, sabedoria: 0x5a6784 };
const seloDe = id => CHEFES[id] ? imagemDoSimbolo(id) : null;
export const simbolo = id => simb(id);
export const cores = id => { if (CHEFES[id]) return { cor: CHEFES[id].ui[0], c2: CHEFES[id].ui[0] }; const s = SENTIMENTOS[NS(id)]; return s ? { cor: hex(s.cor), c2: hex(FUNDO[id] ?? s.cor) } : PADRAO; };
const simb = id => seloDe(id) ? `<span class="simb mal" style="--c:${cores(id).c2};--m:url(${seloDe(id)})"></span>` : `<span class="simb" style="--i:${Math.max(0, NS(id))};--c:${cores(id).c2}${NS(id) < 0 ? ';filter:grayscale(1)' : ''}"></span>`;
const SVG = p => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONE = { get salto() { return this.investida; }, projetil: SVG('<circle cx="20" cy="16" r="8" fill="currentColor" stroke="none"/><path d="M3 9h7M2 16h6M3 23h7"/>'), investida: SVG('<path d="M4 16h16"/><path d="M15 6l11 10-11 10z" fill="currentColor"/>'), area: SVG('<circle cx="16" cy="16" r="5" fill="currentColor"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M10 22l-4 4"/>'), protecao: SVG('<path d="M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7z" fill="currentColor" stroke="none"/><path d="M11 16l4 4 7-8" stroke="#fff"/>'), desvia: SVG('<path d="M26 12a11 11 0 1 0 1 8"/><path d="M28 4v9h-9"/>'), rebate: SVG('<circle cx="8" cy="23" r="5" fill="currentColor" stroke="none"/><path d="M13 17L25 6M17 5h9v9"/><path d="M18 25l4-1M16 29l6 0"/>'), evolui: SVG('<path d="M6 17L16 7l10 10M6 27l10-10 10 10"/>'), trava: SVG('<rect x="7" y="14" width="18" height="14" rx="3" fill="currentColor" stroke="none"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>') };
export const TECLAS = { teclado: { g: ['1', '2', '3', '4'], desvia: 'Espaço', rebate: 'Q', mover: 'W A S D', especial: 'E', evoluir: 'R', acao: 'F', fugir: 'X', ok: 'Enter' }, controle: { g: ['□', '△', 'R1', 'L1'], desvia: '✕', rebate: '○', mover: 'analógico esquerdo', especial: 'R2', evoluir: 'L2', acao: '○', fugir: 'Create', ok: '✕' }, xbox: { g: ['X', 'Y', 'RB', 'LB'], desvia: 'A', rebate: 'B', mover: 'analógico esquerdo', especial: 'RT', evoluir: 'LT', acao: 'B', fugir: 'Exibir', ok: 'A' }, toque: { g: ['', '', '', ''], desvia: 'Rolar', rebate: 'Rebater', mover: 'o círculo da esquerda', especial: 'o botão que brilha', evoluir: 'Evoluir', acao: 'Toque aqui', fugir: '', ok: '' } };

export class Interface {
  constructor() {
    document.body.insertAdjacentHTML('beforeend', `
<div id="escuro"></div><div id="faixas"></div>
<div id="hud"><div id="alvo"><svg viewBox="-15 -15 30 30"><circle r="13.6" fill="#13224a" stroke="#ffe9b0" stroke-width="1.7"/><g class="norte"><path d="M0-12.6v3M0 12.6v-3M12.6 0h-3M-12.6 0h3" stroke="#9fb6e8" stroke-width="1.3"/><circle cy="-11.2" r="1.9" fill="#ff6a5a"/></g><path class="agulha" d="M0-9.6L6.2 7.4 0 3.8-6.2 7.4z" fill="#ffd257" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg><span></span><b></b><small></small></div><div id="moedas"></div><div id="eu" class="ficha"></div><div id="acao"></div></div>
<div id="luta"><div class="ficha a"></div><div class="ficha b"></div><div id="fugir"></div><div id="ordens"></div></div>
<div id="nomeE"></div><div id="lugar" class="traco"></div><div id="ovo"></div><div id="fala"></div><div id="dica"></div><div id="chama" class="traco"></div><div class="balao"></div>
<div id="selos" class="camada"></div><div id="res" class="camada"><div class="q"></div></div><div id="preto"></div><div id="pular"></div>`);
    this.focos = null; this.i = 0; this.modo = 'teclado'; this.soltas = []; this.v = new THREE.Vector3(); this.balaoT = 0;
  }
  get ocupada() { return !!this.focos; }
  get T() { return TECLAS[this.modo === 'controle' && this.xbox ? 'xbox' : this.modo]; }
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
  /** A faixa do alto, com a bússola: a agulha dourada aponta para a missão e o ponto vermelho é o norte. conta: "2 de 5", num lugar só dela, para nunca ser cortada em tela pequena. */
  /** Brilho curto na faixa do alto. */
  brilhar() { const a = $('#alvo'); a.classList.remove('brilha'); void a.offsetWidth; a.classList.add('brilha'); }
  objetivo(t, seta, metros, conta = '', giro = 0) { const a = $('#alvo'), n = a.querySelector('b'); if (n.textContent !== conta) { n.textContent = conta; n.style.display = conta ? '' : 'none'; } if (this.obj !== t) { a.querySelector('span').textContent = this.obj = t; a.classList.toggle('longo', t.length > 32); } const s = a.querySelector('.agulha'), m = a.querySelector('small'); a.querySelector('.norte').style.transform = `rotate(${giro.toFixed(3)}rad)`; s.style.display = seta === null ? 'none' : ''; if (seta !== null) s.style.transform = `rotate(${seta.toFixed(3)}rad)`; const q = metros == null ? '' : metros < 6 ? 'aqui!' : Math.round(metros) + ' m'; if (m.textContent !== q) m.textContent = q; m.style.display = q ? '' : 'none'; }
  eu(d) { const e = $('#eu'); e.classList.toggle('fora', !d); if (!d) return; const k = JSON.stringify(d); if (this.kEu === k) return; this.kEu = k; const c = cores(d.especie); e.style.setProperty('--c', c.cor); e.innerHTML = `${d.campeao ? '<div class="camp"><b></b> Campeão</div>' : ''}<div class="l">${simb(d.especie)}<span class="n"></span><span class="nv">Nível ${d.nivel}</span></div><div class="xp"><i style="transform:scaleX(${d.xp})"></i></div>`; e.querySelector('.n').textContent = d.nome; if (d.campeao) e.querySelector('.camp b').textContent = d.campeao; }
  acao(t) { const e = $('#acao'); if (t) { const h = this.T.acao + '|' + t; if (this.ha !== h) { this.ha = h; e.innerHTML = `<kbd>${this.T.acao}</kbd>`; e.append(t); /* texto puro: pode ter nome de outra pessoa */ } } e.classList.toggle('on', !!t); }
  /** Moedas e o selo da fase, pequenos, no canto de cima. */
  moedas(n, chefe, tem) { const k = n + '|' + !!chefe + tem; if (this.kMoedas === k) return; this.kMoedas = k; $('#moedas').innerHTML = `<span class="ms">${chefe ? medalha(chefe, tem) : ''}</span><i class="moeda"></i><b>${milhar(n)}</b>`; }
  /** Painel das missões, do bônus e do portão. Fecha com o botão. */
  painelSelos({ fase: f, areas, nivel, selo, passe, chefe, porMissoes, completas, moedas, atual, proxima, rivais, campeao }, fechar) {
    const T = { vencer: s => `Vença ${s.de} selvagens`, seguidas: s => `Vença ${s.de} seguidas`, tipos: s => `Vença ${s.de} tipos diferentes`, chefe: () => f.vence || 'Vença o guardião' }, c = f.chefe, q = atual?.area || proxima, feito = (v, t) => `<div class="m${v ? ' ok' : ''}">${t}</div>`;
    const e = $('#selos'); e.innerHTML = `<h2>Missões: ${f.nome}</h2><p><i class="moeda"></i> ${milhar(moedas)} moedas</p><div class="qs">
<div class="q${atual ? ' certa' : ''}">${medalha(q)}<h3>Missão atual</h3>${atual ? `<em class="lu">${q.pessoa.nome}, ${q.pessoa.lugar}</em><div class="m">${T[atual.tipo](atual)} <b>${atual.v} de ${atual.de}</b></div>` : `<em class="lu">Nenhuma. Fale com ${q.pessoa.nome}.</em><div class="m">${q.pessoa.lugar} <b>nível ${q.aPartir}</b></div>`}<div class="pr">Nível ${q.aPartir} &nbsp;<i class="moeda"></i> ${milhar(q.moedas)}</div></div>
<div class="q">${medalha(areas[1].area)}<h3>Bônus</h3><em class="lu">Um de cada tipo, em cada lugar</em>${areas.map(s => `<div class="m${s.bonus ? ' ok' : ''}">${s.area.pessoa.nome} <b>${s.bonus ? 'Ganho!' : `${s.album.length} de ${s.total}`}</b></div>`).join('')}<div class="pr"><i class="moeda"></i>${areas.map(s => milhar(s.area.bonus)).join(', ')}</div></div>
<div class="q${passe ? ' tem' : ''}">${medalha(c, selo)}<h3>${passe ? 'Portão aberto' : c.selo}</h3><em class="lu">Abre o caminho da ${f.libera}</em>${feito(nivel >= f.nivel || passe, `Chegue ao nível ${f.nivel}`)}${feito(chefe, f.vence || 'Vença o guardião')}${porMissoes ? `<div class="m${completas.length === areas.length ? ' ok' : ''}">Complete as áreas <b>${completas.length} de ${areas.length}</b></div>` : ''}${f.vence ? feito(false, 'Em breve!') : feito(passe, 'Entregue o selo')}</div></div><button>Voltar</button>`;
    const b = e.querySelector('button'); b.onclick = () => { this.camada('#selos', false); som('volta'); fechar(); }; this.camada('#selos', true); this.focar([b], 0, 0); som('abre'); if (rivais) painelRivais(this, { rivais, campeao }, fechar);
  }
  /** A festa do selo ou do bônus de uma área. */
  async festa({ medalha: p, titulo, texto, moedas }) {
    const r = $('#res'), q = r.querySelector('.q'), c = '#' + p.cor.toString(16).padStart(6, '0'); r.style.setProperty('--c', c); r.style.setProperty('--c2', p.letra || c); q.innerHTML = `<div class="ganhou">${medalha(p)}</div><h2>${titulo}</h2><div class="tx">${texto}</div>${moedas ? `<div class="premio"><span><i class="moeda"></i>+${milhar(moedas)} moedas</span></div>` : ''}<button>Continuar</button>`;
    const b = q.querySelector('button'); b.style.visibility = 'hidden'; this.soltar(); this.camada('#res', true); await new Promise(k => setTimeout(k, 900)); b.style.visibility = ''; await new Promise(ok => { b.onclick = () => { this.soltar(); som('confirma'); ok(); }; this.focar([b]); }); this.camada('#res', false);
  }
  /** No celular a dica fica no alto: o nome do lugar vai logo embaixo dela, sem descer até os níveis dos selvagens. */
  embaixoDaDica() { const d = $('#dica'); $('#lugar').style.top = document.body.classList.contains('toque') && d.classList.contains('on') ? `${d.offsetTop + d.offsetHeight + 4}px` : ''; }
  lugar(t, cor) { const e = $('#lugar'); this.embaixoDaDica(); e.textContent = t; e.style.color = cor || '#fff'; e.classList.add('vem'); clearTimeout(this.tl); this.tl = setTimeout(() => e.classList.remove('vem'), 2300); }
  dica(h, seg = 7, onde = '') { const e = $('#dica'); clearTimeout(this.td); if (!h) { e.classList.remove('on'); return; } e.innerHTML = h; e.className = 'on ' + onde; this.embaixoDaDica(); this.td = setTimeout(() => e.classList.remove('on'), seg * 1000); }
  ovo(id, dados) { const e = $('#ovo'); if (!id) { e.classList.remove('on'); this.ovoAt = null; return; } if (this.ovoAt !== id) { this.ovoAt = id; const c = cores(id); e.style.setProperty('--c', c.cor); e.style.setProperty('--c2', c.c2); e.innerHTML = `${simb(id)}<h3>${SENTIMENTOS[NS(id)].nome}</h3><em>${dados.nome}, ${dados.tipo.toLowerCase()}</em><p>${dados.frase}</p><div class="pede"><kbd>${this.T.acao}</kbd>Escolher este ovo</div>`; } e.classList.add('on'); }
  /** Pergunta ou fala com botões. Devolve o número do botão (e o texto digitado em .texto). */
  perguntar({ nome, titulo, texto, premio, botoes = ['Continuar'], voltar, especie, campo, valor = '', max = 12, senha }) { // senha: um segundo campo, com o texto escondido; o que foi escrito fica em .senha, sem mexer em nada
    return new Promise(ok => {
      const e = $('#fala'), c = especie ? cores(especie) : { cor: '#24386a', c2: '#24386a' }; e.style.setProperty('--c', c.cor); e.style.setProperty('--c2', c.c2);
      e.innerHTML = `${nome ? `<h3><span></span>${titulo ? '<small></small>' : ''}</h3>` : ''}<p></p>${premio ? `<div class="premio">${premio}</div>` : ''}${campo ? `<input maxlength="${max}" placeholder="${campo}" spellcheck="false" autocomplete="${senha ? 'username' : 'off'}"${senha ? ' autocapitalize="none"' : ''}>` : ''}${senha ? `<div class="sen"><input type="password" maxlength="60" placeholder="${senha}" spellcheck="false" autocapitalize="none" autocomplete="current-password"><button type="button" class="leve ver">Mostrar</button></div>` : ''}<div class="bts">${botoes.map((b, i) => `<button class="${i ? 'leve' : ''}">${b}</button>`).join('')}</div>`;
      if (nome) e.querySelector('h3 span').textContent = nome; if (titulo) e.querySelector('h3 small').textContent = titulo; e.querySelector('p').textContent = texto; const inp = e.querySelector('input'); if (inp) { inp.value = valor; if (this.modo !== 'toque') setTimeout(() => inp.focus(), 60); /* no celular o teclado só abre se a pessoa tocar no campo */ }
      const cs = e.querySelector('.sen input'), ver = e.querySelector('.ver'); if (ver) ver.onclick = () => { const v = cs.type === 'password'; cs.type = v ? 'text' : 'password'; ver.textContent = v ? 'Esconder' : 'Mostrar'; };
      const l = [...e.querySelectorAll('.bts button')], fim = i => { if (cs && i !== voltar && document.activeElement === inp && !cs.value) { cs.focus(); return; } /* Enter no nome: vai para a senha */ this.soltar(); inp?.blur(); cs?.blur(); this.senha = cs?.value || ''; if (cs) cs.value = ''; this.texto = inp?.value.trim().replace(/[<>&]/g, '') || ''; e.classList.remove('on'); som(i === voltar ? 'volta' : 'confirma'); ok(i); }; l.forEach((b, i) => { b.onclick = () => fim(i); }); e.classList.add('on'); this.focar(l, 0, voltar);
    });
  }
  chama(h) { const e = $('#chama'); if (h) e.innerHTML = h; e.classList.toggle('on', !!h); }
  preto(v, branco = false) { const e = $('#preto'); e.classList.toggle('branco', branco); e.classList.toggle('on', v); return new Promise(r => setTimeout(r, 540)); }
  /** Botão de pular a evolução, com a tecla ou o botão de quem está jogando. */
  pular() { const h = `<kbd>${this.T.ok}</kbd>Pular`; if (this.hp !== h) $('#pular').innerHTML = this.hp = h; }
  faixas(v) { this.camada('#faixas', v); }
  escuro(v) { this.camada('#escuro', v); }
  /** Título grande. Na luta ele fica entre os dois quadros de nome e vida, se couber, ou logo abaixo deles; se já houver outro na tela, o novo entra embaixo. */
  nomeGrande(t, sub, cor, seg = 1.3, alto = false) { let e = $('#nomeE'); if (alto && this.balaoT > 0) { this.balaoT = 0; $('.balao').classList.remove('on'); } const luta = alto && $('#luta').classList.contains('on'); if (luta && !$('#nomeF')) { const f = e.cloneNode(false); f.id = 'nomeF'; e.after(f); } if (luta && e.classList.contains('on') && e.classList.contains('alto') && performance.now() < (this.te || 0) - 700) e = $('#nomeF'); const um = e.id === 'nomeE'; if (um) this.te = performance.now() + seg * 1000; e.classList.toggle('alto', alto); e.style.top = e.style.left = e.style.right = ''; e.innerHTML = ''; const b = document.createElement('span'); b.append(t); e.append(b); if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.style.setProperty('--c', cor || '#24386a');
    if (luta) { const A = $('#luta .a').getBoundingClientRect(), B = $('#luta .b').getBoundingClientRect(), w = Math.max(...[...e.children].map(q => q.offsetWidth)) + 26, cabe = this.modo !== 'toque' && w < B.left - A.right, y = cabe ? innerHeight * .018 : Math.max(A.bottom, B.bottom) + 6; if (cabe) { e.style.left = A.right + 'px'; e.style.right = innerWidth - B.left + 'px'; } e.style.top = (um ? y : Math.max(y, $('#nomeE').offsetTop + $('#nomeE').offsetHeight)) + 'px'; }
    e.classList.add('on'); const k = um ? 'tn' : 'tn2'; clearTimeout(this[k]); this[k] = setTimeout(() => e.classList.remove('on'), seg * 1000); }
  /** Pinta uma vez, por baixo da tela de carregar, os botões e letreiros da luta: a primeira pintura é a que engasga. */
  async aquecer(p, cam) {
    this.abrirLuta({ ...p, especie: 'coragem', xp: .5 }, { ...p, especie: 'paz' }, { fugir: true, ordem() {} }); this.vb.classList.add('cheio'); this.escuro(true); this.nomeGrande('Lutar!', 'Golpe do Vínculo', '#c33', .6); this.dica('Rolar e <b>rebater</b>', .6, 'lado'); this.balao('Oi!', 0, 4, 0, .5);
    ['alerta', 'alerta area', 'boa rebateu', 'boa', 'dano forte', 'dano', 'dano meu', 'txt', 'cura'].forEach((c, i) => this.solta('!Rebateu! -0123456789 Escapou', c, (i % 3 - 1) * 2, 3 + (i / 3 | 0), 0, .7));
    for (let i = 0; i < 30; i++) { await new Promise(requestAnimationFrame); this.atualizarLuta({ ...p, vida: p.vida * (1 - i / 32), vinculo: 1, evo: i > 15 ? 1 : i / 15 }, p, .016, { perigo: i > 5, agora: i > 5, brilha: 1 }); if (i === 9) { this.apertou(1); this.apertou('d', false); this.tremer(0); } this.quadro(.025, cam); }
    this.fecharLuta(); this.escuro(false); this.dica(null); this.vb.classList.remove('cheio'); this.cheio = undefined;
  }
  // ---------- luta ----------
  abrirLuta(a, b, pode) {
    const f = (d, meu) => `<div class="l">${simb(d.especie)}<span class="n"></span><span class="nv">Nível ${d.nivel}</span></div><div class="barra"><u></u><i></i></div>${meu ? `<div class="xp"><i style="transform:scaleX(${d.xp})"></i></div><div class="num"><span>Experiência</span><span class="q"></span></div>` : ''}`;
    for (const [s, d, m] of [['.a', a, 1], ['.b', b, 0]]) { const e = $('#luta ' + s); e.className = 'ficha ' + s.slice(1) + (d.chefe ? ' chefe' : ''); e.innerHTML = f(d, m); e.querySelector('.n').textContent = d.nome; }
    const c = cores(a.especie); $('#fugir').style.display = pode.fugir ? '' : 'none'; this.sair = pode.sair || 'Fugir'; $('#fugir').onclick = () => pode.ordem({ fugir: true });
    const o = $('#ordens'); o.style.setProperty('--c', c.c2); o.innerHTML = '<div class="ordem"></div>'.repeat(4) + `<div class="ordem desvia" data-g="d"><kbd></kbd>${ICONE.desvia}<span>Rolar</span></div><div class="ordem desvia rebate" data-g="r"><kbd></kbd>${ICONE.rebate}<span>Rebater</span></div><div class="lado"><div id="evo" data-b="6" style="--c:${c.cor}"><div><kbd></kbd>${ICONE.evolui}<span class="t">Evolução</span></div><div class="v"><i></i></div></div><div id="vinc" style="--c:${c.cor}"><div><kbd></kbd><span class="t">Vínculo</span></div><div class="v"><i></i></div></div></div>`;
    this.bt = [...o.querySelectorAll('.ordem')]; this.bt.forEach(b => { b.onpointerdown = () => { const g = b.dataset.g; if (g) pode.ordem(g === 'd' ? { desviar: true } : g === 'r' ? { defender: true } : { golpe: +g }); }; }); this.vb = $('#vinc'); this.vb.onpointerdown = () => pode.ordem({ especial: true }); this.eb = $('#evo'); this.eb.onpointerdown = () => pode.ordem({ evoluir: true }); this.kg = this.evo = null; this.#golpes(a.golpes); this.evoluir(a.evo); this.vidas = [1, 1]; this.esp = a.especial; this.modoB = null; this.camada('#luta', true);
  }
  /** Os quatro lugares de golpe. Ao evoluir no meio da luta, o que estava trancado abre. */
  #golpes(l) {
    const k = l.map(g => g.nome).join(); if (this.kg === k) return; const antes = this.kg; this.kg = k; this.modoB = null;
    for (let i = 0; i < 4; i++) { const g = l[i], b = this.bt[i], abriu = antes !== null && g && !b.dataset.g; b.className = 'ordem' + (g ? '' : ' vazia'); if (g) b.dataset.g = i + 1; else delete b.dataset.g; b.innerHTML = g ? `<kbd></kbd>${ICONE[g.visual]}<span>${g.nome}</span><div class="cd"></div>` : `${ICONE.trava}<span>${i === 2 ? 'Nível 5' : 'Ao evoluir'}</span>`; if (abriu) this.apertou(i + 1); }
  }
  /** Barra da evolução: v de 0 a 1, ou null quando não há para onde evoluir. Cheia, vira o botão. */
  evoluir(v) { const e = this.eb, k = v == null ? null : Math.min(1, v); if (k === this.evo) return; const cheia = k >= 1; e.classList.toggle('tem', k !== null); if (k !== null) { e.classList.toggle('cheio', cheia); e.querySelector('.v i').style.transform = `scaleX(${k})`; const t = cheia ? 'Evoluir!' : 'Evolução', s = e.querySelector('.t'); if (s.textContent !== t) s.textContent = t; } this.evo = k; }
  fecharLuta() { this.camada('#luta', false); }
  atualizarLuta(pa, pb, dt, { perigo, agora, brilha }) {
    this.#golpes(pa.golpes); this.esp = pa.especial ?? this.esp; if (this.cheio && this.vb.querySelector('.t').textContent !== this.esp) this.vb.querySelector('.t').textContent = this.esp; this.evoluir(pa.evo);
    if (this.modoB !== this.modo) { this.modoB = this.modo; const T = this.T; this.bt.forEach((b, i) => { const k = b.querySelector('kbd'); if (k) k.textContent = b.dataset.g === 'd' ? T.desvia : b.dataset.g === 'r' ? T.rebate : T.g[i]; }); this.vb.querySelector('kbd').textContent = T.especial; this.eb.querySelector('kbd').textContent = T.evoluir; $('#fugir').innerHTML = `<kbd>${T.fugir}</kbd>${this.sair}`; }
    [pa, pb].forEach((p, i) => { const e = $(i ? '#luta .b' : '#luta .a'), q = Math.max(0, p.vida / p.vidaMax), b = e.querySelector('.barra'); this.vidas[i] += (q - this.vidas[i]) * (1 - Math.exp(-(this.vidas[i] > q ? 2.6 : 12) * dt)); b.children[1].style.transform = `scaleX(${q})`; b.children[0].style.transform = `scaleX(${Math.max(q, this.vidas[i])})`; b.className = 'barra' + (q < .25 ? ' pouca' : q < .5 ? ' meia' : ''); const no = e.querySelector('.n'); if (no.textContent !== p.nome) no.textContent = p.nome; const n = e.querySelector('.q'); if (n) { const t = `Vida ${p.vida} / ${p.vidaMax}`; if (n.textContent !== t) n.textContent = t; } });
    pa.golpes.forEach((g, i) => { const b = this.bt[i], ok = g.pronto >= 1; b.children[3].style.transform = `scaleY(${1 - g.pronto})`; if (ok && b.dataset.p === '0') som('pronto'); b.dataset.p = ok ? 1 : 0; b.classList.toggle('pronto', ok); b.classList.toggle('brilha', ok && brilha === i + 1); });
    this.bt[4].classList.add('pronto'); this.bt[5].classList.add('pronto'); this.bt[4].classList.toggle('perigo', !!perigo); this.bt[5].classList.toggle('perigo', !!agora);
    const c = pa.vinculo >= 1; this.vb.querySelector('.v i').style.transform = `scaleX(${pa.vinculo})`; if (c !== this.cheio) { this.cheio = c; this.vb.classList.toggle('cheio', c); this.vb.querySelector('.t').textContent = c ? this.esp : 'Vínculo'; }
  }
  apertou(qual, ok = true) { const b = qual === 'd' ? this.bt?.[4] : qual === 'r' ? this.bt?.[5] : qual === 'e' ? this.vb : qual === 'v' ? this.eb : this.bt?.[qual - 1]; if (!b) return; const c = ok ? 'foi' : 'nao'; b.classList.remove('foi', 'nao'); void b.offsetWidth; b.classList.add(c); setTimeout(() => b.classList.remove(c), 320); }
  tremer(i) { const e = $(i ? '#luta .b' : '#luta .a'); e.classList.remove('treme'); void e.offsetWidth; e.classList.add('treme'); }
  // ---------- textos soltos no mundo ----------
  solta(t, classe, x, y, z, dur = .9) { let e = this.soltas.find(s => !s.v); if (!e) { e = { el: document.body.appendChild(document.createElement('div')) }; this.soltas.push(e); } e.el.className = 'solta traco ' + classe; e.el.textContent = t; const n = classe.startsWith('alerta') ? 0 : this.soltas.filter(q => q.v && q !== e && !q.alerta && q.t < .7 && Math.hypot(q.x - x, q.z - z) < 1.2).length; y += Math.min(3, n) * .2; Object.assign(e, { v: true, t: 0, dur, x, y, z, dx: (Math.random() - .5) * 46, alerta: classe.startsWith('alerta') }); }
  balao(t, x, y, z, dur = 1.3) { if (performance.now() < (this.te || 0) && $('#nomeE').classList.contains('alto')) return; /* o nome grande do golpe final ocupa esse lugar */ this.bal = { t, x, y, z }; const e = $('.balao'); e.textContent = t; e.classList.add('on'); this.balaoT = dur; }
  quadro(dt, cam) {
    if (!(this.balaoT > 0) && !this.soltas.some(s => s.v)) return; // nada escrito no mundo: não pergunta o tamanho da tela
    const W = innerWidth, H = innerHeight, P = (x, y, z) => { const v = this.v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; };
    let base = 0; if ($('#luta').classList.contains('on') && this.soltas.some(s => s.v)) for (const e of [$('#nomeE'), $('#nomeF')]) if (e?.classList.contains('on') && e.classList.contains('alto')) base = Math.max(base, e.offsetTop + e.offsetHeight); // o nome grande: aviso e experiência ficam embaixo dele; o aviso de rival alto não sai da tela
    for (const s of this.soltas) { if (!s.v) continue; s.t += dt; const q = s.t / s.dur; if (q >= 1) { s.v = false; s.el.style.opacity = 0; continue; } let [x, y, f] = P(s.x, s.y, s.z); if (s.el.classList.contains('boa')) { y = Math.max(y, H * .24); x = Math.max(W * .16, Math.min(W * .84, x)); if (base) y = Math.max(y, base + H * .075); } else if (s.alerta) y = Math.max(y, base ? base + H * .04 : H * (document.body.classList.contains('toque') ? .18 : .08)); const e = s.alerta ? 1 + .25 * Math.sin(s.t * 26) : q < .18 ? .5 + q / .18 * .75 : Math.max(1, 1.25 - (q - .18) * 1.6); s.el.style.opacity = f ? q > .65 ? (1 - q) / .35 : 1 : 0; s.el.style.transform = `translate(${x + (s.alerta ? 0 : s.dx * q)}px,${y - (s.alerta ? 0 : q * H * .05)}px) translate(-50%,-50%) scale(${e})`; }
    if (this.balaoT > 0) { this.balaoT -= dt; const e = $('.balao'), [x, y] = P(this.bal.x, this.bal.y, this.bal.z), w = e.offsetWidth; e.style.transform = `translate(${Math.max(16, Math.min(W - w - 16, y - 66 < H * .19 ? x + H * .035 : x - 30))}px,${Math.max(H * .19, Math.min(H * .7, y - 66))}px)`; if (this.balaoT <= 0) e.classList.remove('on'); }
  }
  // ---------- resultado ----------
  /** avisos: lista de aplicarResultado. antes: {nivel, parte}. Enche a barra nível por nível. */
  async resultado({ titulo, texto, especie, antes, avisos, subiu, depois, botao = 'Continuar', acelera }) {
    const c = cores(especie), r = $('#res'), q = r.querySelector('.q'), xp = avisos.reduce((n, a) => n + (a.tipo === 'xp' ? a.xp : 0), 0), esp = ms => new Promise(k => setTimeout(k, ms)); r.style.setProperty('--c', c.cor); r.style.setProperty('--c2', c.c2);
    q.innerHTML = `<h2></h2><div class="tx"></div><div class="nv">Nível <span>${antes.nivel}</span></div><div class="xp"><i style="transform:scaleX(${antes.parte})"></i></div><div class="ganho">+${xp} de experiência</div><div class="novos"></div><button>${botao}</button>`; q.querySelector('h2').textContent = titulo; q.querySelector('.tx').textContent = texto; const b = q.querySelector('button'), barra = q.querySelector('.xp i'), nv = q.querySelector('.nv span'); b.style.visibility = 'hidden'; this.camada('#res', true); this.soltar(); await esp(450);
    let parte = antes.parte, nivel = antes.nivel; const ate = async alvo => { const t0 = performance.now(), de = parte, d = Math.max(260, (alvo - de) * 950); for (;;) { const k = Math.min(1, (performance.now() - t0) / d); parte = de + (alvo - de) * k; barra.style.transform = `scaleX(${parte})`; som('xp', parte); if (k >= 1) break; await new Promise(requestAnimationFrame); } };
    for (const a of avisos) {
      if (a.tipo === 'nivel') { await ate(1); parte = 0; nivel = a.nivel; nv.textContent = nivel; const e = q.querySelector('.nv'); e.classList.remove('sobe'); void e.offsetWidth; e.classList.add('sobe'); som('nivel'); subiu?.(nivel); await esp(520); barra.style.transform = 'scaleX(0)'; }
      if (a.tipo === 'golpeNovo') { q.querySelector('.novos').insertAdjacentHTML('beforeend', `<div class="novo">Ataque novo: ${a.nome}!</div>`); som('golpeNovo'); await esp(600); }
    }
    if (depois.parte > parte + .002) await ate(depois.parte); await esp(120); b.style.visibility = ''; await new Promise(ok => { b.onclick = () => { this.soltar(); som('confirma'); ok(); }; this.focar([b]); }); this.camada('#res', false);
  }
}
