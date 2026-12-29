// As três Mentiras. No começo da luta, e toda vez que ela muda de forma, a Mentira se mistura com duas cópias.
// O jeito de descobrir: o salão é um espelho, e só a de verdade tem reflexo no chão. Ande até uma e use qualquer ataque.
// Acertou: ela fica tonta. Errou: a cópia quebra, dói um pouquinho e dá para tentar de novo. Nada disto entra nas regras da luta (src/luta/), que ficam paradas enquanto a pessoa procura.
import * as THREE from 'three';
import { chao } from './regras/colisao.js';
import { U } from './visual/materiais.js';
import { F } from './visual/magia.js';
import { Vinkou } from './visual/vinkou.js';
import { som, voz } from './som.js';
const S = Math.sin, C = Math.cos, M = THREE.MathUtils, volta = d => Math.atan2(S(d), C(d));
export const TRES = { gira: 1.9, tempo: 14, tonta: 2.6, dano: .06, alcance: 1.55, anda: 3.6 };
const FALAS = ['Sou eu, juro!', 'Não, sou eu!', 'Confia em mim!'];

export class TresMentiras {
  constructor(k) { this.k = k; this.liga = false; this.modo = null; this.w = 0; this.falsas = []; }
  /** Começo de qualquer luta: só serve para a da Mentira. */
  comecar() {
    const k = this.k; this.liga = !!k.mal && k.especies[1] === 'mentira'; this.modo = null; this.w = 0; this.quer = this.liga; this.desde = 0; this.erros = 0; if (!this.liga) return;
    this.marca ??= k.c.magia.marca(0); while (this.falsas.length < 2) { const v = new Vinkou(); v.obj.visible = false; this.falsas.push({ v, e: { especie: 'mentira', forma: 'bolinha', noChao: true, vy: 0, x: 0, y: 0, z: 0, rumo: 0 }, viva: false }); } for (const f of this.falsas) { k.c.cena.add(f.v.obj); f.v.trocar('mentira', 'bolinha', false); }
  }
  evento(e) { if (this.liga && e.tipo === 'evoluiu' && e.lado === 1 && e.ultima) { this.quer = true; this.desde = 0; } }
  fim() { this.parar(); this.liga = this.quer = false; this.w = 0; for (const f of this.falsas) { f.v.obj.removeFromParent(); f.v.esquecer(); } }
  parar() { if (this.k.ents) this.k.ents[1].semReflexo = false; if (this.modo) this.k.pend = {}; this.modo = null; this.marca?.some(); for (const f of this.falsas) { f.viva = false; f.v.obj.visible = false; } }
  /** A de verdade e as cópias que ainda estão em pé. */
  get todas() { return [{ e: this.k.ents[1], vale: true, viva: true, ...this.real }, ...this.falsas]; }

