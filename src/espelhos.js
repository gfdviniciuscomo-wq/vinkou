// A Ilha dos Espelhos na história: quem pode ir, as pessoas e as missões dela, os Reflexos, a Mentira e o selo. Só o que é diferente do resto do jogo.
import * as L from './luta/index.js';
import { Historia } from './historia.js';
import { CAIS, zonaEm, toca } from './regras/mundo.js';
import { aceita, aceitar, ajudamNoMato, areaCerta, areaDaZona, cumpriuChefe, esperaDoChefe, matoCerto, matoEm, milhar, situacao, temSelo, venceuChefe } from './regras/missoes.js';
import { NIVEL_ESPELHOS, ESPELHOS, ARENA_E, CHEGADA_E, PASSAGEM_E, FASE_ESPELHOS as FASE, nosEspelhos } from './regras/espelhos.js';
import { altura, caisEm, profundidade, terraDe, terraPerto } from './regras/terreno.js';
import { noMar } from './regras/barco.js';
import { chao } from './regras/colisao.js';
import { alcance } from './camera.js';
import { U } from './visual/materiais.js';
import { buscarModelo } from './visual/vinkou.js';
import { GrandesReflexos } from './visual/reflexo.js';
import { som, musica } from './som.js';
const S = Math.sin, C = Math.cos, OESTE = -Math.PI / 2, rnd = (a, b) => a + Math.random() * (b - a), sorte = l => l[Math.random() * l.length | 0], volta = d => Math.atan2(S(d), C(d)), entre = (v, a, b) => Math.max(a, Math.min(b, v));
const ALTO = { duelista_2: 1.85, duelista_1: 1.6, duelista_4: 1.9 }, daqui = (x, z) => nosEspelhos(x, z) || caisEm(x, z)?.terra.id === 'espelhos';
const tarefa = s => s.tipo === 'chefe' ? 'Vença a Mentira' : `Vença ${s.de} Reflexos`;

export class HistoriaEspelhos extends Historia {
  /** Já pode desembarcar? Nível 100 e o Pesadelo vencido. */
  get podeEspelhos() { return !!this.p && this.passe && this.p.nivel >= NIVEL_ESPELHOS && this.p.chefes.includes('pesadelo'); }
  get nela() { return this.terra === 'espelhos'; }
  get seloDela() { return !!this.g.fases && temSelo(this.g.fases, FASE); }
  get seloAqui() { return this.nela ? { chefe: FASE.chefe, tem: this.seloDela } : super.seloAqui; }

  // ---------- entrar no mundo ----------
  async entrar(novo) { const p = !novo && this.g.pos; if (p && daqui(+p[0], +p[1])) await this.c.praia.pronta(); return super.entrar(novo); }
  lugarSeguro(e) { return e.barco && !this.podeEspelhos && terraPerto(e.x, e.z).id === 'espelhos' ? [CAIS.pessoa.x, CAIS.pessoa.z, CAIS.pessoa.rumo] : super.lugarSeguro(e); }
  /** Quem parou na ilha acorda no mesmo canto dela. Jogo salvo sem poder estar lá volta para o campo. */
  acharLugarSalvo(e) {
    const va = c => { e.x = c.x; e.z = c.z; e.rumo = c.rumo; }, aqui = [e.x, e.z, e.rumo].every(Number.isFinite) && daqui(e.x, e.z);
    if (aqui && this.podeEspelhos && !noMar(e.x, e.z)) { e.barco = null; if (!caisEm(e.x, e.z, -.25) && profundidade(e.x, e.z) > .8) va(CHEGADA_E); return; }
    super.acharLugarSalvo(e); if (daqui(e.x, e.z) && !this.podeEspelhos) va(this.passe ? CAIS.pessoa : { x: 0, z: 2.4, rumo: Math.PI });
  }
  povoar() {
    const sim = this.c.sim(); for (const x of [...(this.pedemE || []), this.mentira]) if (x) sim.remover(x.id);
    this.pedemE = FASE.areas.map(a => { const q = a.pessoa; return sim.adicionar({ tipo: 'pedinte', area: a, roupa: q.roupa, visual: q.modelo, x: q.x, z: q.z, y: chao(q.x, q.z, 50), rumo: q.rot, alto: ALTO[q.modelo] }); });
    this.mentira = sim.adicionar({ tipo: 'chefe', especie: 'mentira', forma: 'bolinha', x: ARENA_E.x, z: ARENA_E.z, y: altura(ARENA_E.x, ARENA_E.z), rumo: -OESTE, noChao: true, arena: ARENA_E });
    super.povoar(); if (this.nela) this.g.passagem = false;
  }
  morar(id) {
    if (this.terra === id) return; super.morar(id); const E = this.c.sim().entidades; for (const e of [...(this.pedemE || []), this.mentira]) if (e) this.nela ? E.set(e.id, e) : E.delete(e.id);
    if (this.nela) { this.moram.chefes = [this.mentira]; if (this.p) buscarModelo('mentira', 'bolinha'); }
  }

