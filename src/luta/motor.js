// Modo de luta ao vivo, em passo fixo: o jogador anda, rola, rebate e manda os golpes; o rival pensa sozinho.
// Só este arquivo e ia.js conhecem este modo. O estado é um objeto simples (JSON).
import { EVOLUIR, FORMAS, GOLPES, GUARDIAO, especialDe, nomeDe, proximaForma, vantagem } from './dados.js';
import { RAIO_FORMA, calcularDano, criarFicha, vestirForma } from './ficha.js';
import { sortear, entre } from './acaso.js';
import { golpeForte, golpePerto, guardaAberta, instinto, novoInstinto, novoTreinador, perigo, rotaDeFuga, treinar } from './ia.js';

export const DT = 1 / 60;
// Não há limite no chão. Só a distância entre os dois: a partir de solta, quem se afasta vai perdendo passo até parar em fim.
export const LACO = { solta: 6.3, fim: 8.6 };
// recarga: só para o rival. O jogador rola quando quiser. guarda: aperto feito antes da hora ainda vale por esse tempo.
export const DESVIO = { dura: .34, vel: 10.5, imune: .26, recarga: 3.5, guarda: .3 };
// janela: apertou até esse tempo antes do impacto, rebate. pausa: até a próxima janela. passa: parte do dano na defesa comum.
export const REBATER = { janela: .28, pausa: .34, passa: .4, passaArea: .65, aberto: .85 };
const FASE = 1.3, EMOCAO = 2, ABERTURA = 1.2, INSTINTO_DESVIO = 5;
const VINCULO = { bater: 3, forte: 7, apanhar: 2.5, boaOrdem: 12, rebateu: 16, rebateuFraco: 6 };
export const ordemVazia = () => ({ golpe: 0, mx: 0, mz: 0, desviar: false, defender: false, segurar: false, especial: false, evoluir: false, fugir: false });

function criarLutador(d, lado, semente) {
  const f = criarFicha(d);
  return { lado, ...f, x: 0, z: 0, rumo: 0, vx: 0, vz: 0, ex: 0, ez: 0, raio: f.tipo === 'guardiao' ? GUARDIAO.raio : RAIO_FORMA[FORMAS.indexOf(f.forma)], passoVel: 2.5 + f.velocidade * .013,
    recargas: f.golpes.map(() => 0), recDesvio: 0, recInstinto: 0, querRola: 0, rolaX: 0, rolaZ: 0, querDefesa: 0, rebate: 0, recRebate: 0, esperou: 0, estado: 'livre', t: 0, total: 0, golpe: null, golpeN: 0, mandado: false, travado: false,
    alvoX: 0, alvoZ: 0, dirX: 0, dirZ: 1, imune: 0, escudo: 0, escudoPassa: 1, escudoMandado: false, lento: 0, lentoVal: 1, rapido: 0, rapidoVal: 1, queima: 0, queimaDano: 0, firme: 0,
    ordem: null, ordemT: 0, ordemMandada: false, desvioMandado: 0, vinculo: 0, evo: 0, evoT: 0, evoFalta: 0, querEvo: false, fase: 1, instinto: novoInstinto(semente),
    treinador: ['visitante', 'guardiao', 'chefe', 'rival'].includes(f.tipo) ? novoTreinador(f.perfil || f.tipo, semente ^ 0x77A1) : null };
}

/** centro: ponto do começo no mundo; obstaculos opcionais [{x,z,r}]; rumo: direção do jogador para o rival.
 *  mundo (opcional): o chão de verdade, entregue por quem chama. Sem ele o chão é plano e sem fim.
 *  espelho: a mesma luta vista do outro lado (duelo pela internet): a é quem seria o lado 1. Tudo acontece igual, só trocado.
 *    passo(l, x0, z0): corrige l.x e l.z depois de cada passo dado a partir de x0, z0;  livre(l, x, z): dá para pisar ali?
 *    parede(x, z): segura projétil?;  caminho(l, ele): null se o caminho reto serve, ou { x, z, parede } com a direção da volta. */
export function criarLuta({ semente = 1, centro = { x: 0, z: 0 }, rumo = 0, obstaculos = [], mundo = null, espelho = false, a, b }) {
  const luta = { v: 2, modo: 'treinador', r: semente | 0, passo: 0, tempo: 0, centro: { x: centro.x, z: centro.z }, obstaculos: obstaculos.map(o => ({ x: o.x, z: o.z, r: o.r })), lutadores: [], projeteis: [], proximo: 1, desde: 0, eventos: [], fim: null };
  const m = [(semente ^ 0x51ED27) | 0, (semente ^ 0x2C9A3B) | 0]; if (espelho) { luta.espelho = true; m.reverse(); }
  luta.lutadores = [criarLutador(a, 0, m[0]), criarLutador(b, 1, m[1])];
  const s = Math.sin(rumo), c = Math.cos(rumo);
  luta.lutadores.forEach((l, n) => { const i = espelho ? 1 - n : n, k = i ? 1 : -1, q = 2.8; l.x = centro.x + s * q * k; l.z = centro.z + c * q * k; l.rumo = i ? rumo + Math.PI : rumo; });
  return ligarMundo(luta, mundo);
}
/** O mundo não vai para o JSON: depois de carregar uma luta guardada, ligar de novo. */
export const ligarMundo = (luta, mundo) => Object.defineProperty(luta, 'mundo', { value: mundo, enumerable: false, writable: true, configurable: true });

