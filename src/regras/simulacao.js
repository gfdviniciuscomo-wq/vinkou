// Regras do jogo em passo fixo. Não conhece tela, teclado nem three.js.
// Todo jogador, local ou da rede, só muda o mundo por meio de aplicar(id, acao).
import { altura, inclinacao, profundidade, nivelAgua, terraPerto } from './terreno.js';
import { chao, mover, RAMPA_MAXIMA } from './colisao.js';
import { navegar, naProa } from './barco.js';

export const DT = 1 / 60;
export const ANDAR = 2.5, CORRER = 4.9, GRAVIDADE = 16, PULO = 5.7;
const RAIO = .27, ALTO = 1.3, RAIO_BOLA = .16;
/** Distância, em metros, entre o jogador e o Vinkou andando ao lado. */
const AO_LADO = .68;
export const acaoVazia = () => ({ seq: 0, mx: 0, mz: 0, correr: false, pular: false, companheiro: null, ataque: 0, interagir: false });

export class Simulacao {
  constructor({ colorido = false } = {}) { this.mundo = { colorido }; this.sistemas = []; this.passo = 0; this.proximo = 1; this.voltas = 0; this.entidades = new Map(); this.acoes = new Map(); this.eventos = []; this.fila = []; this.rodando = false; }

  /** Avisa o visual de algo que aconteceu. Vale dentro ou fora do passo: nada se perde. */
  avisar(ev) { (this.rodando ? this.eventos : this.fila).push(ev); }

