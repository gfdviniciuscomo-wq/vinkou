// Os golpes de cada forma, da segunda (filhote) até a Ultra, e o golpe do Vínculo de cada uma. Só dados: nada de tela, sorteio ou relógio.
// Os do bebê continuam em dados.js e não mudam. A arma e o jeito de aparecer estão na receita, que só src/golpes-visuais.js lê.
// Cada linha: 'Nome | molde | corpo | antes | sai | bate'
//   molde: como o motor trata o golpe (tabela MOLDES). corpo: a mexida do corpo rígido.
//   antes: peças que aparecem durante o preparo. sai: em quem bate, na hora em que solta. bate: no alvo, na pancada.
// Este arquivo não importa nada: dados.js é que importa ele.

/** A CHAVE. false: todas as formas voltam aos golpes de antes. */
export const GOLPES_POR_FORMA = { ligado: true };

// [visual, força, alcance, preparo, recarga, extras]. 1 rápido, 2 de perto, 3 do sentimento, 4 grande, E Vínculo.
const EU = { centro: 'eu' };
const MOLDES = {
  tiro: ['projetil', 13, 9, .35, 2.4, { raio: .35, vel: 8 }],
  lamina: ['projetil', 12.6, 9, .38, 2.4, { raio: .5, vel: 8 }],
  seta: ['projetil', 13, 9, .42, 2.4, { raio: .3, vel: 11 }],
  avanco: ['investida', 19, 9, .3, 4.5, { raio: .3, vel: 10.5, trava: .1, persegue: true }],
  pulo: ['salto', 19, 8, .32, 4.5, { raio: 1.5, vel: 0, voo: .4, trava: .1 }],
  volta: ['area', 23, 2.7, .6, 7, EU],                 // em volta do corpo
  sono: ['area', 20, 6.5, .65, 7, { raio: 1.8 }],
  medio: ['projetil', 20, 9, .5, 5.5, { raio: .5, vel: 9 }], // R1: tiro médio de longe, no lugar do escudo (dono, 29/12)
  guarda: ['protecao', 0, 0, .22, 8, {}],
  arremete: ['investida', 39, 6, .85, 11, { raio: .7, vel: 11 }],
  jorro: ['projetil', 38, 8, .85, 11, { raio: .8, vel: 8 }],
  desaba: ['area', 38, 8, .9, 11, { raio: 2.2 }],
  pulao: ['salto', 38, 8, .75, 11, { raio: 2.1, vel: 0, voo: .5 }],
  Einv: ['investida', 38, 8, .9, 0, { raio: .9, vel: 13 }],
  Etiro: ['projetil', 38, 10, .9, 0, { raio: 1, vel: 10 }],
  Earea: ['area', 38, 9, .9, 0, { raio: 2.4 }],
};
// Quanto cada forma pesa. Bate mais forte e demora mais a voltar, na mesma medida: impacto maior sem mudar a conta da luta.
// (A força a mais de verdade é a da tabela FORCA_FORMA e a dos atributos.) vinculo: preparo do golpe final, cada vez mais longo.
const PESO = { filhote: { golpe: 1, vinculo: .95, forca: 1 }, super: { golpe: 1.08, vinculo: 1.05, forca: 1.03 }, suprema: { golpe: 1.16, vinculo: 1.2, forca: 1.06 }, ultra: { golpe: 1.25, vinculo: 1.4, forca: 1.1 }, lendaria: { golpe: 1.32, vinculo: 1.5, forca: 1.14 } };
const ef = (tipo, dura = 0, valor = 0) => ({ tipo, dura, valor });
// Efeitos de cada um, os mesmos que já tinha: [terceiro golpe, quarto, Vínculo], de que atributo vem o quarto e o Vínculo, e extras do terceiro.
const SENTE = {
  coragem: [ef('queima', 3, .3), ef('queima', 3, .2), ef('queima', 3, .2), 'ataque', 'ataque'],
  verdade: [ef('empurra', 0, .9), ef('empurra', 0, 1.5), ef('empurra', 0, 2), 'poder', 'poder'],
  amizade: [ef('lento', 1.2, .7), ef('empurra', 0, 1.5), ef('lento', 2.5, .5), 'ataque', 'ataque'],
  forca: [ef('empurra', 0, 1.3), ef('tonto', .5), ef('tonto', .7), 'ataque', 'ataque'],
  alegria: [ef('tonto', .5), ef('lento', 1.5, .6), ef('tonto', .7), 'poder', 'poder', { forca: 21 }],
  liberdade: [ef('empurra', 0, 1.2), ef('empurra', 0, 2), ef('empurra', 0, 2), 'poder', 'ataque'],
  paz: [ef('lento', 1.5, .65), ef('lento', 2, .5), ef('lento', 3, .45), 'poder', 'poder'],
  sabedoria: [null, null, ef('tonto', .5), 'poder', 'poder'],
  esperanca: [null, null, ef('empurra', 0, 1.5), 'poder', 'poder'],
  sonho: [ef('tonto', .6), ef('lento', 1.5, .6), ef('tonto', .7), 'poder', 'poder'],
};
export const ORDEM_FORMAS = ['filhote', 'super', 'suprema', 'ultra', 'lendaria'];