const limpar = a => { const g = Number(a?.golpe) | 0; let mx = +a?.mx || 0, mz = +a?.mz || 0; const m = Math.hypot(mx, mz); if (!Number.isFinite(m)) mx = mz = 0; else if (m > 1) { mx /= m; mz /= m; } return { mx, mz, defender: !!a?.defender, segurar: !!a?.segurar, golpe: g >= 1 && g <= 4 ? g : 0, desviar: !!a?.desviar, especial: !!a?.especial, evoluir: !!a?.evoluir, fugir: !!a?.fugir }; };
const emitir = (luta, tipo, l, mais) => luta.eventos.push({ tipo, lado: l.lado, x: l.x, z: l.z, ...mais });
const terminar = (luta, vencedor, motivo) => { luta.fim = { vencedor, motivo }; luta.projeteis.length = 0; luta.eventos.push({ tipo: 'fim', vencedor, motivo }); };
const mudar = (l, estado, t) => { l.estado = estado; l.t = l.total = t; };

/** A forma seguinte nesta luta, ou null se já chegou à maior. */
export const podeIr = l => FORMAS.indexOf(l.liberada) > FORMAS.indexOf(l.forma) ? proximaForma(l.forma) : null;
/** As duas barras enchem brigando. A da evolução só existe para quem tem forma liberada, e some depois de usada. */
function vincular(luta, l, quanto) {
  if (l.tipo === 'jogador' && l.evo < 100 && podeIr(l)) { l.evo = Math.min(100, l.evo + quanto * EVOLUIR.enche); if (l.evo >= 100) emitir(luta, 'evoCheia', l, { forma: l.liberada }); }
  if (l.tipo === 'selvagem' || l.tipo === 'guardiao' || l.tipo === 'chefe' || l.vinculo >= 100) return;
  l.vinculo = Math.min(100, l.vinculo + quanto);
  if (l.vinculo >= 100) emitir(luta, 'vinculoCheio', l);
}
const boaOrdem = (luta, l, motivo) => { emitir(luta, 'boaOrdem', l, { motivo }); vincular(luta, l, VINCULO.boaOrdem); };

/** Luta comprida esquenta: depois de 35 s (contados de novo quando um rival evolui) todo golpe vai ficando mais forte, dos dois lados. */
const calorDe = tempo => 1 + Math.min(85, Math.max(0, tempo - 35)) * .03; // para de crescer aos 2 minutos: luta longa não vira golpe único
/** Os cinco rivais seguem a luta inteira, com todas as formas: quem está atrás bate mais forte e quem está na frente se descuida, dos dois lados. Assim a luta fica apertada até o fim. */
const frente = (l, ele) => { const n = FORMAS.indexOf(l.liberada) + 1; return ele.vida / ele.vidaMax - (n - 1 - FORMAS.indexOf(l.forma) + l.vida / l.vidaMax) / n; }, EMBALO = 3.2;
const embalo = (de, para) => de.tipo === 'rival' ? Math.max(.3, Math.min(2.6, 1 + EMBALO * frente(de, para))) : Math.max(.35, Math.min(3, 1 - EMBALO * frente(para, de)));
/** O guardião bate mais forte em quem está ganhando e mais fraco em quem está perdendo: a luta fica disputada. */
const emocao = (de, para) => de.tipo === 'rival' || para.tipo === 'rival' ? embalo(de, para) : de.tipo !== 'guardiao' ? 1 : Math.max(.55, Math.min(1.6, 1 + EMOCAO * (para.vida / para.vidaMax - de.vida / de.vidaMax)));

