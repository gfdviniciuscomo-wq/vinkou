// Dados dos Vinkous, golpes, vantagens e zonas. Só números e textos: nada de tela.

// NOMES: único lugar do jogo com os nomes. [bolinha, filhote]. Trocar aqui muda em tudo.
export const NOMES = {
  coragem:   ['Bravi', 'Bravaro'],
  verdade:   ['Gluvi', 'Cristalu'],
  amizade:   ['Folhi', 'Folhau'],
  forca:     ['Pedri', 'Pedrok'],
  alegria:   ['Rizi', 'Rizapi'],
  liberdade: ['Vuvi', 'Vivento'],
  paz:       ['Nuvi', 'Nuvelã'],
  sabedoria: ['Corui', 'Sabiruja'],
  esperanca: ['Solim', 'Solanjo'],
  sonho:     ['Soni', 'Sonhasma'],
};
export const NOME_GUARDIAO = 'Vaziúro';

export const NIVEL_MAXIMO = 100, NIVEL_TESTE = 20;         // a versão de teste para no 20
export const FORMAS = ['bolinha', 'filhote', 'super', 'suprema', 'ultra'];
export const NIVEL_FORMA = [1, 15, 35, 55, 80];
export const NIVEL_GOLPE = [1, 1, 5, 15];                  // o quarto golpe pede também a evolução
const CRESCE = .08, SALTO_FORMA = 1.1;

// Porcentagens de um Vinkou médio (100). Velocidade não cresce com o nível.
const V = (vida, ataque, defesa, poder, velocidade, jeito) => ({ jeito, base: { vida, ataque, defesa, poder, velocidade } });
export const VINKOUS = {
  coragem:   V(100, 114,  92, 110, 105, 'Vai na frente e bate forte.'),
  verdade:   V(102,  90, 100, 114, 100, 'Calmo, acerta de longe.'),
  amizade:   V(110, 102, 104,  96,  96, 'Aguenta firme e se cura.'),
  forca:     V(116, 114, 118,  82,  80, 'Lento, duro e pesado.'),
  alegria:   V( 90,  96,  90, 116, 116, 'Rápido e bagunceiro.'),
  liberdade: V( 92, 112,  90, 100, 120, 'O mais veloz de todos.'),
  paz:       V(112,  86, 114, 102,  90, 'Protege e deixa o rival lento.'),
  sabedoria: V(100,  94, 110, 110,  92, 'Pensa antes e se defende bem.'),
  esperanca: V(102,  90, 100, 114, 100, 'Luz que machuca e que cura.'),
  sonho:     V( 94,  90,  96, 118, 108, 'Confunde e deixa tonto.'),
};
export const ESPECIES = Object.keys(VINKOUS);

// Cada sentimento vence dois e perde para dois.
export const VENCE = {
  coragem: ['amizade', 'paz'],          // o fogo passa pela folha e derrete o gelo
  verdade: ['coragem', 'forca'],        // a água apaga o fogo e desfaz a terra
  amizade: ['verdade', 'forca'],        // a planta bebe a água e abre a pedra
  forca: ['alegria', 'esperanca'],      // a terra segura o raio e a montanha esconde o sol
  alegria: ['verdade', 'liberdade'],    // o raio corre na água e no vento
  liberdade: ['sonho', 'esperanca'],    // o vento leva a névoa e traz nuvens
  paz: ['liberdade', 'amizade'],        // o gelo para o vento e a geada cobre a folha
  sabedoria: ['paz', 'alegria'],        // o metal quebra o gelo e vira para-raios
  esperanca: ['sonho', 'sabedoria'],    // a luz clareia a sombra e vai além da conta
  sonho: ['coragem', 'sabedoria'],      // a sombra assusta o valente e confunde o sábio
};
export const FORTE = 1.5, FRACO = .7;
export const vantagem = (de, para) => VENCE[de]?.includes(para) ? FORTE : VENCE[para]?.includes(de) ? FRACO : 1;

