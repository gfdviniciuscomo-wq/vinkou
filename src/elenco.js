// Textos do jogo: sentimentos, duelistas e falas. Português simples.
export const OVOS = {
  coragem: ['Sente medo, mas vai mesmo assim.', 'Dragãozinho de fogo'], verdade: ['Fala sempre o que sente.', 'Espiritozinho da água'], amizade: ['Nunca deixa ninguém sozinho.', 'Cãozinho de folhas'], forca: ['Cai, levanta e tenta de novo.', 'Golenzinho de pedra'], alegria: ['Faz graça até em dia de chuva.', 'Palhacinho elétrico'],
  liberdade: ['Adora correr com o vento.', 'Grifinho do vento'], paz: ['Acalma qualquer confusão.', 'Ovelhinha de nuvem e neve'], sabedoria: ['Pensa bem antes de agir.', 'Corujinha mecânica'], esperanca: ['Acende uma luz quando tudo escurece.', 'Anjinho da luz'], sonho: ['Imagina o que ainda não existe.', 'Fantasminha dos sonhos'],
};
/** Quem chama para lutar. O modelo já existe em modelos/. */
export const GENTE = {
  zeca: { modelo: 'duelista_3', nome: 'Zeca', titulo: 'o garoto da capa', especie: 'alegria', convite: 'Eu sou o Super Zeca! Quer lutar?', depois: 'Uau! Seu Vinkou é demais!', ganhei: 'Ganhei! Mas foi por pouco, viu?', recusa: 'Tudo bem! O Super Zeca espera.', outra: 'Voltou? Quer lutar de novo?' },
  rosa: { modelo: 'duelista_2', nome: 'Rosa', titulo: 'a jardineira', especie: 'amizade', convite: 'Meu Vinkou e eu crescemos juntos. Quer lutar?', depois: 'Que lindo! Vocês combinam muito.', ganhei: 'Boa luta! Regue o treino que ele cresce.', recusa: 'Sem pressa. Estarei com as flores.', outra: 'As flores querem ver outra luta. Quer lutar?' },
  nino: { modelo: 'duelista_1', nome: 'Seu Nino', titulo: 'o pescador', especie: 'verdade', convite: 'Os peixes estão dormindo. Quer lutar?', depois: 'Rapaz! Isso é que é Vinkou de verdade!', ganhei: 'Paciência, criança. Treine e volte.', recusa: 'Então eu volto para a pescaria.', outra: 'Mais uma, antes do café? Quer lutar?' },
  dandara: { modelo: 'duelista_4', nome: 'Dandara', titulo: 'a atleta', especie: 'forca', convite: 'Treino aqui todo dia. Quer lutar?', depois: 'Agora sim! Vocês estão prontos para a caverna.', ganhei: 'Cair faz parte. Levanta e treina!', recusa: 'Beleza! Vou fazer mais um alongamento.', outra: 'Pronto para a revanche? Quer lutar?' },
};
export const DERROTA = ['Foi quase! Treine mais um pouco e volte mais forte.', 'Quem cai também aprende. Vamos treinar!', 'Seu Vinkou não desistiu. Você também não!'];
export const FAMILIA = { bolinha: 'bolinha', filhote: 'filhote' };