const regraDe = l => EVOLUIR[l.tipo] || EVOLUIR.rival;
function ferir(luta, l, dano) {
  l.vida = Math.max(0, l.vida - dano);
  if (l.evoT > 0 || l.querEvo) l.vida = Math.max(1, l.vida);     // já vai evoluir
  else if (EVOLUIR.ligado && l.tipo !== 'jogador') {
    if (podeIr(l) && l.vida <= l.vidaMax * regraDe(l).quase) { l.vida = Math.max(1, l.vida); l.querEvo = true; } return;
  }
  if (l.tipo === 'guardiao' && l.fase === 1 && l.vida <= l.vidaMax / 2) {
    if (l.vida <= 0) l.vida = 1;                        // a segunda fase sempre acontece
    l.fase = 2; mudar(l, 'fase', FASE); l.imune = FASE; l.golpe = null; l.ordem = null; l.queima = 0;
    emitir(luta, 'fase', l, { fase: 2 });
  }
}
function empurrar(l, dx, dz, metros) { const k = metros * 6 * (l.tipo === 'guardiao' ? .3 : 1); l.ex = dx * k; l.ez = dz * k; }
/** Tapa na hora certa: o poder sai voando para o lado, ou o rival é jogado para trás de guarda aberta. */
function rebater(luta, de, para, g, dx, dz, projetil) {
  const p = para.instinto, l = para.querLado || (p.lado = -p.lado); para.querLado = 0;
  let x = -dz * l - dx * .3, z = dx * l - dz * .3; const n = Math.hypot(x, z); x /= n; z /= n;
  const contato = !projetil && g.visual !== 'area', forte = !g.basico;
  if (projetil) Object.assign(projetil, { rebatido: true, dx: x, dz: z, vel: Math.max(10, projetil.vel * 1.35), resta: 5.5, voo: 5.5 });
  if (contato) { empurrar(de, -dx + x * .7, -dz + z * .7, 1.1); de.golpe = null; de.ordem = null; mudar(de, 'recuo', REBATER.aberto); emitir(luta, 'recuo', de, { errou: true, dura: de.t }); }
  para.rebate = para.recRebate = 0; para.imune = Math.max(para.imune, .2); if (para.estado === 'defesa') para.t = Math.min(para.t, .12);
  emitir(luta, 'rebateu', para, { golpe: g.id, de: de.lado, id: projetil?.id ?? null, contato, forte, dx: x, dz: z, px: para.x - dx * para.raio, pz: para.z - dz * para.raio, giro: l });
  vincular(luta, para, forte ? VINCULO.rebateu : VINCULO.rebateuFraco);
}
/** Devolve true se o golpe pegou, null se foi rebatido. dx, dz: direção da pancada. */
function acertar(luta, de, para, g, dx, dz, mandado, projetil) {
  if (para.imune > 0) {
    emitir(luta, 'esquivou', para, { golpe: g.id, forte: golpeForte(g) });
    if (para.desvioMandado > 0 && golpeForte(g)) { para.desvioMandado = 0; boaOrdem(luta, para, 'desvio'); }
    return false;
  }
  if (para.rebate > 0 && !g.semRebate) { rebater(luta, de, para, g, dx, dz, projetil); return null; }
  const defesa = para.estado === 'defesa', escudo = para.escudo > 0, abertura = guardaAberta(para), e = g.efeito, van = vantagem(de.sentimento, para.sentimento);
  const dano = Math.max(.5, calcularDano(de, para, g) * calorDe(luta.tempo - luta.desde) * emocao(de, para) * entre(luta, .92, 1.08) * (abertura ? ABERTURA : 1) * (escudo ? para.escudoPassa : 1) * (defesa ? g.semRebate ? REBATER.passaArea : REBATER.passa : 1));
  emitir(luta, 'impacto', para, { golpe: g.id, basico: !!g.basico, especial: !!g.especial, de: de.lado, dano: Math.max(1, Math.round(dano)), forca: Math.min(1, dano / para.vidaMax * 5), px: para.x - dx * para.raio, pz: para.z - dz * para.raio, dx, dz,
    vantagem: van > 1 ? 'forte' : van < 1 ? 'fraco' : 'normal', abertura, escudo, defesa, sentimento: de.sentimento });
  if (escudo && golpeForte(g) && para.escudoMandado) { para.escudoMandado = false; boaOrdem(luta, para, 'defesa'); }
  if (abertura && mandado) boaOrdem(luta, de, 'abertura');
  vincular(luta, de, g.basico ? VINCULO.bater : g.especial ? 0 : VINCULO.forte); vincular(luta, para, VINCULO.apanhar);
  if (e && !escudo && !defesa) {
    if (e.tipo === 'empurra') empurrar(para, dx, dz, e.valor);
    else if (e.tipo === 'lento') { para.lento = e.dura; para.lentoVal = e.valor; }
    else if (e.tipo === 'queima') { para.queima = e.dura; para.queimaDano = dano * e.valor / e.dura; }
    else if (e.tipo === 'tonto' && para.firme <= 0 && para.tipo !== 'guardiao') {     // não dá para prender ninguém em sequência
      mudar(para, 'tonto', e.dura); para.golpe = null; para.ordem = null; para.firme = 4; emitir(luta, 'tontura', para, { dura: e.dura });
    }
    if (!g.basico && e.tipo !== 'tonto') emitir(luta, 'efeito', para, { efeito: e.tipo, dura: e.dura });
  }
  ferir(luta, para, dano);
  return true;
}