// ---- Os dez sentimentos ---- (null: fica com o quarto golpe que a segunda forma já tinha)
const LISTA = {
  coragem: { // espada de fogo e escudo
    filhote: ['Brasa Veloz | tiro | tiro | orbita:4 | p:bola | estilhaco:7', 'Garra Acesa | avanco | corte | | corte:18:3 | cortes:3', 'Rabo de Fogueira | volta | gira | orbita:7 | roda:1 onda | ', null,
      'Fogueira Valente | Earea | ergue | sigilo orbita:10 | onda | pilar onda:2 estilhaco:12'],
    super: ['Corte Ardente | lamina | corte | | corte:62 p:arco:70 | corte:-40', 'Estocada Rubra | avanco | estoca | | corte:4 | x estilhaco:5', 'Roda da Espada | volta | gira | arma:gira | roda:2 onda | estilhaco:8', 'Salto da Labareda | pulao | mergulho | arma:cai | onda | pilar onda erupcao:7',
      'Lâmina do Valente | Einv | ergue | sigilo halo arma:lanca | corte:10:2 onda | x:2 pilar onda:2'],
    suprema: ['Cruz de Brasas | lamina | corte | | corte:55 corte:-55 p:cruz | x', 'Aríete Rubro | avanco | escudo | | domo onda | onda:2 estilhaco:9', 'Anel de Fogaréu | volta | gira | orbita:12 | roda:3 onda:2 | pilar:6', 'Chuva de Espadas | desaba | ergue | sigiloA chuvaA:9 | onda | onda:2 erupcao:6',
      'Espada do Vulcão | Earea | ergue | sigilo halo arma:ceu | onda | pilar pilar:7 onda:3 erupcao:9'],
    ultra: ['Asa de Fogo | lamina | corte | asas | corte:0:2 p:arco:0 | pilar', 'Carga do Leão | avanco | estoca | asas | onda corte:12:2 | x onda:2 estilhaco:10', 'Coroa do Sol Rubro | volta | gira | orbitaA:6 | roda:3 onda:2 | pilar:8', 'Fenda Flamejante | desaba | alto | arma:cai | fenda corte:88 | pilar erupcao:9 onda:2',
      'Chama Sem Medo | Earea | flutua | sigilo avatar asas halo arma:ceu | onda:2 fenda | x:3 pilar pilar:8 onda:4 estilhaco:16'],
  },
  verdade: { // água e cristal, lança
    filhote: ['Gota Certeira | tiro | tiro | orbita:4 | p:bola | estilhaco:7', 'Tapa de Maré | avanco | corte | | corte:14:2 | onda estilhaco:6', 'Jorro Certeiro | medio | tiro | orbita:4 | p:bola | onda estilhaco:7', null,
      'Maré do Coração | Etiro | ergue | sigilo orbita:9 | p:mare onda | erupcao:8 onda:2'],
    super: ['Lasca Límpida | seta | tiro | orbita:3 | p:materia:3 | estilhaco:7', 'Mergulho Claro | pulo | mergulho | | onda | erupcao:6 onda', 'Jato Cristalino | medio | tiro | halo | p:materia:4 | onda estilhaco:8', 'Crista de Cristal | jorro | alto | arma:cai | p:mare fenda | erupcao:9 onda',
      'Lança da Maré Alta | Etiro | ergue | sigilo halo arma:segura | p:arma onda | vortice onda:2 erupcao:8'],
    suprema: ['Ponta do Reflexo | seta | estoca | | p:arma:.55 corte:4 | x', 'Lança Mareante | avanco | estoca | arma:lanca | corte:8 | cortes:4 onda', 'Espelho Cortante | medio | estoca | orbitaA:3 | p:materia:5 corte:0 | x estilhaco:9', 'Redemoinho Vítreo | desaba | gira | sigiloA orbita:9 | roda:2 | vortice erupcao:8 onda',
      'Olho da Maré | Earea | ergue | sigilo halo disco | onda:2 | vortice onda:3 erupcao:12'],
    ultra: ['Tríplice Reflexo | lamina | estoca | orbitaA:3 | p:armas:3 | x', 'Salto do Mar Fundo | pulo | mergulho | arma:cai | onda:2 | vortice onda:2', 'Tromba do Mar Fundo | medio | ergue | orbita:8 sigilo | p:mare:.8 | vortice onda', 'Parede do Oceano | jorro | alto | asas | p:mare:1.6 onda:2 | erupcao:12 onda:2',
      'Verdade Profunda | Earea | flutua | sigilo avatar halo disco chuvaA:12 | onda:2 | vortice erupcao:14 onda:4 estilhaco:14'],
  },
  amizade: { // folhas, cipós, escudos
    filhote: ['Folha Amiga | tiro | tiro | orbita:4 | p:materia:3 | estilhaco:6', 'Patada Verde | avanco | corte | | corte:20:2 | flor:6', 'Redemoinho de Folhas | medio | tiro | orbita:6 | p:materia:4 | flor:7', null,
      'Abraço do Bosque | Earea | ergue | sigilo orbita:10 | onda | cipos flor:9 onda'],
    super: ['Escudo Voador | tiro | corte | | p:arma:.5 corte:0 | flor:5', 'Encontrão Leal | avanco | escudo | | onda | onda estilhaco:8', 'Disco da Clareira | medio | corte | sigilo | p:roda | flor:8 onda', 'Bolota Gigante | desaba | alto | chuva:3:2.2 sigiloA | onda | erupcao:8 onda:2',
      'Roda dos Amigos | Earea | ergue | sigilo halo orbitaA:4 | onda | cipos flor:12 onda:2'],
    suprema: ['Rajada de Pétalas | lamina | tiro | orbita:8 | p:materia:7 | flor:8', 'Martelo de Bolota | pulo | mergulho | arma:cai | onda | erupcao:6 onda', 'Raiz Arremessada | medio | tiro | orbita:7 | p:materia:6 | cipos flor:6', 'Trilha da Matilha | arremete | escudo | asas | onda corte:0:2 | erupcao:9 flor:8',
      'Mata de Mãos Dadas | Earea | ergue | sigilo halo chuvaA:7 | onda:2 | cipos flor:14 onda:3'],
    ultra: ['Escudos Gêmeos | lamina | corte | | p:armas:2 corte:0:2 | flor:7', 'Muro que Avança | avanco | escudo | arma:lanca | onda:2 | onda:2 estilhaco:10', 'Bosque Voador | medio | ergue | orbita:10 sigilo | p:materia:9 | flor:12 onda', 'Semente do Mundo | desaba | alto | chuva:1:3.4 sigiloA | onda | cipos erupcao:12 onda:2',
      'Abraço de Todos | Earea | flutua | sigilo avatar asas halo orbitaA:8 | onda:2 | prisaoA:7 cipos flor:16 onda:4'],
  },
  forca: { // punhos de pedra e cristal
    filhote: ['Pedrada Boa | tiro | tiro | orbita:3 | p:materia:1 | estilhaco:7', 'Soco de Pedra | avanco | estoca | | onda | x:1 onda', 'Granito Voador | medio | tiro | orbita:5 | p:materia:2 | onda estilhaco:7', null,
      'Punho do Penhasco | Earea | alto | sigilo orbita:8 | onda | erupcao:8 onda:2'],
    super: ['Rocha Rolante | tiro | alto | | p:roda | erupcao:4', 'Murro de Cristal | avanco | estoca | | onda corte:6 | x onda estilhaco:6', 'Cristal Arremessado | medio | alto | orbita:6 | p:materia:4 | onda estilhaco:8', 'Queda do Rochedo | desaba | alto | chuva:1:3 sigiloA | onda | erupcao:8 onda:2',
      'Soco Cordilheira | Einv | estoca | sigilo halo arma:lanca | onda:2 | erupcao:10 onda:2'],
    suprema: ['Punho Lançado | seta | estoca | | p:arma:.6 onda | estilhaco:9 onda', 'Pisão Trovejante | pulo | mergulho | | onda:2 | erupcao:7 onda:2', 'Pedregulho do Monte | medio | alto | orbita:8 sigilo | p:roda | erupcao:6 onda', 'Fenda do Gigante | desaba | alto | arma:cai | fenda onda | erupcao:10 onda:2',
      'Marreta da Terra | Earea | ergue | sigilo halo arma:ceu | onda | erupcao:14 onda:3 estilhaco:14'],
    ultra: ['Murro Sísmico | lamina | estoca | arma:lanca | p:arma:.8 onda | erupcao:6 onda', 'Trombada do Monte | avanco | escudo | orbita:10 | onda:2 | erupcao:8 onda:2', 'Meteoro da Serra | medio | ergue | orbita:12 sigilo | p:materia:8 | erupcao:9 onda', 'Chuva de Picos | desaba | alto | chuva:9:1.5 sigiloA | onda:2 | erupcao:12 onda:2',
      'Mão da Montanha | Earea | flutua | sigilo avatar halo arma:ceu orbita:14 | fenda onda:2 | erupcao:16 pilar onda:4 estilhaco:18'],
  },
  alegria: { // bambolês e raios
    filhote: ['Confete Elétrico | tiro | gira | orbita:5 | p:materia:4 | confete', 'Chute Estrelado | avanco | gira | | corte:30:2 | x confete', 'Ciranda Risonha | volta | gira | orbita:8 | roda:2 onda | confete', null,
      'Grande Risada | Earea | ergue | sigilo orbita:10 | onda | raio:4 confete onda:2'],
    super: ['Bambolê Zunindo | tiro | gira | | p:arma:.55 | raio:1', 'Cambalhota Faísca | pulo | mergulho | | roda:1 | raio:2 onda', 'Baile de Faíscas | volta | gira | arma:gira | roda:2 onda | raio:3', 'Argola de Trovões | desaba | ergue | sigiloA chuvaA:3 | onda | raio:5 onda',
      'Hora da Festa | Earea | gira | sigilo halo orbitaA:4 | onda:2 | raio:7 confete onda:2'],
    suprema: ['Argolas Malucas | lamina | gira | orbitaA:2 | p:armas:2 | raio:2 confete', 'Pirueta Trovejante | avanco | gira | arma:gira | roda:2 | raio:3 x', 'Picadeiro Elétrico | volta | gira | sigilo orbitaA:4 | roda:3 onda:2 | raio:4', 'Malabares do Céu | desaba | ergue | chuva:9:1.5 sigiloA | onda | raio:5 confete onda',
      'Circo de Trovões | Earea | ergue | sigilo halo arma:ceu | onda:2 | prisao:12 raio:9 confete onda:3'],
    ultra: ['Serpentina de Luz | seta | tiro | orbita:7 | p:armas:3 | raio:2 confete', 'Entrada Triunfal | avanco | gira | asas | roda:2 onda | raio:4 confete onda', 'Carrossel Radiante | volta | gira | orbitaA:7 sigilo | roda:3 onda:2 | raio:5 confete', 'Trovão Gargalhante | desaba | alto | arma:cai | onda:2 | raio:9 onda:2',
      'Festa Sem Fim | Earea | flutua | sigilo avatar halo disco orbitaA:8 | roda:3 onda:2 | raio:14 pilar confete:2 onda:4'],
  },
  liberdade: { // arco, penas e vento
    filhote: ['Pena Ligeira | seta | tiro | orbita:4 | p:materia:2 | estilhaco:5', 'Rasante Audaz | avanco | mergulho | | corte:16:2 | cortes:3', 'Lufada Cortante | medio | gira | orbita:5 | p:roda | vortice', null,
      'Voo Sem Corda | Einv | ergue | sigilo asas | corte:0:2 onda | vortice cortes:4'],
    super: ['Flecha de Brisa | seta | tiro | | p:arma:.8 | estilhaco:6 onda', 'Bico de Vento | avanco | estoca | asas | corte:10 | x', 'Ciranda Veloz | medio | gira | orbita:7 | p:roda corte:0 | vortice onda', 'Vendaval Aberto | jorro | gira | arma:segura | p:vortice | vortice onda',
      'Asas do Horizonte | Einv | ergue | sigilo halo asas | corte:0:3 onda | vortice cortes:5 onda:2'],
    suprema: ['Trio de Flechas | lamina | tiro | orbitaA:3 | p:armas:3 | x', 'Queda do Gavião | pulo | mergulho | asas | onda | cortes:4 onda:2', 'Lâmina das Alturas | medio | gira | orbita:8 asas | p:materia:6 corte:0 | x onda', 'Chuva de Flechas | desaba | tiro | chuvaA:12 sigiloA | onda | cortes:4 onda:2',
      'Flecha do Infinito | Etiro | tiro | sigilo halo arma:segura asas | p:arma:1.5 onda:2 | vortice onda:3 estilhaco:14'],
    ultra: ['Flecha Espiral | seta | tiro | arma:segura | p:arma:1.1 onda | vortice', 'Corte do Céu Livre | avanco | corte | asas | corte:0:3 | x:2 onda', 'Ciclone Disparado | medio | ergue | asas orbita:12 sigilo | p:roda | vortice onda:2', 'Olho do Vento | desaba | ergue | sigiloA orbitaA:6 | roda:2 onda | vortice cortes:6 onda:2',
      'Céu Sem Portas | Einv | flutua | sigilo avatar asas halo disco chuvaA:10 | corte:0:4 onda:2 | vortice cortes:9 x:2 onda:4'],
  },
  paz: { // cajado da lua, flocos e gelo
    filhote: ['Floco Manso | tiro | tiro | orbita:5 | p:materia:3 | estilhaco:6', 'Marrada de Lã | avanco | escudo | | onda | onda estilhaco:6', 'Nevinha Veloz | medio | tiro | orbita:5 | p:bola | onda estilhaco:7', null,
      'Primeira Neve | Earea | ergue | sigilo orbita:10 | onda | erupcao:8 onda:2'],
    super: ['Lasca de Lua | lamina | corte | | corte:40 p:arco:40 | estilhaco:6', 'Cajado Sereno | avanco | alto | | corte:80 | onda x', 'Estaca de Cristal | medio | tiro | sigilo | p:materia:4 | erupcao:5', 'Jardim de Gelo | desaba | ergue | sigiloA chuva:6:1 | onda | erupcao:10 onda',
      'Noite Branca | Earea | ergue | sigilo halo arma:ceu | onda | erupcao:11 onda:3'],
    suprema: ['Lua Gelada | tiro | alto | orbita:5 | p:roda | erupcao:5', 'Passo do Inverno | pulo | mergulho | arma:cai | onda | erupcao:7 onda', 'Sopro da Aurora | medio | ergue | orbita:7 | p:materia:6 | halo estilhaco:8', 'Estrela de Gelo | desaba | ergue | chuva:1:3 sigiloA | onda | erupcao:12 onda:2 estilhaco:9',
      'Silêncio da Lua | Earea | ergue | sigilo halo disco | onda:2 | erupcao:13 prisao:10 onda:3'],
    ultra: ['Crescente Polar | lamina | corte | arma:gira | corte:0:2 p:arco:0 | erupcao:6', 'Geada Mansa | avanco | escudo | orbita:12 | onda:2 | erupcao:8 onda:2', 'Avalanche Calma | medio | ergue | orbita:10 sigilo | p:roda | erupcao:9 onda', 'Mil Flocos Calmos | desaba | ergue | chuva:14:1.3 sigiloA | onda | erupcao:12 onda:2',
      'Inverno do Perdão | Earea | flutua | sigilo avatar halo disco arma:ceu | onda:3 | erupcao:16 pilar onda:4 estilhaco:14'],
  },
  sabedoria: { // martelo de engrenagem e livro
    filhote: ['Página Afiada | seta | tiro | orbita:4 | p:materia:2 | estilhaco:6', 'Asa de Latão | avanco | corte | | corte:14:2 | cortes:3', 'Conta Exata | medio | tiro | orbita:4 | p:materia:3 | onda estilhaco:6', null,
      'Lição Final | Etiro | ergue | sigilo orbita:8 | p:materia:5 onda | prisao:8 onda:2'],
    super: ['Dente de Metal | tiro | corte | | p:materia:1 corte:20 | estilhaco:7', 'Martelada Exata | pulo | mergulho | arma:cai | onda | onda:2 estilhaco:7', 'Teorema Voador | medio | corte | sigilo orbita:5 | p:roda | x onda', 'Roda do Saber | jorro | alto | | p:roda:1.6 | prisao:7 onda',
      'Martelo da Razão | Earea | ergue | sigilo halo arma:ceu | onda | prisao:9 onda:3 estilhaco:9'],
    suprema: ['Engrenagem Gêmea | lamina | corte | orbita:6 | p:materias:2 | x', 'Peso da Resposta | avanco | alto | arma:cai | onda | onda:2 estilhaco:9', 'Página Cortante | medio | tiro | orbita:8 halo | p:materia:6 | x estilhaco:9', 'Relógio de Ferro | desaba | alto | sigiloA chuva:5:1.8 | onda | prisao:10 onda:2',
      'Máquina do Saber | Etiro | ergue | sigilo halo orbitaA:5 | p:roda:2.2 onda:2 | prisao:12 raio:4 onda:3'],
    ultra: ['Eixo Cortante | lamina | gira | orbita:9 | p:materias:3 roda:1 | cortes:4', 'Golpe do Pêndulo | pulo | mergulho | arma:gira | onda:2 | onda:3 estilhaco:10', 'Disco do Saber | medio | ergue | orbita:10 sigilo | p:roda | onda:2 estilhaco:10', 'Queda do Relógio | desaba | alto | chuva:1:4 sigiloA | onda | prisao:12 erupcao:8 onda:2',
      'A Grande Resposta | Earea | flutua | sigilo avatar halo disco arma:ceu orbita:14 | onda:2 | prisao:16 pilar onda:4 estilhaco:14'],
  },
  esperanca: { // lanterna do sol e asas de raios
    filhote: ['Raiozinho Bom | tiro | tiro | orbita:4 | p:bola | estilhaco:6', 'Asa de Luz | avanco | corte | asas | corte:16:2 | x', 'Fagulha de Sol | medio | tiro | orbita:5 | p:bola | onda estilhaco:7', null,
      'Sol da Manhã | Earea | ergue | sigilo orbita:10 | onda | pilar onda:2'],
    super: ['Fagulha do Dia | tiro | tiro | orbita:5 | p:materia:3 | estilhaco:7', 'Lanterna Rodada | avanco | gira | arma:gira | roda:1 | x onda', 'Clarão Lançado | medio | tiro | halo | p:materia:4 | onda:2', 'Pilares da Aurora | desaba | ergue | sigiloA orbita:7 | onda | pilar:6 onda',
      'Lanterna do Amanhã | Earea | ergue | sigilo halo arma:ceu | onda | pilar onda:3 estilhaco:9'],
    suprema: ['Leque do Sol | lamina | corte | asas | corte:0:2 p:arco:0 | pilar:3', 'Mergulho Dourado | pulo | mergulho | asas | onda | pilar onda', 'Pena de Luz | medio | tiro | asas orbita:7 | p:materia:6 | x onda', 'Chuva de Alvoradas | desaba | ergue | chuva:10:1.3 sigiloA | onda | pilar:5 onda:2',
      'Portão do Dia | Earea | ergue | sigilo halo asas disco | onda:2 | pilar pilar:7 onda:3'],
    ultra: ['Lança do Horizonte | seta | estoca | asas | p:materias:3 onda | pilar', 'Voo da Luz Maior | avanco | estoca | asas arma:lanca | corte:0:3 | x:2 onda:2', 'Cometa da Aurora | medio | ergue | asas orbita:9 sigilo | p:bola:1.4 | onda:2 pilar:4', 'Meio-Dia Eterno | desaba | ergue | disco sigiloA | onda | pilar pilar:7 onda:2',
      'Amanhã Melhor | Earea | flutua | sigilo avatar asas halo disco arma:ceu | onda:3 | pilar pilar:10 onda:4 estilhaco:16'],
  },
  sonho: { // chave dos sonhos, luas e portas
    filhote: ['Estrela Bocejo | tiro | tiro | orbita:4 | p:materia:1 | estilhaco:6', 'Travesseirada | avanco | corte | | corte:24 | onda estilhaco:8', 'Cantiga de Lua | sono | ergue | sigiloA orbita:6 | onda | nevoa orbitaB:7 onda', null,
      'Sono Profundo | Etiro | ergue | sigilo orbita:9 | p:roda onda | nevoa vortice onda:2'],
    super: ['Chavinha Voadora | seta | tiro | | p:arma:.55 | estilhaco:7', 'Passo Sonâmbulo | avanco | gira | | corte:0:2 | nevoa x', 'Areia Cintilante | sono | gira | sigiloA chuva:8:.6 | onda | nevoa onda', 'Porta Entreaberta | jorro | alto | | p:porta | nevoa vortice onda',
      'Chave Noturna | Etiro | ergue | sigilo halo arma:segura | p:arma:1.4 onda | nevoa vortice onda:3'],
    suprema: ['Lua Bumerangue | lamina | corte | | corte:30 p:arco:30 | estilhaco:7 nevoa', 'Giro da Fechadura | avanco | gira | arma:gira | roda:2 | x onda', 'Canção sem Relógio | sono | ergue | orbitaA:4 sigiloA | onda | nevoa orbitaB:10 onda', 'Queda das Estrelas | desaba | ergue | chuva:11:1.2 sigiloA | onda | nevoa onda:2 estilhaco:9',
      'Lua de Cabeceira | Earea | ergue | sigilo halo disco | onda:2 | nevoa vortice pilar onda:3'],
    ultra: ['Trinca de Chaves | lamina | tiro | orbitaA:3 | p:armas:3 | nevoa x', 'Salto entre Sonhos | pulo | mergulho | | nevoa onda | vortice onda:2', 'Névoa Estrelada | sono | gira | sigiloA orbita:14 | onda:2 | nevoa orbitaB:12 onda:2', 'Porta do Além-Sono | jorro | ergue | halo | p:porta:1.5 onda | nevoa vortice prisao:9 onda:2',
      'O Sonho Maior | Earea | flutua | sigilo avatar halo disco arma:ceu orbita:12 | onda:2 | nevoa vortice pilar onda:4 estilhaco:14'],
  },
};
// ---- A Lendária (nível 120) ---- os mesmos moldes da Ultra, golpe a golpe: o que muda é o tamanho do espetáculo
const LENDARIA = {
  coragem: ['Talho do Rei Leão | lamina | corte | asas | corte:0:3 p:arco:0 | pilar x', 'Investida Solar | avanco | estoca | asas arma:lanca | onda corte:12:3 | x:2 onda:2 estilhaco:12', 'Coroa de Mil Chamas | volta | gira | orbitaA:8 sigilo | roda:3 onda:3 | pilar:10', 'Juízo de Fogo | desaba | alto | arma:cai sigiloA | fenda corte:88 | pilar erupcao:12 onda:3', 'Coração do Leão | Earea | flutua | sigilo avatar asas halo disco arma:ceu orbita:14 | onda:3 fenda | x:3 pilar pilar:10 onda:5 estilhaco:18'],
  verdade: ['Tridente Triplo | lamina | estoca | orbitaA:4 | p:armas:3 corte:4 | x estilhaco:8', 'Salto do Abismo | pulo | mergulho | arma:cai asas | onda:3 | vortice onda:3', 'Tromba dos Sete Mares | medio | ergue | orbita:12 sigilo | p:mare:1 onda | vortice onda:2', 'Muralha do Oceano | jorro | alto | asas halo | p:mare:1.8 onda:2 | erupcao:14 onda:3', 'A Última Verdade | Earea | flutua | sigilo avatar asas halo disco arma:ceu chuvaA:12 | onda:3 | vortice erupcao:16 onda:5 estilhaco:18'],
  amizade: ['Escudos da Clareira | lamina | corte | asas | p:armas:3 corte:0:2 | flor:9', 'Muralha Viva | avanco | escudo | arma:lanca orbita:8 | onda:3 | onda:3 flor:8', 'Floresta em Marcha | medio | ergue | orbita:12 sigilo | p:materia:9 onda | flor:14 onda:2', 'Raiz do Mundo | desaba | alto | chuva:1:3.8 sigiloA | onda:2 | cipos erupcao:14 onda:3', 'Todos Juntos | Earea | flutua | sigilo avatar asas halo disco orbitaA:8 | onda:3 | prisaoA:8 cipos flor:18 onda:5'],
  forca: ['Murro do Vulcão | lamina | estoca | arma:lanca | p:arma:.9 onda:2 | erupcao:8 onda', 'Trombada da Cordilheira | avanco | escudo | orbita:12 | onda:3 | erupcao:10 onda:3', 'Meteoro de Âmbar | medio | ergue | orbita:14 sigilo | p:materia:9 onda | erupcao:11 onda:2', 'Chuva de Montanhas | desaba | alto | chuva:9:1.8 sigiloA | onda:3 | erupcao:14 onda:3', 'O Peso do Mundo | Earea | flutua | sigilo avatar asas halo arma:ceu orbita:14 | fenda onda:3 | erupcao:18 pilar onda:5 estilhaco:20'],
  alegria: ['Argola Relâmpago | seta | tiro | orbita:9 | p:armas:3 | raio:3 confete', 'Entrada do Rei da Festa | avanco | gira | asas orbita:6 | roda:3 onda | raio:5 confete onda', 'Carrossel do Trovão | volta | gira | orbitaA:8 sigilo | roda:3 onda:3 | raio:7 confete', 'Gargalhada do Céu | desaba | alto | arma:cai sigiloA | onda:3 | raio:11 onda:3', 'A Maior Festa do Mundo | Earea | flutua | sigilo avatar asas halo disco orbitaA:8 | roda:3 onda:3 | raio:16 pilar confete:2 onda:5'],
  liberdade: ['Flecha do Horizonte | seta | tiro | arma:segura halo | p:arma:1.2 onda | vortice', 'Corte dos Quatro Ventos | avanco | corte | asas | corte:0:4 | x:2 onda:2', 'Furacão Alado | medio | ergue | asas orbita:14 sigilo | p:roda onda | vortice onda:3', 'Olho do Mundo | desaba | ergue | sigiloA orbitaA:8 | roda:3 onda | vortice cortes:8 onda:3', 'Voo Sem Fim | Einv | flutua | sigilo avatar asas halo disco arma:segura chuvaA:12 | corte:0:4 onda:3 | vortice cortes:10 x:2 onda:5'],
  paz: ['Lua Crescente | lamina | corte | arma:gira halo | corte:0:3 p:arco:0 | erupcao:8', 'Abraço Gelado | avanco | escudo | orbita:14 | onda:3 | erupcao:10 onda:2', 'Avalanche Serena | medio | ergue | orbita:12 sigilo | p:roda onda | erupcao:11 onda:2', 'Noite de Mil Neves | desaba | ergue | chuva:16:1.4 sigiloA | onda:2 | erupcao:14 onda:3', 'Silêncio do Mundo | Earea | flutua | sigilo avatar asas halo disco arma:ceu | onda:4 | erupcao:18 pilar onda:5 estilhaco:18'],
  sabedoria: ['Engrenagem do Tempo | lamina | gira | orbita:11 | p:materias:3 roda:2 | cortes:5', 'Pêndulo Eterno | pulo | mergulho | arma:gira asas | onda:3 | onda:3 estilhaco:12', 'Disco das Estrelas | medio | ergue | orbita:12 sigilo | p:roda onda | onda:3 estilhaco:12', 'Última Badalada | desaba | alto | chuva:1:4.4 sigiloA | onda:2 | prisao:14 erupcao:10 onda:3', 'Todas as Respostas | Earea | flutua | sigilo avatar asas halo disco arma:ceu orbita:14 | onda:3 | prisao:16 pilar onda:5 estilhaco:18'],
  esperanca: ['Lança do Amanhecer | seta | estoca | asas halo | p:materias:3 onda | pilar x', 'Voo do Sol Nascente | avanco | estoca | asas arma:lanca | corte:0:4 | x:2 onda:3', 'Cometa da Promessa | medio | ergue | asas orbita:12 sigilo | p:bola:1.6 onda | onda:2 pilar:5', 'Meio-Dia Sem Fim | desaba | ergue | disco sigiloA halo | onda:2 | pilar pilar:9 onda:3', 'O Sol de Todos | Earea | flutua | sigilo avatar asas halo disco arma:ceu orbita:12 | onda:4 | pilar pilar:12 onda:5 estilhaco:18'],
  sonho: ['Chaves da Lua | lamina | tiro | orbitaA:4 halo | p:armas:3 | nevoa x', 'Salto da Via Láctea | pulo | mergulho | orbita:8 | nevoa onda:2 | vortice onda:3', 'Névoa de Mil Estrelas | sono | gira | sigiloA orbita:14 halo | onda:3 | nevoa orbitaB:14 onda:2', 'Porta do Infinito | jorro | ergue | halo disco | p:porta:1.7 onda | nevoa vortice prisao:11 onda:3', 'O Sonho que Não Acaba | Earea | flutua | sigilo avatar asas halo disco arma:ceu orbita:14 | onda:3 | nevoa vortice pilar onda:5 estilhaco:18'],
};
for (const e in LENDARIA) LISTA[e].lendaria = LENDARIA[e];
// ---- Os chefes da ilha do mal ---- quatro golpes por forma, com avisos longos; o quarto é o final deles (não têm barra de Vínculo).
const MOLDES_CHEFE = {
  tiro: ['projetil', 12, 9, .45, 2.6, { raio: .35, vel: 7.5 }, ef('empurra', 0, .6)],
  lamina: ['projetil', 12, 9, .5, 2.6, { raio: .48, vel: 7.5 }, ef('empurra', 0, .6)],
  avanco: ['investida', 18, 7, .6, 5, { raio: .35, vel: 10, trava: .3, persegue: true }, ef('empurra', 0, 1.5)],
  pulo: ['salto', 18, 7, .6, 5, { raio: 1.4, vel: 0, voo: .45, trava: .25 }, ef('empurra', 0, 1.5)],
  cai: ['area', 20, 9, .95, 7, { raio: 1.7, trava: .4, semRebate: true }, ef('lento', 1.2, .7)],
  fim: ['area', 30, 3.6, 1.3, 11, { ...EU, passo: .4, semRebate: true }, ef('empurra', 0, 1.5)],
};
const CHEFES = {
  medo: { // lanterna-olho, garras de galho
    filhote: ['Susto Miúdo | tiro | tiro | orbita:4 | p:bola | estilhaco:6', 'Unha de Galho | avanco | corte | | corte:20:3 | cortes:3', 'Raízes Tortas | cai | ergue | sigiloA | onda | erupcao:8 nevoa', 'Luz que Some | fim | ergue | sigilo orbita:8 | roda:1 onda:2 | nevoa'],
    super: ['Olhar da Lanterna | tiro | tiro | halo | p:bola:1.3 | nevoa estilhaco:7', 'Garra do Armário | avanco | corte | | corte:30:3 | cortes:5', 'Galhos na Janela | cai | ergue | sigiloA orbita:7 | onda | erupcao:11 nevoa', 'Corredor Escuro | fim | gira | sigilo halo | roda:2 onda:3 | nevoa erupcao:8'],
    suprema: ['Vulto Rasgado | lamina | corte | | corte:50 p:arco:50 | cortes:3 nevoa', 'Mão Sob a Cama | pulo | mergulho | arma:cai | nevoa onda | erupcao:7 onda', 'Bosque sem Saída | cai | ergue | sigiloA chuva:7:1.4 | onda | erupcao:13 nevoa', 'Lua Apagada | fim | ergue | sigilo halo disco | roda:3 onda:3 | nevoa erupcao:11'],
    ultra: ['Mil Olhos | lamina | tiro | orbita:9 halo | p:materias:3 | nevoa estilhaco:9', 'Garra Noturna | avanco | corte | arma:varre | corte:30:3 nevoa | x:2 cortes:5', 'Mata que Agarra | cai | ergue | sigiloA chuvaA:5 | onda:2 | erupcao:15 nevoa onda', 'Escuro Sem Fim | fim | flutua | sigilo avatar halo disco arma:gira | roda:3 onda:4 | nevoa erupcao:16 cortes:6'],
  },
  raiva: { // punhos, corrente e bola de brasa
    filhote: ['Cuspe de Carvão | tiro | tiro | orbita:3 | p:materia:1 | estilhaco:7', 'Soco Birrento | avanco | estoca | | onda | x:1 estilhaco:6', 'Chilique de Brasa | cai | alto | sigiloA chuva:4:1 | onda | erupcao:6 onda', 'Pavio Curto | fim | gira | sigilo orbita:8 | roda:1 onda:3 | pilar:5'],
    super: ['Bola na Corrente | tiro | corte | | p:arma:.55 corte:10 | estilhaco:8 onda', 'Cabeça Quente | avanco | escudo | orbita:6 | onda | onda:2 estilhaco:8', 'Chão em Brasa | cai | alto | sigiloA | fenda onda | erupcao:9 pilar:4', 'Fúria Solta | fim | gira | sigilo arma:gira | roda:2 onda:3 | pilar:7'],
    suprema: ['Punho em Brasa | tiro | estoca | | p:materia:1:2 onda | pilar onda', 'Investida Cega | avanco | escudo | orbita:9 | onda:2 | x:2 onda:2', 'Marretada de Magma | cai | alto | arma:cai sigiloA | fenda onda | erupcao:11 pilar', 'Erupção de Raiva | fim | ergue | sigilo halo orbita:12 | roda:3 onda:3 | pilar:8 erupcao:10'],
    ultra: ['Cometa Acorrentado | lamina | corte | arma:gira | p:arma:.9 onda | pilar estilhaco:10', 'Salto do Vulcão | pulo | mergulho | orbita:10 | onda:2 | pilar erupcao:9 onda:2', 'Céu de Carvão | cai | alto | chuvaA:6 sigiloA | onda | erupcao:13 pilar:5 onda:2', 'O Último Grito | fim | flutua | sigilo avatar halo arma:gira orbita:14 | roda:3 onda:5 fenda | pilar:10 erupcao:14 estilhaco:16'],
  },
  pesadelo: { // foice de lua quebrada, espelhos partidos
    filhote: ['Caco de Sonho | tiro | tiro | orbita:4 | p:materia:2 | estilhaco:7', 'Rabo de Sombra | avanco | gira | | corte:0:2 | cortes:3', 'Espelho Caindo | cai | ergue | sigiloA chuva:5:1 | onda | estilhaco:10 nevoa', 'Sono Quebrado | fim | gira | sigilo orbita:8 | roda:2 onda:2 | vortice'],
    super: ['Foicinha Fria | lamina | corte | | corte:35 p:arco:35 | estilhaco:7', 'Deslize Listrado | avanco | gira | | corte:0:3 | cortes:4 nevoa', 'Vidro da Madrugada | cai | ergue | sigiloA chuva:9:1.2 | onda | estilhaco:12 nevoa onda', 'Relógio Parado | fim | gira | sigilo halo arma:gira | roda:3 onda:3 | vortice nevoa'],
    suprema: ['Meia-Lua Torta | lamina | corte | arma:varre | corte:0:2 p:arco:0 | x', 'Colheita Escura | pulo | mergulho | arma:cai | corte:80 onda | cortes:5 onda', 'Sala de Espelhos | cai | ergue | sigiloA orbita:10 chuva:9:1.4 | onda | prisao:10 estilhaco:10', 'Espiral sem Chão | fim | gira | sigilo halo disco | roda:3 onda:3 | vortice nevoa cortes:5'],
    ultra: ['Foice do Avesso | lamina | gira | arma:gira | corte:20:2 p:arma:.9 | x cortes:4', 'Corte da Vigília | avanco | corte | arma:varre | corte:0:4 | x:2 cortes:6 onda', 'Lua em Pedaços | cai | ergue | disco sigiloA chuva:14:1.6 | onda:2 | estilhaco:16 prisao:9 onda', 'Noite Sem Manhã | fim | flutua | sigilo avatar halo disco arma:gira | roda:3 onda:5 | vortice nevoa cortes:9 estilhaco:14'],
  },
  mentira: { // leque de espelhos e cacos de luz
    filhote: ['Lorotinha | tiro | tiro | orbita:4 | p:materia:2 | estilhaco:7', 'Passo Falso | avanco | gira | | corte:20:2 | x', 'Caco Caindo | cai | ergue | sigiloA chuva:5:1 | onda | estilhaco:10 onda', 'Pose Quebrada | fim | gira | sigilo orbita:9 | roda:2 onda:2 | estilhaco:10'],
    super: ['Brilho Enganoso | lamina | corte | halo | corte:30 p:arco:30 | estilhaco:8', 'Troca de Lugar | avanco | gira | orbita:6 | corte:0:3 | x:2', 'Vitrine Partida | cai | ergue | sigiloA chuva:8:1.2 | onda | prisao:8 estilhaco:9', 'Meia Verdade | fim | gira | sigilo halo arma:gira | roda:2 onda:3 | estilhaco:12 vortice'],
    suprema: ['Leque de Luzes | lamina | tiro | orbitaA:3 | p:armas:3 | x estilhaco:8', 'Queda Ensaiada | pulo | mergulho | arma:cai | corte:80 onda | estilhaco:10 onda:2', 'Labirinto de Vidro | cai | ergue | sigiloA orbita:10 chuva:9:1.4 | onda | prisao:12 estilhaco:10', 'Máscara de Festa | fim | ergue | sigilo halo disco | roda:3 onda:3 | estilhaco:14 vortice'],
    ultra: ['Mil Promessas | lamina | gira | arma:gira orbita:9 | p:materias:3 corte:0:2 | x:2 estilhaco:9', 'Reflexo Traiçoeiro | avanco | corte | arma:varre | corte:0:4 | x:2 onda:2', 'Céu de Espelhos | cai | ergue | disco sigiloA chuva:14:1.6 | onda:2 | prisao:10 estilhaco:16 onda', 'A Grande Mentira | fim | flutua | sigilo avatar halo disco arma:gira | roda:3 onda:5 | vortice estilhaco:16 cortes:8'],
    lendaria: ['Mil Reflexos | lamina | gira | arma:gira orbita:11 | p:materias:3 corte:0:3 | x:2 estilhaco:11', 'Espelho Partido | avanco | corte | arma:varre asas | corte:0:4 | x:2 onda:3', 'Palácio de Cacos | cai | ergue | disco sigiloA chuva:16:1.7 | onda:2 | prisao:12 estilhaco:18 onda:2', 'A Mentira Perfeita | fim | flutua | sigilo avatar asas halo disco arma:gira | roda:3 onda:5 | vortice estilhaco:18 cortes:10'],
  },
};
// Golpes automáticos de perto: nada de cabeçada, sopro ou rolada. [nome, corpo, sai, bate], dois por espécie nas formas grandes; na segunda forma, um novo no lugar da cabeçada.
const AUTO = {
  coragem: ['Talho', 'corte', 'corte:25', 'Talho Alto', 'alto', 'corte:80'], verdade: ['Cutucada', 'estoca', 'corte:5', 'Varrida', 'corte', 'corte:8'], amizade: ['Empurrão', 'escudo', 'onda', 'Tapa de Folha', 'corte', 'corte:15'],
  forca: ['Direto', 'estoca', 'onda', 'Cruzado', 'corte', 'corte:12'], alegria: ['Rodopio', 'gira', 'roda:1', 'Argolada', 'corte', 'corte:30'], liberdade: ['Asada', 'corte', 'corte:12', 'Bicada', 'estoca', 'corte:3'],
  paz: ['Toque de Cajado', 'alto', 'corte:75', 'Volta Mansa', 'corte', 'corte:10'], sabedoria: ['Marteladinha', 'alto', 'corte:82', 'Asa de Aço', 'corte', 'corte:12'], esperanca: ['Clarão', 'corte', 'corte:20', 'Luzada', 'alto', 'corte:70'],
  sonho: ['Chavada', 'corte', 'corte:35', 'Volta da Chave', 'gira', 'roda:1'], medo: ['Arranhão', 'corte', 'corte:25:3', 'Puxão', 'alto', 'corte:70:2'], raiva: ['Murro', 'estoca', 'onda', 'Bolada', 'corte', 'corte:20'], pesadelo: ['Ceifada', 'corte', 'corte:12', 'Gancho', 'alto', 'corte:75'],
  mentira: ['Lequada', 'corte', 'corte:18', 'Pirueta', 'gira', 'roda:1'],
};
const AUTO_FILHOTE = { // o que sobra da lista de antes, sem golpe de bebê; 'novo' é o golpe próprio dela
  coragem: ['garra', 'garra', 'novo'], verdade: ['giro', 'patada', 'novo'], amizade: ['patada', 'patada', 'novo'], forca: ['punho', 'punho', 'novo'], alegria: ['giro', 'patada', 'novo'], liberdade: ['rasante', 'garra', 'novo'], paz: ['novo', 'giro', 'patada'],
  sabedoria: ['garra', 'rasante', 'novo'], esperanca: ['rasante', 'punho', 'novo'], sonho: ['patada', 'rasante', 'novo'], medo: ['giro', 'garra', 'novo'], raiva: ['punho', 'patada', 'novo'], pesadelo: ['giro', 'rasante', 'novo'],
  mentira: ['giro', 'rasante', 'novo'],
};
// Acerto fino, medido por simulação (ferramentas/golpes.mjs equilibrio): multiplica a força de todos os golpes daquela forma. A do rápido nunca passa de 14: acima disso o motor o trata como golpe forte.
const ACERTO = {
  coragem: { filhote: 0.943, super: 1.001, suprema: 0.902, ultra: 0.916, lendaria: 0.915 },
  verdade: { filhote: 0.939, super: 1.098, suprema: 0.901, ultra: 1.126, lendaria: 1.178 },
  amizade: { filhote: 0.818, super: 0.871, suprema: 0.962, ultra: 0.869, lendaria: 0.993 },
  forca: { filhote: 0.912, super: 0.833, suprema: 1.123, ultra: 0.853, lendaria: 0.838 },
  alegria: { filhote: 1.018, super: 1.183, suprema: 0.917, ultra: 0.964, lendaria: 0.884 },
  liberdade: { filhote: 1.139, super: 0.967, suprema: 1.234, ultra: 0.981, lendaria: 0.938 },
  paz: { filhote: 1.085, super: 0.961, suprema: 1.178, ultra: 0.997, lendaria: 1.076 },
  sabedoria: { filhote: 1.186, super: 1.335, suprema: 0.883, ultra: 1.259, lendaria: 1.177 },
  esperanca: { filhote: 0.936, super: 0.871, suprema: 1.028, ultra: 0.941, lendaria: 0.948 },
  sonho: { filhote: 1.060, super: 0.949, suprema: 0.922, ultra: 1.142, lendaria: 1.073 },
};

