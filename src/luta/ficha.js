// Vale para qualquer modo de luta (ao vivo ou, um dia, por turnos): atributos do lutador e conta do dano.
// Um modo só precisa entregar, no fim: luta.fim = { vencedor, motivo } e luta.lutadores[i] com tipo e nivel;
// progresso.js cuida do resto.
import { CHEFES, FORCA_CHEFE } from './chefes.js';
import { AFINACAO, EVOLUIR, FORCA_FORMA, FORMAS, GUARDIAO, NIVEL_FORMA, NIVEL_MAXIMO, NOME_GUARDIAO, VINKOUS, atributos, crescimento, formaPorNivel, formaSelvagem, golpesDe, nomeDe, vantagem } from './dados.js';

const DANO = .0248, PESO_NIVEL = .05;
// Rivais: quanto da vida e dos outros atributos cada tipo tem.
export const AJUSTE = { jogador: [1, 1], selvagem: [1, .85], visitante: [.97, .98], chefe: [1, .98] };
// Vida do selvagem comum em cada forma (ele já entra nela, com a força toda): uma luta de igual para igual dura de 20 a 30 s.
const VIDA_SELVAGEM = [.9, .8, .78, .72, .62, .62];
// Quanto o selvagem comum bate em cada forma: desde que o R1 virou tiro (29/12), ele ataca mais nas formas grandes.
const BATE_SELVAGEM = [1, 1, .97, .93, .9, .9];
// Do nível 120 em diante o selvagem continua na Ultra, mas acompanha quem já é Lendário.
const SELVAGEM_120 = 1.08;
const ajusteDe = l => l.ajuste || l.tipo === 'chefe' && CHEFES[l.especie]?.ajuste || AJUSTE[l.tipo] || AJUSTE.jogador;

/** Largura do corpo em cada forma, em metros da luta: as formas grandes não entram uma na outra. */
export const RAIO_FORMA = [.35, .35, .42, .5, .56, .6];
const maior = (forma, liberada) => FORMAS.indexOf(liberada) > FORMAS.indexOf(forma) ? liberada : forma;
const numeros = (l, forma) => { if (l.tipo !== 'guardiao') return atributos(l.especie, l.nivel, forma); const g = crescimento(l.nivel, forma), G = GUARDIAO; return { vida: G.vida * .6 * g, ataque: G.ataque * .2 * g, defesa: G.defesa * .2 * g, poder: G.poder * .2 * g, velocidade: G.velocidade }; };
/** Põe no lutador os números da forma em que ele está. A força toda do nível é a da maior forma liberada (tabela em dados.js). */
export function vestirForma(l, forma) {
  const a = numeros(l, l.liberada), n = FORMAS.indexOf(forma), T = l.tipo === 'chefe' && CHEFES[l.especie] ? FORCA_CHEFE[l.liberada] : null, f = T ? T.forca[n] : FORCA_FORMA.forca[l.liberada][n], d = T ? T.defesa[n] : FORCA_FORMA.defesa[l.liberada][n], [mv, mf] = ajusteDe(l);
  l.forma = forma; l.vidaMax = Math.round(a.vida * d * mv); l.ataque = a.ataque * f * mf; l.poder = a.poder * f * mf; l.defesa = a.defesa * d * mf; if (l.tipo !== 'guardiao') { l.golpes = golpesDe(l.especie, l.nivel, forma); if (l.raio) l.raio = RAIO_FORMA[n]; } return l;
}
/** liberada: até que forma ele pode evoluir no meio da luta; sem isso o jogador já está na maior.
 *  Rival não precisa dizer: a forma dele (ou a do nível) é a maior, e ele entra bebê; o selvagem comum já entra nela e fica assim. O guardião tem um corpo só: 'bolinha' é ele
 *  contido e 'filhote' é ele furioso.
 *  { especie, nivel, forma?, liberada?, tipo: 'jogador'|'selvagem'|'visitante'|'guardiao'|'chefe'|'rival', apelido?, ajuste?, perfil? }  ajuste e perfil: só dos cinco rivais (regras/rivais.js) */
export function criarFicha(d) {
  const tipo = d.tipo || 'jogador', chefe = tipo === 'guardiao';
  if (!chefe && !Object.hasOwn(VINKOUS, d.especie) && !(tipo === 'chefe' && Object.hasOwn(CHEFES, d.especie))) throw new Error('Vinkou desconhecido: ' + d.especie);
  const nivel = chefe ? GUARDIAO.nivel : Math.max(1, Math.min(NIVEL_MAXIMO, d.nivel | 0)), dada = d.forma || (chefe ? 'filhote' : tipo === 'selvagem' ? formaSelvagem(nivel) : formaPorNivel(nivel));
  const liberada = maior(dada, d.liberada), forma = !EVOLUIR.ligado ? liberada : tipo === 'jogador' ? dada : tipo === 'selvagem' ? liberada : 'bolinha';      // desligado: já entra na maior; o selvagem comum também, e não evolui na luta
  const a = numeros({ tipo, especie: d.especie, nivel }, forma);
  const [mv, mf] = ajusteDe({ tipo, especie: d.especie, ajuste: tipo === 'rival' && d.ajuste }), vida = Math.round(a.vida * mv * (tipo === 'selvagem' && nivel >= NIVEL_FORMA[5] ? SELVAGEM_120 : 1) * (tipo === 'selvagem' ? VIDA_SELVAGEM[FORMAS.indexOf(forma)] : 1));
  const alto = tipo === 'selvagem' && nivel >= NIVEL_FORMA[5] ? SELVAGEM_120 : 1, bate = mf * alto * (tipo === 'selvagem' ? BATE_SELVAGEM[FORMAS.indexOf(forma)] : 1);
  const l = { tipo, especie: d.especie || 'forca', sentimento: chefe ? 'vazio' : d.especie, nome: d.apelido || (chefe ? NOME_GUARDIAO : nomeDe(d.especie, forma)), nivel, forma, liberada,
    vida, vidaMax: vida, ataque: a.ataque * bate, defesa: a.defesa * mf, poder: a.poder * bate, velocidade: a.velocidade, golpes: chefe ? [...GUARDIAO.golpes] : golpesDe(d.especie, nivel, forma), ...(tipo === 'rival' && { ajuste: d.ajuste, perfil: d.perfil || 'visitante' }) };
  if (liberada !== forma) { vestirForma(l, forma); l.vida = l.vidaMax; } return l;
}
/** Cresce junto com a vida, então a luta entre iguais dura o mesmo em qualquer nível. */
export function calcularDano(de, para, golpe) {
  const A = golpe.usa === 'poder' ? de.poder : golpe.usa === 'ataque' ? de.ataque : (de.ataque + de.poder) / 2;
  const nivel = Math.max(.6, Math.min(1.6, 1 + PESO_NIVEL * (de.nivel - para.nivel)));
  return DANO * golpe.forca * A * A / (A + para.defesa) * vantagem(de.sentimento, para.sentimento) * nivel * (AFINACAO[de.sentimento] ?? 1);
}