  // ---------- regras em cada passo ----------
  passo(sim, dt) {
    super.passo(sim, dt); if (this.fase !== 'mundo') return; const e = this.eu; if (this.nela && !e.barco) for (const u of this.pedemE) { const q = Math.hypot(e.x - u.x, e.z - u.z); u.rumo += volta((q < 7 ? Math.atan2(e.x - u.x, e.z - u.z) : u.area.pessoa.rot) - u.rumo) * .06; if (q < .62 && q > .01) { e.x = u.x + (e.x - u.x) / q * .62; e.z = u.z + (e.z - u.z) / q * .62; } }
    if ((this.tg = (this.tg || 0) - dt) <= 0) { this.tg = 1; if (this.p) { if (this.nela) this.grandes?.arrumar([], this.p.especie); else if (this.grandesE?.prontos.size) this.grandesE.arrumar([], this.p.especie); } } // os modelos grandes da outra terra saem da memória
  }
  /** Os Reflexos: nascem perto de quem pediu a missão, para a volta ser curta. Andar e encostar é igual ao resto do jogo. */
  selvagens(sim, e, dt) {
    if (this.nela && this.p) {
      this.ts = 1; this.tr = (this.tr || 0) - dt; if (this.tr <= 0 && !this.k.ativo) {
        this.tr = .35; this.sel = this.sel.filter(s => { if (s.solto || Math.hypot(s.x - e.x, s.z - e.z) < 48) return true; sim.remover(s.id); return false; });
        const G = this.grandesE ??= new GrandesReflexos(this.c), m = this.g.fases, minha = this.p.especie, u = aceita(m, FASE); G.arrumar(this.sel, minha);
        if (this.sel.length < G.quantos) for (let i = 0; i < 8; i++) {
          const perto = u && !u.chefe && i < 5 && Math.hypot(e.x - u.pessoa.x, e.z - u.pessoa.z) < 40, g = perto ? u.pessoa : e, d = perto ? rnd(6, 17) : rnd(9, 26), a = rnd(0, 6.283), x = g.x + S(a) * d, z = g.z + C(a) * d; if (Math.hypot(x - e.x, z - e.z) < 6) continue;
          const zona = zonaEm(x, z); if (!zona || toca(x, z) < .7 || this.sel.some(s => Math.hypot(s.x - x, s.z - z) < 4.5)) continue;
          const nivel = entre(this.p.nivel + sorte([-1, 0, 0, 1]), ...zona.nivel), forma = L.formaPorNivel(nivel), outras = L.ESPECIES.filter(q => q !== minha), bons = ajudamNoMato(m, zona.id, minha), especie = bons.length && Math.random() < .5 && G.escolher(bons, forma) || G.escolher(outras, forma); if (!especie) break;
          this.sel.push(sim.adicionar({ tipo: 'selvagem', reflexo: true, especie, nivel, zona: zona.id, forma, x, z, y: altura(x, z), rumo: rnd(0, 6), casa: [x, z], pausa: rnd(0, 1), valente: ['coragem', 'alegria', 'forca', 'amizade'].includes(especie) })); break;
        }
      }
    }
    super.selvagens(sim, e, dt);
  }

