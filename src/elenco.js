// Textos do jogo: sentimentos, duelistas e falas. Português simples.
export const OVOS = {
  coragem: ['Sente medo, mas vai mesmo assim.', 'Dragãozinho de fogo'], verdade: ['Fala sempre o que sente.', 'Espiritozinho da água'], amizade: ['Nunca deixa ninguém sozinho.', 'Cãozinho de folhas'], forca: ['Cai, levanta e tenta de novo.', 'Golenzinho de pedra'], alegria: ['Faz graça até em dia de chuva.', 'Palhacinho elétrico'],
  liberdade: ['Adora correr com o vento.', 'Grifinho do vento'], paz: ['Acalma qualquer confusão.', 'Ovelhinha de nuvem e neve'], sabedoria: ['Pensa bem antes de agir.', 'Corujinha mecânica'], esperanca: ['Acende uma luz quando tudo escurece.', 'Anjinho da luz'], sonho: ['Imagina o que ainda não existe.', 'Fantasminha dos sonhos'],
};
/** Quem chama para lutar. O modelo já existe em modelos/. */
export const GENTE = {
  zeca: { modelo: 'duelista_3', nome: 'Zeca', titulo: 'o garoto da capa', especie: 'alegria', convite: 'Eu sou o Super Zeca! Quer lutar?', depois: 'Uau! Seu Vinkou é demais!', ganhei: 'Ganhei! Mas foi por pouco, viu?', recusa: 'Tudo bem! O Super Zeca espera.', area: 'fraca', missao: 'A Dona Cida, do cercado das ovelhas, está procurando quem ajude!', outra: 'Voltou? Quer lutar de novo?' },
  rosa: { modelo: 'duelista_2', nome: 'Rosa', titulo: 'a jardineira', especie: 'amizade', convite: 'Meu Vinkou e eu crescemos juntos. Quer lutar?', depois: 'Que lindo! Vocês combinam muito.', ganhei: 'Boa luta! Regue o treino que ele cresce.', recusa: 'Sem pressa. Estarei com as flores.', area: 'media', missao: 'O Seu Tião, da barraca de pesca, tem missão boa para vocês.', outra: 'As flores querem ver outra luta. Quer lutar?' },
  nino: { modelo: 'duelista_1', nome: 'Seu Nino', titulo: 'o pescador', especie: 'verdade', convite: 'Os peixes estão dormindo. Quer lutar?', depois: 'Rapaz! Isso é que é Vinkou de verdade!', ganhei: 'Paciência, criança. Treine e volte.', recusa: 'Então eu volto para a pescaria.', area: 'media', missao: 'O Tião, lá da barraca de pesca, está precisando de ajuda!', outra: 'Mais uma, antes do café? Quer lutar?' },
  dandara: { modelo: 'duelista_4', nome: 'Dandara', titulo: 'a atleta', especie: 'forca', convite: 'Treino aqui todo dia. Quer lutar?', depois: 'Agora sim! Vocês estão prontos para a caverna.', ganhei: 'Cair faz parte. Levanta e treina!', recusa: 'Beleza! Vou fazer mais um alongamento.', area: 'forte', missao: 'A Jurema, do acampamento da colina, dá missões bem difíceis. Valem muito!', outra: 'Pronto para a revanche? Quer lutar?' },
  // na Ilha Sombria
  zico: { modelo: 'duelista_3', nome: 'Zico', titulo: 'o primo do Zeca', especie: 'esperanca', convite: 'Eu não tenho medo daqui! Quer dizer... só um pouquinho. Quer lutar?', depois: 'Com você por perto eu fico corajoso!', ganhei: 'Viu? Quem treina na ilha fica forte!', recusa: 'Tá bom. Eu fico aqui, perto da fogueira.', outra: 'Oba, companhia! Quer lutar de novo?' },
  iara: { modelo: 'duelista_2', nome: 'Iara', titulo: 'a caçadora de sonhos', especie: 'sonho', convite: 'Eu anoto os sonhos desta ilha. Quer lutar?', depois: 'Essa luta vai para o meu caderno!', ganhei: 'Descanse um pouco. Amanhã você acorda mais forte.', recusa: 'Tudo bem. Boa noite... ou bom dia!', outra: 'Sonhei que você voltava. Quer lutar?' },
  bento: { modelo: 'duelista_1', nome: 'Bento', titulo: 'o irmão do Seu Nino', especie: 'sabedoria', convite: 'Fui eu que fiz aquele barco. Aguenta uma luta?', depois: 'Firme como madeira boa! Parabéns.', ganhei: 'Calma. Barco se faz uma tábua de cada vez.', recusa: 'Vá com cuidado, a noite aqui é comprida.', outra: 'Vamos ver se você ficou mais firme?' },
  maia: { modelo: 'duelista_4', nome: 'Maia', titulo: 'a campeã', especie: 'coragem', convite: 'Pouca gente chega até aqui. Mostre o que você sabe!', depois: 'Incrível! Agora a campeã é você.', ganhei: 'Você está quase lá. Eu também já perdi muito.', recusa: 'Quando quiser. Eu não vou a lugar nenhum.', outra: 'Quero a minha revanche! Aceita?' },
};
/** Quem guarda os selos e o barco, na entrada do cais. */
export const ANSELO = {
  modelo: 'duelista_1', nome: 'Seu Anselo', titulo: 'o senhor dos selos e do barco', cedo: 'Eu guardo o cais da Ilha Sombria. Primeiro escolha um ovo na praça!',
  falta: (n, eu) => `Eu guardo o cais e o barco para a Ilha Sombria. O portão pede duas coisas: chegar ao nível ${n} (vocês estão no ${eu}) e vencer o guardião da caverna.`,
  chefe: 'O nível de vocês já serve! Agora falta só o Selo Dourado. Vençam o guardião da caverna e tragam o selo para mim.',
  nivel: (n, eu) => `Vocês já têm o Selo Dourado! Agora falta só chegar ao nível ${n}. Vocês estão no ${eu}. As missões ajudam bastante!`,
  /** Modo SELO_POR = 'missoes'. l: nomes das áreas que faltam; chefe: falta também o guardião; n: nível pedido, ou 0. */
  areas: (l, chefe, n, eu) => `Para o Selo Dourado, cumpram todas as missões e vençam um de cada tipo na região de ${l.join(' e de ')}.${chefe ? ' E vençam o guardião da caverna!' : ' O guardião vocês já venceram!'}${n ? ` O portão também pede o nível ${n}. Vocês estão no ${eu}.` : ''}`,
  tudo: 'Que beleza! O Selo Dourado! Posso colocar no portão?',
  espera: 'Sem pressa. O portão não vai a lugar nenhum.', abriu: 'As correntes caíram! O meu barco está na ponta do cais. A ida custa poucas moedas, e a volta é de graça. A Ilha Sombria fica no mar, ao sul: sigam a bússola!', depois: 'O barco está na ponta do cais. O mar é todo de vocês! A bússola mostra o caminho.',
  semMoedas: (n, f) => `A ida custa ${n} moedas e ainda ${f === 1 ? 'falta 1' : 'faltam ' + f}. Uma missão já paga a viagem. A volta é sempre de graça!`, paga: (n, t) => `A ida custa ${n} moedas, e vocês têm ${t}. A volta é sempre de graça!`, jaPaga: 'A passagem de vocês já está paga. Vamos para o mar?', volta: 'Vamos para o mar? A volta é de graça.',
};
export const DERROTA = ['Foi quase! Treine mais um pouco e volte mais forte.', 'Quem cai também aprende. Vamos treinar!', 'Seu Vinkou não desistiu. Você também não!'];
export const FAMILIA = { bolinha: 'bolinha', filhote: 'filhote' };
