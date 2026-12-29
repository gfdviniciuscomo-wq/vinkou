// Liga as regras da luta (src/luta/) ao mundo: lugar, câmera, movimentos, efeitos, sons e comandos do jogador.
import * as THREE from 'three';
import * as L from './luta/index.js';
import { andar, chaoDaLuta, parede, pisavel, rota, ROCHAS } from './luta/chao.js';
import { altura, nivelAgua, profundidade } from './regras/terreno.js';
import { chao, separar } from './regras/colisao.js';
import { perto } from './regras/mundo.js';
import { alcance as alcance0 } from './camera.js';
import { U } from './visual/materiais.js';
import { MAGIA, F, BolaDeAr } from './visual/magia.js';
import { cores } from './interface.js';
import { som, voz, abafar, musica, tensao, pisada, arrasto } from './som.js';
import { EvoluirNaLuta, corpoNaLuta, nomeNaLuta } from './evoluir-luta.js';
import { GolpesVisuais } from './golpes-visuais.js';
import { TresMentiras } from './mentira.js';
const M = THREE.MathUtils, S = Math.sin, painel = l => ({ ...L.painel(l), nome: nomeNaLuta(l) }), rnd = (a, b) => a + Math.random() * (b - a), PERTO = .62, lista = [];
const SOPRO = { coragem: F.chama, verdade: F.anel, amizade: F.folha, forca: F.fumaca, alegria: F.raio, liberdade: F.espiral, paz: F.neve, sabedoria: F.roda, esperanca: F.faisca, sonho: F.estrela, vazio: F.pedra, medo: F.fumaca, raiva: F.chama, pesadelo: F.espiral };
SOPRO.mentira = F.estrela;