  /** especie: null = entra sem Vinkou (ainda não escolheu o ovo). */
  entrar({ x = 0, z = 3, rumo = Math.PI, especie = 'coragem', forma, visual = 'menino' } = {}) {
    const id = this.proximo++;
    this.entidades.set(id, { id, tipo: 'jogador', visual, x, y: chao(x, z, 50), z, vx: 0, vy: 0, vz: 0, vxr: 0, vzr: 0, rumo, noChao: true, ar: 0, espera: 0, agua: 0, apertado: false });
    this.acoes.set(id, acaoVazia());
    if (especie) this.darVinkou(id, { especie, forma, x: x + 1, z: z + .6, rumo });
    return id;
  }
  /** O jogador ganha seu Vinkou. */
  darVinkou(dono, { especie, forma, x, z, y = chao(x, z, 50), rumo = 0 }) {
    const id = this.proximo++, b = { id, tipo: 'bolinha', dono, especie, forma, x, y, z, vx: 0, vy: 0, vz: 0, rumo, noChao: true, pausa: 0, preso: 0, trilha: [], ultima: 99, travou: 0 }; this.entidades.set(id, b); return b;
  }
  /** Põe uma entidade nova no mundo (selvagem, guardião, golpe voando...). Devolve a própria entidade, com id. */
  adicionar(e) { const n = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rumo: 0, noChao: true, ...e, id: this.proximo++ }; this.entidades.set(n.id, n); return n; }
  remover(id) { this.entidades.delete(id); }
  /** O Vazio vai embora (ou volta): o mundo fora da vila troca de cinza para colorido. */
  colorir(sim = true) { if (this.mundo.colorido === sim) return; this.mundo.colorido = sim; this.avisar({ tipo: 'cor', colorido: sim }); }
  sair(id) { for (const [k, e] of this.entidades) if (k === id || e.dono === id) this.entidades.delete(k); this.acoes.delete(id); }

  aplicar(id, acao) {
    const a = this.acoes.get(id); if (!a) return;
    let mx = +acao.mx || 0, mz = +acao.mz || 0; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    a.seq = acao.seq | 0; a.mx = mx; a.mz = mz; a.correr = !!acao.correr; a.pular = !!acao.pular;
    a.ataque = Math.max(0, Math.min(4, acao.ataque | 0)); a.interagir = !!acao.interagir; // seguram enquanto o botão está apertado
    if (acao.companheiro) a.companheiro = String(acao.companheiro);
  }
  bolinhaDe(id) { for (const e of this.entidades.values()) if (e.dono === id) return e; }

  avancar() {
    this.passo++; this.eventos = this.fila; this.fila = []; this.rodando = true;
    for (const e of this.entidades.values()) if (e.tipo === 'jogador') this.#jogador(e, this.acoes.get(e.id));
    for (const e of this.entidades.values()) if (e.tipo === 'bolinha' && !e.solto) this.#bolinha(e, this.entidades.get(e.dono)); // solto: quem manda é a luta ou uma cena
    for (const s of this.sistemas) s(this, DT); // regras de fora: luta, selvagens, guardião
    this.rodando = false;
  }

  #jogador(e, a) {
    if (e.barco) { navegar(e, a, DT); return; }
    const forca = Math.hypot(a.mx, a.mz);
    e.agua = Math.max(0, nivelAgua(e.x, e.z) - e.y);
    const vel = (a.correr ? CORRER : ANDAR) * (e.agua > .15 ? .68 : 1), ax = (e.noChao ? 34 : 13) * DT;
    const px = a.mx * vel - e.vx, pz = a.mz * vel - e.vz, pd = Math.hypot(px, pz);
    if (pd > ax) { e.vx += px / pd * ax; e.vz += pz / pd * ax; } else { e.vx += px; e.vz += pz; }
    if (forca > .05) {
      let d = Math.atan2(a.mx, a.mz) - e.rumo; d = Math.atan2(Math.sin(d), Math.cos(d));
      e.rumo += d * (1 - Math.exp(-13 * DT));
    }
    // pulo com pequena tolerância antes e depois de tocar o chão
    if (a.pular && !e.apertado) e.espera = .13; e.apertado = a.pular; e.espera -= DT;
    e.ar = e.noChao ? 0 : e.ar + DT;
    if (e.espera > 0 && e.ar < .1 && e.vy <= .01) { e.vy = PULO; e.noChao = false; e.ar = 1; e.espera = 0; this.eventos.push({ tipo: 'pulo', id: e.id }); }

    const x0 = e.x, z0 = e.z;
    mover(e, e.vx * DT, e.vz * DT, RAIO, ALTO);
    e.vxr = (e.x - x0) / DT; e.vzr = (e.z - z0) / DT; // velocidade que aconteceu de verdade
    if (Math.hypot(e.vxr, e.vzr) < Math.hypot(e.vx, e.vz) * .5) { e.vx = e.vx * .8 + e.vxr * .2; e.vz = e.vz * .8 + e.vzr * .2; }

    const h = chao(e.x, e.z, e.y);
    if (e.noChao) {
      if (h < e.y - .42) { e.noChao = false; e.vy = 0; }
      else { e.y = h; e.vy = 0; }
    }
    if (!e.noChao) {
      e.vy -= GRAVIDADE * DT * (e.vy < 0 ? 1.25 : 1); if (e.vy < -25) e.vy = -25;
      e.y += e.vy * DT;
      if (e.y <= h) { if (e.vy < -3) this.eventos.push({ tipo: 'pouso', id: e.id, forca: -e.vy }); e.y = h; e.vy = 0; e.noChao = true; }
    }
    // rede de segurança: se cair em água funda, volta ao último lugar bom
    if (e.noChao && this.passo % 20 === 0 && nivelAgua(e.x, e.z) - e.y < .5) e.seguro = [e.x, e.y, e.z];
    if (nivelAgua(e.x, e.z) - e.y > 1.05) { const c = terraPerto(e.x, e.z).cais; [e.x, e.y, e.z] = e.seguro || [c.pessoa.x, c.y, c.pessoa.z]; e.vx = e.vy = e.vz = 0; this.salvamentos = (this.salvamentos | 0) + 1; }
    // em ladeira íngreme demais, escorrega de volta
    if (e.noChao && h - altura(e.x, e.z) < .02) {
      const g = inclinacao(e.x, e.z), m = Math.hypot(g.x, g.z);
      if (m > RAMPA_MAXIMA) { mover(e, -g.x / m * 3.5 * DT, -g.z / m * 3.5 * DT, RAIO, ALTO); e.y = chao(e.x, e.z, e.y); }
    }
  }

  // A bolinha segue as pegadas do dono: se ele passou, ela também passa.
  #bolinha(b, d) {
    if (!d) return; if (d.barco) { naProa(b, d); return; }
    const ac = this.acoes.get(d.id);
    if (ac.companheiro && ac.companheiro !== b.especie) { b.especie = ac.companheiro; b.vy = 3.6; b.noChao = false; this.eventos.push({ tipo: 'troca', id: b.id }); }
    ac.companheiro = null;
    const t = b.trilha, u = t[t.length - 1];
    if (d.noChao && (!u || Math.hypot(d.x - u.x, d.z - u.z) > .55)) { t.push({ x: d.x, y: d.y, z: d.z }); if (t.length > 60) t.shift(); }
    const dd = Math.hypot(d.x - b.x, d.z - b.z);
    while (t.length && Math.hypot(t[0].x - b.x, t[0].z - b.z) < .5) t.shift();
    // corta caminho para a pegada mais nova que esteja perto
    for (let i = t.length - 1; i > 0; i--) if (Math.hypot(t[i].x - b.x, t[i].z - b.z) < .9 && Math.abs(t[i].y - b.y) < .5) { t.splice(0, i); break; }

    // anda ao lado do dono, do lado em que já está; longe, com degrau ou apertado, volta a seguir as pegadas
    const vdx = d.vxr || 0, vdz = d.vzr || 0, vd = Math.hypot(vdx, vdz), sx = Math.cos(d.rumo), sz = -Math.sin(d.rumo), de = (b.x - d.x) * sx + (b.z - d.z) * sz; if (Math.abs(de) > .25 || !b.lado) b.lado = de < 0 ? -1 : 1; let gira = d.rumo - (b.rumoDono ?? d.rumo); gira = Math.atan2(Math.sin(gira), Math.cos(gira)) / DT; b.rumoDono = d.rumo; b.gira = (b.gira || 0) + (Math.max(-2.5, Math.min(2.5, gira)) - (b.gira || 0)) * .15;
    const px = d.x + sx * b.lado * AO_LADO - Math.sin(d.rumo) * .1, pz = d.z + sz * b.lado * AO_LADO - Math.cos(d.rumo) * .1, py = chao(px, pz, d.y), junto = dd < 2.6 && d.noChao && Math.abs(py - d.y) < .3 && Math.abs(b.y - d.y) < .5;
    let alvo = junto ? (vd > .3 || dd > 1.05 || dd < .42 ? { x: px, y: py, z: pz } : null) : dd > 1.05 ? d : null;
    if (alvo && !junto && dd > 1.7 && t.length) { // mira a pegada mais adiante que cabe num pulo
      alvo = t[0]; if (b.preso < 2) for (const q of t) { if (Math.hypot(q.x - b.x, q.z - b.z) > 3.3) break; alvo = q; }
    }
    const agua = nivelAgua(b.x, b.z), boia = profundidade(b.x, b.z) > .12;
    const piso = Math.max(chao(b.x, b.z, b.y, .1), boia ? agua - .07 : -99);
    if (b.noChao && b.forma && b.forma !== 'bolinha' && alvo && !boia && b.travou < .25 && Math.max(alvo.y, d.noChao ? d.y : -99) - b.y < .3) { // filhote anda com os próprios pés
      const vx = alvo.x - b.x, vz = alvo.z - b.z, v = Math.hypot(vx, vz) || 1, vel = junto ? Math.min(6.6, vd + v * 3) : Math.min(6.6, vd + .9 + Math.max(0, dd - .9) * 2.4), x0 = b.x, z0 = b.z; let q = Math.atan2(vx, vz) - b.rumo; q = Math.atan2(Math.sin(q), Math.cos(q)); b.rumo += q * .2;
      b.vx += (vx / v * vel - b.vx) * .2; b.vz += (vz / v * vel - b.vz) * .2; mover(b, b.vx * DT, b.vz * DT, RAIO_BOLA, .55); const h = chao(b.x, b.z, b.y, .1); if (h < b.y - .35) { b.noChao = false; b.vy = 0; } else { b.y += (h - b.y) * .5; b.vy = 0; }
      b.travou = Math.hypot(b.x - x0, b.z - z0) < Math.hypot(b.vx, b.vz) * DT * .3 ? b.travou + DT : 0; b.pausa = 0; b.ultima = dd;
    } else if (b.noChao) {
      b.travou = 0;
      b.y = piso; b.vx = b.vz = 0; b.pausa -= DT;
      if (b.pausa <= 0) {
        if (alvo) {
          const vx = alvo.x - b.x, vz = alvo.z - b.z, v = Math.hypot(vx, vz) || 1;
          b.rumo = Math.atan2(vx, vz);
          const sobe = Math.max(0, Math.max(alvo.y, d.noChao ? d.y : -99) - b.y);
          b.vy = Math.max(2.5 + Math.min(1.1, dd * .12), sobe > .1 && sobe < 1.6 ? Math.sqrt(2 * GRAVIDADE * (sobe + .28)) : 0);
          const ar = 2 * b.vy / GRAVIDADE;
          if (junto) { const q = ar + .05, g = b.gira * q, c = Math.cos(g / 2), n = Math.sin(g / 2), R = d.rumo + g, ix = d.x + Math.cos(R) * b.lado * AO_LADO - Math.sin(R) * .1 + (vdx * c + vdz * n) * q - b.x, iz = d.z - Math.sin(R) * b.lado * AO_LADO - Math.cos(R) * .1 + (vdz * c - vdx * n) * q - b.z, i = Math.hypot(ix, iz) || 1, vel = Math.min(8.4, i / ar); b.vx = ix / i * vel; b.vz = iz / i * vel; if (vd > .3) b.rumo = Math.atan2(ix, iz); } // cai onde o dono vai estar
          else { const vel = Math.min(8.4, vd + 1.7 + Math.max(0, dd - .9) * 2.6, (v + .15) / ar); b.vx = vx / v * vel; b.vz = vz / v * vel; }
          b.noChao = false; this.eventos.push({ tipo: 'quique', id: b.id });
          b.preso = dd > b.ultima - .02 && dd > 3 ? b.preso + 1 : 0; b.ultima = dd;
        } else { // parada: olha para o dono e dá pulinhos de vez em quando
          let r = Math.atan2(d.x - b.x, d.z - b.z) - b.rumo; r = Math.atan2(Math.sin(r), Math.cos(r)); b.rumo += r * .12;
          if ((this.passo + b.id * 37) % 170 === 0) { b.vy = 1.8; b.noChao = false; }
          b.preso = 0; b.ultima = 99;
        }
      }
    } else {
      mover(b, b.vx * DT, b.vz * DT, RAIO_BOLA, .32, true);
      b.vy -= GRAVIDADE * DT; b.y += b.vy * DT;
      const p = Math.max(chao(b.x, b.z, b.y, .1), boia ? agua - .07 : -99);
      if (b.y <= p && b.vy <= 0) { b.y = p; b.vy = 0; b.noChao = true; b.pausa = dd > 1.6 ? .02 : .05; this.eventos.push({ tipo: 'toque', id: b.id, agua: boia }); }
    }
    // longe demais ou sem avançar: aparece ao lado, com brilho
    if (dd > 16 || b.preso > 7 || !Number.isFinite(b.x + b.y + b.z)) {
      const s = d.rumo + Math.PI; b.x = d.x + Math.sin(s) * .7; b.z = d.z + Math.cos(s) * .7; b.y = d.y + .5; b.vx = b.vz = 0; b.vy = 1.5;
      b.noChao = false; b.preso = 0; b.ultima = 99; t.length = 0; this.voltas++; this.eventos.push({ tipo: 'surgir', id: b.id });
    }
  }

  /** Foto do estado, pronta para ir pela rede um dia. */
  estado() { return { passo: this.passo, mundo: { ...this.mundo }, entidades: [...this.entidades.values()].map(({ trilha, ...e }) => ({ ...e })) }; }
}
