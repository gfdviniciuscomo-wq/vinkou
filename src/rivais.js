// Os cinco rivais na história: onde estão, a conversa, a luta, o prêmio, a medalha e o título de Campeão. As contas e as falas ficam em regras/rivais.js.
import * as THREE from 'three';
import * as L from './luta/index.js';
import { HistoriaEspelhos } from './espelhos.js';
import { RIVAIS, campeao, carregarRivais, equipe, esperaDoRival, faltamParaOCampeao, fichaDoRival, nivelDoRival, podeLutar, premioDoRival, venceuRival } from './regras/rivais.js';
import { milhar } from './regras/missoes.js';
import { chao } from './regras/colisao.js';
import { alcance } from './camera.js';
import { U } from './visual/materiais.js';
import { buscarModelo, soltarModelo } from './visual/vinkou.js';
import { Aura } from './visual/aura.js';
import { som } from './som.js';
const M = THREE.MathUtils, S = Math.sin, C = Math.cos, volta = d => Math.atan2(S(d), C(d)), ALTO = { duelista_1: 1.6, duelista_2: 1.85, duelista_3: 1.2, duelista_4: 1.9, menino: 1.45, menina: 1.45 };
const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);

export class HistoriaRivais extends HistoriaEspelhos {
  constructor(ctx, combate) { super(ctx, combate); this.rivais = []; this.tentou = {}; }
  get campeao() { return campeao(this.g.rivais); }
  /** O Vinkou de cada rival. Antes do ovo, os de costume. */
  get equipe() { const m = this.p?.especie || 'coragem'; if (this.kEquipe !== m) { this.kEquipe = m; this.dEquipe = equipe(m); } return this.dEquipe; }

  // ---------- entrar no mundo ----------
  escolher() { delete this.g.rivais; return super.escolher(); } // jogo novo: medalhas e título começam do zero
  entrar(novo) { this.g.rivais = carregarRivais(this.g.rivais, this.g.tempo || 0); this.tentou = {}; return super.entrar(novo); }
  povoar() {
    const sim = this.c.sim(); for (const d of this.rivais) { sim.remover(d.id); sim.remover(d.par.id); }
    this.rivais = RIVAIS.map(r => {
      const d = sim.adicionar({ tipo: 'duelista', rival: r, roupa: r.roupa, visual: r.modelo, x: r.x, z: r.z, y: chao(r.x, r.z, 50), rumo: r.rot, x0: r.x, z0: r.z, alto: ALTO[r.modelo] }), x = r.x + C(r.rot) * .85, z = r.z - S(r.rot) * .85;
      d.par = sim.adicionar({ tipo: 'parceiro', especie: this.equipe[r.id], forma: 'bolinha', x, z, y: chao(x, z, 50), rumo: r.rot, x0: x, z0: z }); return d;
    }); super.povoar();
  }
  morar(id) { if (this.terra === id) return; super.morar(id); const E = this.c.sim().entidades; for (const d of this.rivais) for (const e of [d, d.par]) d.rival.mapa === id ? E.set(e.id, e) : E.delete(e.id); this.aqui = this.rivais.filter(d => d.rival.mapa === id); }