// visual: projetil | investida | salto | area | protecao. usa: atributo que dá a força.
// alcance em metros; na área 'eu' ele é o próprio raio. trava: quanto antes do golpe a mira para de seguir.
export const GOLPES = {};
const G = (id, nome, visual, usa, forca, alcance, preparo, recarga, efeito = null, mais = {}) => {
  GOLPES[id] = { id, nome, visual, usa, forca, alcance, preparo, recarga, efeito, trava: Math.min(.3, preparo * .6),
    raio: visual === 'projetil' ? .3 : visual === 'investida' ? .45 : visual === 'area' ? 1.7 : 0,
    vel: visual === 'projetil' ? 9 : visual === 'investida' ? 11 : 0, centro: 'alvo', ...mais };
  if (GOLPES[id].centro === 'eu') GOLPES[id].raio = alcance;
};
const ef = (tipo, dura = 0, valor = 0) => ({ tipo, dura, valor });
const EU = { centro: 'eu' };                           // anda durante o preparo (passo .8), senão ninguém acerta
// queima: valor = parte do dano, espalhada na duração. lento/rapido: multiplica o passo. escudo: parte do dano que passa.
// 1: bola de ar com pressão, soprada pela boca; detalhe diz o que voa junto. 2: cabeçada forte, que dispara
// até o rival de qualquer distância (persegue). Iguais em força para todos; 3 e 4 já são o poder do sentimento.
const INICIO = {
  coragem: ['Sopro Faísca', 'faiscas', 'Cabeçada Valente'], verdade: ['Sopro de Bolhas', 'bolhas', 'Cabeçada Onda'],
  amizade: ['Sopro Folhinha', 'folhinhas', 'Cabeçada Amiga'], forca: ['Sopro de Areia', 'areia', 'Cabeçada Rochosa'],
  alegria: ['Sopro Estalinho', 'raiozinhos', 'Cabeçada Maluca'], liberdade: ['Sopro Rodopio', 'redemoinho', 'Cabeçada Cometa'],
  paz: ['Sopro Floquinho', 'flocos', 'Cabeçada Fofa'], sabedoria: ['Sopro Reluzente', 'engrenagens', 'Cabeçada Certeira'],
  esperanca: ['Sopro Brilhinho', 'luz', 'Cabeçada Radiante'], sonho: ['Sopro Estrelinha', 'estrelas', 'Cabeçada Sonâmbula'],
};
for (const [e, [sopro, detalhe, cabecada]] of Object.entries(INICIO)) {
  G(e + '1', sopro, 'projetil', 'poder', 13, 9, .35, 2.4, ef('empurra', 0, .6), { raio: .35, vel: 8, detalhe, familia: 'bolaDeAr' });
  G(e + '2', cabecada, 'investida', 'ataque', 19, 9, .3, 4.5, ef('empurra', 0, 1.3), { raio: .25, vel: 10, trava: .1, persegue: true, familia: 'cabecada' });
}
G('coragem3', 'Roda de Brasas', 'area', 'poder', 23, 2.6, .6, 7, ef('queima', 3, .3), EU);
G('coragem4', 'Espada de Chama', 'investida', 'ataque', 39, 5.5, .85, 11, ef('queima', 3, .2), { raio: .7 });
G('verdade3', 'Bolha Clara', 'protecao', 'poder', 0, 0, .2, 8, ef('escudo', 2.6, .35), { cura: .07 });
G('verdade4', 'Onda da Verdade', 'projetil', 'poder', 38, 8, .85, 11, ef('empurra', 0, 1.5), { raio: .8, vel: 8 });
G('amizade3', 'Jardim Junto', 'protecao', 'poder', 0, 0, .3, 9, ef('escudo', 2, .5), { cura: .1 });
G('amizade4', 'Corrida da Matilha', 'investida', 'ataque', 38, 6, .85, 11, ef('empurra', 0, 1.5), { raio: .7 });
G('forca3', 'Casca de Rocha', 'protecao', 'ataque', 0, 0, .2, 8, ef('escudo', 3, .3));
G('forca4', 'Queda da Montanha', 'area', 'ataque', 40, 7, .95, 11.5, ef('tonto', .5), { raio: 2.2 });
G('alegria3', 'Gargalhada', 'area', 'poder', 21, 2.7, .6, 7, ef('tonto', .5), EU);
G('alegria4', 'Raio Pirueta', 'area', 'poder', 38, 8, .85, 11, ef('lento', 1.5, .6), { raio: 2 });
G('liberdade3', 'Vento nas Costas', 'protecao', 'poder', 0, 0, .15, 8, ef('escudo', 2, .5), { rapido: [3.5, 1.35] });
G('liberdade4', 'Furacão Solto', 'projetil', 'poder', 38, 8, .85, 11, ef('empurra', 0, 2), { raio: .85, vel: 8 });
G('paz3', 'Manta de Nuvem', 'protecao', 'poder', 0, 0, .25, 8.5, ef('escudo', 3, .4), { cura: .05 });
G('paz4', 'Nevasca Serena', 'area', 'poder', 37, 7.5, .9, 11, ef('lento', 2, .5), { raio: 2.2 });
G('sabedoria3', 'Cálculo Exato', 'protecao', 'poder', 0, 0, .2, 8, ef('escudo', 3, .35));
G('sabedoria4', 'Engrenagem Estelar', 'projetil', 'poder', 38, 8, .85, 11, null, { raio: .75, vel: 8.5 });
G('esperanca3', 'Asas de Aurora', 'protecao', 'poder', 0, 0, .3, 9, ef('escudo', 1.8, .5), { cura: .1 });
G('esperanca4', 'Amanhecer', 'area', 'poder', 38, 8, .9, 11, null, { raio: 2.2 });
G('sonho3', 'Névoa do Sono', 'area', 'poder', 20, 6.5, .65, 7, ef('tonto', .6), { raio: 1.8 });
G('sonho4', 'Porta da Lua', 'projetil', 'poder', 37, 8, .85, 11, ef('lento', 1.5, .6), { raio: .8, vel: 8 });
// Guardião: avisos longos, mira que trava cedo, golpes grandes.
G('vazio1', 'Lasca Cinza', 'projetil', 'ataque', 12, 9, .55, 1.4, null, { raio: .4, vel: 7.5 });
G('vazio2', 'Atropelo Oco', 'investida', 'ataque', 20, 6.5, .95, 5, ef('empurra', 0, 2), { raio: .8, trava: .4 });
G('vazio3', 'Chuva de Cinzas', 'area', 'poder', 22, 10, 1.15, 6.5, ef('lento', 1.5, .6), { raio: 2.3, trava: .45, semRebate: true });
G('vazio4', 'Grande Silêncio', 'area', 'poder', 33, 4.4, 1.6, 10, ef('empurra', 0, 1.5), { ...EU, passo: .2, semRebate: true });