/** Golpe mandado pelo jogador alcança o rival em qualquer distância que a luta permite; o resto fica no alcance normal. */
const ALCANCE = 11.5, longe = (l, g) => l.tipo === 'jogador' && l.mandado && g.centro !== 'eu' ? Math.max(g.alcance, ALCANCE) : g.alcance;
function mirar(l, ele, g) {
  const dx = ele.x - l.x, dz = ele.z - l.z, d = Math.hypot(dx, dz) || 1e-6;
  l.dirX = dx / d; l.dirZ = dz / d; l.rumo = Math.atan2(dx, dz);
  if (g.centro === 'eu' && g.visual === 'area') { l.alvoX = l.x; l.alvoZ = l.z; } else { const k = Math.min(1, longe(l, g) / d); l.alvoX = l.x + dx * k; l.alvoZ = l.z + dz * k; }
}
function comecar(luta, l, ele, id) {
  const g = GOLPES[id], raiva = l.tipo === 'guardiao' && l.fase > 1, i = l.golpes.indexOf(id);
  l.mandado = id === l.ordem && l.ordemMandada; l.golpe = id; l.golpeN = luta.proximo++; l.travado = false; l.ordem = null;
  l.esperou = 0; mudar(l, 'preparo', g.preparo * (raiva ? .88 : 1) * (l.tipo === 'jogador' || l.tipo === 'guardiao' ? 1 : g.basico ? 1.15 : g.preparo < .5 ? 1.6 : 1.2));   // o rival avisa por mais tempo
  if (i >= 0) { l.recargas[i] = g.recarga * (raiva ? .8 : 1); l.instinto.vontade = Math.max(l.instinto.vontade, entre(l.instinto, .5, 1.3)); }
  if (g.especial) l.vinculo = 0;
  mirar(l, ele, g);
  emitir(luta, 'preparo', l, { golpe: id, visual: g.visual, basico: !!g.basico, especial: !!g.especial, mandado: l.mandado, dura: l.t, semRebate: !!g.semRebate, raio: g.raio, alcance: g.alcance, dx: l.dirX, dz: l.dirZ, alvoX: l.alvoX, alvoZ: l.alvoZ, forca: Math.min(1, g.forca / 45) });
}
/** Larga o que ia fazer e recupera quase toda a recarga do que não saiu. */
function largar(luta, l) {
  if (l.estado === 'preparo') { const i = l.golpes.indexOf(l.golpe); if (i >= 0) l.recargas[i] *= .3; if (GOLPES[l.golpe].especial) l.vinculo = 100; }
  l.golpe = null; mudar(l, 'livre', 0); emitir(luta, 'cancelou', l);
}
/** Depois do golpe a guarda fica aberta; quem erra demora mais. */
function recuar(luta, l, g, pegou) { l.golpe = null; mudar(l, 'recuo', g.basico ? pegou ? .22 : l.tipo === 'jogador' ? .28 : .42 : g.visual === 'protecao' ? .1 : pegou ? .35 : l.tipo === 'jogador' ? .5 : .7); emitir(luta, 'recuo', l, { errou: !pegou, dura: l.t }); }
function area(luta, l, ele, g) {
  const dx = ele.x - l.alvoX, dz = ele.z - l.alvoZ, d = Math.hypot(dx, dz), perto = d < .1;
  return d < g.raio + ele.raio * .5 && acertar(luta, l, ele, g, perto ? l.dirX : dx / d, perto ? l.dirZ : dz / d, l.mandado);
}
function soltar(luta, l, ele) {
  const g = GOLPES[l.golpe];
  emitir(luta, g.visual === 'investida' || g.visual === 'salto' ? g.visual : 'golpe', l, { golpe: g.id, visual: g.visual, basico: !!g.basico, especial: !!g.especial, raio: g.raio, dx: l.dirX, dz: l.dirZ, alvoX: l.alvoX, alvoZ: l.alvoZ, dura: g.voo || (g.vel ? g.alcance / g.vel : 0) });
  if (g.visual === 'projetil') { luta.projeteis.push({ id: luta.proximo++, golpeN: l.golpeN, golpe: g.id, de: l.lado, mandado: l.mandado, x: l.x + l.dirX * .4, z: l.z + l.dirZ * .4, dx: l.dirX, dz: l.dirZ, vel: g.vel * (l.tipo === 'jogador' ? 1 : .85), raio: g.raio, resta: longe(l, g) + 1 }); recuar(luta, l, g, true); }
  else if (g.visual === 'investida') mudar(l, 'investida', longe(l, g) / g.vel);
  else if (g.visual === 'salto') { mudar(l, 'salto', g.voo); l.vx = (l.alvoX - l.x) / g.voo * .9; l.vz = (l.alvoZ - l.z) / g.voo * .9; }
  else if (g.visual === 'area') recuar(luta, l, g, area(luta, l, ele, g));
  else {
    l.escudo = g.efeito.dura; l.escudoPassa = g.efeito.valor; l.escudoMandado = l.mandado; emitir(luta, 'escudo', l, { golpe: g.id, dura: l.escudo });
    if (g.rapido) [l.rapido, l.rapidoVal] = g.rapido;
    if (g.cura) { const c = Math.min(l.vidaMax - l.vida, l.vidaMax * g.cura); l.vida += c; emitir(luta, 'cura', l, { cura: Math.round(c) }); }
    recuar(luta, l, g, true);
  }
}

/** Ordem: interrompe na hora o que ele fazia por conta própria. Rolar e defender interrompem tudo, menos a
 *  tontura; o golpe pedido no meio da rolagem sai assim que ela acaba. */
