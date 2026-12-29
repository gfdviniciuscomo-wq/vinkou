// Missões, selo do chefe e a passagem de cada fase. Só dados e contas: nada de tela. A Ilha Sombria e as próximas ilhas são mais um item em FASES.
import { ESPECIES } from '../luta/dados.js';
import { CANTOS, ZONAS_SELVAGENS } from './mundo.js';
import { FASE_ESPELHOS } from './espelhos.js';

/** Como se ganha o Selo Dourado. Trocar aqui, a qualquer hora, não estraga jogo salvo nenhum (o que cada um já fez conta nos dois modos).
 *  'chefe': vencer o guardião. 'missoes': vencer o guardião E, em cada uma das 3 áreas, cumprir todos os pedidos da pessoa e vencer um de cada tipo.
 *  Nos dois, o portão também pede o nível da fase. */
export let SELO_POR = 'chefe';
/** Só para os testes. */
export const mudarSelo = v => { SELO_POR = v === 'missoes' ? 'missoes' : 'chefe'; };

/** Moedas de cada missão, pela ordem dela no jogo inteiro (1, 2, 3... somando todas as ilhas): 300, 350, 400 e assim por diante. É a única conta de moedas: as ilhas novas entram nela sozinhas. */
export const moedasDaMissao = ordem => 250 + 50 * ordem;
const CHEFE_PAGA = 2, BONUS = 1.5; // a missão do chefe vale duas vezes a última da ilha; o bônus de um de cada tipo, uma vez e meia a missão dali
/** Onde há missões, vencer sem ser por elas dá só esta parte da experiência. O grosso vem de completar a missão. */
export const SOLTA = { selvagem: .3, guardiao: .25 };
/** Espera para repetir a missão do chefe, em segundos de jogo. */
export const ESPERA_CHEFE = 300;
/** 1000 vira 1.000. */
export const milhar = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/** nivel: o que o portão pede. chefe: dá o selo, uma vez; missao: quem dá a missão dele é a última pessoa da ilha (nivel: a partir de quando). Área: aPartir (nível da missão: quando a bússola passa a levar para lá) e xp de cada missão (repete sempre); as moedas saem de moedasDaMissao.
 *  missoes: os pedidos da pessoa, em ordem, repetindo depois do último; pode ter 2, 3, 4 ou quantos quiser. tipo: vencer (de tantos), seguidas (sem perder) ou tipos (diferentes). fala: o que a pessoa diz.
 *  pessoa: modelo de modelos/, tons da roupa (repintar.js) e canto, o id em CANTOS. Fase ou ilha nova: mais um item aqui, com as áreas e as pessoas dela.
 *  Vencer um de cada tipo ali dá um bônus, uma vez só, sem ser obrigatório. */
