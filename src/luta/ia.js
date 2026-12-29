// Quem pensa pelos rivais. O instinto mexe o corpo de quem não é jogador. O treinador dá ordens: o duelista e
// o guardião têm um; o selvagem não. No Vinkou do jogador só sai sozinho o golpe básico, quando o rival está perto.
import { GOLPES, JEITOS, basicosDe, especialDe } from './dados.js';
import { sortear, entre } from './acaso.js';

export const novoInstinto = semente => ({ r: semente | 0, pausa: .5, lado: 1, troca: 0, visto: -1, foge: null, basico: null, espera: 0, longe: 0, teima: 0, vontade: 2, cheio: 0, tapa: false, corre: 0 });
const FORTE = 14;
export const golpeForte = g => !g.basico && g.forca > FORTE;

/** Quanto falta para o golpe em curso me alcançar; null se não há perigo. */
export function perigo(luta, eu, ele) {
  const d = Math.hypot(ele.x - eu.x, ele.z - eu.z);
  for (const p of luta.projeteis) if (p.de !== eu.lado && !p.rebatido) {
    const dx = eu.x - p.x, dz = eu.z - p.z;
    if (dx * p.dx + dz * p.dz > 0 && Math.abs(dx * p.dz - dz * p.dx) < p.raio + eu.raio + .6) return { t: Math.max(0, Math.hypot(dx, dz) - p.raio - eu.raio) / p.vel, id: p.golpeN, forte: golpeForte(GOLPES[p.golpe]), golpe: p.golpe };
  }
  if (!ele.golpe || !['preparo', 'investida', 'salto'].includes(ele.estado)) return null;
  const g = GOLPES[ele.golpe], forte = golpeForte(g), id = ele.golpeN, falta = ele.estado === 'preparo' ? ele.t : 0;
  if (g.visual === 'protecao') return null;
  if (g.visual === 'area' || g.visual === 'salto') {
    if (Math.hypot(ele.alvoX - eu.x, ele.alvoZ - eu.z) > g.raio + eu.raio + .2) return null;
    return { t: ele.estado === 'salto' ? ele.t : falta + (g.voo || 0), id, forte, golpe: g.id, x: ele.alvoX, z: ele.alvoZ };
  }
  return d < g.alcance + 1 ? { t: falta + Math.max(0, d - .8) / g.vel, id, forte, golpe: g.id } : null;
}
export const alcanceUtil = g => g.visual === 'protecao' || g.persegue ? 99 : g.visual === 'projetil' ? g.alcance * .85 : g.centro === 'eu' && g.visual === 'area' ? g.alcance * .8 + .2 : g.alcance * .9;
export const guardaAberta = l => l.estado === 'recuo' || l.estado === 'tonto';

/** Dá para ir por aqui? Olha perto e um pouco adiante. Sem mundo ligado, só conhece luta.obstaculos. */
function aberto(luta, l, x, z, passos = [1.1, 2.4]) { return passos.every(p => { const X = l.x + x * p, Z = l.z + z * p; return luta.obstaculos.every(o => Math.hypot(X - o.x, Z - o.z) > o.r + l.raio) && (!luta.mundo || luta.mundo.livre(l, X, Z)); }); }
/** A direção livre mais parecida com a pedida. */
function desimpedir(luta, l, x, z, passos) {
  const s = l.instinto.lado; for (const a of [0, .6 * s, -.6 * s, 1.2 * s, -1.2 * s, 1.9 * s, -1.9 * s, 2.6 * s, -2.6 * s]) { const c = Math.cos(a), q = Math.sin(a), X = x * c - z * q, Z = x * q + z * c; if (aberto(luta, l, X, Z, passos)) return { x: X, z: Z }; }
  return { x, z };
}

