// Os cinco rivais espalhados pelo mundo: quem são, onde ficam, como lutam, o que dizem e o que dão. Só dados e contas, sem tela.
// Quem mostra na tela e conversa é src/rivais.js. O que fica no jogo salvo é só g.rivais (ver novosRivais).
import { ESPECIES, NIVEL_MAXIMO, VENCE, formaPorNivel, vantagem } from '../luta/dados.js';
import { LONGE } from './terreno.js';

/** Quanto o nível do rival passa do nível do jogador. */
export const ACIMA = 3;
/** Segundos de jogo entre um prêmio de revanche e outro, com o mesmo rival. */
export const ESPERA_REVANCHE = 600;
const REVANCHE = 5; // a revanche dá um quinto

// luta: jeito de treinar (os mesmos números de PERFIS, em luta/ia.js). ajuste: [vida, força], acertado com testes-luta/rivais.mjs (abaixo de 1 porque na luta o rival bate mais forte quando está atrás: embalo, em luta/motor.js).
// troca: que Vinkou usar quando o de sempre já é de alguém. mapa: a terra onde mora. onde: dica do painel de medalhas.
// falas: {v} é o Vinkou do rival, {m} é o do jogador. oi: balão; convite: antes da primeira; volta: antes da revanche; ganhei, perdi e perdiDeNovo: no fim; recusa: "agora não".
export const RIVAIS = [
  { id: 'caio', nome: 'Caio Trovão', titulo: 'O rival apressado', modelo: 'duelista_3', roupa: [[52, 110, 48, 1.3], [250, 300, 215, 1.2]], especie: 'alegria', troca: ['coragem', 'esperanca', 'amizade'],
    mapa: 'campo', x: 13, z: 91, rot: -1.571, nivel: 15, moedas: 1000, xp: 400, medalha: { nome: 'Medalha do Trovão', cor: 0xffc928, letra: '#a86a08', desenho: 'raio' }, onde: 'Na praia, perto do cais',
    luta: { desvio: .16, rebate: .04, erro: .13, pausa: [.5, 1.2], escolhe: .35, abertura: 0, atento: true }, ajuste: [.7, .69],
    falas: { oi: 'Ei! Ei! Aqui! Rápido!', convite: 'Oi eu sou o Caio e esse é {v} e a gente é muito rápido! Vamos lutar? Vamos? Já? Agora?', volta: 'Você voltou! Eu já estava contando os segundos. Um, dois... cansei! Vamos lutar!', ganhei: 'Ganhei! Viu? Nem deu tempo de piscar! De novo? De novo?', perdi: 'O quê? Já acabou? Eu ainda nem respirei! Toma a medalha, você mereceu!', perdiDeNovo: 'Perdi rapidinho! Até para perder eu sou o mais rápido!', recusa: 'Tá bom! Eu espero. Já esperei. Voltou?' } },
  { id: 'lina', nome: 'Lina Ventania', titulo: 'A rival brincalhona', modelo: 'menina', roupa: [[155, 205, 92, 1], [38, 65, 195, .7], [240, 290, 165, 1.2]], especie: 'liberdade', troca: ['esperanca', 'amizade', 'verdade'],
    mapa: 'campo', x: -62, z: -52, rot: .9, nivel: 25, moedas: 1500, xp: 700, medalha: { nome: 'Medalha do Vento', cor: 0x7fe0c4, letra: '#14806a', desenho: 'vento' }, onde: 'No alto do morro, a oeste da caverna',
    luta: { desvio: .62, rebate: .06, erro: .07, pausa: [1.3, 2.4], escolhe: .5, abertura: .15, atento: true }, ajuste: [.66, .7],
    falas: { oi: 'Pega-pega aqui no alto?', convite: 'Que vento bom! {v} adora brincar de pega-pega. O jogo é assim: vocês tentam acertar e a gente some! Topa?', volta: 'Oba, mais pega-pega! Desta vez {v} treinou uma cambalhota nova.', ganhei: 'Passou vento aí? Era a gente! Foi divertido, volta logo!', perdi: 'Ha, ha! Você pegou a gente direitinho! Esta medalha voou para você.', perdiDeNovo: 'Pegou de novo! Acho que {v} riu demais no meio da cambalhota.', recusa: 'Então fica e sente o vento. Ele não tem pressa.' } },
  { id: 'bruno', nome: 'Bruno Muralha', titulo: 'O rival calado', modelo: 'duelista_1', roupa: [[70, 140, 16, 1.6], [205, 260, 28, 1]], especie: 'forca', troca: ['amizade', 'coragem', 'paz'],
    mapa: 'sombria', x: -1 + LONGE.x, z: 167 + LONGE.z, rot: 1.35, nivel: 45, moedas: 2500, xp: 1300, medalha: { nome: 'Medalha da Muralha', cor: 0xc08a5a, letra: '#8a5526', desenho: 'muralha' }, onde: 'Na entrada da Ilha Sombria',
    luta: { desvio: .06, rebate: .26, erro: .1, pausa: [1.6, 2.8], escolhe: .6, abertura: .2, atento: true }, ajuste: [.72, .65],
    falas: { oi: 'Hum.', convite: 'Hum. Muralha. Eu. {v} também. Luta?', volta: 'Hum. De novo. Bom.', ganhei: 'Muralha de pé. Descansa. Volta.', perdi: 'Hum. A muralha caiu. Primeira vez. Toma. Parabéns.', perdiDeNovo: 'Caiu de novo. Vou pôr mais tijolo.', recusa: 'Hum. Eu fico aqui. Muro não anda.' } },
  { id: 'nara', nome: 'Nara Neblina', titulo: 'A rival misteriosa', modelo: 'duelista_2', roupa: [[70, 165, 268, 1.1], [165, 260, 250, 1], [320, 350, 285, .8]], especie: 'sonho', troca: ['paz', 'sabedoria', 'verdade'],
    mapa: 'sombria', x: -8 + LONGE.x, z: 217 + LONGE.z, rot: 1.9, nivel: 75, moedas: 3500, xp: 2500, medalha: { nome: 'Medalha da Neblina', cor: 0xa98be8, letra: '#6b48b8', desenho: 'lua' }, onde: 'No fundo da Ilha Sombria',
    luta: { desvio: .32, rebate: .24, erro: .07, pausa: [1.2, 2.2], escolhe: .75, abertura: .5, atento: true }, ajuste: [.55, .62],
    falas: { oi: 'Eu sabia que você vinha...', convite: 'A neblina me contou que você vinha. Só não contou quem ganha. {v} também quer saber. Vamos descobrir?', volta: 'Sonhei com esta luta de novo. Acordei bem na melhor parte. Vamos ver o final?', ganhei: 'A neblina fechou. Amanhã ela abre, e você tenta outra vez.', perdi: 'Que estranho... no meu sonho era eu quem ganhava. A medalha é sua. A neblina aprova.', perdiDeNovo: 'Já vi este final. É bonito, mesmo quando não é o meu.', recusa: 'Tudo bem. Eu já sabia. A neblina conta tudo.' } },
  { id: 'ravi', nome: 'Ravi, o Campeão', titulo: 'O grande rival', modelo: 'menino', roupa: [[200, 260, 352, 1.1]], especie: null, troca: [],
    mapa: 'espelhos', x: -653, z: 256, rot: .3, nivel: 120, moedas: 5000, xp: 6000, medalha: { nome: 'Medalha do Campeão', cor: 0xffd75a, letra: '#a86a08', desenho: 'taca' }, onde: 'Na Praia de Vidro, na Ilha dos Espelhos',
    luta: { desvio: .4, rebate: .28, erro: .07, pausa: [.8, 1.6], escolhe: .85, abertura: .25, atento: true }, ajuste: [.46, .66],
    falas: { oi: 'Boa tarde. Sim, sou eu mesmo.', convite: 'Muito prazer, sou o Ravi, o Campeão. Escolhi {v} porque leva vantagem contra {m}. Estudar também é treinar. Vamos, por gentileza?', volta: 'Que bom rever você. Treinei o dobro e penteei o cabelo o triplo. Aceita uma revanche?', ganhei: 'Foi uma ótima luta, de verdade. A minha parte foi um pouquinho melhor.', perdi: 'Eu... perdi? Que elegante da sua parte! O título de Campeão agora é seu. Use com carinho.', perdiDeNovo: 'De novo? Muito bem. Vou precisar de um espelho maior para treinar.', recusa: 'Sem problema. Um campeão sabe esperar. E fica bem esperando.', trancado: 'Boa tarde! Eu só luto com quem já venceu os outros quatro rivais. Nada pessoal, é a fila. Ainda falta vencer: ' } },
];
const DOS_OUTROS = RIVAIS.filter(r => r.especie).map(r => r.especie), vence = (a, b) => VENCE[a].includes(b);
export const rivalDe = id => RIVAIS.find(r => r.id === id);