export const FASES = [
  { id: 'campo', nome: 'Vila e Campo', libera: 'Ilha Sombria', nivel: 18,
    chefe: { id: 'caverna', nome: 'Guardião da caverna', nivel: 18, selo: 'Selo Dourado', desenho: 'coroa', cor: 0xe5a31a,
      missao: { aPartir: 18, xp: 1000, lugar: 'guardião da caverna', fala: 'O guardião da caverna está dominado pelo Vazio, e o campo está perdendo a cor. Vocês têm coragem de enfrentar ele?', outraVez: 'O guardião Auriúro ficou livre e quer treinar com vocês de novo. Vencem mais uma luta com ele?' } },
    areas: [
      { id: 'fraca', desenho: 'folha', cor: 0x4bab3c, zonas: ['mato-vila', 'campo-alto'], aPartir: 1, xp: 170,
        pessoa: { canto: 'cercado', nome: 'Dona Cida', titulo: 'a pastora', modelo: 'duelista_2', roupa: [[70, 200, 265, 1]], lugar: 'Cercado da Dona Cida', oi: 'Socorro! Minhas ovelhas!' },
        missoes: [{ tipo: 'vencer', de: 5, fala: 'Os selvagens estão assustando minhas ovelhas! Vocês vencem 5 deles para mim?' }, { tipo: 'seguidas', de: 3, fala: 'As ovelhas só dormem se vocês mostrarem quem manda. Vencem 3 seguidas, sem perder nenhuma?' }, { tipo: 'tipos', de: 3, fala: 'Tem bicho de todo jeito rondando o cercado. Vencem 3 de tipos diferentes?' }] },
      { id: 'media', desenho: 'onda', cor: 0x2f8fe0, zonas: ['mato-praia', 'bosque-sul'], aPartir: 7, xp: 330,
        pessoa: { canto: 'pesca', nome: 'Seu Tião', titulo: 'o dono da barraca de pesca', modelo: 'duelista_1', roupa: [[190, 262, 150, 1.1]], lugar: 'Barraca do Seu Tião', oi: 'Cadê o meu peixe?' },
        missoes: [{ tipo: 'vencer', de: 4, fala: 'Os selvagens do mato roubam meus peixes toda noite! Vocês vencem 4 deles?' }, { tipo: 'tipos', de: 3, fala: 'Cada um rouba de um jeito diferente! Vencem 3 de tipos diferentes?' }, { tipo: 'seguidas', de: 3, fala: 'Hoje eu quero pescar em paz. Vencem 3 seguidas, sem perder nenhuma?' }] },
      { id: 'forte', desenho: 'rocha', cor: 0xb8663a, zonas: ['colina-oeste', 'mato-caverna'], aPartir: 11, xp: 620,
        pessoa: { canto: 'mirante', nome: 'Jurema', titulo: 'a guia da colina', modelo: 'duelista_4', roupa: [[330, 390, 30, 1], [0, 30, 30, 1], [170, 260, 120, 1]], lugar: 'Acampamento da Jurema', oi: 'Ei, aventureiros!' },
        missoes: [{ tipo: 'vencer', de: 3, fala: 'Os selvagens fecharam a trilha da colina, e ninguém mais passa. Vocês vencem 3 deles?' }, { tipo: 'seguidas', de: 3, fala: 'Quero ver se vocês aguentam a subida. Vencem 3 seguidas, sem perder nenhuma?' }, { tipo: 'tipos', de: 3, fala: 'Estou fazendo o mapa dos bichos daqui. Vencem 3 de tipos diferentes para eu anotar?' }] },
    ] },
];
/** Um prêmio de missão ou de selo nunca sobe mais que isto. */
export const NIVEIS_NO_MAXIMO = 2;
FASES.push(FASE_ESPELHOS);
let ordem = 0;
for (const f of FASES) for (const a of f.areas) { a.fase = f.id; a.nome = a.pessoa.nome; a.moedas = moedasDaMissao(++ordem); a.bonus = a.moedas * BONUS; a.lugares = a.zonas.map(id => ZONAS_SELVAGENS.find(z => z.id === id)); Object.assign(a.pessoa, CANTOS.find(c => c.id === a.pessoa.canto), { id: a.id }); a.nivel = [Math.min(...a.lugares.map(q => q.nivel[0])), Math.max(...a.lugares.map(q => q.nivel[1]))]; }
// a missão do chefe se comporta como uma área a mais, sem mato nem bônus
for (const f of FASES) { const c = f.chefe, u = f.areas.at(-1), q = c.missao; c.missao = { ...q, id: 'chefe', chefe: true, fase: f.id, desenho: c.desenho, cor: c.cor, nome: c.nome, pessoa: u.pessoa, moedas: u.moedas * CHEFE_PAGA, missoes: [{ tipo: 'chefe', de: 1, fala: q.fala }] }; }
/** O mato com missão em volta deste ponto, mesmo nas falhas do capim. null fora de todos. */
export const matoEm = (x, z) => ZONAS_SELVAGENS.find(q => areaDaZona(q.id) && Math.hypot(x - q.x, z - q.z) < q.raio) || null;
/** De que área é este mato? null se ele ainda não tem missão. */
export const areaDaZona = zona => { for (const f of FASES) for (const a of f.areas) if (a.zonas.includes(zona)) return a; return null; };