/** Para que lado escapar: para longe do centro da área ou de lado para o golpe, sem bater em nada. */
export function rotaDeFuga(luta, eu, ele, p) {
  const area = p?.x !== undefined;
  let x = eu.x - (area ? p.x : ele.x), z = eu.z - (area ? p.z : ele.z), n = Math.hypot(x, z);
  if (n < .15) { x = eu.x - ele.x; z = eu.z - ele.z; n = Math.hypot(x, z) || 1; }
  x /= n; z /= n;
  if (!area) { // de lado; se um lado estiver fechado, vai pelo outro
    const s = aberto(luta, eu, -z * eu.instinto.lado, x * eu.instinto.lado) ? eu.instinto.lado : -eu.instinto.lado; [x, z] = [-z * s, x * s];
  }
  return desimpedir(luta, eu, x, z);
}

/** Golpe básico automático do Vinkou do jogador: só com o rival ao alcance e sem estar se afastando dele. */
export function golpePerto(eu, ele, o, dt) {
  const m = eu.instinto, j = JEITOS[eu.sentimento], dx = ele.x - eu.x, dz = ele.z - eu.z, d = Math.hypot(dx, dz) || 1e-6; m.pausa -= dt;
  if (m.pausa > 0 || (o.mx * dx + o.mz * dz) / d < -.25) return null;
  if (!m.basico) { const b = basicosDe(eu.sentimento, eu.forma); m.basico = b[Math.floor(sortear(m) * b.length)]; }
  if (d > Math.min(2.4, alcanceUtil(GOLPES[m.basico]))) return null;
  const id = m.basico; m.basico = null; m.pausa = entre(m, ...j.pausa) + .15; return id;
}
/** Chance de o rival rebater, conforme a força dele. */
const TAPA = { selvagem: n => .02 + n * .006, visitante: n => .06 + n * .011, guardiao: () => .16, rival: () => .16, chefe: n => Math.min(.3, .08 + n * .006), jogador: () => 0 };