function ouvir(luta, l, ele, o) {
  if (l.estado === 'caido' || l.estado === 'fase') return;
  const gente = l.tipo === 'jogador';
  if (o.desviar && (gente || l.recDesvio <= 0)) { l.querRola = DESVIO.guarda; l.rolaX = o.mx; l.rolaZ = o.mz; l.querDefesa = 0; }
  if (l.querRola > 0 && l.estado !== 'tonto' && l.estado !== 'desvio') {
    let x = o.mx, z = o.mz, n = Math.hypot(x, z); if (n < .2) { x = l.rolaX; z = l.rolaZ; n = Math.hypot(x, z); }
    if (n < .2) ({ x, z } = rotaDeFuga(luta, l, ele, perigo(luta, l, ele))); else { x /= n; z /= n; }
    l.querRola = 0; if (!gente) { l.recDesvio = DESVIO.recarga; emitir(luta, 'ordem', l, { ordem: 'desvia' }); }
    desviar(luta, l, x, z, true); return;
  }
  if (o.defender) l.querDefesa = .18;
  if (l.querDefesa > 0 && l.estado !== 'tonto' && l.estado !== 'desvio') { l.querDefesa = 0; defender(luta, l, ele, o); return; }
  const id = o.especial && l.vinculo >= 100 ? especialDe(l.sentimento, l.forma) : o.golpe && l.recargas[o.golpe - 1] <= 0 ? l.golpes[o.golpe - 1] : null;
  if (!id || !GOLPES[id] || l.ordem === id && l.ordemMandada || l.mandado && l.golpe === id) return;
  l.ordem = id; l.ordemT = 1.6; l.ordemMandada = true;
  emitir(luta, 'ordem', l, { ordem: GOLPES[id].especial ? 'especial' : 'golpe', golpe: id });
  if (!l.mandado && ['preparo', 'investida', 'salto', 'recuo', 'defesa', gente ? '' : 'desvio'].includes(l.estado)) largar(luta, l);
}
function defender(luta, l, ele, o) {
  if (l.estado === 'preparo') largar(luta, l);
  const novo = l.estado !== 'defesa', vale = l.recRebate <= 0; l.golpe = null; l.mandado = false; mudar(l, 'defesa', .5);
  if (vale) { l.rebate = REBATER.janela; l.recRebate = REBATER.janela + REBATER.pausa; }
  const c = o.mx * (ele.z - l.z) - o.mz * (ele.x - l.x); l.querLado = Math.hypot(o.mx, o.mz) > .3 && Math.abs(c) > .3 ? Math.sign(c) : 0;   // tapa para o lado do analógico
  if (novo || vale) emitir(luta, 'defesa', l, { vale });
}
function desviar(luta, l, x, z, mandado) {
  if (l.estado === 'preparo') largar(luta, l);
  l.golpe = null; l.dirX = x; l.dirZ = z; l.mandado = mandado; l.rebate = 0; mudar(l, 'desvio', DESVIO.dura); l.imune = Math.max(l.imune, DESVIO.imune); l.desvioMandado = mandado ? .6 : 0;
  emitir(luta, 'desvio', l, { dx: x, dz: z, mandado });
}