  // ---------- a cada quadro ----------
  /** O que dá para fazer aqui: o texto do botão, ou true se já fez. */
  deCasa(i) {
    const e = this.eu; if (!this.nela) { if (this.podeEspelhos && !e.barco && this.dicaUma('espelhos')) this.ui.dica('Um brilho novo apareceu no mar, a oeste: a <b>Ilha dos Espelhos</b>!<br>Pegue o <b>barco</b> e siga a <b>bússola</b>.', 10); return null; }
    let ac = null; for (const u of this.pedemE) { const q = Math.hypot(e.x - u.x, e.z - u.z); if (q < 9 && !u.chamou && this.p && !aceita(this.g.fases, FASE)) { u.chamou = true; this.des(u)?.gesto('chamar'); this.ui.balao(u.area.pessoa.oi, u.x, u.y + u.alto + 1.1, u.z, 2); } if (q > 16) u.chamou = false; if (q < 2.7) { ac = 'Falar com ' + u.area.pessoa.nome; if (i.agir) { this.pedir(u); return true; } } }
    const d = Math.hypot(e.x - ARENA_E.x, e.z - ARENA_E.z); if (d < 26 && !this.baixouE) { this.baixouE = true; for (const f of L.FORMAS) buscarModelo('mentira', f); }
    if (d < 3.4 && this.p) { ac = 'Enfrentar a Mentira'; if (i.agir) { this.chefe(this.mentira); return true; } }
    if (!ac && Math.hypot(e.x - PASSAGEM_E.x, e.z - PASSAGEM_E.z) < 4.6) { ac = 'Olhar o grande espelho'; if (i.agir) { this.olharEspelho(); return true; } } return ac;
  }
  async olharEspelho() {
    this.prender(true); som('brilho'); await this.ui.perguntar({ nome: 'O grande espelho', texto: this.seloDela ? 'O Selo de Cristal brilha no alto, e dá para ver a Floresta de Cristal do outro lado! O caminho ainda está se formando. Logo, logo ele abre.' : 'O espelho está embaçado. No alto há um lugar vazio, do tamanho de um selo. Quem guarda o Selo de Cristal é a Mentira, no salão aqui perto.', botoes: ['Está bem'] }); this.graca = 1; this.prender(false);
  }
  sinal(id) { const a = FASE.areas.find(a => a.id === id); if (!a) return super.sinal(id); if (!this.podeEspelhos || this.k.ativo || this.camera || this.fase !== 'mundo') return null; const c = aceita(this.g.fases, FASE); return c?.pessoa === a.pessoa ? 'andando' : !c && this.p.nivel >= a.aPartir ? 'nova' : ''; }

  // ---------- bússola ----------
  missao() {
    const ja = super.missao(); if (ja || !this.podeEspelhos) return ja; const e = this.eu, p = this.p, m = this.g.fases, ac = aceita(m, FASE), vai = (t, a, conta = '') => { if (!a) return { t, a, conta }; const r = this.caminho(t, a); return r.a === a ? { t, a, conta } : r; };
    if (ac?.chefe) return vai(tarefa(situacao(m, ac, p.especie)), ARENA_E); if (ac) { const s = situacao(m, ac, p.especie); return vai(tarefa(s), areaDaZona(matoEm(e.x, e.z)?.id) === ac ? null : matoCerto(ac, p.nivel), `${s.v} de ${s.de}`); }
    const mc = FASE.chefe.missao; if (p.nivel >= mc.aPartir && !m[FASE.id].selo) return vai(`Nova missão: a Mentira, nível ${mc.aPartir}`, mc.pessoa); if (p.nivel >= L.NIVEL_MAXIMO) return null;
    const a = areaCerta(m, FASE, p.nivel); return vai(`Nova missão: ${a.pessoa.lugar}, nível ${a.aPartir}`, a.pessoa);
  }
  rumoDoMar(a) { const t = a && terraPerto(a.x, a.z); return this.partiu === 'espelhos' && !(t && t.id !== 'espelhos') ? terraDe('campo').cais : super.rumoDoMar(a); }
  ambiente(ja) { const e = this.eu; if (this.fase !== 'mundo' || Math.hypot(e.x - ESPELHOS.x, e.z - ESPELHOS.z) > 150) return super.ambiente(ja); if (ja || this.amb !== 'sereno' && !this.k.ativo) { this.amb = 'sereno'; musica('sereno'); } }