  // ---------- regras em cada passo ----------
  passo(sim, dt) {
    super.passo(sim, dt); const e = this.eu; if (this.fase !== 'mundo' || e.barco) return;
    for (const d of this.aqui || []) {
      const b = d.par, q = Math.hypot(e.x - d.x, e.z - d.z), olha = (o, r) => { o.rumo += volta((q < 7 ? Math.atan2(e.x - o.x, e.z - o.z) : r) - o.rumo) * .06; }; if (this.k.ativo && d.id === this.k.dono?.id) continue;
      b.especie = this.equipe[d.rival.id]; olha(d, d.rival.rot); if (!b.solto) { olha(b, d.rival.rot); b.pausa = (b.pausa ?? 1 + Math.random() * 2) - dt; if (b.noChao && b.pausa < 0) { b.vy = 2.1; b.noChao = false; b.pausa = 1.2 + Math.random() * 2.2; } this.cair(b, dt); }
      if (q < .62 && q > .01) { e.x = d.x + (e.x - d.x) / q * .62; e.z = d.z + (e.z - d.z) / q * .62; }
    }
  }
  quadro(dt, i) { super.quadro(dt, i); (this.aura ??= new Aura(this.c.magia, this.c.cena)).quadro(dt, this.fase === 'mundo' ? this.dourados() : []); }
  /** Os Vinkous de quem é Campeão: o meu e os das outras pessoas do mundo. Devolve [entidade, altura]. */
  dourados() {
    const l = [], v = this.vk; if (this.campeao && v && !this.evoluindo && !this.eu.barco) l.push([v, this.k.ativo ? this.k.alt[0] : .34]);
    for (const r of this.online?.outros.values() || []) if (r.p.campeao && r.b && this.online.duelo?.r !== r) l.push([r.b, .34]); return l;
  }
  deCasa(i) {
    const e = this.eu; for (const d of this.aqui || []) {
      const r = d.rival, q = Math.hypot(e.x - d.x, e.z - d.z); if (q < 9 && !d.chamou && this.p) { d.chamou = true; this.des(d)?.gesto('chamar'); this.ui.balao(this.g.rivais[r.id].v ? 'Revanche?' : r.falas.oi, d.x, d.y + d.alto + .1, d.z, 2.2); } if (q > 16) d.chamou = false;
      if (q < 2.5) { if (i.agir) { this.desafiar(d); return true; } return 'Falar com ' + r.nome; }
    }
    return super.deCasa(i);
  }
  fichaTela() { const f = super.fichaTela(); if (f && this.campeao) f.campeao = this.g.usuario || this.g.nome || 'Você'; return f; }
  painel() { const m = this.g.rivais, t = this.g.tempo || 0; return { ...super.painel(), rivais: RIVAIS.map(r => ({ r, tem: m[r.id].v > 0, vezes: m[r.id].v, nivel: nivelDoRival(r, this.p.nivel), trancado: !podeLutar(m, r), espera: esperaDoRival(m, r.id, t) })), campeao: this.campeao }; }