// ---------- o que vai para o jogo salvo ----------
/** A tarefa da vez nesta área. */
const tarefa = (a, q) => a.missoes[q.i % a.missoes.length];
// { campo: { aceita: id da área cuja missão a pessoa aceitou, 'chefe' ou null; chefe: { feitas, livre: tempo de jogo em que a missão do chefe volta }; areas: { fraca: { i: qual tarefa, v: quantas, t: [tipos desta tarefa], feitas, album: [tipos já vencidos ali], bonus } }, atual: id da última área, selo, passe } }
const conta = (n, max) => Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0, tipos = l => Array.isArray(l) ? ESPECIES.filter(e => l.includes(e)) : [];
/** Aceita qualquer coisa (jogo antigo não tem nada disso) e devolve sempre um progresso inteiro e válido. */
export function carregarMissoes(d) {
  const m = {}; for (const f of FASES) {
    const v = d && typeof d === 'object' ? d[f.id] : null, q = m[f.id] = { areas: {}, atual: f.areas.some(a => a.id === v?.atual) ? v.atual : null, selo: v?.selo === true, passe: v?.selo === true && v?.passe === true, chefe: { feitas: conta(v?.chefe?.feitas, 1e9), livre: conta(v?.chefe?.livre, 1e9) } };
    for (const a of f.areas) { const s = v?.areas?.[a.id], i = conta(s?.i, 1e9) % a.missoes.length, T = a.missoes[i], t = T.tipo === 'tipos' ? tipos(s?.t).slice(0, T.de - 1) : []; q.areas[a.id] = { i, v: T.tipo === 'tipos' ? t.length : conta(s?.v, T.de - 1), t, feitas: conta(s?.feitas, 1e9), album: tipos(s?.album), bonus: s?.bonus === true }; }
    const antiga = v && v.aceita === undefined && q.atual && q.areas[q.atual].v > 0 ? q.atual : null; q.aceita = v?.aceita === 'chefe' || f.areas.some(a => a.id === v?.aceita) ? v.aceita : antiga; // antes das pessoas não se aceitava nada: missão pela metade continua valendo
  } return m;
}
export const moedasValidas = n => conta(n, 1e9);