/** O corpo: devolve { mx, mz, desviar, defender, usar } em que usar é o golpe a começar agora (ou null). */
export function instinto(luta, eu, ele, dt) {
  const m = eu.instinto, j = JEITOS[eu.sentimento], s = { mx: 0, mz: 0, desviar: false, defender: false, usar: null };
  let dx = ele.x - eu.x, dz = ele.z - eu.z; const d = Math.hypot(dx, dz) || 1e-6; dx /= d; dz /= d;
  m.pausa -= dt * (1 + j.garra * (1 - eu.vida / eu.vidaMax)); m.troca -= dt; m.longe = Math.max(0, m.longe - dt); m.vontade -= dt;
  if (m.troca <= 0) { m.troca = entre(m, .7, 1.9); if (sortear(m) < .5) m.lado = -m.lado; }

  const p = perigo(luta, eu, ele);
  if (p && !GOLPES[p.golpe].basico && p.id !== m.visto) { m.visto = p.id; m.tapa = !GOLPES[p.golpe].especial && !GOLPES[p.golpe].semRebate && sortear(m) < TAPA[eu.tipo](eu.nivel); m.foge = p.forte && !m.tapa && sortear(m) < j.desvio * 1.6 ? entre(m, .12, .28) : null; }
  if (p?.forte && m.foge !== null && p.t <= m.foge && !eu.ordemMandada) { m.foge = null; const f = rotaDeFuga(luta, eu, ele, p); s.mx = f.x; s.mz = f.z; s.desviar = true; return s; }

  if (p && m.tapa && p.id === m.visto && p.t <= .14 && eu.estado === 'livre') { m.tapa = false; s.defender = true; return s; }

  // Sem ordem por um bom tempo, usa um dos ataques por conta própria (o guardião só obedece ao Vazio).
  if (!eu.ordem && m.vontade <= 0 && eu.tipo !== 'guardiao') {
    const prontos = eu.golpes.filter((id, i) => eu.recargas[i] <= 0 && (GOLPES[id].visual !== 'protecao' || p?.forte || eu.vida < eu.vidaMax * .6));
    if (prontos.length) { eu.ordem = prontos[Math.floor(sortear(m) * prontos.length)]; eu.ordemT = 2.5; eu.ordemMandada = false; }
    m.vontade = entre(m, .4, 1);
  }
  // Barra cheia e ninguém mandou: solta o especial sozinho depois de um tempo.
  m.cheio = eu.vinculo >= 100 ? m.cheio + dt : 0;
  if (!eu.ordem && m.cheio > 2.5 && eu.estado === 'livre') { eu.ordem = especialDe(eu.sentimento, eu.forma); eu.ordemT = 2.5; eu.ordemMandada = false; }
  // O outro foge correndo? Vai atrás, chega perto e só bate de onde alcança: fugir não deixa ninguém a salvo.
  const foge = (ele.vx * dx + ele.vz * dz) > 1.2; m.corre = foge && d > 2.6 ? Math.min(1.5, m.corre + dt) : Math.max(0, m.corre - dt * 2); const corre = m.corre > .5;
  const volta = d > 1.6 && luta.mundo ? luta.mundo.caminho(eu, ele) : null;      // casa, barranco ou água no meio: por onde dar a volta
  let alvo = eu.ordem;
  if (!alvo && m.pausa <= 0) {
    if (!m.basico) { const b = basicosDe(eu.sentimento, eu.forma); m.basico = b[Math.floor(sortear(m) * b.length)]; m.espera = j.espera; m.teima = 0; }
    m.espera -= dt; m.teima += dt;
    if (m.espera <= 0 || guardaAberta(ele)) alvo = m.basico;
    if (m.teima > j.espera + 2.5) m.basico = null;
  }
  let frente, lado = j.giro * m.lado, passo = j.pressa;
  if (alvo) {
    const util = corre ? Math.min(3, alcanceUtil(GOLPES[alvo]) * .5) : alcanceUtil(GOLPES[alvo]); passo = eu.ordemMandada && eu.ordem ? 1.9 : 1; lado *= eu.ordem ? 0 : .4;   // mandou: dispara
    if (d <= util && !volta?.parede) { s.usar = alvo; m.basico = null; m.pausa = entre(m, ...j.pausa); if (j.foge) m.longe = j.foge + .5; }
    frente = d > util * .9 ? 1 : 0;
  } else {
    const quer = m.longe > 0 ? 4.2 : j.dist;
    frente = Math.max(-.9, Math.min(1, (d - quer) * 1.3)); if (m.longe > 0) passo = 1.15;
  }
  if (j.onda && !eu.ordem) lado += Math.sin(luta.tempo * j.onda[0] + eu.lado * 2) * j.onda[1] * (alvo ? .5 : 1);
  if (corre || d > 6.5) { frente = 1; lado *= .3; passo = Math.max(passo, corre ? 1.9 : 1.3); }
  if (volta && (frente > 0 || volta.parede)) { dx = volta.x; dz = volta.z; lado = 0; frente = 1; passo = Math.max(passo, 1); }
  s.mx = dx * frente - dz * lado; s.mz = dz * frente + dx * lado;
  if (!volta) { const n = Math.hypot(s.mx, s.mz); if (n > .2) { const q = desimpedir(luta, eu, s.mx / n, s.mz / n, [.7]); s.mx = q.x * n; s.mz = q.z * n; } }
  const n = Math.hypot(s.mx, s.mz); if (n > 1) { s.mx /= n; s.mz /= n; } s.mx *= passo; s.mz *= passo;
  return s;
}