function agir(luta, l, ele, o) {
  for (let i = 0; i < l.recargas.length; i++) l.recargas[i] = Math.max(0, l.recargas[i] - DT);
  for (const k of ['recDesvio', 'recInstinto', 'imune', 'escudo', 'lento', 'rapido', 'firme', 'desvioMandado', 'querRola', 'querDefesa', 'rebate', 'recRebate']) l[k] = Math.max(0, l[k] - DT);
  if (l.queima > 0) { l.queima = Math.max(0, l.queima - DT); if (l.vida > 1) ferir(luta, l, Math.min(l.vida - 1, l.queimaDano * DT)); }
  ouvir(luta, l, ele, o);
  let mx = 0, mz = 0, vel = l.passoVel * (l.lento > 0 ? l.lentoVal : 1) * (l.rapido > 0 ? l.rapidoVal : 1), solto = false;
  const gente = l.tipo === 'jogador';
  if (gente) { // quem anda é o jogador
    mx = o.mx; mz = o.mz; vel *= 1.2; const dx = ele.x - l.x, dz = ele.z - l.z, d = Math.hypot(dx, dz) || 1e-6;
    if (l.estado === 'preparo' && GOLPES[l.golpe].basico && (mx * dx + mz * dz) / d < -.5) largar(luta, l);
    if (l.estado === 'livre') { const id = l.ordem || golpePerto(l, ele, o, DT); if (id) comecar(luta, l, ele, id); }
    // golpe curto pedido de longe: o preparo já leva até perto
    if (l.estado === 'preparo' && l.mandado) { const g = GOLPES[l.golpe]; if (g.centro === 'eu' && d > g.alcance * .75) { mx = dx / d; mz = dz / d; vel = Math.min(9, (d - g.alcance * .6) / Math.max(.1, l.t)) / (g.passo ?? .8); } }
  } else if (l.estado === 'livre' || l.estado === 'preparo') {
    const s = instinto(luta, l, ele, DT); mx = s.mx; mz = s.mz;
    if (l.estado === 'livre' && l.ordem) { l.ordemT -= DT; if (l.ordemT <= 0) s.usar = l.ordem; }    // não alcançou: solta de onde está
    if (s.desviar && l.recInstinto <= 0 && !(l.estado === 'preparo' && l.mandado)) { l.recInstinto = INSTINTO_DESVIO; desviar(luta, l, mx, mz, false); }
    else if (s.defender && l.recRebate <= 0) defender(luta, l, ele, o);
    else if (s.usar && l.estado === 'livre') comecar(luta, l, ele, s.usar);
  }
  if (l.estado === 'preparo') {
    const g = GOLPES[l.golpe]; vel *= g.centro === 'eu' ? g.passo ?? .8 : gente ? g.basico ? .85 : .6 : .25; l.t -= DT;
    if (!l.travado) { mirar(l, ele, g); if (l.t <= g.trava) { l.travado = true; if (!g.basico) emitir(luta, 'travou', l, { golpe: g.id, alvoX: l.alvoX, alvoZ: l.alvoZ, dx: l.dirX, dz: l.dirZ }); } }
    else if (g.centro === 'eu' && g.visual === 'area') { l.alvoX = l.x; l.alvoZ = l.z; }
    if (l.t <= 0) {
      // rival esperto: se o jogador só rola, segura o golpe e solta fora do ritmo
      if (!gente && !g.basico && ele.estado === 'desvio' && l.esperou < 3 && sortear(l.instinto) < .75) { l.esperou++; const h = ele.t + entre(l.instinto, .02, .22); l.t = h; l.total += h; if (h > .2) l.travado = false; } else soltar(luta, l, ele);
    }
  } else if (l.estado === 'investida') {
    const g = GOLPES[l.golpe], ax = ele.x - l.x, az = ele.z - l.z, d = Math.hypot(ax, az) || 1e-6; l.t -= DT;
    if ((g.persegue && d > 1.8 || d > g.alcance) && ele.imune <= 0) { l.dirX = ax / d; l.dirZ = az / d; l.rumo = Math.atan2(ax, az); }  // corre atrás; de perto já não faz curva
    vel = g.vel; mx = l.dirX; mz = l.dirZ; solto = true;
    if (d < g.raio + l.raio + ele.raio) {
      const choque = ele.estado === 'investida', pegou = acertar(luta, l, ele, g, l.dirX, l.dirZ, l.mandado);
      if (choque && pegou) emitir(luta, 'choque', l, { px: (l.x + ele.x) / 2, pz: (l.z + ele.z) / 2 });
      if (pegou) empurrar(l, -l.dirX, -l.dirZ, .35);
      if (pegou !== null) recuar(luta, l, g, pegou);
    } else if (l.t <= 0) recuar(luta, l, g, false);
  } else if (l.estado === 'salto') {
    solto = true; mx = l.vx; mz = l.vz; vel = 1; l.t -= DT;
    if (l.t <= 0) { const g = GOLPES[l.golpe]; l.alvoX = l.x; l.alvoZ = l.z; emitir(luta, 'aterrissou', l, { golpe: g.id }); const pegou = area(luta, l, ele, g); if (pegou !== null) recuar(luta, l, g, pegou); }
  } else if (l.estado === 'desvio') { vel = DESVIO.vel * (.5 + .5 * l.t / l.total); mx = l.dirX; mz = l.dirZ; solto = true; l.t -= DT; if (l.t <= 0) { mudar(l, 'livre', 0); l.mandado = false; } }
  else if (l.estado === 'defesa') { vel *= .4; l.t -= DT; if (o.segurar) l.t = Math.max(l.t, .1); if (l.t <= 0) mudar(l, 'livre', 0); }
  else if (l.estado !== 'livre') { if (gente && l.estado === 'recuo') vel *= .7; else mx = mz = 0; l.t -= DT; if (l.t <= 0) { mudar(l, 'livre', 0); l.mandado = false; } }

  const k = solto ? 1 : 1 - Math.exp(-(gente ? 30 : 14) * DT);
  l.vx += (mx * vel - l.vx) * k; l.vz += (mz * vel - l.vz) * k;
  let px = (l.vx + l.ex) * DT, pz = (l.vz + l.ez) * DT; const ux = l.x - ele.x, uz = l.z - ele.z, ud = Math.hypot(ux, uz) || 1e-6, fora = (px * ux + pz * uz) / ud;
  if (fora > 0 && ud > LACO.solta) { const f = fora * Math.min(1, (ud - LACO.solta) / (LACO.fim - LACO.solta)); px -= ux / ud * f; pz -= uz / ud * f; }
  l.x += px; l.z += pz; const q = Math.exp(-6 * DT); l.ex *= q; l.ez *= q;
  if (['livre', 'recuo', 'desvio', 'defesa'].includes(l.estado)) l.rumo = Math.atan2(ele.x - l.x, ele.z - l.z);
}
function conter(luta, l, [x0, z0]) {
  for (const o of luta.obstaculos) { const dx = l.x - o.x, dz = l.z - o.z, d = Math.hypot(dx, dz) || 1e-6, m = o.r + l.raio; if (d < m) { l.x = o.x + dx / d * m; l.z = o.z + dz / d * m; } }
  luta.mundo?.passo(l, x0, z0);
}