// Golpes básicos: saem sozinhos, por instinto. usa 'misto': média de ataque e poder.
const B = (id, nome, visual, forca, alcance, preparo, mais) => G(id, nome, visual, 'misto', forca, alcance, preparo, 0, ef('empurra', 0, .45), { basico: true, trava: .1, ...mais });
B('cabecada', 'Cabeçadinha', 'investida', 6, 2.2, .3, { raio: .2, vel: 9 });
B('pulo', 'Pulo em cima', 'salto', 6.5, 2.8, .34, { raio: .75, vel: 0, voo: .42 });
B('rolada', 'Rolada', 'investida', 6.5, 3.6, .4, { raio: .2, vel: 8.5 });
B('giro', 'Giro', 'area', 5, 1.25, .26, EU);
B('garra', 'Garras', 'investida', 6.5, 1.9, .28, { raio: .3, vel: 9 });
B('patada', 'Patada', 'investida', 6, 1.9, .26, { raio: .3, vel: 9 });
B('punho', 'Punhada', 'investida', 7, 1.8, .36, { raio: .35, vel: 8 });
B('rasante', 'Rasante', 'salto', 6.5, 3.4, .34, { raio: .75, vel: 0, voo: .45 });
export const BASICOS = {
  coragem:   { bolinha: ['cabecada', 'cabecada', 'rolada'], filhote: ['garra', 'garra', 'cabecada'] },
  verdade:   { bolinha: ['rolada', 'pulo', 'giro'],         filhote: ['giro', 'patada', 'pulo'] },
  amizade:   { bolinha: ['cabecada', 'pulo', 'rolada'],     filhote: ['patada', 'pulo', 'cabecada'] },
  forca:     { bolinha: ['cabecada', 'rolada', 'pulo'],     filhote: ['punho', 'punho', 'pulo'] },
  alegria:   { bolinha: ['pulo', 'giro', 'pulo'],           filhote: ['giro', 'pulo', 'patada'] },
  liberdade: { bolinha: ['rolada', 'pulo', 'rolada'],       filhote: ['rasante', 'garra', 'rasante'] },
  paz:       { bolinha: ['giro', 'cabecada', 'rolada'],     filhote: ['cabecada', 'giro', 'patada'] },
  sabedoria: { bolinha: ['cabecada', 'rolada', 'pulo'],     filhote: ['garra', 'rasante', 'garra'] },
  esperanca: { bolinha: ['pulo', 'cabecada', 'giro'],       filhote: ['rasante', 'punho', 'giro'] },
  sonho:     { bolinha: ['giro', 'pulo', 'rolada'],         filhote: ['patada', 'rasante', 'giro'] },
  vazio:     { bolinha: ['punho'],                          filhote: ['punho', 'punho', 'cabecada'] },
};

