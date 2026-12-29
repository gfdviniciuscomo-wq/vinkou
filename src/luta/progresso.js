// Níveis, experiência, encontros e o que vai para o arquivo salvo.
import { ESPECIES, FORMAS, NIVEL_FORMA, NIVEL_MAXIMO, NIVEL_GOLPE, ZONAS, GOLPES, NOME_GUARDIAO, formaPorNivel, golpesDe, nomeDe, proximaForma } from './dados.js';
import { ATE_CHEFE, CHEFES, FORCA_CHEFE, IDS_CHEFES } from './chefes.js';
import { sortear } from './acaso.js';

export const VERSAO = 1;
/** Rival mais forte dá mais; mais fraco, quase nada. */
const peso = (rival, meu) => Math.max(.2, Math.min(1.3, 1 + (rival - meu) * .12));
/** Experiência de vencer um selvagem deste nível. */
export const xpDoRival = nivel => 20 + 6 * nivel + 12 * Math.max(0, nivel - 20);
/** Quantas vitórias de mesmo nível enchem a barra: sobe até quase quatro no 20. Dali em diante cai até uma e meia, para o caminho até o 100 não cansar. */
const vitorias = nivel => 1 + .14 * (nivel - 1);
/** Do 100 em diante (Ilha dos Espelhos) a conta segue a mesma, com cada nível pedindo um pouco mais: de uma e meia a três vitórias. */
export const xpParaSubir = nivel => Math.round(nivel > 100 ? xpDoRival(nivel) * (1.5 + (nivel - 100) * .03) : nivel <= 20 ? xpDoRival(nivel) * vitorias(nivel) : Math.max(xpDoRival(nivel) * 1.5, xpParaSubir(20) + 8 * (nivel - 20)));
const PREMIO = { selvagem: 1, visitante: 1.8, guardiao: 4, jogador: 1.2, chefe: 1.8, rival: .3 }, PRIMEIRA = 4, PERDEU = .3;   // PRIMEIRA: a primeira vitória sobre cada chefe

// forma: a maior forma já liberada. No mundo e no começo de toda luta ele é sempre bebê (bolinha).
export function novoProgresso(especie) {
  if (!ESPECIES.includes(especie)) throw new Error('Vinkou desconhecido: ' + especie);
  return { v: VERSAO, especie, nivel: 1, xp: 0, forma: 'bolinha', golpes: golpesDe(especie, 1), guardioes: { caverna: false }, chefes: [], vitorias: 0, derrotas: 0 };
}
export const barraXp = p => ({ xp: p.xp, total: xpParaSubir(p.nivel), parte: Math.min(1, p.xp / xpParaSubir(p.nivel)), cheio: p.nivel >= NIVEL_MAXIMO });
/** O nível já dá direito à próxima forma? Uma forma por vez: 15, 35, 55 e 80. */
export const podeEvoluir = p => FORMAS.indexOf(p.forma) < FORMAS.indexOf(formaPorNivel(p.nivel));