// ---- Evoluir no meio da luta ----
// O jogador aperta o botão com a barra cheia; o rival evolui sozinho quando está quase perdendo (ferir marca querEvo).
/** Pedido aceito: tudo para. Quem evolui larga o que fazia. */
function abrirEvolucao(luta, l) {
  l.querEvo = false; if (l.estado === 'preparo') largar(luta, l);
  l.golpe = null; l.ordem = null; l.mandado = false; l.vx = l.vz = l.ex = l.ez = 0; l.queima = 0; mudar(l, 'livre', 0);
  l.evoFalta = l.tipo === 'jogador' ? FORMAS.indexOf(l.liberada) - FORMAS.indexOf(l.forma) : 1; l.evoT = EVOLUIR.estouro + EVOLUIR.passo * (l.evoFalta - 1) + EVOLUIR.resto;
  emitir(luta, 'evoluindo', l, { de: l.forma, forma: podeIr(l), ate: FORMAS[FORMAS.indexOf(l.forma) + l.evoFalta], formas: l.evoFalta, dura: l.evoT });
}
/** Forma nova, com a força e os golpes dela. Na última da sequência, o estouro: um pouco de vida de volta e o outro jogado para trás, sem perder vida. */
function virar(luta, l, ele) {
  const de = l.forma, f = podeIr(l); if (!f) { l.evoFalta = 0; return; }
  const rival = l.tipo !== 'jogador', regra = rival ? regraDe(l) : EVOLUIR, ultima = --l.evoFalta <= 0, parte = l.vida / l.vidaMax, tinha = l.golpes.length;
  vestirForma(l, f); l.vida = Math.min(l.vidaMax, l.vidaMax * (parte + (ultima ? regra.cura : 0))); if (l.nome === nomeDe(l.especie, de)) l.nome = nomeDe(l.especie, f);
  l.recargas = l.golpes.map((_, i) => l.recargas[i] ?? 0); l.evo = 0; l.instinto.basico = null; l.imune = Math.max(l.imune, .3);
  const dx = ele.x - l.x, dz = ele.z - l.z, d = Math.hypot(dx, dz) || 1e-6;
  luta.projeteis = luta.projeteis.filter(t => { if (t.de === l.lado) return true; luta.eventos.push({ tipo: 'sumiu', id: t.id, golpe: t.golpe, x: t.x, z: t.z }); return false; });
  if (!ultima) { emitir(luta, 'evoluiu', l, { de, forma: f, ultima, falta: l.evoFalta, dx: dx / d, dz: dz / d, nome: l.nome, golpe: null }); return; }
  ele.vx = ele.vz = 0; empurrar(ele, dx / d, dz / d, EVOLUIR.empurra);
  if (!['fase', 'tonto', 'caido'].includes(ele.estado)) { if (ele.estado === 'preparo') largar(luta, ele); ele.golpe = null; ele.mandado = false; mudar(ele, 'recuo', .3); }
  if (rival) { // o jogador também recupera um pouco, e o relógio do cansaço recomeça
    const c = Math.min(ele.vidaMax - ele.vida, ele.vidaMax * regra.ajuda); ele.vida += c; if (c >= 1) emitir(luta, 'cura', ele, { cura: Math.round(c), ajuda: true }); luta.desde = luta.tempo; l.fase = Math.max(l.fase, l.tipo === 'guardiao' ? 2 : 1);
    if (l.tipo === 'chefe') emitir(luta, 'formaVencida', l, { forma: de, falta: FORMAS.indexOf(l.liberada) - FORMAS.indexOf(f) });
  }
  if (l.tipo === 'guardiao') emitir(luta, 'fase', l, { fase: 2 });
  emitir(luta, 'evoluiu', l, { de, forma: f, ultima, falta: 0, dx: dx / d, dz: dz / d, nome: l.nome, golpe: l.golpes[tinha] ?? null });
}
/** A luta parada: só o tempo da evolução corre, e o rival escorrega para trás depois do estouro. */
function passoDaEvolucao(luta, ordem) {
  for (const l of ordem) if (l.evoT > 0) { l.evoT = Math.max(0, l.evoT - DT); if (l.evoFalta > 0 && l.evoT <= EVOLUIR.resto + EVOLUIR.passo * (l.evoFalta - 1)) virar(luta, l, luta.lutadores[1 - l.lado]); }
  for (const l of ordem) if (Math.abs(l.ex) + Math.abs(l.ez) > .01) {
    const ele = luta.lutadores[1 - l.lado], x0 = l.x, z0 = l.z, q = Math.exp(-6 * DT); if (Math.hypot(x0 + l.ex * DT - ele.x, z0 + l.ez * DT - ele.z) < LACO.fim) { l.x += l.ex * DT; l.z += l.ez * DT; } l.ex *= q; l.ez *= q; conter(luta, l, [x0, z0]);
  }
}