  /** Um passo. true: as regras da luta esperam. */
  passo(dt) {
    if (!this.liga) return false; const k = this.k, [a, b] = k.luta.lutadores;
    if (!this.modo) { if (!this.quer || k.luta.fim) return false; this.desde += dt; const calmo = l => l.evoT <= 0 && ['livre', 'recuo', 'defesa'].includes(l.estado); if (this.desde < .5 || !calmo(b) || !(calmo(a) || a.estado === 'tonto')) return false; this.iniciar(); return true; }
    const p = k.pend; k.pend = {}; if (p.fugir) { this.parar(); k.pend = { fugir: p.fugir }; this.volta(); return false; }
    this.t += dt; const [ea, eb] = k.ents, c = k.centro;
    if (this.modo === 'gira') {
      const q = Math.min(1, this.t / TRES.gira), w = M.smootherstep(q, 0, 1), abre = M.smoothstep(q, .0, .3), junta = 1 - M.smoothstep(q, .55, 1); ea.x = M.lerp(this.de.x, this.meu.x, w); ea.z = M.lerp(this.de.z, this.meu.z, w); this.pisar(ea);
      for (const o of this.todas) { const g = o.giro + (1 - w) * 13, r = 1.35 * abre * junta, s = this.lugares[o.vaga], x = M.lerp(this.meio.x, s.x, 1 - junta) + S(g) * r, z = M.lerp(this.meio.z, s.z, 1 - junta) + C(g) * r, k2 = o.vale ? M.smoothstep(q, 0, .2) : 1; o.e.x = M.lerp(this.dela.x, x, k2); o.e.z = M.lerp(this.dela.z, z, k2); this.pisar(o.e); o.e.rumo += volta(Math.atan2(ea.x - o.e.x, ea.z - o.e.z) - o.e.rumo) * .3; }
      if (q >= 1) { this.modo = 'escolhe'; this.t = this.pausa = 0; eb.semReflexo = false; this.fala = 0; som('brilho'); for (const o of this.todas) k.c.magia.onda(o.e.x, o.e.y, o.e.z, 0xcff4ff, 1.1, .5); k.ui.dica(k.c.dicaUma('tresMentiras') ? '<span>Só uma é de verdade: olhe o <b>chão de espelho</b>!<br>Ande até ela e use um <b>ataque</b>.</span>' : '<span>Qual é a de verdade? Olhe o <b>chão</b>!</span>', 7, 'lado'); }
      return true;
    }
    // procurando: a pessoa anda, elas falam
    const m = k.mov, f = Math.min(1, Math.hypot(m.mx, m.mz)); if (f > .08) { ea.x += m.mx * TRES.anda * dt; ea.z += m.mz * TRES.anda * dt; ea.rumo += volta(Math.atan2(m.mx, m.mz) - ea.rumo) * .25; const d = Math.hypot(ea.x - c.x, ea.z - c.z); if (d > 4.6) { ea.x = c.x + (ea.x - c.x) / d * 4.6; ea.z = c.z + (ea.z - c.z) / d * 4.6; } }
    let perto = null, md = TRES.alcance + k.raioV[1] * .6; for (const o of this.todas) { if (!o.viva) continue; const dx = ea.x - o.e.x, dz = ea.z - o.e.z, d = Math.hypot(dx, dz) || 1e-3, R = .5 + k.raioV[1] * .7; if (d < R) { ea.x = o.e.x + dx / d * R; ea.z = o.e.z + dz / d * R; } if (d < md) { md = d; perto = o; } o.e.rumo += volta(Math.atan2(dx, dz) - o.e.rumo) * .08; } this.pisar(ea);
    if (perto && f <= .08) ea.rumo += volta(Math.atan2(perto.e.x - ea.x, perto.e.z - ea.z) - ea.rumo) * .15; this.alvo = perto;
    if (this.fala < 3 && this.t > .5 + this.fala * 1.5) { const v = this.todas.filter(o => o.viva), o = v.find(o => o.vaga === this.fala); if (o) { k.ui.balao(FALAS[this.fala], o.e.x, o.e.y + k.alt[1] + .25, o.e.z, 1.35); voz('mentira', 'oi', 1.1); } this.fala++; }
    this.pausa -= dt; if ((p.golpe || p.especial) && this.pausa <= 0) { this.pausa = .45; if (perto) this.bater(perto); else { som('nega'); k.ui.dica('Chegue mais perto de uma delas!', 2, 'lado'); } } else if (this.t > TRES.tempo) { k.ui.solta('Escapou!', 'txt', eb.x, eb.y + k.alt[1] * .8, eb.z, 1.2); som('errou'); this.quebrar(); this.volta(); this.parar(); }
    return true;
  }
  pisar(e) { e.y = chao(e.x, e.z, e.y + .4); }
  iniciar() {
    const k = this.k, c = k.centro, [ea, eb] = k.ents, az = k.giroCam, sx = S(az), cx = C(az), R = 2.35 + k.raioV[1] * .5, em = (f, l) => ({ x: c.x + sx * f + cx * l, z: c.z + cx * f - sx * l }); this.modo = 'gira'; this.t = 0; this.quer = false; k.pend = {}; k.preparos = [null, null]; k.marcas.forEach(m => m.some()); for (const b of k.bolas.values()) b.fim(); k.bolas.clear(); k.luta.projeteis.length = 0;
    this.az = az; this.meio = em(-1.2, 0); this.lugares = [em(-.9, -R), em(-1.5, 0), em(-.9, R)]; this.meu = em(2.5, -.95); this.de = { x: ea.x, z: ea.z }; this.dela = { x: eb.x, z: eb.z }; eb.semReflexo = true; const v = [0, 1, 2].sort(() => Math.random() - .5), g = Math.random() * 6; const forma = eb.forma;
    this.real = { vaga: v[0], giro: g }; this.falsas.forEach((f, i) => { f.vaga = v[i + 1]; f.giro = g + (i + 1) * 2.094; f.viva = true; Object.assign(f.e, { x: eb.x, y: eb.y, z: eb.z, rumo: eb.rumo, forma }); f.v.obj.visible = true; f.v.ant = null; });
    som('vira'); voz('mentira', 'forte', 1.2); k.c.magia.clarao(eb.x, eb.y + k.alt[1] * .5, eb.z, 0xdff6ff, 2.6, .35); this.cacos(eb, 30); k.ui.nomeGrande('Três Mentiras!', 'só uma é de verdade', '#2f8ba8', 1.5, true);
  }
  cacos(e, n = 22) { const k = this.k; k.c.magia.p.solta({ x: e.x, y: e.y + k.alt[1] * .5, z: e.z, n, esp: k.alt[1] * .25, vel: 3.2, sobe: 2.2, peso: 6, tam: .17, vida: .9, cor: [0xdff6ff, 0x9fe8f4, 0xffa3cf, 0xffe39a], frame: F.pedra, adit: .35, gira: 9 }); }
  quebrar() { for (const f of this.falsas) if (f.viva) { this.cacos(f.e); f.viva = false; f.v.obj.visible = false; } }
  /** Devolve os lugares às regras da luta, para ela seguir de onde todos estão. */
  volta() { const k = this.k, c = k.centro; k.luta.lutadores.forEach((l, i) => { const e = k.ents[i], o = k.ents[1 - i]; l.x = c.x + (e.x - c.x) / k.K; l.z = c.z + (e.z - c.z) / k.K; l.vx = l.vz = l.ex = l.ez = 0; l.rumo = Math.atan2(o.x - e.x, o.z - e.z); if (!['livre', 'tonto'].includes(l.estado)) { l.estado = 'livre'; l.t = l.total = 0; l.golpe = null; } k.chao.passo(l); }); }
  bater(o) {
    const k = this.k, { magia: g, ui } = k.c, [a, b] = k.luta.lutadores, ea = k.ents[0], y = o.e.y + k.alt[1] * .5; som('impacto', 1.1); k.tremor = Math.max(k.tremor, .6); g.clarao(o.e.x, y, o.e.z, 0xffffff, 1.8, .2);
    if (o.vale) {
      this.quebrar(); this.volta(); this.parar(); b.estado = 'tonto'; b.t = b.total = TRES.tonta; b.golpe = null; b.ordem = null; b.mandado = false; b.firme = TRES.tonta + 1.5; som('brilho'); k.evento({ tipo: 'tontura', lado: 1, dura: TRES.tonta }); g.brilhos(o.e.x, y, o.e.z, 0xffe15a, 30); ui.nomeGrande('Descobriram!', 'agora é a hora de atacar', '#c9861a', 1.3, true); ui.dica(null); voz('mentira', 'ai'); return;
    }
    this.erros++; this.cacos(o.e, 34); o.viva = false; o.v.obj.visible = false; const dano = Math.min(a.vida - 1, Math.round(a.vidaMax * TRES.dano)); if (dano > 0) { a.vida -= dano; ui.solta('-' + dano, 'dano meu', ea.x, ea.y + k.alt[0] + .1, ea.z, 1); ui.tremer(0); } som('racha'); voz(k.especies[0], 'ai'); k.dor[0] = .4; this.t = Math.min(this.t, TRES.tempo - 7); ui.dica('<span>Era uma cópia! Cópias <b>não têm reflexo</b> no chão.</span>', 5, 'lado');
  }