  // ---------- barco ----------
  async desembarcar(c) {
    if (c.terra.id !== 'espelhos') return super.desembarcar(c);
    if (!this.podeEspelhos) {
      this.prender(true); this.c.praia.piscar(); som('nega'); const n = this.p?.nivel || 1, faltam = [...(n < NIVEL_ESPELHOS ? [`chegar ao nível ${NIVEL_ESPELHOS} (vocês estão no ${n})`] : []), ...(this.p?.chefes.includes('pesadelo') ? [] : ['vencer o Pesadelo, na Ilha Sombria'])];
      await this.ui.perguntar({ nome: 'Véu de luz', texto: `Um véu de luz fecha o cais da Ilha dos Espelhos. Para ele abrir, falta ${faltam.join(' e ')}. Voltem depois!`, botoes: ['Está bem'] }); this.graca = 1; this.prender(false); return;
    }
    await this.c.praia.pronta(); this.g.passagem = false; await super.desembarcar(c); if (this.dicaUma('naEspelhos')) this.ui.dica('Esta é a <b>Praia de Vidro</b>! Aqui moram os <b>Reflexos</b>, Vinkous de cristal. Siga a <b>bússola</b> até a primeira missão.<br>A volta de barco é de graça.', 9);
  }

  // ---------- lutas ----------
  async lutar(o) {
    const b = o.b, meu = this.nela && b.tipo === 'selvagem', r = await super.lutar(meu ? { ...o, b: { ...b, apelido: 'Reflexo de ' + L.nomeDe(b.especie) } } : o);
    if (b.tipo === 'chefe' && b.especie === 'mentira') { this.mentiu = r; if (r.ganhou) { const q = cumpriuChefe(this.g.fases, FASE, this.g.tempo || 0); if (q) { r.missaoE = ` Missão cumprida: +${milhar(q.moedas)} moedas!`; this.premiar(q.moedas, q.xp, r); } if (venceuChefe(this.g.fases, 'mentira')) this.festas.push({ medalha: FASE.chefe, titulo: FASE.chefe.selo + '!', texto: 'Vocês descobriram a Mentira. O grande espelho acendeu!', moedas: 0 }); this.salvar(); } }
    return r;
  }
  placar(r, titulo, texto) { return super.placar(r, titulo, texto + (r.missaoE || '')); }
  acabar(r, depois) { if (this.mentiu !== r) return super.acabar(r, depois); this.mentiu = null; return super.acabar(r, () => { if (r.ganhou) this.ui.dica('O <b>grande espelho</b>, atrás do salão, acendeu. A <b>Floresta de Cristal</b> vem em breve!', 8); }); }
  /** Caiu na ilha: acorda na chegada dela, de frente para a praia. */
  praca(onde) { if (!this.nela) return super.praca(onde); const q = super.praca(CHEGADA_E); this.eu.rumo = OESTE; this.c.ctl().giro = OESTE + Math.PI; return q; }

