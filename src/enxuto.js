// O jogo abre na versão leve? Celular sempre; computador só quando é fraco, ou quando na última vez a Automática teve de descer bastante.
// Vale desde a carga (pinturas e malhas menores), então só muda na próxima vez que o jogo abrir.
import { DE_TOQUE } from './toque.js';
import { aparelho } from './visual/aparelho.js';
const antes = (() => { try { const g = JSON.parse(localStorage.getItem('vinkou') || '{}') || {}; return g.degrauPC >= 4 && g.qualidade !== 'Alta'; } catch { return false; } })();
export const FORCA = aparelho(!DE_TOQUE), ENXUTO = DE_TOQUE || FORCA === 'fraco' || antes;