/** Todos os golpes novos, prontos para juntar a GOLPES. A receita visual vai em v. */
export const GOLPES_FORMAS = {};
const conjunto = {}, finais = {}, autos = {}, arredonda = v => Math.round(v * 100) / 100;
function criar(id, [nome, molde, corpo, antes = '', sai = '', bate = ''], M, usa, efeito, p, extra, forma) {
  const [visual, forca, alcance, preparo, recarga, mais] = M[molde];
  GOLPES_FORMAS[id] = { id, nome, visual, usa, forca: arredonda((extra?.forca ?? forca) * p.forca), alcance, preparo: arredonda(preparo * (p.preparo ?? 1)), recarga: arredonda((extra?.recarga ?? recarga) * p.recarga), efeito, trava: Math.min(.3, preparo * .6), raio: 0, vel: 0, centro: 'alvo', ...mais, ...(extra?.cura ? { cura: extra.cura } : {}), ...(extra?.rapido ? { rapido: extra.rapido } : {}),
    forma, v: { corpo, antes, sai, bate } };
  if (mais.centro === 'eu') GOLPES_FORMAS[id].raio = alcance;
  return id;
}
const partes = l => l.split('|').map(s => s.trim());
for (const [e, formas] of Object.entries(LISTA)) { const S = SENTE[e]; conjunto[e] = {}; finais[e] = {};
  for (const f of ORDEM_FORMAS) { const P = PESO[f], a = ACERTO[e]?.[f] ?? 1, base = e + '_' + f; conjunto[e][f] = formas[f].slice(0, 4).map((l, i) => {
      if (!l) return e + (i + 1);
      const k = i ? P.golpe : 1 + (P.golpe - 1) * .3, p = { forca: k * a, recarga: k };
      const id = criar(base + (i + 1), partes(l), MOLDES, i === 1 ? 'ataque' : i === 3 ? S[3] : e === 'forca' && i === 2 ? 'ataque' : 'poder', i === 0 ? ef('empurra', 0, .6) : i === 1 ? ef('empurra', 0, 1.3) : S[i - 2], p, i === 2 ? S[5] : null, f);
      if (!i) GOLPES_FORMAS[id].forca = Math.min(14, GOLPES_FORMAS[id].forca); return id; });
    const id = criar(base + 'E', partes(formas[f][4]), MOLDES, S[4], S[2], { forca: P.forca * a, recarga: 1, preparo: P.vinculo / .9 }, null, f); Object.assign(GOLPES_FORMAS[id], { especial: true, trava: .2 }); finais[e][f] = id; } }