  // ---------- missões ----------
  painel() {
    if (!this.nela) return super.painel(); const m = this.g.fases, p = this.p, ac = aceita(m, FASE), selo = this.seloDela;
    return { fase: FASE, areas: FASE.areas.map(a => ({ area: a, ...situacao(m, a, p.especie) })), nivel: p.nivel, selo, passe: false, chefe: m[FASE.id].selo, porMissoes: false, completas: [], moedas: this.g.moedas, proxima: p.nivel >= FASE.chefe.missao.aPartir && !selo ? FASE.chefe.missao : areaCerta(m, FASE, p.nivel), atual: ac && { area: ac, ...situacao(m, ac, p.especie) } };
  }
  async pedir(u) {
    if (u.area.fase !== FASE.id) return super.pedir(u);
    const e = this.eu, a = u.area, q = a.pessoa, m = this.g.fases, eu = { nome: q.nome, titulo: q.titulo }, solta = () => { this.camera = null; this.graca = 1.2; this.prender(false); }; this.prender(true); e.rumo = Math.atan2(u.x - e.x, u.z - e.z); const mx = (e.x + u.x) / 2, mz = (e.z + u.z) / 2, g = e.rumo + Math.PI + .8, al = alcance(mx, e.y + 1.2, mz, S(g), .12, C(g), 3.6);
    this.camera = cam => { cam.position.set(mx + S(g) * al, e.y + 1.55, mz + C(g) * al); cam.lookAt(u.x * .6 + mx * .4, u.y + .85, u.z * .6 + mz * .4); return 46; }; U.uAlvo.value.set(mx, e.y + 1, mz); this.des(u)?.gesto('chamar'); som('abre');
    const n = this.p.nivel, mc = FASE.chefe.missao, espera = esperaDoChefe(m, FASE, this.g.tempo || 0), chefe = mc.pessoa === q && n >= mc.aPartir, outra = aceita(m, FASE); let opc = chefe && !espera ? [mc, a] : [a];
    if (outra?.pessoa === q) { const s = situacao(m, outra, this.p.especie), mais = opc.some(x => x !== outra), r = await this.ui.perguntar({ ...eu, texto: outra.chefe ? 'A Mentira está no salão de espelho, no meio da praia. Só a de verdade tem reflexo no chão. O prêmio chega na hora em que vocês vencerem!' : `${s.v ? 'Está indo bem!' : 'Estou contando com vocês!'} ${tarefa(s)}: ${s.v} de ${s.de}. O prêmio chega na hora em que acabar.`, botoes: ['Pode deixar!', ...(mais ? ['Outra missão'] : [])], voltar: 0 }); if (r !== 1) return solta(); opc = opc.filter(x => x !== outra); }
    for (let k = 0; ; k = (k + 1) % opc.length) {
      const x = opc[k], s = situacao(m, x, this.p.especie), r = await this.ui.perguntar({ ...eu, texto: `${outra && outra.pessoa !== q ? `Vocês já estão ajudando ${outra.pessoa.nome}. Querem trocar? ` : ''}${s.fala}${n < x.aPartir ? ` Cuidado: aqui é melhor chegar no nível ${x.aPartir}.` : ''}${chefe && espera ? ` A missão da Mentira volta em ${Math.ceil(espera / 60)} min.` : ''}`, premio: `<b>${tarefa(s)}</b><span>Nível ${x.aPartir}</span><span><i class="moeda"></i>${milhar(x.moedas)} moedas</span><span>+${milhar(x.xp)} experiência</span>`, botoes: [outra ? 'Trocar' : 'Aceitar', ...(opc.length > 1 ? ['Outra missão'] : []), 'Agora não'], voltar: opc.length > 1 ? 2 : 1 });
      if (r === 0) { aceitar(m, x); this.salvar(); som('golpeNovo'); this.des(u)?.gesto('comemorar'); solta(); this.ui.dica(x.chefe ? 'Missão aceita! A <b>bússola</b> leva até o salão de espelho.' : `Missão aceita! Os Reflexos estão em <b>${matoCerto(x, n).nome}</b>, aqui pertinho.`, 4); return; }
      if (opc.length < 2 || r === 2) return solta();
    }
  }
}