  // ---------- conversa e luta ----------
  async desafiar(d) {
    const r = d.rival, f = r.falas, m = this.g.rivais, e = this.eu, solta = () => { this.camera = null; this.graca = 1; this.prender(false); }; this.prender(true); e.rumo = Math.atan2(d.x - e.x, d.z - e.z);
    const mx = (e.x + d.x) / 2, mz = (e.z + d.z) / 2, a = e.rumo + Math.PI + 1, al = alcance(mx, e.y + 1.2, mz, S(a), .12, C(a), 3.3); this.camera = cam => { cam.position.set(mx + S(a) * al, e.y + 1.35, mz + C(a) * al); cam.lookAt(d.x * .6 + mx * .4, d.y + (d.alto - .35) * .62, d.z * .6 + mz * .4); return 42; }; U.uAlvo.value.set(mx, e.y + 1, mz); this.des(d)?.gesto('chamar'); som('abre');
    if (!this.p) { await this.ui.perguntar({ nome: r.nome, titulo: r.titulo, texto: 'Primeiro escolha um ovo na praça. Depois a gente conversa!' }); return solta(); }
    const b = fichaDoRival(r, this.p.especie, this.p.nivel), v = L.nomeDe(b.especie, 'bolinha'), diz = t => t.replaceAll('{v}', v).replaceAll('{m}', this.nome()), quem = { especie: b.especie, nome: r.nome };
    if (!podeLutar(m, r)) { await this.ui.perguntar({ ...quem, titulo: `${r.titulo}, nível ${b.nivel}`, texto: diz(f.trancado) + lista(faltamParaOCampeao(m).map(x => x.nome)) + '.', botoes: ['Está bem!'] }); return solta(); }
    const ja = m[r.id].v > 0, p = premioDoRival(m, r, this.g.tempo || 0), falta = b.nivel - this.p.nivel, formas = L.FORMAS.slice(1, L.FORMAS.indexOf(L.formaPorNivel(b.nivel)) + 1); for (const x of formas) buscarModelo(b.especie, x); // vai baixando enquanto conversam
    const premio = p.moedas ? `<span><i class="moeda"></i>${milhar(p.moedas)} moedas</span><span>+${milhar(p.xp)} experiência</span>${ja ? '' : `<b>${r.medalha.nome}</b>`}` : `<span>Já ganhou há pouco. Prêmio de novo em ${Math.ceil(esperaDoRival(m, r.id, this.g.tempo || 0) / 60)} min</span>`;
    if (await this.ui.perguntar({ ...quem, titulo: `${r.titulo}, com ${v} no nível ${b.nivel}`, texto: diz(ja || this.tentou[r.id] ? f.volta : f.convite) + (falta > 8 ? ` Cuidado: vocês estão no nível ${this.p.nivel}. É melhor treinar antes!` : ''), premio, botoes: ['Lutar!', 'Agora não'], voltar: 1 })) { await this.ui.perguntar({ ...quem, texto: diz(f.recusa), botoes: ['Até logo!'] }); return solta(); }
    this.tentou[r.id] = 1; const par = d.par, x = await this.lutar({ b, eb: par, dono: d });
    if (x.ganhou) {
      const g = venceuRival(m, r, this.g.tempo || 0); if (g.moedas) this.premiar(g.moedas, g.xp, x);
      if (g.primeira) this.festas.push({ medalha: r.medalha, titulo: r.medalha.nome + '!', texto: `Vocês venceram ${r.nome}. ${g.campeao ? 'Era o último rival!' : r.especie && !faltamParaOCampeao(m).length ? 'Agora Ravi, o Campeão, aceita lutar. Ele está na Ilha dos Espelhos!' : 'A medalha está em Missões e selo, no menu de pausa.'}`, moedas: g.moedas });
      if (g.campeao) this.festas.push({ medalha: { cor: 0xffc72e, letra: '#a86a08', desenho: 'estrela' }, titulo: 'Campeão!', texto: `Vocês venceram os cinco rivais! ${this.nome()} agora tem uma aura dourada, e o título aparece junto do seu nome.`, moedas: 0 });
      this.salvar(); this.des(d)?.gesto('comemorar'); await this.placar(x, 'Vocês venceram!', `${r.nome}: "${diz(ja ? f.perdiDeNovo : f.perdi)}"${g.moedas ? ` +${milhar(g.moedas)} moedas!` : ''}`);
    } else { await this.placar(x, 'Foi por pouco!', `${r.nome}: "${diz(f.ganhei)}"`); await this.ui.preto(true); }
    await this.acabar(x, () => {
      par.solto = false; const p0 = [d.x, d.z, par.x, par.z], poe = k => { d.x = M.lerp(p0[0], d.x0, k); d.z = M.lerp(p0[1], d.z0, k); par.x = M.lerp(p0[2], par.x0, k); par.z = M.lerp(p0[3], par.z0, k); };
      if (x.ganhou) this.anima(1.4, k => { poe(k); d.vxr = k < 1 ? (d.x0 - p0[0]) / 1.4 : 0; d.vzr = k < 1 ? (d.z0 - p0[1]) / 1.4 : 0; d.y = chao(d.x, d.z, d.y + .3); par.y = chao(par.x, par.z, par.y + .3); }); else { poe(1); d.vxr = d.vzr = 0; d.y = chao(d.x, d.z, 50); par.y = chao(par.x, par.z, 50); }
      this.des(par)?.esquecer?.(); if (b.especie !== this.p.especie) for (const f of formas) if (f !== 'filhote' && !this.sel.some(s => s.especie === b.especie && s.forma === f)) soltarModelo(b.especie, f); // as formas grandes dele saem da memória
    });
  }
}