/** O Vinkou de cada rival, conforme o do jogador: { caio: 'alegria', ... }. Sempre o mesmo para a mesma escolha; nenhum repete, nenhum é igual ao do jogador, e o do Ravi leva vantagem. */
export function equipe(minha) {
  const contra = ESPECIES.filter(e => vence(e, minha)), ravi = contra.find(e => !DOS_OUTROS.includes(e)) || contra[0], usados = new Set([minha, ravi]), r = {};
  for (const x of RIVAIS) if (x.especie && !usados.has(x.especie)) usados.add(r[x.id] = x.especie);
  for (const x of RIVAIS) if (x.especie && !r[x.id]) usados.add(r[x.id] = [...x.troca, ...ESPECIES].find(e => !usados.has(e)));
  r.ravi = ravi; return r;
}
export const nivelDoRival = (r, meu) => Math.min(NIVEL_MAXIMO, Math.max(r.nivel, meu + ACIMA));
/** A ficha para a luta (L.criarFicha). Perto do nível máximo não dá para ele ficar acima: cada nível que falta vira um pouco mais de vida e de força. */
export function fichaDoRival(r, minha, meu) {
  const especie = equipe(minha)[r.id], nivel = nivelDoRival(r, meu), falta = (1 + Math.max(0, meu + ACIMA - nivel) * SEM_NIVEL) * (meu + ACIMA >= nivel && formaPorNivel(nivel) !== formaPorNivel(meu) ? FORMA_A_MAIS : 1), [v, f] = r.ajuste;
  return { tipo: 'rival', especie, nivel, ajuste: [v * falta * vantagem(minha, especie) ** ABAFA, f * falta * vantagem(especie, minha) ** -ABAFA], perfil: r.luta };
}
// ABAFA: quanto da vantagem entre os Vinkous some, para nenhuma escolha de ovo ficar impossível contra um rival. O resto continua valendo.
// FORMA_A_MAIS: nos três níveis em que só o rival já tem a forma seguinte, ele vem um pouco mais leve.
const SEM_NIVEL = .04, ABAFA = .6, FORMA_A_MAIS = .92;

