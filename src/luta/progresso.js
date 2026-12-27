// Níveis, experiência, encontros e o que vai para o arquivo salvo.
import { ESPECIES, FORMAS, NIVEL_FORMA, NIVEL_TESTE, NIVEL_GOLPE, ZONAS, GOLPES, NOME_GUARDIAO, golpesDe, nomeDe } from './dados.js';
import { sortear } from './acaso.js';

export const VERSAO = 1;
/** Experiência de vencer um selvagem deste nível. */
export const xpDoRival = nivel => 20 + 6 * nivel;
/** Quantas vitórias de mesmo nível enchem a barra: sobe devagar até o 100. */
const vitorias = nivel => 1 + .14 * (nivel - 1);
export const xpParaSubir = nivel => Math.round(xpDoRival(nivel) * vitorias(nivel));
const PREMIO = { selvagem: 1, visitante: 1.8, guardiao: 4, jogador: 1.2 }, PERDEU = .3;

export function novoProgresso(especie) {
  if (!ESPECIES.includes(especie)) throw new Error('Vinkou desconhecido: ' + especie);
  return { v: VERSAO, especie, nivel: 1, xp: 0, forma: 'bolinha', golpes: golpesDe(especie, 1), guardioes: { caverna: false }, vitorias: 0, derrotas: 0 };
}
export const barraXp = p => ({ xp: p.xp, total: xpParaSubir(p.nivel), parte: Math.min(1, p.xp / xpParaSubir(p.nivel)), cheio: p.nivel >= NIVEL_TESTE });
/** Só a primeira evolução existe na versão de teste. */
export const podeEvoluir = p => p.forma === 'bolinha' && p.nivel >= NIVEL_FORMA[1];

/** Soma experiência; devolve os avisos na ordem: xp, nivel, golpeNovo, podeEvoluir. */
export function ganharXp(p, xp, teto = NIVEL_TESTE) {
  const avisos = [{ tipo: 'xp', xp }];
  p.xp += Math.max(0, Math.round(xp));
  while (p.nivel < teto && p.xp >= xpParaSubir(p.nivel)) {
    p.xp -= xpParaSubir(p.nivel); p.nivel++;
    avisos.push({ tipo: 'nivel', nivel: p.nivel });
    if (p.nivel === NIVEL_GOLPE[2]) avisos.push({ tipo: 'golpeNovo', golpe: p.especie + 3, nome: GOLPES[p.especie + 3].nome });
    if (p.nivel === NIVEL_FORMA[1] && p.forma === 'bolinha') avisos.push({ tipo: 'podeEvoluir' });
  }
  if (p.nivel >= teto) p.xp = Math.min(p.xp, xpParaSubir(p.nivel));
  p.golpes = golpesDe(p.especie, p.nivel, p.forma);
  return avisos;
}
/** Chamar na cena do "Vinkar!". */
export function evoluir(p) {
  if (!podeEvoluir(p)) return null;
  p.forma = 'filhote'; p.golpes = golpesDe(p.especie, p.nivel, p.forma);
  return { tipo: 'evoluiu', nome: nomeDe(p.especie, p.forma), golpe: p.especie + 4, nomeGolpe: GOLPES[p.especie + 4].nome };
}
/** Aplica o fim da luta (uma vez só). Perder dá um pouco de experiência e nunca tira nada. */
export function aplicarResultado(p, luta, lado = 0) {
  const f = luta.fim; if (!f || f.vencedor === null) return [];
  const rival = luta.lutadores[1 - lado], venceu = f.vencedor === lado, avisos = [];
  const repetido = rival.tipo === 'guardiao' && p.guardioes.caverna;
  const xp = xpDoRival(rival.nivel) * (repetido ? 1.5 : PREMIO[rival.tipo] || 1) * (venceu ? 1 : PERDEU) * Math.max(.2, Math.min(1.3, 1 + (rival.nivel - p.nivel) * .12));
  if (venceu) p.vitorias++; else { p.derrotas++; avisos.push({ tipo: 'voltarPraca' }); }
  if (venceu && rival.tipo === 'guardiao' && !repetido) { p.guardioes.caverna = true; avisos.push({ tipo: 'guardiaoSalvo', nome: NOME_GUARDIAO }); }
  return [...avisos, ...ganharXp(p, Math.round(xp))];
}

/** Rival da zona, perto do nível do jogador e dentro dos limites dela. */
export function sortearSelvagem(zonaId, nivelJogador, semente) {
  const z = ZONAS.find(z => z.id === zonaId) || ZONAS[0], o = { r: semente | 0 };
  const especie = ESPECIES[Math.floor(sortear(o) * ESPECIES.length)], n = nivelJogador + Math.floor(sortear(o) * 3) - 1;
  return { tipo: 'selvagem', especie, nivel: Math.max(1, z.min, Math.min(z.max, n)) };
}
export function sortearVisitante(nivelJogador, semente) {
  const o = { r: semente | 0 };
  return { tipo: 'visitante', especie: ESPECIES[Math.floor(sortear(o) * ESPECIES.length)], nivel: Math.max(1, Math.min(NIVEL_TESTE, nivelJogador)) };
}
export const criarGuardiao = () => ({ tipo: 'guardiao', especie: 'forca' });
export const zonaIdeal = nivel => ZONAS.reduce((a, z) => Math.abs((z.min + z.max) / 2 - nivel) < Math.abs((a.min + a.max) / 2 - nivel) ? z : a).id;
export const meuLutador = p => ({ tipo: 'jogador', especie: p.especie, nivel: p.nivel, forma: p.forma });

export const salvar = p => JSON.stringify({ ...p, v: VERSAO });
/** Aceita texto ou objeto. Conserta números fora do lugar; devolve null se não der para aproveitar. */
export function carregar(dado) {
  let d = dado;
  try { if (typeof d === 'string') d = JSON.parse(d); } catch { return null; }
  if (!d || typeof d !== 'object' || !ESPECIES.includes(d.especie) || !Number.isInteger(d.v) || d.v < 1 || d.v > VERSAO) return null;
  const inteiro = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : a, p = novoProgresso(d.especie);
  p.nivel = inteiro(d.nivel, 1, NIVEL_TESTE); p.xp = inteiro(d.xp, 0, xpParaSubir(p.nivel) - (p.nivel < NIVEL_TESTE ? 1 : 0));
  p.forma = FORMAS.indexOf(d.forma) >= 1 && p.nivel >= NIVEL_FORMA[1] ? 'filhote' : 'bolinha';
  p.golpes = golpesDe(p.especie, p.nivel, p.forma); p.guardioes.caverna = d.guardioes?.caverna === true;
  p.vitorias = inteiro(d.vitorias, 0, 1e9); p.derrotas = inteiro(d.derrotas, 0, 1e9);
  return p;
}