for (const [e, formas] of Object.entries(CHEFES)) { conjunto[e] = {};
  for (const f of ORDEM_FORMAS) if (formas[f]) conjunto[e][f] = formas[f].map((l, i) => { const q = partes(l), k = i ? 1 + (PESO[f].golpe - 1) * .6 : 1; return criar(`${e}_${f}${i + 1}`, q, MOLDES_CHEFE, i === 1 ? 'ataque' : 'poder', MOLDES_CHEFE[q[1]][6], { forca: k * (ACERTO[e]?.[f] ?? 1), recarga: k }, null, f); }); }
for (const [e, [n1, c1, s1, n2, c2, s2]] of Object.entries(AUTO)) { autos[e] = {};
  for (const f of ORDEM_FORMAS) { const l = [[n1, c1, s1], [n2, c2, s2]].slice(0, f === 'filhote' ? 1 : 2).map(([nome, corpo, sai], i) => { const id = `${e}_${f}a${i + 1}`;
      GOLPES_FORMAS[id] = { id, nome, visual: 'investida', usa: 'misto', forca: arredonda(6.5 * (ACERTO[e]?.[f] ?? 1)), alcance: 2, preparo: .3, recarga: 0, efeito: ef('empurra', 0, .45), trava: .1, raio: .3, vel: 9, centro: 'alvo', basico: true, forma: f, v: { corpo, antes: '', sai, bate: '' } }; return id; });
    autos[e][f] = f === 'filhote' ? AUTO_FILHOTE[e].map(b => b === 'novo' ? l[0] : b) : [l[0], l[1], l[0]]; } }

/** Os quatro golpes da forma, ou null se ela usa os de dados.js (bebê, guardião). */
export const conjuntoDe = (especie, forma) => GOLPES_POR_FORMA.ligado && conjunto[especie]?.[forma] || null;
/** Golpes automáticos da forma, ou null. */
export const autosDe = (sentimento, forma) => GOLPES_POR_FORMA.ligado && autos[sentimento]?.[forma] || null;
/** Golpe do Vínculo da forma, ou null. */
export const finalDe = (sentimento, forma) => GOLPES_POR_FORMA.ligado && finais[sentimento]?.[forma] || null;
