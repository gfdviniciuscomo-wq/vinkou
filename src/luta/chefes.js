// Os chefes da ilha do mal. Tudo o que é de um chefe está aqui: para ligar um novo bastam os cinco modelos
// (modelos/<id>_bolinha.glb até _ultra.glb), o símbolo (src/chefes/<id>-simbolo.json) e as linhas dele abaixo.
// Sem os modelos a arena dele fica fechada, com um aviso. Nenhum chefe entra na lista de sentimentos nem na escolha.
// nomes: um por forma. nivel: onde o jogador simples ganha uns 40% das vezes. base: porcentagens, como em VINKOUS.
// ajuste: [vida, força] de todas as formas, para acertar a dificuldade. golpes: sopro, cabeçada, chuva no chão e o grande.
// cores: escura (sombra), cor, luz (olhos, símbolo), palpebra (palpebraB: só a do olho de -X, se for outra); ui: as três da tela. pes: altura do quadril em cada forma, em metros (0: não tem); flutua: não anda, desliza.
// materia: do que é feito o redemoinho da evolução dele (o id de um sentimento, só a peça) e as três cores.
export const CHEFES = {
  medo: {
    nomes: ['Sustim', 'Sombrusto', 'Pavorante', 'Assombreu', 'Medonhor'], titulo: 'o Medo', nivel: 20, arena: 'Clareira do Medo',
    base: { vida: 100, ataque: 100, defesa: 100, poder: 104, velocidade: 96 }, ajuste: [1.75, 1.4],
    golpes: ['Sussurro Gelado', 'Bote da Sombra', 'Galhos do Escuro', 'Apagão'],
    luta: [2.2, [.8, 1.5], .35, .8, .06], basicos: ['rolada', 'giro', 'cabecada'],
    cores: { escura: 0x1c0e36, cor: 0x5325b0, luz: 0xc6ff3a, fumaca: 0xb07cff, palpebra: 0x1c0e36 }, ui: ['#5325b0', '#2a1458', '#efe4ff'], flutua: true, pes: 0,
    materia: { de: 'sonho', cores: [0x1c0e36, 0x5325b0, 0xc6ff3a] },
    fala: 'Buuu! Você tremeu... Quem treme vira meu jantar de sombras!', venceu: 'Você me olhou de frente... Assim eu fico pequeno.',
  },
  raiva: {
    nomes: ['Birrim', 'Rosnalho', 'Furibrasa', 'Carrancor', 'Iracundor'], titulo: 'a Raiva', nivel: 45, arena: 'Cratera da Raiva',
    base: { vida: 104, ataque: 108, defesa: 104, poder: 98, velocidade: 98 }, ajuste: [1.75, 1.3],
    golpes: ['Bafo de Brasa', 'Trombada Cega', 'Chuva de Tição', 'Explosão de Raiva'],
    luta: [1.4, [.7, 1.4], .1, 1, .03], basicos: ['punho', 'cabecada', 'patada'],
    cores: { escura: 0x1c0a11, cor: 0x5c1a2b, luz: 0xff2f14, fumaca: 0xffa63e, palpebra: 0x2c0f19 }, ui: ['#a3202c', '#5c1a2b', '#ffe9b0'], flutua: false, pes: [.05, .15, .35, .5, .58],
    materia: { de: 'forca', cores: [0x2c0f19, 0xff2f14, 0xffa63e] },
    fala: 'SAI DA MINHA FRENTE! Aqui tudo pega fogo, até o chão!', venceu: 'Eu... respirei fundo. Faz tempo que eu não respirava.',
  },
  pesadelo: {
    nomes: ['Pesadim', 'Pesadrilo', 'Pesaluar', 'Pesadréu', 'Pesadumbra'], titulo: 'o Pesadelo', nivel: 80, arena: 'Círculo do Pesadelo',
    base: { vida: 102, ataque: 100, defesa: 104, poder: 110, velocidade: 100 }, ajuste: [1.42, 1.275],
    golpes: ['Bocejo Frio', 'Queda sem Fim', 'Chuva de Vidro', 'Hora Errada'],
    luta: [2.6, [.7, 1.4], .4, .85, .08], basicos: ['giro', 'rasante', 'rolada'],
    cores: { escura: 0x040a1a, cor: 0x14609c, luz: 0x42dcff, fumaca: 0xff3aa6, palpebra: 0x0a1a3c, palpebraB: 0xa9c6ea }, ui: ['#14609c', '#0a1a3c', '#ffe6f5'], flutua: true, pes: 0,
    materia: { de: 'sonho', cores: [0x0a1a3c, 0x42dcff, 0xff3aa6] },
    fala: 'Você já acordou... ou ainda está dormindo? Aqui eu mando nos dois.', venceu: 'Amanheceu. E o sonho ruim sempre acaba quando amanhece.',
  },
  // na Ilha dos Espelhos. Aparece em três: só a de verdade tem reflexo no chão (src/mentira.js)
  mentira: {
    nomes: ['Mentirim', 'Lorotusca', 'Fingidrel', 'Embustral', 'Falsidrena', 'Falsidrena Lendária'], titulo: 'a Mentira', nivel: 140, arena: 'Salão de Espelho',
    base: { vida: 100, ataque: 102, defesa: 102, poder: 108, velocidade: 104 }, ajuste: [1.42, 1.275],
    golpes: ['Lorota Brilhante', 'Tropeço Fingido', 'Chuva de Cacos', 'Verdade Quebrada'],
    luta: [2.4, [.7, 1.4], .35, .9, .08], basicos: ['giro', 'rasante', 'rolada'],
    cores: { escura: 0x2b3a5e, cor: 0x9fd8ea, luz: 0xffd76a, fumaca: 0xffa3cf, palpebra: 0x8a4fc0 }, ui: ['#2f8ba8', '#2b3a5e', '#fff3d2'], flutua: true, pes: 0,
    materia: { de: 'paz', cores: [0x2b3a5e, 0x9fe8f4, 0xffa3cf] },
    fala: 'Eu sou a de verdade! Ou será que é aquela ali? Confia em mim... hihihi!', venceu: 'Está bem, eu conto: eu só tinha medo de ninguém gostar de mim de verdade.',
  },
};
/** Até que forma cada chefe evolui na luta: a do nível dele (NIVEL_FORMA). É só mudar aqui. O ajuste de vida e força de cada um está acima: depois de mudar, rode testes-luta/chefes.mjs. */
export const ATE_CHEFE = { medo: 'filhote', raiva: 'super', pesadelo: 'ultra', mentira: 'lendaria' };
/** Parte da força que o chefe tem em cada forma, conforme a última dele. Começa mais fraco: quem chega cedo demais ainda vence uma ou duas formas e sai mais forte. xp: experiência por forma vencida. */
export const FORCA_CHEFE = {
  filhote: { forca: [.6, 1], defesa: [.68, 1], xp: 1.2 },
  super: { forca: [.42, .7, 1], defesa: [.52, .78, 1], xp: .9 },
  suprema: { forca: [.35, .55, .8, 1], defesa: [.46, .65, .85, 1], xp: .7 },
  ultra: { forca: [.3, .45, .66, .85, 1], defesa: [.42, .56, .74, .88, 1], xp: .6 },
  lendaria: { forca: [.27, .4, .56, .73, .87, 1], defesa: [.38, .5, .64, .78, .9, 1], xp: .5 },
};
export const IDS_CHEFES = Object.keys(CHEFES);