/** Avança um passo de 1/60 s. ordens = [do lado 0, do lado 1]; rival com treinador próprio ignora a sua. */
export function avancar(luta, ordens = []) {
  luta.eventos.length = 0;
  if (luta.fim) return luta;
  if (luta.passo === 0) luta.eventos.push({ tipo: 'comeco' });
  luta.passo++; luta.tempo = luta.passo * DT;
  const [p, q] = luta.lutadores, or = luta.lutadores.map((l, i) => limpar(l.treinador ? treinar(luta, i, l.treinador, DT) : l.tipo === 'jogador' ? ordens?.[i] : null));
  for (const l of luta.lutadores) if (or[l.lado].fugir && l.tipo === 'jogador' && ['selvagem', 'chefe'].includes(luta.lutadores[1 - l.lado].tipo)) {
    emitir(luta, 'fugiu', l); terminar(luta, null, 'fuga'); return luta;
  }
  // Alterna quem age primeiro, para nenhum lado levar vantagem.
  const ordem = !!(luta.passo % 2) !== !!luta.espelho ? [p, q] : [q, p];
  for (const l of ordem) if (or[l.lado].evoluir && l.evoT <= 0 && l.evo >= 100 && podeIr(l)) l.querEvo = true;
  if (p.evoT <= 0 && q.evoT <= 0) { const l = ordem.find(l => l.querEvo); if (l) abrirEvolucao(luta, l); }      // os dois juntos: uma de cada vez
  if (p.evoT > 0 || q.evoT > 0) { passoDaEvolucao(luta, ordem); return luta; }
  const antes = luta.lutadores.map(l => [l.x, l.z]);
  for (const l of ordem) agir(luta, l, luta.lutadores[1 - l.lado], or[l.lado]);

  const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1e-6, m = p.raio + q.raio;
  if (d < m && p.estado !== 'desvio' && q.estado !== 'desvio') { const s = Math.min((m - d) / 2, .1); p.x -= dx / d * s; p.z -= dz / d * s; q.x += dx / d * s; q.z += dz / d * s; }
  conter(luta, p, antes[0]); conter(luta, q, antes[1]);

  for (const t of luta.projeteis) {
    if (luta.mundo?.parede(t.x + t.dx * .3, t.z + t.dz * .3)) t.resta = 0;     // casa e paredão seguram o tiro
    if (t.rebatido) { t.x += t.dx * t.vel * DT; t.z += t.dz * t.vel * DT; t.resta -= t.vel * DT; if (t.resta <= 0) luta.eventos.push({ tipo: 'sumiu', id: t.id, golpe: t.golpe, de: t.de, rebatido: true, x: t.x, z: t.z }); continue; }
    const alvo = luta.lutadores[1 - t.de], ax = alvo.x - t.x, az = alvo.z - t.z, ad = Math.hypot(ax, az) || 1e-6;
    if (ax * t.dx + az * t.dz > 0 && alvo.imune <= 0) { t.dx += ax / ad * 1.1 * DT; t.dz += az / ad * 1.1 * DT; const n = Math.hypot(t.dx, t.dz); t.dx /= n; t.dz /= n; }  // curva leve
    t.x += t.dx * t.vel * DT; t.z += t.dz * t.vel * DT; t.resta -= t.vel * DT;
    if (Math.hypot(alvo.x - t.x, alvo.z - t.z) < t.raio + alvo.raio) { if (alvo.imune > 0 && alvo.estado === 'desvio') { if (!t.passou) { t.passou = true; acertar(luta, luta.lutadores[t.de], alvo, GOLPES[t.golpe], t.dx, t.dz, t.mandado); } } else if (acertar(luta, luta.lutadores[t.de], alvo, GOLPES[t.golpe], t.dx, t.dz, t.mandado, t) === null) continue; else t.resta = 0; }
    if (t.resta <= 0) luta.eventos.push({ tipo: 'sumiu', id: t.id, golpe: t.golpe, x: t.x, z: t.z });
  }
  luta.projeteis = luta.projeteis.filter(t => t.resta > 0);

  if (p.vida <= 0 || q.vida <= 0) {
    const v = p.vida <= 0 && q.vida <= 0 ? (sortear(luta) < .5 !== !!luta.espelho ? 0 : 1) : p.vida <= 0 ? 1 : 0, c = luta.lutadores[1 - v];
    c.estado = 'caido'; c.golpe = null; emitir(luta, 'caiu', c); terminar(luta, v, 'vida');
  } // sem limite de tempo (dono, 29/12): a luta só acaba quando a vida de alguém acabar
  return luta;
}

/** O que a tela precisa de um lutador para as barras e os botões. */
export const painel = l => ({ nome: l.nome, nivel: l.nivel, vida: Math.ceil(l.vida), vidaMax: l.vidaMax, fase: l.fase, vinculo: l.vinculo / 100, forma: l.forma, evo: l.tipo === 'jogador' && podeIr(l) && l.evoT <= 0 ? l.evo / 100 : null,
  especial: GOLPES[especialDe(l.sentimento, l.forma)]?.nome ?? null, ordem: l.ordemMandada ? l.ordem : null,
  golpes: l.golpes.map((id, i) => ({ id, nome: GOLPES[id].nome, visual: GOLPES[id].visual, pronto: 1 - Math.min(1, l.recargas[i] / GOLPES[id].recarga) })) });