// ---- Treinadores automáticos ----
// desvio e rebate: chance de rolar ou rebater um golpe anunciado; erro: quanto erra o tempo (s); pausa: entre ordens (s);
// atento: vê também os golpes médios. Os cinco rivais trazem o perfil deles pronto (regras/rivais.js).
// escolhe: chance de mandar o melhor golpe; abertura: chance de esperar a guarda abrir; mexe: quanto anda (só jogador).
export const PERFIS = {
  visitante: { desvio: .2, rebate: 0, erro: .17, pausa: [2.4, 4.5], escolhe: .4, abertura: .1 },
  chefe: { desvio: .15, rebate: 0, erro: .15, pausa: [1.4, 2.8], escolhe: .6, abertura: .1 },
  guardiao: { desvio: 0, rebate: 0, erro: 0, pausa: [1.2, 2.2], escolhe: .6, abertura: 0 },
};
export const novoTreinador = (perfil, semente) => ({ perfil, r: semente | 0, pausa: 1.5, visto: -1, foge: null, jeito: null, guarda: 0, lado: 1, troca: 0, anda: true });
/** Anda como uma pessoa: chega perto, gira em volta, às vezes para. */
function passear(luta, eu, ele, m, dt, perfil, p, o) {
  const dx = ele.x - eu.x, dz = ele.z - eu.z, d = Math.hypot(dx, dz) || 1e-6; m.troca -= dt;
  if (m.troca <= 0) { m.troca = entre(m, .5, 1.6); m.anda = sortear(m) < perfil.mexe; if (sortear(m) < .5) m.lado = -m.lado; }
  if (!m.anda) return; let x, z;
  if (p?.x !== undefined && GOLPES[p.golpe].semRebate) { x = eu.x - p.x; z = eu.z - p.z; const n = Math.hypot(x, z) || 1; x /= n; z /= n; }
  else { const f = Math.max(-1, Math.min(1, (d - 1.9) * 1.2)), l = .5 * m.lado; x = dx / d * f - dz / d * l; z = dz / d * f + dx / d * l; }
  const n = Math.max(1, Math.hypot(x, z)); o.mx = x / n; o.mz = z / n;
}
export function treinar(luta, lado, m, dt = 1 / 60, perfil = PERFIS[m.perfil] || m.perfil) {
  const eu = luta.lutadores[lado], ele = luta.lutadores[1 - lado], gente = eu.tipo === 'jogador', o = { golpe: 0, desviar: false, defender: false, segurar: false, mx: 0, mz: 0, especial: false, fugir: false };
  if (gente && eu.evo >= 100 && eu.liberada !== eu.forma) { o.evoluir = true; return o; }
  m.pausa -= dt;
  const p = perigo(luta, eu, ele), g = p && GOLPES[p.golpe], conta = p && (gente || perfil.atento ? !g.basico : p.forte);
  if (gente) passear(luta, eu, ele, m, dt, perfil, p, o);
  if (conta && p.id !== m.visto) {
    m.visto = p.id; const s = sortear(m), rola = perfil.desvio + (g.semRebate ? perfil.rebate || 0 : 0);
    m.jeito = s < rola ? 'rola' : s < rola + (perfil.rebate || 0) ? 'rebate' : null; m.foge = m.jeito ? .15 + entre(m, -1, 1) * perfil.erro : null;
  }
  if (conta && m.foge !== null && p.t <= m.foge) { m.foge = null; if (m.jeito === 'rola') o.desviar = true; else o.defender = true; return o; }
  if (gente && conta && m.foge !== null && p.t < .5) return o;                    // esperando a hora: não começa outra coisa
  if (m.pausa > 0 || eu.ordem && eu.ordemMandada) return o;
  if (m.guarda === 0) m.guarda = sortear(m) < perfil.abertura ? 1.6 : .001;
  m.guarda -= dt; if (m.guarda > 0 && !guardaAberta(ele)) return o;
  if (eu.vinculo >= 100) o.especial = true;
  else {
    const prontos = eu.golpes.map((id, i) => i).filter(i => eu.recargas[i] <= 0 && (i < 3 || eu.tipo !== 'guardiao' || eu.fase > 1));
    if (!prontos.length) return o;
    const nota = i => { const g = GOLPES[eu.golpes[i]]; return g.visual === 'protecao' ? (p?.forte || eu.vida < eu.vidaMax * .7 ? 26 : 0) : g.forca; };
    const i = sortear(m) < perfil.escolhe ? prontos.reduce((a, b) => nota(b) > nota(a) ? b : a) : prontos[Math.floor(sortear(m) * prontos.length)];
    if (nota(i) === 0) { m.pausa = .3; m.guarda = 0; return o; }
    o.golpe = i + 1;
  }
  m.guarda = 0; m.pausa = entre(m, ...perfil.pausa) * (eu.fase > 1 ? .7 : 1);
  return o;
}