  // ---------- na tela ----------
  quadro(dt) {
    if (!this.liga) return; const k = this.k; this.w += ((this.modo ? 1 : 0) - this.w) * (1 - Math.exp(-(this.modo ? 4 : 3) * dt)); if (!this.modo) { this.marca.some(); return; } const d = k.desenho(1); for (const f of this.falsas) if (f.viva) { f.v.maior = f.v.maiorA = d?.maior ?? 1; f.v.pose = d?.pose ? { ...d.pose } : null; f.v.humor = d?.humor ?? null; f.v.atualizar(f.e, dt); f.v.obj.visible = true; }
    const o = this.modo === 'escolhe' ? this.alvo : null; if (o?.viva) this.marca.por(o.e.x, o.e.z, .55 + k.raioV[1] * .8, 0xffe39a, 1, .55); else this.marca.some();
  }
  /** Vista mais alta e de frente, com as três e o chão delas na tela. Entra e sai devagar. */
  camera(cam) {
    if (this.w < .004 || !this.meio) return; const k = this.k, c = k.centro, w = M.smoothstep(this.w, 0, 1), estreita = Math.max(1, 1.5 / cam.aspect), D = (5.5 + k.alt[1] * 1.25) * estreita, pit = .40, y = k.ents[0].y + k.alt[1] * .20, f = .25 - k.alt[1] * .1, x = c.x + S(this.az) * f, z = c.z + C(this.az) * f; pos.copy(cam.position); qua.copy(cam.quaternion);
    cam.position.set(x + S(this.az) * D * C(pit), y + D * S(pit), z + C(this.az) * D * C(pit)); cam.lookAt(x, y, z); cam.position.lerpVectors(pos, cam.position, w); qua.slerp(cam.quaternion, w); cam.quaternion.copy(qua); U.uAlvo.value.set(x, y + .4, z);
  }
}
const pos = new THREE.Vector3(), qua = new THREE.Quaternion();