/** Até onde a câmera enxerga, contando também as pedras da boca da caverna. */
function alcance(x, y, z, dx, dy, dz, max) {
  let m = alcance0(x, y, z, dx, dy, dz, max); if (z > -58 || Math.abs(x + 22) > 26) return m;
  for (const c of ROCHAS) { const ox = x - c.x, oz = z - c.z, R = Math.min(c.r + .35, Math.max(c.r, Math.hypot(ox, oz) - .02)), a = dx * dx + dz * dz, b = ox * dx + oz * dz, D = b * b - a * (ox * ox + oz * oz - R * R); if (D < 0 || a < 1e-6 || ox * ox + oz * oz < R * R) continue; const t = (-b - Math.sqrt(D)) / a; if (t > 0 && t < m && y + dy * t < 13) m = t; } return Math.max(.35, m);
}
/** Lugar plano e livre mais perto daqui, com r metros em volta. */
export function acharLugar(x, z, r) {
  let melhor = null, nota = 1e9;
  for (let d = 0; d <= 13; d += 1.3) for (let i = 0, n = d ? Math.ceil(d * 4.5) : 1; i < n; i++) {
    const a = i / n * 6.283, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, y = altura(X, Z); let mn = y, mx = y, agua = false; if (d + 1 > nota) continue;
    for (let k = 0; k < 12 && !agua; k++) for (const q of [.5, 1]) { const px = X + Math.sin(k * .5236) * r * q, pz = Z + Math.cos(k * .5236) * r * q, h = altura(px, pz); mn = Math.min(mn, h); mx = Math.max(mx, h); if (profundidade(px, pz) > -.05) agua = true; }
    if (agua) continue; let ob = 0; for (const c of perto(X, Z, r + 1, lista)) { if (c.cam === 2 || c.y1 < y - .3 || c.y0 > y + 1) continue; const R = c.r ?? Math.hypot(c.hx, c.hz), e = Math.hypot(c.x - X, c.z - Z) - R; if (e < r + .2) ob += c.r === undefined ? 6 : e < r * .45 ? 5 : 2; }
    const v = d + Math.max(0, mx - mn - .35) * 9 + ob; if (v < nota) { nota = v; melhor = { x: X, z: Z }; }
  }
  return melhor || { x, z };
}
export class Combate {
  constructor(ctx) { this.c = ctx; this.ativo = false; this.bolas = new Map(); this.marcas = [ctx.magia.marca(1), ctx.magia.marca(1)]; this.roda = ctx.magia.marca(0); this.escudos = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, cor: { value: new THREE.Color() }, op: { value: 0 } }, vertexShader: 'varying vec3 n,v,p; void main(){ p=position; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=-normalize(q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform vec3 cor; uniform float op,uTempo; varying vec3 n,v,p; void main(){ float f=1.-abs(dot(n,v)); float h=smoothstep(.9,1.,sin(p.y*16.+uTempo*4.))*.25; gl_FragColor=vec4(cor*(.12+f*f*1.6+h),op); }' })); m.visible = false; m.renderOrder = 7; ctx.cena.add(m); return m; }); this.evo = new EvoluirNaLuta(this); this.gv = new GolpesVisuais(this); this.tres = new TresMentiras(this); ctx.sim().sistemas.push((s, dt) => this.passo(dt)); }

  /** rede: duelo com outra pessoa { d: Duelo, rumo, nome, desistir }. As regras são as mesmas; quem avança os passos é online/duelo.js.
   *  b: ficha do rival. eb: entidade do rival. dono: entidade de quem treina o rival (ou null). */
  comecar({ progresso, apelido, b, eb, dono = null, primeira = false, lugar, rede = null }) {
    const sim = this.c.sim(), eu = this.eu = sim.entidades.get(this.c.eu()), ea = this.ea = sim.bolinhaDe(eu.id), chefe = b.tipo === 'guardiao', K = this.K = chefe ? 1.1 : PERTO, c = this.centro = lugar || acharLugar((eu.x + eb.x) / 2, (eu.z + eb.z) / 2, 2.6);
    this.eb = eb; this.dono = dono; this.chefe = chefe; this.mal = b.tipo === 'chefe'; this.avisos = []; this.formas = 0; this.rede = rede; /* chefe: o guardião, que tem um corpo só; mal: um dos chefes da ilha */ this.tFuga = -9; let rumo = Math.atan2(eb.x - eu.x, eb.z - eu.z); if (rede) rumo = rede.rumo; else if (dono) rumo = Math.atan2(dono.x - eu.x, dono.z - eu.z);
    // câmera atrás e ao lado do jogador, no rumo mais livre. Fica firme a luta toda: esquerda é sempre esquerda
    let nota = -1e9; const r0 = rumo; for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const az = r0 + o - Math.PI / 2 - .62, dx = S(az), dz = Math.cos(az); let v = alcance(c.x, altura(c.x, c.z) + .8, c.z, dx * .97, .24, dz * .97, 7) - Math.abs(o) * .5; for (const q of perto(c.x + dx * 4, c.z + dz * 4, 3.4, lista)) if (q.y1 - q.y0 > 3) v -= 1.3; if (v > nota) { nota = v; this.az = az; rumo = r0 + o; } } this.lado = -1;
    this.forma0 = [ea.forma || 'bolinha', eb.forma || 'bolinha']; this.progresso = progresso; this.ficha = b; const fa = ea.forma === 'filhote', fb = (eb.forma || 'bolinha') !== 'bolinha'; this.outros = [...sim.entidades.values()].filter(e => ['duelista', 'senhor', 'parceiro', 'guardiao', 'chefe'].includes(e.tipo) && e !== eb && e !== dono).map(e => ({ e, r: e.tipo === 'guardiao' ? 1 : ['duelista', 'senhor'].includes(e.tipo) ? .32 : .22 })); this.gente = this.outros.map(o => ({ x: o.e.x, z: o.e.z, r: o.r }));
    if (rede) { this.chao = rede.d.chao; this.luta = rede.d.luta; this.luta.lutadores[0].nome = apelido; this.luta.lutadores[1].nome = rede.nome; } else { this.chao = chaoDaLuta(c, K, [{ raio: fa ? .22 : .2, alto: .6 }, chefe ? { raio: .75, alto: 2.2 } : { raio: fb ? .22 : .2, alto: .6 }], () => this.gente, this.mal ? 7 : 0);
    this.luta = L.criarLuta({ semente: Math.random() * 1e9 | 0, centro: { x: c.x, z: c.z }, rumo, mundo: this.chao, a: { ...L.meuLutador(progresso), apelido }, b }); this.luta.lutadores.forEach(q => { this.chao.passo(q); }); } const l = this.luta.lutadores; this.especies = [l[0].sentimento, l[1].sentimento]; this.ents = [ea, eb]; ea.solto = eb.solto = true; ea.trilha.length = 0;
    this.fil = [false, chefe]; this.alt = [.48, 2.2]; this.raioV = [.27, .85]; this.vestida = [null, null]; this.evo.gira = [0, 0]; this.vestir(0); this.vestir(1); this.evo.preparar(); this.gv.preparar();
    this.dAz = this.vAz = 0; this.pit = chefe ? .3 : .38; this.al = null; this.tAz = 0; this.busca = { o: 0, pit: this.pit, aperto: 0 }; this.roda.some(); this.guardou = this.mato = false;
    { const [a, b] = this.chao.corpos; this.ladoT = Math.sign((a.x - b.x) * Math.cos(this.az) - (a.z - b.z) * S(this.az)) || -1; } this.quem = [eu, dono].map((e, i) => e && { e, i, raio: .27, alto: 1.3, v: 0, anda: false, volta: null, n: i * 7, longe: 0, posto: null }); this.quem.forEach(q => { if (q) q.posto = this.posto(q, true); }); this.trein = this.quem[0].posto; this.treinB = this.quem[1]?.posto || null;
    this.de = [ea, eb, eu, dono].map(e => e && { x: e.x, y: e.y, z: e.z, rumo: e.rumo });
    this.t = 0; this.fase = 'entrada'; this.congela = 0; this.lento = 1; this.ac = 0; this.tremor = 0; this.pose = [{}, {}]; this.av = [0, 0]; this.dor = [0, 0]; this.giro = [0, 0]; this.pend = {}; this.ordemT = 0; this.preparos = [null, null]; this.foco = 0; this.camM = null; this.vitoria = -1; this.primeira = primeira; this.licao = primeira ? 1 : 0; this.usou = new Set(); this.mov = { mx: 0, mz: 0, segurar: false }; this.tapa = [null, null]; this.reb = new Map(); this.andou = 0; this.tDica = 0; this.ativo = true; this.perigo = 0; this.res = null; this.calor = 0; this.sujo = false;
    const sx2 = L.barraXp(progresso), pa = L.painel(l[0]), pb = L.painel(l[1]); this.ui = this.c.ui; this.ui.abrirLuta({ ...pa, especie: ea.especie, xp: sx2.parte }, { ...pb, especie: chefe ? 'vazio' : b.especie, chefe: chefe || this.mal }, { fugir: b.tipo === 'selvagem' || this.mal || !!rede, sair: rede ? 'Desistir' : 'Fugir', ordem: o => Object.assign(this.pend, o) });
    this.tres.comecar(); if (this.mal) musica(b.especie); tensao(0); this.pe = 0; voz(ea.especie, 'oi'); setTimeout(() => voz(this.especies[1], 'oi'), 350); return new Promise(ok => { this.pronto = ok; });
  }
  desenho(i) { return this.c.desenhos.get(this.ents[i].id); }
  /** Põe na tela a forma que as regras dizem que o lutador tem agora. O guardião tem um corpo só: cresce. */
  vestir(i) {
    const f = this.luta.lutadores[i].forma, ja = this.vestida[i] !== null; if (this.vestida[i] === f) return; this.vestida[i] = f; const e = this.ents[i], d = this.desenho(i); if (this.chefe && i) { const furia = ja && f !== 'bolinha'; if (d) d.maior = furia ? 1.12 : 1; this.alt[1] = furia ? 2.46 : 2.2; return; }
    const c = corpoNaLuta(this.especies[i], f); this.fil[i] = f !== 'bolinha'; this.alt[i] = c.alt; this.raioV[i] = c.raio; e.forma = f; if (d) { d.maior = c.maior; if (ja) { d.maiorA = c.maior; d.trocar(e.especie, f, false); } }
  }
  mundo(l) { const c = this.centro, K = this.K; return { x: c.x + (l.x - c.x) * K, z: c.z + (l.z - c.z) * K }; }
  W(x, z) { const c = this.centro, K = this.K; return [c.x + (x - c.x) * K, c.z + (z - c.z) * K]; }
  meio(i) { const e = this.ents[i]; return [e.x, e.y + this.alt[i] * .55 + (this.pose[i].y || 0), e.z]; }
  /** Direção da câmera, para o analógico sair igual ao que se vê. */
  get giroCam() { return this.az + this.dAz; }
  /** Botões ficam guardados até o próximo passo; direção e botão segurado valem o que estiver agora. */
  ordenar(o) { if (!this.ativo || this.fase !== 'luta') return; this.mov = { mx: o.mx || 0, mz: o.mz || 0, segurar: !!o.segurar }; for (const k of ['golpe', 'desviar', 'defender', 'especial', 'evoluir', 'fugir']) if (o[k]) this.pend[k] = o[k]; }

  passo(dt) {
    if (!this.ativo) return; this.t += dt; const [ea, eb] = this.ents, eu = this.eu, sim = this.c.sim();
    if (this.fase === 'entrada') { // caminham até os lugares
      const q = Math.min(1, this.t / 1.25), k = M.smoothstep(q, 0, 1), l = this.luta.lutadores, alvo = [this.mundo(l[0]), this.mundo(l[1]), this.trein, this.treinB]; [ea, eb, eu, this.dono].forEach((e, i) => { const a = this.de[i], b = alvo[i]; if (!e || !b) return; const x0 = e.x, z0 = e.z; e.x = M.lerp(a.x, b.x, k); e.z = M.lerp(a.z, b.z, k); separar(e, i < 2 ? .15 : .27, i < 2 ? .3 : 1.3); const h = chao(e.x, e.z, e.y + .3), anda = Math.hypot(e.x - x0, e.z - z0) / dt, rf = q < .8 && anda > .4 ? Math.atan2(e.x - x0, e.z - z0) : i < 2 ? l[i].rumo : b.rumo; let d = rf - e.rumo; e.rumo += Math.atan2(S(d), Math.cos(d)) * .18; e.y = i < 2 && !this.fil[i] ? h + Math.abs(S(q * Math.PI * 4)) * .22 * (1 - q * .3) : h; e.vy = 0; e.vx = e.vz = 0; e.noChao = true; e.vxr = (e.x - x0) / dt; e.vzr = (e.z - z0) / dt; });
      if (q >= 1) { this.fase = 'luta'; this.pend = {}; eu.vxr = eu.vzr = 0; if (this.dono) this.dono.vxr = this.dono.vzr = 0; this.ui.nomeGrande('Lutar!', null, cores(ea.especie).c2, .8); som('confirma'); if (this.primeira) this.ui.dica(`Mova o seu Vinkou com <b>${this.ui.T.mover}</b>. Chegue perto para bater!`, 6, 'lado'); } return;
    }
    for (const q of this.quem) if (q) this.acompanhar(q, dt); this.outros.forEach((o, i) => { this.gente[i].x = o.e.x; this.gente[i].z = o.e.z; }); this.afastar();
    if (this.congela > 0) { this.congela -= dt; if (!this.rede) return; } if (this.rede && this.fase === 'luta') this.lento = 1; /* a paradinha do impacto é só na tela: o outro aparelho não para */ if (this.lento < .1 && (this.pend.desviar || this.pend.defender)) this.lento = 1; this.ac += this.lento; if (this.ac < 1) return; this.ac -= 1;
    if (this.fase === 'luta' && this.tres.passo(dt)) return; // a Mentira se misturou com as cópias: a luta espera
    if (this.fase === 'luta') {
      const l = this.luta.lutadores, o = this.pend; this.pend = {}; const p = L.painel(l[0]);
      for (const [k, q] of [['golpe', o.golpe], ['especial', o.especial && 'e']]) if (q) { const ok = k === 'golpe' ? p.golpes[q - 1]?.pronto >= 1 : p.vinculo >= 1; if (!ok && this.seguro !== q) { this.ui.apertou(q, false); som('nega'); } this.seguro = q; } if (!o.golpe && !o.especial) this.seguro = null; if (o.evoluir && p.evo !== null && p.evo < 1) { this.ui.apertou('v', false); som('nega'); }
      if (o.desviar) this.ui.apertou('d'); if (o.defender) this.ui.apertou('r'); this.ensinar(l); let ev; if (this.rede) ev = this.aoVivo(o); else { L.avancar(this.luta, [{ ...this.mov, ...o }]); ev = this.luta.eventos; } for (const e of ev) this.evento(e); this.vestir(0); this.vestir(1); if ((this.rede ? this.rede.d.fim : this.luta.fim) && this.fase === 'luta') { this.fase = 'fim'; this.tf = this.t; this.lento = .3; }
    } else if (this.fase === 'fim') { const q = this.t - this.tf; if (q > .55) this.lento = 1; if (q > (this.luta.fim.vencedor === null ? .5 : 2.1) && this.pronto) { const f = this.pronto; this.pronto = null; f(this.luta); } }
    this.luta.lutadores.forEach((l, i) => { const e = this.ents[i], v = this.rede?.d.desvio[i], [x, z] = this.W(l.x + (v?.x || 0), l.z + (v?.z || 0)), h = this.chao.corpos[i].y, dy = h - e.y; e.x = x; e.z = z; e.y = Math.abs(dy) > 1.6 ? h : dy > 0 ? e.y + dy * .5 : Math.max(h, e.y - 7 * dt); e.rumo = this.fase === 'fim' && i === this.vitoria ? e.rumo : l.rumo; e.vy = 0; e.noChao = true; });
  }
  /** Um passo do duelo com outra pessoa. Quem sai ou perde a ligação acaba sem vencedor. */
  aoVivo(o) {
    const d = this.rede.d, ui = this.ui; if (o.fugir) { if (this.t - this.tFuga < 3) { this.rede.desistir(); d.queda = true; } else { this.tFuga = this.t; ui.dica(`Aperte <b>${ui.T.fugir || 'Desistir'}</b> de novo para sair do duelo`, 3, 'lado'); } } if (d.desistiu) d.queda = true;
    if (d.queda) { d.fim = this.luta.fim = { vencedor: null, motivo: 'queda' }; return []; } const ev = d.passo({ ...this.mov, ...o, fugir: false }), espera = d.parado > 40; if (espera !== this.espera) { this.espera = espera; ui.dica(espera ? 'Esperando a outra pessoa...' : null, 10, 'lado'); }
    for (const [id, b] of this.bolas) if (this.luta.projeteis.some(p => p.id === id)) b.falta = 0; else if ((b.falta = (b.falta || 0) + L.DT) > .7) { b.fim(); this.bolas.delete(id); } return ev; // tiro que só existiu na aposta
  }
  /** Este ponto fica entre a câmera e os dois? Devolve para que lado sair (1 ou -1), ou 0. */
  naVista(x, z) { const m = this.camM; if (!m) return 0; const az = this.giroCam, s = S(az), c = Math.cos(az), X = x - m.x, Z = z - m.z, f = X * s + Z * c, l = X * c - Z * s, D = m.d; return f < .4 || f > D + .8 || Math.abs(l) > Math.max(.5, (D - f) * .62) + .3 ? 0 : Math.sign(l) || 1; }
  /** Onde a criança (0) ou o treinador rival (1) deve ficar: no fundo da cena, do seu lado, num chão bom e longe dos golpes. */
  posto(q, ja) {
    const [a, b] = this.ativo && this.fase === 'luta' ? this.ents : this.chao.corpos, az = this.giroCam, sx = S(az), cx = Math.cos(az), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, y = Math.max(a.y, b.y), fundo = Math.max(this.chefe ? 6 : 3.6, Math.abs((a.x - mx) * sx + (a.z - mz) * cx) + (this.chefe ? 3.4 : 2.5)), l = (q.i ? -1 : 1) * this.ladoT * (Math.abs((a.x - b.x) * cx - (a.z - b.z) * sx) * .3 + .9), outro = this.quem?.[1 - q.i]?.posto;
    const em = (F, D) => ({ x: mx + cx * D - sx * F, z: mz - sx * D - cx * F }), bom = (p, f = 1) => { const h = chao(p.x, p.z, y + .3), s = (this.chefe ? 3.2 : 1.7) * f; return Math.abs(h - y) < 1.8 && !this.naVista(p.x, p.z) && [a, b].every(e => Math.hypot(e.x - p.x, e.z - p.z) > s) && (!outro || Math.hypot(outro.x - p.x, outro.z - p.z) > 1) && this.gente.every(g => Math.hypot(g.x - p.x, g.z - p.z) > g.r + .4) && pisavel(p.x, p.z, Math.max(h, altura(p.x, p.z)), .3, 1.3); };
    const ideal = em(fundo, l); if (q.posto && !ja && Math.hypot(q.posto.x - ideal.x, q.posto.z - ideal.z) < 1.4 && bom(q.posto)) return q.posto; let p = null; const s = Math.sign(l);
    for (const f of [1, .6]) if (!p) for (const [F, D] of [[fundo, l], [fundo - .7, l + s], [fundo + 1, l], [fundo, l - s * 1.2], [fundo - 1.4, l + s * 1.8], [1.6, l + s * 2.6], [0, l + s * 3.4], [fundo + 1.6, l + s * 1.6], [1, l + s * 4.4], [0, l + s * 4.6], [.8, -l - s * 3], [.4, -l - s * 4.4], [5.5, 0], [7.5, 0], [0, 6 * s], [0, -6 * s], [0, 8 * s], [-5.5, l], [-7.5, 0], [-10, 0]]) { const t = em(F, D); if (bom(t, f)) { p = t; break; } }
    if (!p) { if (q.posto && !ja) return q.posto; p = { ...ideal, y }; separar(p, .4, 1.4); } p.y = chao(p.x, p.z, Math.max(y + .3, altura(p.x, p.z))); p.rumo = Math.atan2(mx - p.x, mz - p.z); return p;
  }
  acompanhar(q, dt) {
    const { e } = q, a = this.ents[q.i]; if (q.n++ % 12 === 0) { q.posto = this.posto(q); q.volta = q.anda ? rota(e, q.posto, q.raio, q.alto) : null; }
    const dx = q.posto.x - e.x, dz = q.posto.z - e.z, d = Math.hypot(dx, dz), x0 = e.x, z0 = e.z; q.anda = d > (q.anda ? .25 : 1); q.v += ((q.anda ? Math.min(6.4, 1 + d * 2) : 0) - q.v) * .14; let ux = 0, uz = 0;
    if (q.v > .05 && d > .02) { ux = q.volta ? q.volta.x : dx / d; uz = q.volta ? q.volta.z : dz / d; const k = Math.min(q.v * dt, q.volta ? 1 : d); andar(e, ux * k, uz * k, q.raio, q.alto); } else e.y = chao(e.x, e.z, e.y + .3);
    for (const f of this.ents) { const ax = e.x - f.x, az = e.z - f.z, D = Math.hypot(ax, az) || 1e-6; if (D < (this.chefe ? 2.2 : 1.2)) andar(e, ax / D * 3.2 * dt, az / D * 3.2 * dt, q.raio, q.alto); } // sai da frente dos dois
    const na = this.naVista(e.x, e.z); if (na) { const az = this.giroCam; andar(e, Math.cos(az) * na * 6.5 * dt, -S(az) * na * 6.5 * dt, q.raio, q.alto); } // nunca na frente da câmera
    q.longe = d > 7 ? q.longe + dt : 0; if (q.longe > 1.5) { this.c.magia.poeira(e.x, e.y, e.z, 8, 1); e.x = q.posto.x; e.z = q.posto.z; e.y = q.posto.y; q.longe = q.v = 0; this.c.magia.poeira(e.x, e.y, e.z, 8, 1); e.vxr = e.vzr = 0; return; } // ficou para trás de vez
    e.vx = e.vz = e.vy = 0; e.noChao = true; e.vxr = (e.x - x0) / dt; e.vzr = (e.z - z0) / dt; const v = Math.hypot(e.vxr, e.vzr); let r = (v > .6 ? Math.atan2(e.vxr, e.vzr) : Math.atan2(a.x - e.x, a.z - e.z)) - e.rumo; e.rumo += Math.atan2(S(r), Math.cos(r)) * (v > .6 ? .2 : .06);
  }
  /** Selvagem que não é desta luta sai de perto e não encosta em ninguém. */
  afastar() {
    const [a, b] = this.ents; for (const s of this.c.sim().entidades.values()) { if (s.tipo !== 'selvagem' || s === b || s.solto) continue; let p = a, d = 1e9; for (const e of [a, b, this.eu]) { const q = Math.hypot(s.x - e.x, s.z - e.z); if (q < d) { d = q; p = e; } }
      if (d > 5.5) { s.pausa = Math.max(s.pausa, .5); continue; } const r = Math.atan2(s.x - p.x, s.z - p.z); s.pausa = 1; if (d < 1.4) andar(s, S(r) * .05, Math.cos(r) * .05, .16, .3); if (s.noChao) { s.rumo = r; s.vx = S(r) * 3.4; s.vz = Math.cos(r) * 3.4; s.vy = 2.6; s.noChao = false; } }
  }
  /** Altura do que se vê debaixo dos golpes: chão, píer, pedra ou a tona da água. */
  piso(x, z) { const [a, b] = this.ents; return Math.max(chao(x, z, Math.max(a.y, b.y) + .1), nivelAgua(x, z)); }
  /** Primeira luta: mover, rolar e rebater, uma coisa por vez, com o tempo mais lento na hora certa. */
  ensinar(l) {
    if (!this.primeira || !this.licao) return; const T = this.ui.T, p = L.perigo(this.luta, l[0], l[1]), g = p && L.GOLPES[p.golpe], forte = g && !g.basico; this.tDica += L.DT;
    if (this.licao === 1) { if (Math.hypot(this.mov.mx, this.mov.mz) > .3) this.andou += L.DT; if (this.tDica > 2.2 && (this.andou > .4 || this.tDica > 6) && forte && p.t < .28) this.parar(2, `Lá vem golpe! Aperte <b>${T.desvia}</b> e uma direção para <b>rolar</b>!`); }
    else if (this.licao === 3 && this.tDica > 1.5 && forte && !g.semRebate && p.t < .2) this.parar(4, `Agora aperte <b>${T.rebate}</b> bem na hora para <b>rebater</b>!`);
  }
  parar(n, texto) { this.licao = n; this.lento = .06; this.tLicao = this.t; this.ui.dica(texto, 4, 'lado'); }
  seguir(texto) { this.licao++; this.tDica = 0; this.lento = 1; if (texto) this.ui.dica(texto, 5, 'lado'); }
  /** Fecha a luta e devolve tudo ao normal. */
  fechar() { this.tres.fim(); const longe = this.dono && !this.guardou && this.dono.x0 !== undefined && Math.hypot(this.dono.x - this.dono.x0, this.dono.z - this.dono.z0) > 7; this.guardou = true;
    if (longe) for (const e of [this.dono, this.eb]) { this.c.magia.brilhos(e.x, e.y + .4, e.z, 0xfff0b0, 14); const r = Math.atan2(this.eu.x - e.x0, this.eu.z - e.z0); let k = 2.5; while (k > .2 && !pisavel(e.x0 + S(r) * k, e.z0 + Math.cos(r) * k, chao(e.x0, e.z0, 50), .3, 1.3)) k -= .3; e.x = e.x0 + S(r) * Math.max(0, k); e.z = e.z0 + Math.cos(r) * Math.max(0, k); e.y = chao(e.x, e.z, chao(e.x0, e.z0, 50)); } // a luta foi parar longe: eles voltam para casa
    arrasto(null); this.ativo = false; this.rede = null; this.espera = false; for (const b of this.bolas.values()) b.fim(); this.bolas.clear(); for (const m of [...this.marcas, this.roda, ...this.escudos]) m.visible !== undefined ? m.visible = false : m.some(); this.ui.fecharLuta(); this.ui.escuro(false); this.evo.esconder(); this.gv.fim(); clearTimeout(this.tno); this.c.noite(0); this.ents.forEach((e, i) => { const d = this.c.desenhos.get(e.id), f0 = this.forma0[i]; if (d) { d.pose = null; d.humor = null; d.maior = 1; if (d.u?.uSil) d.u.uSil.value = d.u.uBrasa.value = 0; } if (this.chefe && i) return; if (e.forma !== f0) { e.forma = f0; d?.trocar?.(e.especie, f0, true); this.c.magia.brilhos(e.x, e.y + .3, e.z, MAGIA[this.especies[i]].luz, 18, .3); } d?.esquecer?.(); }); /* volta a ser bebê */ this.ea.solto = false; this.ea.trilha.length = 0; U.uArena.value.w = 0; }

  evento(e) {
    const { magia: g, ui } = this.c, i = e.lado, l = this.luta.lutadores, sent = i === undefined ? null : this.especies[i], gol = e.golpe ? L.GOLPES[e.golpe] : null, d = i === undefined ? null : this.c.desenhos.get(this.ents[i].id), m = i === undefined ? null : this.meio(i), novo = this.gv.tem(gol); this.gv.evento(e, gol); this.tres.evento(e);
    if (e.tipo === 'ordem') {
      const nome = e.ordem === 'desvia' ? 'Rola!' : gol.nome + '!', tr = i ? this.dono : this.eu;
      if (tr) { if (e.ordem !== 'especial') ui.balao(nome, tr.x, tr.y + (tr.alto || 1.45), tr.z, e.ordem === 'especial' ? 1.7 : 1.15); this.c.desenhos.get(tr.id)?.gesto?.(i ? 'chamar' : 'levantar'); }
      if (!i) { ui.apertou(e.ordem === 'desvia' ? 'd' : e.ordem === 'especial' ? 'e' : l[0].golpes.indexOf(e.golpe) + 1); this.usou.add(e.ordem === 'golpe' ? l[0].golpes.indexOf(e.golpe) + 1 : e.ordem); this.ordemT = .5; voz(sent, 'forte'); g.p.solta({ x: m[0], y: m[1] + .1, z: m[2], n: 7, vel: 1.4, sobe: 1.5, tam: .11, vida: .4, cor: 0xfff2b0, frame: F.faisca }); g.onda(m[0], this.ents[0].y, m[2], MAGIA[sent].luz, .55, .28); }
    } else if (e.tipo === 'evoluindo') this.evo.comecou(e); else if (e.tipo === 'evoluiu') this.evo.virou(e);
    else if (e.tipo === 'evoCheia') { if (!i) { som('vinculo'); g.brilhos(m[0], m[1], m[2], 0xffe15a, 24); g.onda(m[0], this.ents[0].y, m[2], 0xffe15a, 1.3, .6); if (this.c.dicaUma('evoluirNaLuta')) ui.dica(`A evolução está pronta! Aperte <b>${ui.T.evoluir}</b> para evoluir!`, 6, 'lado'); } }
    else if (e.tipo === 'formaVencida') { const a = L.vencerForma(this.progresso, this.ficha), n = a.filter(x => x.tipo === 'nivel').pop(); this.avisos.push(...a); this.formas++; this.c.salvar(); som('brilho'); const p = this.meio(0); ui.solta(`+${a[0].xp} de experiência!`, 'boa', p[0], p[1] + .6, p[2], 1.5); if (n) setTimeout(() => { if (this.ativo) { som('nivel'); ui.solta(`Nível ${n.nivel}!`, 'boa', p[0], p[1] + .85, p[2], 1.4); } }, 700); } // chefe: a experiência de cada forma vencida já fica com o jogador
    else if (e.tipo === 'preparo') {
      this.preparos[i] = { ...e, t: 0 }; if (!e.basico) som('preparo');
      if (!e.basico && gol.visual !== 'protecao' && i) { som('aviso'); ui.solta(e.semRebate ? 'Desvie!' : '!', e.semRebate ? 'alerta area' : 'alerta', m[0], m[1] + this.alt[1] * .75 + .2, m[2], e.dura + .15); }
      if (e.especial || gol.id === 'vazio4' || L.CHEFES[sent] && /4$/.test(gol.id)) { ui.nomeGrande(gol.nome, e.especial ? 'Golpe do Vínculo' : null, cores(sent).c2, 1.25, true); ui.escuro(true); this.c.noite(.62); clearTimeout(this.tno); this.tno = setTimeout(() => { this.c.noite(0); ui.escuro(false); }, 2100); this.foco = 1; this.focoI = i; abafar(1.6, .35); som('vinculo'); voz(sent, 'forte', 1.3); }
      if (this.chefe && i) { d.gestar(gol.visual === 'area' ? 'bater' : 'rugir', e.dura * 1.15); if (gol.id === 'vazio4') som('rugido'); }
    } else if (['investida', 'salto', 'golpe'].includes(e.tipo)) {
      this.preparos[i] = null; const forte = !e.basico; if (e.tipo !== 'golpe') som('investida'); if (forte && e.tipo === 'investida') voz(sent, 'forte');
      if (!novo && (gol.familia === 'bolaDeAr' || gol.visual === 'projetil')) { som('bola'); g.p.solta({ x: m[0] + e.dx * .25, y: m[1], z: m[2] + e.dz * .25, n: 10, ang: Math.atan2(e.dx, e.dz), abre: .7, vel: 2.6, tam: .2, fim: 1.5, vida: .3, cor: 0xffffff, frame: F.fumaca, adit: 0, alfa: .7 }); this.av[i] = -.14; }
      if (gol.visual === 'area') { const [x, z] = this.W(e.alvoX, e.alvoZ), r = e.raio * this.K; if (e.basico) { this.giro[i] = 1; g.onda(x, this.piso(x, z), z, 0xffffff, r + .25, .3); g.poeira(x, this.piso(x, z), z, 6, .7); } else if (!novo) this.areaForte(gol, sent, x, z, r, i); ui.escuro(false); }
      if (gol.visual === 'investida' && e.especial) ui.escuro(false); if (e.especial) this.foco = .35;
    } else if (e.tipo === 'escudo') { som('escudo'); g.onda(m[0], this.ents[i].y, m[2], MAGIA[sent].luz, .9, .5); g.p.solta({ x: m[0], y: m[1], z: m[2], n: 16, esp: .3, sobe: 1, tam: .16, vida: .8, cor: [MAGIA[sent].cor, MAGIA[sent].luz], frame: MAGIA[sent].det, adit: MAGIA[sent].brilha, gira: 4, orbita: { x: m[0], z: m[2], v: 4 } }); if (gol.rapido) g.p.solta({ x: m[0], y: m[1], z: m[2], n: 20, vel: 2, tam: .2, vida: .5, cor: 0xd0fff2, frame: F.risco }); this.preparos[i] = null; }
    else if (e.tipo === 'cura' && e.cura > 0) { som('cura'); g.cura(m[0], this.ents[i].y, m[2], sent in MAGIA && sent !== 'vazio' ? sent : 'esperanca'); ui.solta('+' + e.cura, 'cura', m[0], m[1] + .3, m[2]); }
    else if (e.tipo === 'impacto') this.impacto(e, gol, d);
    else if (e.tipo === 'choque') { const [x, z] = this.W(e.px, e.pz), y = this.piso(x, z) + .25; g.clarao(x, y, z, 0xffffff, 1.6, .25); g.onda(x, y - .2, z, 0xfff2b0, 1.3, .35); this.tremor = Math.max(this.tremor, .5); ui.solta('Bateram juntos!', 'txt', x, y + .5, z, 1); this.congela = .11; }
    else if (e.tipo === 'recuo') { this.preparos[i] = null; if (e.errou) { this.erro = i; som('errou'); g.poeira(m[0], this.ents[i].y, m[2], 5, .7); } if (this.escuroT !== 1) ui.escuro(false); }
    else if (e.tipo === 'tontura') { som('tonto'); ui.solta('Tonto!', 'txt', m[0], m[1] + .35, m[2], 1.1); }
    else if (e.tipo === 'desvio') { this.preparos[i] = null; som('desvia'); const q = MAGIA[sent]; g.poeira(m[0], this.ents[i].y, m[2], 6, .8); g.p.solta({ x: m[0], y: m[1], z: m[2], n: 8, ang: Math.atan2(-e.dx, -e.dz), abre: .5, vel: 2.4, tam: .3, vida: .35, cor: q.luz, frame: F.risco, alfa: .7 }); if (!i && this.licao === 2) this.seguir('Boa! Você pode rolar <b>quando quiser</b>, para qualquer lado.'); }
    else if (e.tipo === 'defesa') { this.preparos[i] = null; som('defesa'); this.tapa[i] ??= null; }
    else if (e.tipo === 'rebateu') this.rebateu(e, gol, sent, m);
    else if (e.tipo === 'aterrissou') { som('pouso'); g.poeira(m[0], this.ents[i].y, m[2], 9, .9); g.onda(m[0], this.ents[i].y, m[2], 0xfff0d0, .8, .3); }
    else if (e.tipo === 'esquivou') { if (e.forte) { ui.solta('Escapou!', 'txt', m[0], m[1] + .35, m[2]); } }
    else if (e.tipo === 'boaOrdem' && !i) { ui.solta({ desvio: 'Que desvio!', abertura: 'Na hora certa!', defesa: 'Defendeu!' }[e.motivo], 'boa', m[0], m[1] + .5, m[2], 1.2); som('brilho'); g.brilhos(m[0], m[1], m[2], 0x9dffb0, 10); }
    else if (e.tipo === 'vinculoCheio' && !i) { som('vinculo'); g.brilhos(m[0], m[1], m[2], MAGIA[sent].luz, 26); g.onda(m[0], this.ents[0].y, m[2], MAGIA[sent].luz, 1.4, .7); if (this.c.dicaUma('vinculo')) ui.dica(`O Vínculo encheu! Aperte <b>${ui.T.especial}</b> para o golpe especial!`, 6, 'lado'); }
    else if (e.tipo === 'sumiu') { const b = this.bolas.get(e.id); if (b) { if (e.rebatido) { const p = b.obj.position, y = this.piso(p.x, p.z), s = this.especies[e.de], f = gol.forca > 30 ? 1.7 : 1; g.impacto(p.x, y + .15, p.z, s, f); g.onda(p.x, y, p.z, MAGIA[s].luz, 1.2 * f, .4); g.poeira(p.x, y, p.z, 10, 1.1 * f); som('impacto', f); this.tremor = Math.max(this.tremor, .3 * f); if (f > 1) { som(s); g.poder(s, null, p.x, p.z, .55); } } else if (!b.bateu) { const p = b.obj.position; g.p.solta({ x: p.x, y: p.y, z: p.z, n: 8, vel: 1, tam: .18, vida: .4, cor: 0xffffff, frame: F.fumaca, adit: 0, alfa: .5 }); } b.fim(); this.bolas.delete(e.id); } }
    else if (e.tipo === 'fase') { som('rugido'); d.gestar('rugir', 1.3); this.tremor = 1.1; g.onda(m[0], this.ents[1].y, m[2], 0xc060ff, 6, .9); g.clarao(m[0], m[1], m[2], 0xb060ff, 5, .6); ui.nomeGrande('O Vazio ficou furioso!', null, '#5a2a8a', 1.4, true); this.furia = true; }
    else if (e.tipo === 'caiu') { som('cai'); voz(sent, 'ai', 1.2); this.vitoria = 1 - i; this.tremor = .8; }
    else if (e.tipo === 'fim') { this.vitoria = e.vencedor ?? -1; if (e.vencedor === 0) { setTimeout(() => { this.c.desenhos.get(this.ea.id)?.gestar('festa', 1.7); voz(this.ea.especie, 'feliz'); this.c.desenhos.get(this.eu.id)?.gesto?.('comemorar'); }, 800); } else if (e.vencedor === 1 && this.dono) setTimeout(() => this.c.desenhos.get(this.dono.id)?.gesto?.('comemorar'), 800); }
  }
  /** Tapa no poder: clarão, som seco, paradinha e a bola saindo para o lado. */
  rebateu(e, gol, sent, m) {
    const { magia: g, ui } = this.c, i = e.lado, de = this.especies[e.de], a = this.meio(e.de), f = e.forte ? 1 : .7, dx = a[0] - m[0], dz = a[2] - m[2], d = Math.hypot(dx, dz) || 1, x = m[0] + dx / d * this.raioV[i], z = m[2] + dz / d * this.raioV[i], y = m[1] + .05;
    this.tapa[i] = { t: 0, giro: e.giro }; this.congela = Math.max(this.congela, e.forte ? .11 : .06); this.tremor = Math.max(this.tremor, .45 * f); som('rebate', f); voz(sent, 'forte');
    g.clarao(x, y, z, 0xffffff, 2.1 * f, .16); g.clarao(x, y, z, MAGIA[de].luz, 1.5 * f, .3); g.p.solta({ x, y, z, n: 16 * f | 0, ang: Math.atan2(e.dx, e.dz), abre: .6, vel: 5.5, sobe: 1.6, tam: .3, vida: .3, cor: [0xffffff, MAGIA[de].luz], frame: F.risco, freia: 4 }); g.p.solta({ x, y, z, n: 8, vel: 2.6, sobe: 2.6, tam: .16, fim: .6, vida: .6, peso: 6, cor: [0xffe15a, 0xffffff], frame: F.estrela, adit: .3, gira: 8 });
    ui.solta('Rebateu!', 'boa rebateu', m[0], m[1] + this.alt[i] * .5 + .35, m[2], i ? .9 : 1.15); this.preparos[e.de] = null; const b = this.bolas.get(e.id); if (b) b.reb = b.obj.position.y;
    if (e.contato) { const D = this.c.desenhos.get(this.ents[e.de].id); D?.empurrao?.(-9); g.poeira(a[0], this.ents[e.de].y, a[2], 8, .9); }
    if (!i && this.licao === 4) { this.seguir('Isso! Rebater na hora certa enche muito o <b>Vínculo</b>.'); this.licao = 0; }
  }
  areaForte(gol, sent, x, z, r, i) {
    const g = this.c.magia, y = this.piso(x, z), q = MAGIA[sent]; som(sent in MAGIA ? sent : 'vazio'); this.tremor = Math.max(this.tremor, gol.especial || gol.forca > 30 ? .8 : .45);
    if (gol.especial || /4$/.test(gol.id) || gol.id === 'vazio3' || L.CHEFES[sent] && /3$/.test(gol.id)) { g.poder(sent, null, x, z, (gol.especial ? 1.15 : .9) * (this.chefe && i ? 1.5 : 1)); return; }
    g.onda(x, y, z, q.luz, r + .3, .5); g.clarao(x, y + .3, z, q.luz, 2, .35); this.giro[i] = 1;
    if (gol.id === 'coragem3') for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; g.p.solta({ x: x + S(a) * r * .8, y, z: z + Math.cos(a) * r * .8, n: 3, esp: .12, sobe: 2, tam: .4, fim: .3, vida: .6, espera: .2, rot: 0, cor: [0xff5a1e, 0xffa02e, 0xffd35a], frame: F.chama, orbita: { x, z, v: 5 } }); }
    else if (gol.id === 'alegria3') { this.c.ui.solta('HA HA HA!', 'forte', x, y + .8, z, 1); g.p.solta({ x, y: y + .3, z, n: 50, vel: 3.2, sobe: 3.4, peso: 6, tam: .15, vida: 1, cor: [0xffd23e, 0xff6fae, 0x5fd0ff, 0x9cf06a], frame: F.estrela, adit: .1, gira: 9 }); setTimeout(() => g.onda(x, y, z, 0xff9ad0, r, .5), 130); }
    else if (gol.id === 'sonho3') { g.p.solta({ x, y: y + .15, z, n: 40, esp: r, sobe: .5, tam: .9, fim: 1.7, vida: 1.5, espera: .3, cor: [0x6a48b8, 0x9a7ae0, 0x4a3090], frame: F.fumaca, adit: 0, alfa: .5, gira: 1 }); g.p.solta({ x, y: y + .3, z, n: 24, esp: r, espY: .3, sobe: .6, tam: .16, vida: 1.3, espera: .5, cor: [0xffffff, 0xfff0b0], frame: F.lua, adit: .6, gira: 1 }); }
    else { g.p.solta({ x, y: y + .2, z, n: 60, vel: 5, sobe: 1, tam: 1, fim: 2, vida: .8, cor: [0x3c3648, 0x6b6480, 0x9a92ad], frame: F.fumaca, adit: 0, alfa: .75 }); setTimeout(() => g.onda(x, y, z, 0xc9b8ff, r, .7), 120); }
  }
  impacto(e, gol, d) {
    const { magia: g, ui } = this.c, i = e.lado, de = e.de, [ax, ay, az] = this.meio(de), [vx, vy, vz] = this.meio(i), dist = Math.hypot(vx - ax, vz - az), corpo = gol.visual === 'investida' || gol.visual === 'salto', f = e.basico ? .62 : e.especial ? 1.7 : 1.05 + e.forca * .4, sent = e.sentimento;
    if (gol.visual === 'investida') this.av[de] = Math.min(this.chefe ? 1 : .55, Math.max(0, dist - this.raioV[0] - this.raioV[1] + .03));
    const x = vx - e.dx * this.raioV[i] * .8, z = vz - e.dz * this.raioV[i] * .8, y = this.chefe && i ? this.ents[1].y + .75 : vy; g.impacto(x, y, z, e.basico ? sent : sent, f * (this.chefe ? 1.25 : 1)); if (e.basico) som('impacto', .7); else som('impacto', 1 + e.forca);
    if (!corpo) for (const [id, b] of this.bolas) if (b.de === de) b.bateu = true;
    if (this.gv.tem(gol)) this.gv.bateu(e, gol); else if (e.especial && gol.visual !== 'area') { som(sent); g.poder(sent, null, vx, vz, 1.1); } else if (/4$/.test(gol.id) && gol.visual !== 'area') { som(sent); g.poder(sent, null, vx, vz, .85); }
    if (d) { d.u.uFlash.value = 1; if (d.empurrao) { d.empurrao(-(5 + f * 6)); const c = Math.cos(this.ents[i].rumo), s = S(this.ents[i].rumo); d.vdob.x += (e.dx * c - e.dz * s) * (3 + f * 3); d.vdob.y += (e.dx * s + e.dz * c) * (3 + f * 3); } else d.am = -.12 * f; } this.dor[i] = .28 + f * .12; this.pux = [e.dx, e.dz];
    const ad = this.c.desenhos.get(this.ents[de].id); if (corpo && ad?.empurrao) ad.empurrao(-8 * f); if (Math.random() < .6 || !e.basico) voz(this.especies[i], 'ai');
    this.congela = Math.max(this.congela, e.basico ? .045 : e.especial ? .15 : .085); this.tremor = Math.max(this.tremor, e.basico ? .16 : e.especial ? 1 : .5); ui.tremer(i);
    ui.solta('-' + e.dano, 'dano ' + (e.vantagem === 'forte' && !e.basico ? 'forte' : e.vantagem === 'fraco' ? 'fraco' : '') + (i ? '' : ' meu'), vx, vy + this.alt[i] * .5 + .12, vz, e.basico ? .75 : 1); if (!e.basico && e.vantagem !== 'normal' && !e.escudo && !e.defesa) ui.solta(e.vantagem === 'forte' ? 'Super forte!' : 'Quase não doeu', 'txt', vx, vy + this.alt[i] * .5 + .42, vz, .85); if (e.escudo || e.defesa) { if (e.defesa) ui.solta('Defendeu', 'txt', vx, vy + this.alt[i] * .5 + .4, vz, .8); som('fraco'); g.onda(vx, vy, vz, 0xbfe8ff, .7, .3); }
  }
  /** Pose de cada lutador conforme o que as regras dizem que ele está fazendo. */
  posar(i, dt) {
    const l = this.luta.lutadores[i], e = this.ents[i], d = this.c.desenhos.get(e.id); if (!d) return; const g = l.golpe ? L.GOLPES[l.golpe] : null, q = l.total ? 1 - l.t / l.total : 1, T = { amassa: 0, dobraX: 0, dobraZ: 0, rx: 0, rz: 0, y: 0, asa: 0, asaF: .18, braco: .25, av: 0 }, id = g?.id || '', t = this.t; let humor = 'bravo', rola = 0, ry = 0, tomba = null; const at = this.fase !== 'entrada';
    if (!at) { d.pose = null; d.humor = 'bravo'; return; } const ch = this.chefe && i;
    if (l.estado === 'preparo') {
      const forte = !g.basico; if (g.visual === 'projetil') { T.amassa = .10 + .2 * q; T.rx = -.38 * q; T.asa = .5; T.braco = .5; } else if (id === 'rolada') { rola = -q * q * 5; T.amassa = -.18; } else if (g.visual === 'area') { ry = -q * 1.3; T.amassa = -.2 * q; T.asa = .4; } else if (g.visual === 'protecao') { T.amassa = -.25 * q; } else { T.amassa = -.34 * Math.min(1, q * 1.6); T.rx = -.22 * q; T.av = -.16 * q; T.braco = -.3; } if (forte) { T.dobraX = S(t * 48) * .05 * q; T.y = g.especial ? .35 * q : 0; if (g.especial) ry = q * q * 12; }
    } else if (l.estado === 'investida') {
      if (id === 'rolada') { rola = t * 24; T.amassa = -.06; } else if (id === 'patada') { T.rx = -.5; T.y = .14; T.braco = .8; } else if (id === 'garra') { T.rx = .4; T.braco = 1.2; ry = S(t * 30) * .5; T.y = .05; } else if (id === 'punho') { T.rx = .35; T.braco = 1.7; ry = .5; } else { T.rx = 1.0; T.amassa = .2; T.y = .07; T.asa = -.4; if (g.especial || /4$/.test(id)) { rola = 0; ry = t * 22; T.y = .12; } }
    } else if (l.estado === 'salto') { const h = id === 'rasante' ? .75 : .95; T.y = S(q * Math.PI) * h * (this.fil[i] ? 1 : .85); T.amassa = q < .5 ? .22 : .05; T.rx = id === 'rasante' ? .35 : -.2 + q * .5; T.asa = id === 'rasante' ? .5 : .1; T.asaF = id === 'rasante' ? .6 : .2; if (id === 'pulo' && l.sentimento === 'alegria') rola = q * 6.283; }
    else if (l.estado === 'recuo') { const er = l.total > .4 || this.erro === i && l.total > .3; T.rx = -.3 * (1 - q); T.y = Math.max(0, S(q * Math.PI)) * .1; if (er) { T.rz = S(t * 16) * .16 * (1 - q); humor = 'triste'; } }
    else if (l.estado === 'tonto') { humor = 'tonto'; T.rz = S(t * 6) * .26; T.rx = Math.cos(t * 6) * .16; T.amassa = -.08; const [x, y, z] = this.meio(i); this.c.magia.estrelasTontas(x, y + this.alt[i] * .62, z, t); }
    else if (l.estado === 'desvio') { // bola rolando para o lado escolhido
      const co = Math.cos(l.rumo), si = S(l.rumo); tomba = { x: l.dirX * co - l.dirZ * si, z: l.dirX * si + l.dirZ * co, a: 6.283 * (1 - (1 - q) ** 1.5) }; T.amassa = this.fil[i] ? -.22 : -.08; T.y = S(q * Math.PI) * .07; T.asaF = 0; T.braco = 1; humor = 'feliz';
      this.po = (this.po || 0) + dt * 46; while (this.po > 1) { this.po--; const [X, , Z] = this.meio(i); this.c.magia.poeira(X, e.y, Z, 1, .75); }
    }
    else if (l.estado === 'defesa') { T.amassa = -.16; T.braco = 1.3; T.rx = -.12; T.asa = -.3; }
    else if (l.estado === 'caido') { humor = this.t - this.tf > .5 ? 'tonto' : 'dor'; T.rz = 1.25; T.amassa = -.12; T.y = -.02; T.asaF = 0; T.braco = 0; }
    else if (l.estado === 'fase') { T.amassa = .1; } else { const v = Math.hypot(l.vx, l.vz) * this.K, b = !this.fil[i], co = Math.cos(l.rumo), si = S(l.rumo); T.rz = M.clamp(-(l.vx * co - l.vz * si) * .05, -.2, .2); T.rx += M.clamp((l.vx * si + l.vz * co) * .035, -.12, .16); const ps = (this.pf ??= [0, 0]); ps[i] += dt * (5 + v * 4.5); if (b && v > .25) { const k = Math.abs(S(ps[i])); T.y = k * .13; T.amassa = k < .3 ? -.14 : .07; if (k < .12 && Math.random() < .3) this.c.magia.poeira(e.x, e.y, e.z, 1, .5); } else { T.amassa = S(t * 7 + i * 2) * .045; T.y = b ? Math.max(0, S(t * 5 + i * 2)) * .025 : 0; } T.rx += .06; }
    if (this.evo.pose(i, T, t)) { humor = 'bravo'; rola = ry = 0; tomba = null; }
    else if (!ch) { const r = this.gv.pose(i, T, l, g, q, dt); if (r !== null) { ry = r; rola = 0; } }
    if (L.EVOLUIR.ligado && !ch) ry += this.evo.virar(i, dt);
    if (this.fase === 'fim' && i === this.vitoria) { humor = 'feliz'; T.braco = .5; T.rx = 0; } if (this.dor[i] > 0) { this.dor[i] -= dt; if (humor !== 'tonto') humor = 'dor'; T.rx -= .3; T.y += this.fil[i] ? 0 : .05; }
    if (!i && this.ordemT > 0) { this.ordemT -= dt; if (l.estado === 'livre') { T.amassa += .16; T.y += .12; } }
    const tp = this.tapa[i]; if (tp) { // o tapa: filhote com a mão, bolinha com o corpo todo
      tp.t += dt / .3; if (tp.t >= 1) this.tapa[i] = null; else { const k = tp.t < .3 ? tp.t / .3 : 1 - (tp.t - .3) / .7, w = S(Math.min(1, tp.t * 1.25) * Math.PI); humor = 'bravo'; if (this.fil[i]) { ry += tp.giro * (tp.t < .45 ? -.9 + tp.t * 5 : 1.35 * (1 - tp.t) / .55); T.braco = 2.4 * k; T.rz = -tp.giro * .25 * w; T.y = .05 * w; } else { ry += tp.giro * 6.283 * (1 - (1 - tp.t) ** 2); T.rz = -tp.giro * .5 * w; T.y = .16 * w; T.amassa = .15; } } }
    if (this.giro[i] > 0) { this.giro[i] -= dt * 2.6; ry += (1 - Math.max(0, this.giro[i])) * 12.566; }
    const p = this.pose[i], k = 1 - Math.exp(-(l.estado === 'preparo' ? 20 : 26) * dt); for (const n in T) p[n] = (p[n] || 0) + (T[n] - (p[n] || 0)) * (n === 'av' ? 1 : k); this.av[i] *= Math.exp(-7 * dt); p.humor = humor; p.rola = rola; p.ry = ry; p.tomba = tomba;
    if (ch) { d.pose = { furia: this.furia && l.fase > 1 || l.fase > 1, amassa: p.amassa * .45, rx: p.rx * .35, rz: l.estado === 'caido' ? 0 : p.rz * .3, y: l.estado === 'caido' ? -.45 : Math.max(0, p.y) * .8, braco: l.estado === 'investida' ? 1 : 0, boca: l.golpe ? .6 : 0, dorme: l.estado === 'caido' }; } else { d.pose = { ...p }; }
    d.humor = null; const s = S(e.rumo), c = Math.cos(e.rumo), av = this.av[i] + (p.av || 0); e.ox = s * av; e.oz = c * av; const [x, y, z] = [e.x + e.ox, e.y + this.alt[i] * .5 + (p.y || 0), e.z + e.oz], mg = this.c.magia, ma = MAGIA[l.sentimento];
    // rastros e sinais no corpo
    if (l.estado === 'preparo' && !g.basico) { this.rp = (this.rp || 0) + dt * (g.especial ? 80 : 34); while (this.rp > 1) { this.rp--; mg.juntar(x, y, z, l.sentimento, 1, (g.especial ? 1.1 : .65) * (ch ? 2.4 : 1)); } }
    if (l.estado === 'investida' || l.estado === 'salto') { const fo = g.especial || /4$/.test(id); this.rt = (this.rt || 0) + dt * (g.basico ? 26 : fo ? 130 : 60); while (this.rt > 1) { this.rt--; mg.p.solta({ x, y, z, esp: this.alt[i] * .3, espY: this.alt[i] * .3, tam: (fo ? .42 : .2) * (ch ? 2 : 1), fim: .3, vida: fo ? .55 : .32, cor: g.basico ? [0xffffff, ma.luz] : [ma.cor, ma.luz], frame: Math.random() < (g.basico ? 0 : .65) ? ma.det : F.bola, adit: g.basico ? .5 : Math.max(.2, ma.brilha), gira: 6, alfa: g.basico ? .5 : 1 }); } if (Math.random() < .25 && l.estado === 'investida') mg.poeira(x, e.y, z, 1, .6); }
    if (l.queima > 0 && Math.random() < .35) mg.p.solta({ x, y: y - .05, z, esp: .15, sobe: 1.2, tam: .18, vida: .4, rot: 0, cor: [0xff6a1e, 0xffc04a], frame: F.chama }); if (l.lento > 0 && Math.random() < .2) mg.p.solta({ x, y: e.y + .05, z, esp: .3, sobe: .3, tam: .14, vida: .6, cor: 0xbfe0ff, frame: F.neve, adit: .3 }); if (l.rapido > 0 && Math.random() < .3) mg.p.solta({ x, y, z, esp: .25, espY: .2, tam: .25, vida: .3, cor: 0xd0fff2, frame: F.risco, alfa: .6 });
    const es = this.escudos[i], guarda = l.estado === 'defesa' && !this.tapa[i], on = l.escudo > 0 ? 1 : guarda ? .5 : 0; es.material.uniforms.op.value += (on - es.material.uniforms.op.value) * (1 - Math.exp(-12 * dt)); es.visible = es.material.uniforms.op.value > .02; if (es.visible) { es.material.uniforms.cor.value.set(l.escudo > 0 ? ma.luz : l.rebate > 0 ? 0xfff2a0 : 0x9fc8ff); es.position.set(e.x, e.y + this.alt[i] * .5, e.z); es.scale.setScalar(this.alt[i] * (l.escudo > 0 ? .85 : .7) * (1 + S(t * 5) * .03)); }
  }
  /** Chefe: a música aperta a cada forma nova e com a vida baixa; quem tem pé pisa, quem flutua sopra. */
  sonsDoChefe(dt) {
    if (!this.chefe && !this.mal) return; const l = this.luta.lutadores[1], id = this.chefe ? 'guardiao' : this.especies[1], falta = 1 - Math.max(0, l.vida / l.vidaMax), n = Math.max(0, L.FORMAS.indexOf(l.forma)), d = this.desenho(1), v = dt && this.fase !== 'fim' && l.estado !== 'caido' ? d?.v || 0 : 0;
    if (this.fase === 'luta') tensao(this.chefe ? (l.fase > 1 ? .62 : 0) + falta * (l.fase > 1 ? .38 : .45) : (n + falta * .74) * .95 / L.formasDoChefe(this.eb.especie) + (n > L.formasDoChefe(this.eb.especie) - 2 && falta > .65 ? .1 : 0)); else if (this.fase === 'fim') tensao(0);
    if (L.CHEFES[id]?.flutua) { arrasto(id, v, n / 4); return; } if (v < .35) return; const pe = this.chefe || this.fil[1] ? Math.floor((d.fase || 0) / Math.PI + .5) : Math.floor((this.pf?.[1] || 0) / Math.PI); if (pe !== this.pe) { this.pe = pe; pisada(id, this.chefe ? 1 : n * .2); }
  }
  quadro(dt) {
    if (!this.ativo) return; const v = this.congela > 0 ? dt * .12 : dt * Math.max(.25, this.lento), l = this.luta.lutadores; this.posar(0, v); this.posar(1, v); this.evo.quadro(v); this.gv.quadro(v); this.tres.quadro(dt); this.sonsDoChefe(dt);
    this.calor = Math.min(1, this.calor + dt * 1.4) * (this.fase === 'fim' && this.t - this.tf > 1.2 ? .9 : 1); { const [a, b] = this.ents, u = U.uArena.value, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, r = Math.max(this.chefe ? 7 : 4.6, Math.hypot(a.x - b.x, a.z - b.z) / 2 + 2.6), k = this.mato ? 1 - Math.exp(-5 * dt) : 1; this.mato = true; u.set(u.x + (x - u.x) * k, u.y + (z - u.y) * k, u.z + (r - u.z) * k, Math.min(1, this.calor)); } // o mato abaixa em volta deles
    // avisos de golpe no chão
    let perigo = false; this.preparos.forEach((p, i) => { const m = this.marcas[i]; if (!p || l[i].estado !== 'preparo' || p.basico || p.visual === 'protecao') { m.some(); return; } const [x, z] = this.W(l[i].alvoX, l[i].alvoZ), r = Math.max(.42, p.raio * this.K + (p.visual === 'area' ? .12 : .3)), q = 1 - l[i].t / l[i].total; if (i) perigo = true; m.por(x, z, r, i ? p.semRebate ? 0xa02cff : 0xff3a1c : MAGIA[this.especies[0]].luz, q, i ? .9 : .4); });
    const am = this.fase === 'luta' && L.perigo(this.luta, l[0], l[1]), ga = am && L.GOLPES[am.golpe], agora = am && !ga.basico && !ga.semRebate && am.t < .3; for (const t of this.luta.projeteis) if (!t.rebatido && t.de === 1) perigo = true; if (l[1].estado === 'investida' && l[1].golpe && !L.GOLPES[l[1].golpe].basico) perigo = true;
    if ((this.licao === 2 || this.licao === 4) && this.t - this.tLicao > 5) { this.seguir(); if (this.licao > 4) this.licao = 0; }
    for (const p of this.luta.projeteis) { let b = this.bolas.get(p.id); if (!b) { const g = L.GOLPES[p.golpe], s = this.especies[p.de]; b = this.gv.projetil(p, g, s) || new BolaDeAr(this.c.magia, s, Math.max(.13, p.raio * this.K * (g.familia ? .75 : .8))); b.de = p.de; b.q = { ...b.q, det: g.familia ? SOPRO[s] : b.q.det }; this.c.cena.add(b.obj); this.bolas.set(p.id, b); } const [x, z] = this.W(p.x, p.z), a = this.alt[p.de]; const re = p.rebatido ? 1 - p.resta / p.voo : 0, pi = this.piso(x, z); b.pi = b.pi === undefined ? pi : b.pi + (pi - b.pi) * (1 - Math.exp(-14 * v)); const y = b.pi; b.atualizar(x, b.reb !== undefined ? y + .1 + (b.reb - y) * (1 - re) + S(re * Math.PI) * 1.1 : y + (this.chefe && p.de ? .8 - Math.min(.45, b.t) : Math.max(.2, a * .5)), z, Math.atan2(p.dx, p.dz), v); }
    if (this.fase === 'luta' || this.fase === 'fim') this.ui.atualizarLuta(painel(l[0]), painel(l[1]), dt, { perigo, agora, brilha: this.primeira && this.fase === 'luta' ? !this.usou.has(1) ? 1 : !this.usou.has(2) ? 2 : 0 : 0 }); else this.ui.atualizarLuta(painel(l[0]), painel(l[1]), dt, {});
  }
  camera(cam, dt) {
    const [a, b] = this.ents, t = this.t, big = this.chefe, sep = Math.hypot(a.x - b.x, a.z - b.z), fil = this.fil[0] || this.fil[1], alto = Math.max(.7, this.alt[0], big ? 0 : this.alt[1]) - .7; this.foco = Math.max(0, this.foco - dt * (this.foco > .5 ? .35 : 1.3)); let w = .44, dist = big ? 4.3 + sep * .72 : (fil ? 1.95 : 1.6) + sep * .66, py = big ? .85 : fil ? .28 + alto * .4 : .12;
    if (big) { const q = ((a.x - b.x) * S(this.giroCam) + (a.z - b.z) * Math.cos(this.giroCam)) / (sep || 1); w = q > 0 ? M.lerp(.44, .2, q) : M.lerp(.44, .62, -q); } // de costas para a tela, o pequeno não some atrás dos botões
    if (this.foco > 0) { const k = M.smoothstep(this.foco, 0, .5); w = M.lerp(.44, this.focoI ? .82 : .18, k); dist *= 1 - .26 * k; } if (this.fase === 'fim' && this.vitoria >= 0) { const k = M.smoothstep(this.t - this.tf, .5, 1.5); w = M.lerp(.44, this.vitoria ? .85 : .12, k); dist *= 1 - .22 * k; }
    { // distância para os dois caberem na tela, acima dos botões
      const az = this.giroCam, pit = this.pit, sx = S(az), cx = Math.cos(az), q = this.camM, tx = q?.x ?? a.x + (b.x - a.x) * w, tz = q?.z ?? a.z + (b.z - a.z) * w, asp = cam.aspect * .404 * (this.c.modo() === 'toque' ? .62 : .8); let d = big ? dist : 0;
      for (const e of [a, b]) { const X = e.x - tx, Z = e.z - tz, c = X * sx + Z * cx, l = Math.abs(X * cx - Z * sx) + .3; d = Math.max(d, c * Math.cos(pit) + l / asp, c > 0 ? c * Math.cos(pit) + (c * S(pit) + (big ? .7 : .1)) / .2 : 0); } if (this.fase !== 'fim' && this.foco <= 0) dist = d; else dist = Math.max(dist, d * .85); }
    const x = a.x + (b.x - a.x) * w, z = a.z + (b.z - a.z) * w, y = M.lerp(a.y, b.y, w) + py, k = 1 - Math.exp(-3.6 * dt), kp = 1 - Math.exp(-(this.foco > 0 || this.fase !== 'luta' ? 3.6 : 6) * dt); this.camM ??= { x, y, z, d: dist + 1.6 }; const m = this.camM; m.x += (x - m.x) * kp; m.z += (z - m.z) * kp; m.y += (y - m.y) * k; { const D = Math.min(big ? 11.5 : 7.6 + alto * 2, Math.max(big ? 5.2 : fil ? 2.9 + alto * 3.2 : 2.5, dist)) - m.d; m.d += D * (D > 0 ? 1 - Math.exp(-6.5 * dt) : k * .6); }
    // se um esconde o outro, contorna bem devagar, e só com o analógico solto: a direção nunca muda no meio do movimento
    { const wr = v => Math.atan2(S(v), Math.cos(v)), rel = wr(this.az + this.dAz - Math.atan2(b.x - a.x, b.z - a.z)), falta = wr(Math.sign(rel || -1) * (Math.PI / 2 + .3) - rel), parado = Math.hypot(this.mov.mx, this.mov.mz) < .1; let q = this.fase === 'luta' && parado && Math.abs(falta) > .75 ? Math.sign(falta) * .4 : 0, freio = parado ? 2.5 : 14;
      if ((this.tAz -= dt) <= 0) { this.tAz = .16; const c = S(this.giroCam), s = Math.cos(this.giroCam), X = a.x - b.x, Z = a.z - b.z; this.busca = this.procurar(m, big ? X * c + Z * s < -.6 && Math.abs(X * s - Z * c) < 1.9 ? .72 : .3 : .38); } /* atrás do guardião: olha mais de cima */ const bu = this.busca; if (bu.o) { q = Math.sign(bu.o) * Math.min(M.lerp(.45, 1.35, bu.aperto), Math.abs(bu.o) * 2); freio = 4; } this.pit += (bu.pit - this.pit) * (1 - Math.exp(-(bu.aperto > .5 ? 6 : 3) * dt)); // casa, morro ou tronco na frente: a câmera sobe e contorna devagar
      this.vAz += (q - this.vAz) * (1 - Math.exp(-freio * dt)); this.dAz += this.vAz * dt; }
    const az = this.giroCam, pit = this.pit, dx = S(az) * Math.cos(pit), dz = Math.cos(az) * Math.cos(pit), dy = S(pit), o = this.origem(m); let al = alcance(o.x, o.y, o.z, dx, dy, dz, m.d);
    for (let t = Math.min(.2, al); ; t = Math.min(t + .2, al)) if (parede(o.x + dx * t, o.z + dz * t)) { al = Math.max(.02, t - .35); break; } else if (t >= al) break; // encostado na parede: a linha não a atravessa
    const livre = al; this.al = al = this.al === null || al < this.al ? al : this.al + (al - this.al) * (1 - Math.exp(-3 * dt));
    for (const c of perto(o.x + dx * al, o.z + dz * al, 1.2, lista)) { if (c.r === undefined || c.cam === 1 || c.y1 < o.y + dy * al - .3) continue; const R = c.r + .32, ox = o.x - c.x, oz = o.z - c.z; if (Math.hypot(ox + dx * al, oz + dz * al) >= R) continue; const A = dx * dx + dz * dz, B = ox * dx + oz * dz, D = B * B - A * (ox * ox + oz * oz - R * R); if (D > 0) { const t = (-B - Math.sqrt(D)) / A, u = (-B + Math.sqrt(D)) / A + .02; al = t < .05 || u - al < al - t && u < livre ? u : t; } } // nunca dentro de um tronco
    if (parede(o.x + dx * al, o.z + dz * al)) al = Math.min(al, livre);
    // sem espaço para trás: sobe e olha de cima, em vez de grudar nos dois
    const aperta = Math.max(0, (big ? 4.2 : 2.3) - al) * .95, sobe = aperta > .02 ? Math.max(0, alcance(o.x + dx * al, o.y + dy * al - .5, o.z + dz * al, 0, 1, 0, aperta + .8) - .85) : 0;
    this.tremor = Math.max(0, this.tremor - dt * 2.4); const tr = this.tremor ** 2 * (big ? .13 : .075), n = q => S(t * 71 + q) * .6 + S(t * 113 + q * 2.3) * .4; cam.position.set(o.x + dx * al + n(1) * tr, o.y - .15 + dy * al + sobe + n(2) * tr, o.z + dz * al + n(3) * tr); const ol = M.clamp(aperta / 3, 0, .7); cam.lookAt(M.lerp(m.x, a.x, ol) + n(4) * tr * .6, M.lerp(m.y + (big ? .1 : -m.d * .055), a.y + .2, ol) + n(5) * tr * .6, M.lerp(m.z, a.z, ol)); cam.rotateZ(n(6) * tr * .25); U.uAlvo.value.set(m.x, m.y + .2, m.z); this.tres.camera(cam); return this.gv.lente(cam, 44, dt);
  }
  /** De onde sai a linha da câmera: o meio dos dois, a não ser que uma casa ou um morro esteja bem ali. */
  origem(m) { const [a, b] = this.ents, y = m.y + .5; for (const p of [m, { x: M.lerp(a.x, m.x, .5), z: M.lerp(a.z, m.z, .5) }]) if (!parede(p.x, p.z) && altura(p.x, p.z) < y + .6) return { x: p.x, y: Math.max(y, altura(p.x, p.z) + .45), z: p.z }; return { x: a.x, y: a.y + .6, z: a.z }; }
  /** A vista está fechada? Procura perto daqui um ângulo aberto. Devolve quanto girar, a inclinação e o aperto (0 a 1). */
  procurar(m, base) {
    const o = this.origem(m), d = m.d, az = this.giroCam, vista = (g, p) => { const dx = S(az + g) * Math.cos(p), dz = Math.cos(az + g) * Math.cos(p); let v = alcance(o.x, o.y, o.z, dx, S(p), dz, d) / d; for (const c of perto(o.x + dx * d / 2, o.z + dz * d / 2, d / 2 + .6, lista)) { if (c.r === undefined || c.cam) continue; const t = M.clamp(((c.x - o.x) * dx + (c.z - o.z) * dz) / (dx * dx + dz * dz), 0, d), q = Math.hypot(o.x + dx * t - c.x, o.z + dz * t - c.z); if (q < c.r + .35 && t > .6 && c.y1 > o.y + S(p) * t - .15) v -= .22; }
      const X = o.x + dx * d, Y = o.y + S(p) * d, Z = o.z + dz * d; for (const [e, peso] of [[this.ents[0], .5], [this.ents[1], .2]]) { const y = e.y + .45, D = Math.hypot(X - e.x, Y - y, Z - e.z) || 1; v -= peso * (1 - alcance(e.x, y, e.z, (X - e.x) / D, (Y - y) / D, (Z - e.z) / D, D) / D); } return v; }; // e os dois precisam aparecer
    const v0 = vista(0, base); if (v0 > .85) return { o: 0, pit: base, aperto: 0 }; let nota = Math.max(v0, vista(0, this.pit)) + .06, r = { o: 0, pit: v0 >= nota - .07 ? base : this.pit }, ant = Math.sign(this.busca.o);
    for (const p of [base, .6, .85, 1.1]) for (const g of [0, .3, -.3, .6, -.6, .95, -.95, 1.35, -1.35, 1.8, -1.8]) { const n = Math.min(.95, vista(g, p)) - Math.abs(g) * .16 - (p - base) * .22 + (ant && Math.sign(g) === ant ? .1 : 0); if (n > nota) { nota = n; r = { o: g, pit: p }; } }
    r.aperto = M.clamp((.7 - v0) / .35, 0, 1); return r;
  }
}
