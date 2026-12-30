// O jogo abre na versão leve? Celular sempre; computador só quando é fraco, quando é médio (vídeo integrado novo) sem a Alta escolhida, ou quando na última vez a Automática teve de descer bastante.
// Vale desde a carga (pinturas e malhas menores), então só muda na próxima vez que o jogo abrir.
import { DE_TOQUE } from './toque.js';
import { aparelho } from './visual/aparelho.js';
const antes = (() => { try { const g = JSON.parse(localStorage.getItem('vinkou') || '{}') || {}; return g.qualidade === 'Leve' || g.degrauPC >= 4 && g.qualidade !== 'Alta' ? 2 : g.qualidade === 'Alta' ? 0 : 1; } catch { return 1; } })(); // 2: foi leve da última vez; 0: escolheu a Alta
export const FORCA = aparelho(!DE_TOQUE), ENXUTO = DE_TOQUE || FORCA === 'fraco' || antes === 2 || FORCA === 'medio' && antes > 0;