// ---------- contas ----------
/** { tipo, v, de } da tarefa desta área; album: tipos já vencidos; faltam: os que faltam para o bônus. O tipo do próprio jogador não aparece no mato, então não conta. */
export function situacao(m, a, minha) { if (a.chefe) return { ...a.missoes[0], ...(m[a.fase].selo ? { fala: a.outraVez } : {}), v: 0, aceita: m[a.fase].aceita === a.id, usados: [], ordem: [], feitas: m[a.fase].chefe.feitas, album: [], faltam: [], total: 0, bonus: false }; const q = m[a.fase].areas[a.id], l = ESPECIES.filter(e => e !== minha); return { ...tarefa(a, q), v: q.v, aceita: m[a.fase].aceita === a.id, usados: q.t, ordem: l, feitas: q.feitas, album: l.filter(e => q.album.includes(e)), faltam: q.bonus ? [] : l.filter(e => !q.album.includes(e)), total: l.length, bonus: q.bonus }; }
/** Tipos que ainda faltam para o bônus deste mato. */
export const faltamNoMato = (m, zona, minha) => { const a = areaDaZona(zona); return a ? situacao(m, a, minha).faltam : []; };
/** Tipos que ajudam agora: na missão de tipos diferentes, os que ainda não valeram; senão, os que faltam para o bônus. */
export const ajudamNoMato = (m, zona, minha) => { const a = areaDaZona(zona); if (!a) return []; const s = situacao(m, a, minha); return s.aceita && s.tipo === 'tipos' ? ESPECIES.filter(e => e !== minha && !s.usados.includes(e)) : s.faltam; };
/** Aceita a missão da pessoa desta área. Só uma de cada vez: a de antes fica guardada do jeito que estava. */
export function aceitar(m, a) { m[a.fase].aceita = a.id; if (!a.chefe) m[a.fase].atual = a.id; }
/** A área da missão aceita (ou a missão do chefe, que tem chefe: true), ou null. */
export const aceita = (m, f) => m[f.id].aceita === 'chefe' ? f.chefe.missao : f.areas.find(a => a.id === m[f.id].aceita) || null;
/** Segundos de jogo que faltam para a missão do chefe voltar; 0: já pode. */
export const esperaDoChefe = (m, f, tempo) => Math.max(0, Math.min(ESPERA_CHEFE, m[f.id].chefe.livre - tempo));
/** Venceu o chefe com a missão dele aceita: devolve a missão, para o prêmio, e começa a espera. Sem missão: null. */
export function cumpriuChefe(m, f, tempo) { const q = m[f.id]; if (q.aceita !== 'chefe') return null; q.aceita = null; q.chefe.feitas++; q.chefe.livre = Math.floor(tempo) + ESPERA_CHEFE; return f.chefe.missao; }
/** Venceu um selvagem neste mato. Sem missão aceita aqui, só vale para o bônus. Devolve { area, tipo, v, de, contou, completou, bonus, album, total }, ou null se este mato não tem missão. */
export function venceuSelvagem(m, zona, especie, minha) {
  const a = areaDaZona(zona); if (!a) return null; const f = m[a.fase], q = f.areas[a.id], T = tarefa(a, q), vale = f.aceita === a.id; let contou = vale;
  if (!vale); else if (T.tipo === 'tipos') { contou = !q.t.includes(especie); if (contou) q.t.push(especie); q.v = q.t.length; } else q.v++;
  if (!q.album.includes(especie)) q.album.push(especie); const v = q.v, completou = vale && v >= T.de, s = situacao(m, a, minha), bonus = !q.bonus && !s.faltam.length;
  if (completou) { q.i = (q.i + 1) % a.missoes.length; q.v = 0; q.t = []; q.feitas++; f.aceita = null; } if (bonus) q.bonus = true;
  return { area: a, ...T, v, aceita: vale, contou, completou, bonus, album: s.album, total: s.total };
}
/** Perdeu para um selvagem: só a missão das vitórias seguidas volta ao zero. true se havia o que perder. */
export function perdeuSelvagem(m, zona) { const a = areaDaZona(zona), q = a && m[a.fase].areas[a.id]; if (!q || m[a.fase].aceita !== a.id || tarefa(a, q).tipo !== 'seguidas' || !q.v) return false; q.v = 0; return true; }
/** Venceu um chefe que vale selo, em qualquer nível ('caverna' é o guardião). Devolve a fase se é a primeira vez. No modo 'missoes' o selo só vale com as áreas completas (temSelo). */
export function venceuChefe(m, id) { const f = FASES.find(f => f.chefe.id === id); if (!f || m[f.id].selo) return null; m[f.id].selo = true; return f; }
/** A área certa para o nível: é para a pessoa dela que a bússola aponta quando não há missão aceita. */
export function areaCerta(m, f, nivel) {
  const certa = f.areas.findLast(a => a.aPartir <= nivel) || f.areas[0], faltam = areasQueFaltam(m, f);
  return !faltam.length || nivel < f.nivel && faltam.includes(certa) ? certa : faltam.find(a => a.aPartir <= nivel) || certa; // no modo 'missoes', volta às áreas que ficaram para trás
}
/** O mato certo da área: o primeiro da lista (o que fica junto da pessoa) que ainda chega ao nível do jogador. */
export const matoCerto = (a, nivel) => a.lugares.find(z => z.nivel[1] >= nivel) || a.lugares[0];
/** Área completa, no modo 'missoes': todos os pedidos da pessoa feitos ao menos uma vez e um de cada tipo vencido. */
export const areaCompleta = (m, a) => { const q = m[a.fase].areas[a.id]; return q.feitas >= a.missoes.length && q.bonus; };
/** Áreas que ainda faltam para o selo. No modo 'chefe', nenhuma. */
export const areasQueFaltam = (m, f) => SELO_POR === 'missoes' ? f.areas.filter(a => !areaCompleta(m, a)) : [];
/** O que falta para o portão: { nivel: o nível pedido ou 0, chefe: true se falta vencer o guardião, areas: as que faltam completar }. */
export const falta = (m, f, nivel) => ({ nivel: nivel < f.nivel ? f.nivel : 0, chefe: !m[f.id].selo, areas: areasQueFaltam(m, f) });
/** O selo já é da pessoa? */
export const temSelo = (m, f) => m[f.id].selo && (m[f.id].passe || !areasQueFaltam(m, f).length);
/** Entrega o selo e libera a passagem. false se ainda falta alguma coisa. */
export function entregar(m, f, nivel) { const q = falta(m, f, nivel); if (q.nivel || q.chefe || q.areas.length) return false; m[f.id].passe = true; return true; }
