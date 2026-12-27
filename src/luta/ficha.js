// Vale para qualquer modo de luta (ao vivo ou, um dia, por turnos): atributos do lutador e conta do dano.
// Um modo só precisa entregar, no fim: luta.fim = { vencedor, motivo } e luta.lutadores[i] com tipo e nivel;
// progresso.js cuida do resto.
import { AFINACAO, GUARDIAO, NOME_GUARDIAO, VINKOUS, atributos, crescimento, formaPorNivel, golpesDe, nomeDe, vantagem } from './dados.js';

const DANO = .0248, PESO_NIVEL = .05;
// Rivais: quanto da vida e dos outros atributos cada tipo tem.
export const AJUSTE = { jogador: [1, 1], selvagem: [1, .85], visitante: [.97, .98] };

/** { especie, nivel, forma?, tipo: 'jogador'|'selvagem'|'visitante'|'guardiao', apelido? } */
export function criarFicha(d) {
  const tipo = d.tipo || 'jogador', chefe = tipo === 'guardiao';
  if (!chefe && !Object.hasOwn(VINKOUS, d.especie)) throw new Error('Vinkou desconhecido: ' + d.especie);
  const nivel = chefe ? GUARDIAO.nivel : Math.max(1, Math.min(100, d.nivel | 0)), forma = d.forma || (chefe ? 'filhote' : formaPorNivel(nivel)), g = crescimento(nivel, forma);
  const a = chefe ? { vida: GUARDIAO.vida * .6 * g, ataque: GUARDIAO.ataque * .2 * g, defesa: GUARDIAO.defesa * .2 * g, poder: GUARDIAO.poder * .2 * g, velocidade: GUARDIAO.velocidade } : atributos(d.especie, nivel, forma);
  const [mv, mf] = AJUSTE[tipo] || AJUSTE.jogador, vida = Math.round(a.vida * mv);
  return { tipo, especie: d.especie || 'forca', sentimento: chefe ? 'vazio' : d.especie, nome: d.apelido || (chefe ? NOME_GUARDIAO : nomeDe(d.especie, forma)), nivel, forma,
    vida, vidaMax: vida, ataque: a.ataque * mf, defesa: a.defesa * mf, poder: a.poder * mf, velocidade: a.velocidade, golpes: chefe ? [...GUARDIAO.golpes] : golpesDe(d.especie, nivel, forma) };
}
/** Cresce junto com a vida, então a luta entre iguais dura o mesmo em qualquer nível. */
export function calcularDano(de, para, golpe) {
  const A = golpe.usa === 'poder' ? de.poder : golpe.usa === 'ataque' ? de.ataque : (de.ataque + de.poder) / 2;
  const nivel = Math.max(.6, Math.min(1.6, 1 + PESO_NIVEL * (de.nivel - para.nivel)));
  return DANO * golpe.forca * A * A / (A + para.defesa) * vantagem(de.sentimento, para.sentimento) * nivel * (AFINACAO[de.sentimento] ?? 1);
}