// Especial do Vínculo: um por sentimento, só por ordem do treinador e com a barra cheia.
const S = (e, nome, visual, usa, alcance, efeito, mais) => G(e + 'E', nome, visual, usa, 38, alcance, .9, 0, efeito, { especial: true, trava: .2, ...mais });
S('coragem', 'Coração em Chamas', 'investida', 'ataque', 7, ef('queima', 3, .2), { raio: .9, vel: 13 });
S('verdade', 'Maré Cristalina', 'projetil', 'poder', 10, ef('empurra', 0, 2), { raio: 1, vel: 10 });
S('amizade', 'Laço da Floresta', 'area', 'ataque', 9, ef('lento', 2.5, .5), { raio: 2.4 });
S('forca', 'Punho da Montanha', 'area', 'ataque', 9, ef('tonto', .7), { raio: 2.4 });
S('alegria', 'Festa de Raios', 'area', 'poder', 9, ef('tonto', .7), { raio: 2.4 });
S('liberdade', 'Céu Aberto', 'investida', 'ataque', 8, ef('empurra', 0, 2), { raio: .9, vel: 14 });
S('paz', 'Silêncio de Neve', 'area', 'poder', 9, ef('lento', 3, .45), { raio: 2.4 });
S('sabedoria', 'Mil Engrenagens', 'projetil', 'poder', 10, ef('tonto', .5), { raio: 1, vel: 10 });
S('esperanca', 'Primeiro Sol', 'area', 'poder', 9, ef('empurra', 0, 1.5), { raio: 2.4 });
S('sonho', 'Noite Sem Fim', 'projetil', 'poder', 10, ef('tonto', .7), { raio: 1, vel: 10 });

// Jeito de lutar sozinho. dist: distância que gosta (m); pausa: entre golpes básicos (s); giro: andar em volta;
// pressa: passo quando só está rondando; desvio: chance de escapar sozinho de golpe forte;
// espera: segundos esperando o rival abrir a guarda; foge: segundos se afastando depois de bater;
// onda: [ritmo, tamanho] do vaivém para os lados; garra: quanto acelera com pouca vida.
const J = (dist, pausa, giro, pressa, desvio, mais) => ({ dist, pausa, giro, pressa, desvio, espera: 0, foge: 0, onda: null, garra: 0, ...mais });
export const JEITOS = {
  coragem:   J(1.3, [.25, .7], .12, 1, .06),
  verdade:   J(2.8, [.5, 1.1], .55, .8, .16, { espera: .5 }),
  amizade:   J(1.8, [.45, 1], .3, .85, .12),
  forca:     J(1.2, [.6, 1.2], 0, .7, .02),
  alegria:   J(2, [.35, .9], .3, 1, .14, { onda: [6.5, 1.1] }),
  liberdade: J(3.2, [.3, .8], .7, 1, .2, { foge: .8 }),
  paz:       J(2.8, [.6, 1.2], .25, .6, .2, { espera: .7 }),
  sabedoria: J(2.6, [.3, .6], .35, .55, .2, { espera: 1.6 }),
  esperanca: J(2.2, [.5, 1.1], .35, .8, .12, { garra: .5 }),
  sonho:     J(2.6, [.45, 1], .35, .75, .16, { onda: [2, 1] }),
  vazio:     J(1.8, [.9, 1.5], .1, .8, 0),
};
// Acerto fino para ninguém ficar para trás: multiplica todo dano que o Vinkou causa.
export const AFINACAO = { coragem: .97, verdade: .89, amizade: .945, forca: .885, alegria: 1.19, liberdade: 1.24, paz: .88, sabedoria: .98, esperanca: .985, sonho: 1.105 };

export const golpesDe = (especie, nivel, forma = 'bolinha') =>
  NIVEL_GOLPE.map((n, i) => especie + (i + 1)).filter((_, i) => nivel >= NIVEL_GOLPE[i] && (i < 3 || forma !== 'bolinha'));
export const formaPorNivel = nivel => FORMAS[NIVEL_FORMA.filter(n => nivel >= n).length - 1];
export const nomeDe = (especie, forma = 'bolinha') => NOMES[especie][forma === 'bolinha' ? 0 : 1];
export const crescimento = (nivel, forma = 'bolinha') => (1 + CRESCE * (nivel - 1)) * SALTO_FORMA ** Math.max(0, FORMAS.indexOf(forma));
/** Atributos inteiros, prontos para mostrar na ficha. */
export function atributos(especie, nivel, forma = 'bolinha') {
  const b = VINKOUS[especie].base, g = crescimento(nivel, forma), r = Math.round;
  return { vida: r(b.vida * .6 * g), ataque: r(b.ataque * .2 * g), defesa: r(b.defesa * .2 * g), poder: r(b.poder * .2 * g), velocidade: b.velocidade };
}

export const GUARDIAO = { nivel: 16, sentimento: 'vazio', vida: 140, ataque: 100, defesa: 105, poder: 100, velocidade: 88, raio: .6, golpes: ['vazio1', 'vazio2', 'vazio3', 'vazio4'] };

// Níveis por zona; o mundo decide onde cada uma fica.
export const ZONAS = [
  { id: 'campo', nome: 'Campo perto da vila', min: 1, max: 5 },
  { id: 'mato', nome: 'Mato alto', min: 4, max: 9 },
  { id: 'lago', nome: 'Beira do lago', min: 8, max: 13 },
  { id: 'cinza', nome: 'Campo cinza', min: 11, max: 16 },
  { id: 'caverna', nome: 'Boca da caverna', min: 14, max: 19 },
];