/** Soma experiência; devolve os avisos na ordem: xp, nivel, golpeNovo, podeEvoluir. */
export function ganharXp(p, xp, teto = NIVEL_MAXIMO) {
  const avisos = [{ tipo: 'xp', xp }];
  p.xp += Math.max(0, Math.round(xp));
  while (p.nivel < teto && p.xp >= xpParaSubir(p.nivel)) {
    p.xp -= xpParaSubir(p.nivel); p.nivel++;
    avisos.push({ tipo: 'nivel', nivel: p.nivel });
    if (p.nivel === NIVEL_GOLPE[2]) avisos.push({ tipo: 'golpeNovo', golpe: p.especie + 3, nome: GOLPES[p.especie + 3].nome });
    if (NIVEL_FORMA.includes(p.nivel) && podeEvoluir(p)) avisos.push({ tipo: 'podeEvoluir' });
  }
  if (p.nivel >= teto) p.xp = Math.min(p.xp, xpParaSubir(p.nivel));
  p.golpes = golpesDe(p.especie, p.nivel, p.forma);
  return avisos;
}
/** Chamar na cena do "Vinkar!". */
export function evoluir(p) {
  if (!podeEvoluir(p)) return null;
  const antes = p.golpes.length; p.forma = proximaForma(p.forma); p.golpes = golpesDe(p.especie, p.nivel, p.forma); const golpe = p.golpes[antes] ?? null;
  return { tipo: 'evoluiu', nome: nomeDe(p.especie, p.forma), golpe, nomeGolpe: golpe && GOLPES[golpe].nome };
}
/** Chefe: cada forma vencida (evento 'formaVencida') já dá experiência na hora, e ela fica mesmo que ele perca depois. */
export const vencerForma = (p, rival) => ganharXp(p, Math.round(xpDoRival(rival.nivel) * (FORCA_CHEFE[ATE_CHEFE[rival.especie]]?.xp ?? .6) * peso(rival.nivel, p.nivel)));
/** Aplica o fim da luta (uma vez só). Perder dá um pouco de experiência e nunca tira nada. parte: quanto da experiência vale (onde há missões, a luta solta dá pouca: SOLTA em regras/missoes.js). */
export function aplicarResultado(p, luta, lado = 0, parte = 1) {
  const f = luta.fim; if (!f || f.vencedor === null) return [];
  const rival = luta.lutadores[1 - lado], venceu = f.vencedor === lado, avisos = [];
  const repetido = rival.tipo === 'guardiao' && p.guardioes.caverna;
  const novo = venceu && rival.tipo === 'chefe' && !!CHEFES[rival.especie] && !p.chefes.includes(rival.especie);
  const xp = xpDoRival(rival.nivel) * (repetido ? 1.5 : novo ? PRIMEIRA : PREMIO[rival.tipo] || 1) * (venceu ? 1 : PERDEU) * peso(rival.nivel, p.nivel) * parte;
  if (venceu) p.vitorias++; else { p.derrotas++; avisos.push({ tipo: 'voltarPraca' }); }
  if (venceu && rival.tipo === 'guardiao' && !repetido) { p.guardioes.caverna = true; avisos.push({ tipo: 'guardiaoSalvo', nome: NOME_GUARDIAO }); }
  if (novo) { p.chefes.push(rival.especie); avisos.push({ tipo: 'chefeVencido', nome: rival.nome, chefe: rival.especie }); }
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
  return { tipo: 'visitante', especie: ESPECIES[Math.floor(sortear(o) * ESPECIES.length)], nivel: Math.max(1, Math.min(NIVEL_MAXIMO, nivelJogador)) };
}
export const criarGuardiao = () => ({ tipo: 'guardiao', especie: 'forca' });
/** O chefe entra bebê e pode ir até a Ultra, qualquer que seja a forma do jogador. */
export const criarChefe = id => ({ tipo: 'chefe', especie: id, nivel: CHEFES[id].nivel, liberada: ATE_CHEFE[id] });
/** Quantas formas o chefe tem na luta, contando a bolinha. */
export const formasDoChefe = id => FORMAS.indexOf(ATE_CHEFE[id]) + 1;
/** Muito mais forte que o jogador? Conta também para os outros rivais da ilha. */
export const perigoso = (nivelRival, p) => nivelRival > p.nivel + 3;
export const zonaIdeal = nivel => ZONAS.reduce((a, z) => Math.abs((z.min + z.max) / 2 - nivel) < Math.abs((a.min + a.max) / 2 - nivel) ? z : a).id;
/** Começa bebê; liberada diz até onde ele pode evoluir no meio da luta. */
export const meuLutador = p => ({ tipo: 'jogador', especie: p.especie, nivel: p.nivel, forma: 'bolinha', liberada: p.forma });

export const salvar = p => JSON.stringify({ ...p, v: VERSAO });
/** Aceita texto ou objeto. Conserta números fora do lugar; devolve null se não der para aproveitar. */
export function carregar(dado) {
  let d = dado;
  try { if (typeof d === 'string') d = JSON.parse(d); } catch { return null; }
  if (!d || typeof d !== 'object' || !ESPECIES.includes(d.especie) || !Number.isInteger(d.v) || d.v < 1 || d.v > VERSAO) return null;
  const inteiro = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : a, p = novoProgresso(d.especie);
  p.nivel = inteiro(d.nivel, 1, NIVEL_MAXIMO); p.xp = inteiro(d.xp, 0, xpParaSubir(p.nivel) - (p.nivel < NIVEL_MAXIMO ? 1 : 0));
  p.forma = FORMAS[Math.max(0, Math.min(FORMAS.indexOf(d.forma), FORMAS.indexOf(formaPorNivel(p.nivel))))];
  p.golpes = golpesDe(p.especie, p.nivel, p.forma); p.guardioes.caverna = d.guardioes?.caverna === true; if (Array.isArray(d.chefes)) p.chefes = IDS_CHEFES.filter(c => d.chefes.includes(c));
  p.vitorias = inteiro(d.vitorias, 0, 1e9); p.derrotas = inteiro(d.derrotas, 0, 1e9);
  return p;
}