// ---------- jogo salvo ----------
/** g.rivais = { caio: { v: vitórias, livre: hora (g.tempo) em que a revanche volta a dar prêmio }, ... }. */
export const novosRivais = () => Object.fromEntries(RIVAIS.map(r => [r.id, { v: 0, livre: 0 }]));
/** Aceita qualquer coisa: jogo salvo antigo não tem nada disto, e número estragado vira zero. */
export function carregarRivais(d, tempo = 0) {
  const n = novosRivais(), num = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0; if (!d || typeof d !== 'object') return n;
  for (const id in n) { const q = d[id]; if (q && typeof q === 'object') { n[id].v = num(q.v, 1e6); n[id].livre = num(q.livre, Math.floor(tempo) + ESPERA_REVANCHE); } } return n;
}
export const venceuRivalAntes = (m, id) => m[id].v > 0;
/** Segundos que faltam para a revanche dar prêmio outra vez. */
export const esperaDoRival = (m, id, tempo) => m[id].v ? Math.max(0, m[id].livre - tempo) : 0;
/** Quem ainda falta vencer antes do Ravi. */
export const faltamParaOCampeao = m => RIVAIS.filter(r => r.especie && !m[r.id].v);
export const podeLutar = (m, r) => !!r.especie || !faltamParaOCampeao(m).length;
export const campeao = m => !!m && RIVAIS.every(r => m[r.id]?.v > 0);
/** O que esta vitória vale agora: { primeira, moedas, xp }. */
export function premioDoRival(m, r, tempo) {
  if (!m[r.id].v) return { primeira: true, moedas: r.moedas, xp: r.xp };
  return esperaDoRival(m, r.id, tempo) ? { primeira: false, moedas: 0, xp: 0 } : { primeira: false, moedas: r.moedas / REVANCHE, xp: r.xp / REVANCHE };
}
/** Venceu: anota, devolve o prêmio e diz se foi agora que virou Campeão. A espera só recomeça quando houve prêmio. */
export function venceuRival(m, r, tempo) {
  const p = premioDoRival(m, r, tempo), era = campeao(m); m[r.id].v++; if (p.moedas) m[r.id].livre = Math.floor(tempo) + ESPERA_REVANCHE; return { ...p, campeao: !era && campeao(m) };
}
