import * as THREE from 'three';
import { Simulacao, DT, acaoVazia } from './regras/simulacao.js';
import { LUGARES } from './regras/mundo.js';
import { U, carregarEsculturas } from './visual/materiais.js';
import { criarTerreno } from './visual/terreno3d.js';
import { criarVegetacao } from './visual/vegetacao.js';
import { criarCeu, criarAgua, NEVOA } from './visual/ceuagua.js';
import { criarIlha } from './visual/ilha.js';
import { criarCais } from './visual/cais.js';
import { criarCantos } from './visual/cantos.js';
import { FASES } from './regras/missoes.js';
import { Frota } from './visual/barco.js';
import { simbolosProntos } from './visual/simbolos.js';
import { ILHA, TERRAS, terraDe } from './regras/terreno.js';
import { criarVila } from './visual/vila.js';
import { Pessoa, prepararPessoas } from './visual/pessoa.js';
import { Final } from './visual/final.js';
import { Vinkou, listarModelos, buscarModelo, relogio } from './visual/vinkou.js';
import { Guardiao, carregarGuardiao } from './visual/guardiao.js';
import { Magia, BolaDeAr } from './visual/magia.js';
import { Interface } from './interface.js';
import { Combate } from './combate.js';
import { Historia } from './historia.js';
import { Portao } from './visual/portao.js';
import { repintar } from './visual/repintar.js';
import { Placas } from './placas.js';
import { Lados } from './visual/lados.js';
import { ligarSom, mudarVolume, som, musicaAtual } from './som.js';
import * as L from './luta/index.js';
import { Efeitos } from './visual/efeitos.js';
import { Camera } from './camera.js';
import { Entrada } from './entrada.js';
import { Evolucao } from './evolucao.js';
import { demonstrar } from './demonstracao.js';
import { Toque, DE_TOQUE, telaCheia, podeTelaCheia } from './toque.js';
import { INTERNET } from './onde.js';
import { aliviar } from './visual/leve.js';
import { adiantar, arte, modelo } from './carga.js';
import { Online, PODE } from './online/index.js';

const $ = s => document.querySelector(s), tela = $('#tela');
let somDoControle = false; // o navegador não conta o controle como toque: ligar o som na mão
const DEMO = new URLSearchParams(location.search).get('evolucao'); // /jogo/?evolucao=coragem: só a cena de evolução, repetindo. Não lê nem grava o jogo salvo.
// O jogo salvo fica no navegador de cada pessoa (localStorage). Se o navegador não deixar guardar (aba anônima, por exemplo), o jogo abre do mesmo jeito.
const lerSalvo = () => { try { return JSON.parse(localStorage.getItem('vinkou') || '{}') || {}; } catch (e) { console.warn('não deu para ler o jogo salvo:', e.message); return {}; } };
const guardar = DEMO !== null ? {} : lerSalvo(), salvar = () => { if (DEMO === null) try { localStorage.setItem('vinkou', JSON.stringify(guardar)); } catch { /* sem lugar para guardar */ } }; guardar.qualidade ??= DE_TOQUE ? 'Automática' : 'Alta'; guardar.volume ??= { geral: .8, musica: .7 }; mudarVolume(guardar.volume); if (!INTERNET || navigator.userActivation?.hasBeenActive) ligarSom(); // na internet o som só pode ligar no primeiro toque
const busca = new URLSearchParams(location.search), TESTE = busca.has('teste');
const respira = () => new Promise(r => setTimeout(r, 0)), passo = async (t, p) => { $('#carga i').style.width = p + '%'; $('#carga span').textContent = t; await respira(); };

const R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = .94; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .1, 1000); cena.fog = new THREE.Fog(NEVOA, 90, 760); const NEVOA_CINZA = new THREE.Color(0xc3c6d2), NEVOA_ILHA = new THREE.Color(0x3a2860), LUZ = [0xffecc6, 0xc3b2ff, 0xdcebff, 0xa99be6, 0xd2c49a, 0x6a5a90].map(c => new THREE.Color(c)); // de dia e na ilha do mal: sol, céu e reflexo do chão
const sol = new THREE.DirectionalLight(0xffecc6, 2.75), ceuLuz = new THREE.HemisphereLight(0xdcebff, 0xd2c49a, 1.95); sol.castShadow = true; sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; Object.assign(sol.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 170 }); cena.add(sol, sol.target, ceuLuz);

const desenhos = new Map(), campo = new THREE.Group(); let frota, agua, cantos, toque, ilha, podar = null, podarIlha = null, final = null, S, veg, ceu, vila, efeitos, ctl, entrada, sim, eu, menu = false, ui, magia, combate, historia, palco, online, portao, placas, lados;
// ---------- gráfico do celular ----------
// pontos: quantos pontos a imagem tem por dentro; mato e mag: quanto da vegetação e das partículas; som: tamanho da sombra; cada: de quantos em quantos quadros ela é refeita. Os dois primeiros (uns 1080p e 850p) são só para celular forte: a Automática sobe até eles se tudo continuar liso.
const DEGRAUS = [{ pontos: 2600e3, mato: .32, mag: .85, som: 1024, cada: 1 }, { pontos: 1600e3, mato: .32, mag: .85, som: 1024, cada: 1 }, { pontos: 900e3, mato: .32, mag: .85, som: 1024, cada: 1 }, { pontos: 640e3, mato: .21, mag: .7, som: 1024, cada: 2 }, { pontos: 440e3, mato: .14, mag: .55, som: 1024, cada: 2 }, { pontos: 300e3, mato: .08, mag: .45, som: 512, cada: 3 }, { pontos: 200e3, mato: .04, mag: .35, som: 512, cada: 4 }];
const OPCOES = DE_TOQUE ? ['Automática', 'Alta', 'Média', 'Leve'] : ['Alta', 'Leve']; let cel = null; const auto = { n: 3, t: 0, q: 0, ruim: 0, bom: 0, teto: 0, caiu: 0 };
function degrau(n) { auto.n = n; cel = DEGRAUS[n]; sombra(cel.som, 1.2); veg?.userData.qualidade(cel.mato); if (magia) magia.p.quanto = cel.mag; medir(); }
const lembrar = () => { guardar.degrau = auto.n; salvar(); };
function sombra(t, r) { if (sol.shadow.mapSize.x !== t) { sol.shadow.mapSize.set(t, t); sol.shadow.map?.dispose(); sol.shadow.map = null; } sol.shadow.radius = r; }
/** Celular em Automática: a cada 2 segundos olha quantos quadros saíram e desce ou sobe um degrau. Degrau que já travou só volta depois de um minuto e meio liso, e a espera dobra a cada queda. O degrau achado fica guardado para a próxima vez. */
function ajustar(ms, valendo) {
  if (!cel || guardar.qualidade !== 'Automática') return; if (!valendo || ms > 1500) { auto.t = auto.q = 0; return; } auto.t += ms; auto.q++; if (auto.t < 2000) return; const fps = auto.q * 1000 / auto.t; auto.t = auto.q = 0;
  auto.ruim = fps < (auto.n < 2 ? 48 : 29) ? auto.ruim + 1 : 0; auto.bom = fps > 52 ? auto.bom + 1 : 0; if (auto.ruim && (auto.ruim > 1 || fps < 18) && auto.n < DEGRAUS.length - 1) { auto.ruim = 0; auto.teto = auto.n + 1; auto.caiu = Math.min(auto.caiu + 1, 5); degrau(auto.n + 1); lembrar(); } else if (auto.bom > (auto.n > auto.teto ? 5 : 45 * 2 ** Math.max(0, auto.caiu - 1)) && auto.n > 0) { auto.bom = 0; degrau(auto.n - 1); auto.teto = Math.min(auto.teto, auto.n); lembrar(); }
}
function qualidade(q) {
  if (!OPCOES.includes(q)) q = OPCOES[0]; cel = null; R.shadowMap.autoUpdate = true; if (magia) magia.p.quanto = 1; if (DE_TOQUE && q !== 'Alta') { guardar.qualidade = q; salvar(); $('#qual').textContent = 'Qualidade: ' + q; Object.assign(auto, { t: 0, q: 0, ruim: 0, bom: 0, teto: 0, caiu: 0 }); degrau(q === 'Média' ? 2 : q === 'Leve' ? 5 : DEGRAUS[guardar.degrau] ? guardar.degrau : 3); return; }
  guardar.qualidade = q; salvar(); const alta = q === 'Alta'; R.setPixelRatio(Math.min(devicePixelRatio, alta ? 1.25 : 1) * (alta ? 1 : .8)); sombra(alta ? 2048 : 1024, alta ? 2.2 : 1.2); veg?.userData.qualidade(alta); $('#qual').textContent = 'Qualidade: ' + q; medir();
}
function medir() { const w = innerWidth, h = innerHeight; if (cel) R.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(cel.pontos / (w * h)))); R.setSize(w, h, false); if (guardar.qualidade === 'Alta') { final ??= new Final(R); const p = R.getPixelRatio(); final.medir(w * p, h * p); } cam.aspect = w / h; cam.updateProjectionMatrix(); palco?.medir(w / h); } addEventListener('resize', medir);

async function carregar() {
  if (INTERNET) await baixarTudo();
  await passo('Esculpindo o mundo...', INTERNET ? 62 : 15); S = await carregarEsculturas(); await passo('Pintando o chão...', 30); const terreno = criarTerreno(); campo.add(terreno); cena.add(campo); await passo('Plantando as árvores...', 48); veg = criarVegetacao(S); campo.add(veg); await passo('Construindo a vila...', 64); vila = criarVila(S); campo.add(vila, criarCais(terraDe('campo'))); ceu = criarCeu(); agua = criarAgua(); campo.add(agua.userData.lago); cena.add(ceu, agua); if (DE_TOQUE) podar = aliviar(terreno, veg, vila);
  { // luz do céu para os materiais lisos (ovos e monstrinhos)
    const pm = new THREE.PMREMGenerator(R), c = new THREE.Scene(); c.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float h=normalize(d).y; vec3 c=mix(vec3(.95,.98,1.),vec3(.45,.68,1.),smoothstep(0.,.8,h)); c=mix(c,vec3(.55,.62,.4),smoothstep(.05,-.2,h)); gl_FragColor=vec4(c,1.); }' }))); cena.environment = pm.fromScene(c).texture; cena.environmentIntensity = .8; }
  await passo('Chamando os Vinkous...', 76); const arquivos = await listarModelos(); await Promise.all([prepararPessoas(S, arquivos), carregarGuardiao(), ...JA.map(k => buscarModelo(...k))]); efeitos = new Efeitos(cena); magia = new Magia(cena, S); ilha = criarIlha(magia, arquivos); cena.add(ilha); if (DE_TOQUE) podarIlha = aliviar(ilha); portao = new Portao(magia); cantos = criarCantos(FASES[0].areas.map(a => ({ ...a.pessoa, alto: a.pessoa.modelo === 'duelista_1' ? 1.6 : 1.88 }))); campo.add(portao.obj, cantos); frota = new Frota(cena, magia); await simbolosProntos; ui = new Interface(); palco = new Evolucao(S, ui); palco.tem = new Set([...arquivos].filter(f => DEMO !== null || JA.some(([e, k]) => f === `${e}_${k}.glb`)));
  sim = new Simulacao({ colorido: guardar.colorido || busca.has('cor') }); U.uOnda.value = sim.mundo.colorido ? 9000 : 0; eu = sim.entrar({ x: 0, z: 30, rumo: Math.PI, visual: guardar.crianca || 'menino', especie: null }); ctl = new Camera(cam); entrada = new Entrada(tela);
  const ctx = { R, noite: v => { historia.noite = v; }, sim: () => sim, eu: () => eu, cena, cam, ui, magia, palco, portao, tem: arquivos, desenhos, guardar, salvar, ctl: () => ctl, ovos: () => vila.userData.ovos, menu: () => menu, controle: () => entrada.controle, modo: () => entrada.modo, prender: () => { if (!menu && !entrada.controle) entrada.prender(); }, soltarMouse: () => document.exitPointerLock?.(), dicaUma: k => historia.dicaUma(k) };
  toque = new Toque(entrada, tela, { aoDeitar: emPe => { if (emPe && historia?.fase === 'mundo' && !menu) abrirMenu(true); } }); ui.modo = entrada.modo;
  combate = new Combate(ctx); historia = new Historia(ctx, combate); online = historia.online = new Online(ctx, historia); placas = new Placas(historia); lados = new Lados(cena, combate); palco.cena.environment = cena.environment; palco.cena.environmentIntensity = .6; await historia.preparar(); qualidade(guardar.qualidade);
  await passo('Quase lá...', 90); await aquecer(); await palco.aquecer(L.ESPECIES, DEMO === null ? ['bolinha', 'filhote'] : L.FORMAS, pintar); await ui.aquecer(L.painel(L.criarLuta({ a: { especie: 'coragem', nivel: 17 }, b: { especie: 'paz', nivel: 3 } }).lutadores[0]), cam); palco.tem = arquivos; if (DEMO === null) { historia.titulo(); adiantarFormas(); } quadro(performance.now()); quadro(performance.now()); await passo('Pronto!', 100);
  document.body.classList.add('pronto'); R.setAnimationLoop(quadro); if (TESTE) window.historia = historia; if (DEMO !== null) demonstrar(DEMO, busca, { palco, ui, L, ligarSom }); if (INTERNET) buscarResto();
}
/** Vinkous que precisam estar prontos para abrir. No PC, todos. Na internet, as bolinhas, o filhote de quem já evoluiu e um filhote para a placa de vídeo conhecer. */
const JA = L.ESPECIES.flatMap(e => ['bolinha', 'filhote'].map(f => [e, f])).filter(([e, f]) => !INTERNET || f === 'bolinha' || e === 'coragem' || e === 'verdade' || e === guardar.progresso?.especie && guardar.progresso.nivel >= 13);
async function baixarTudo() {
  const mb = b => (b / 1048576).toFixed(1).replace('.', ','), anda = (l, t) => { $('#carga i').style.width = 4 + 54 * l / t + '%'; $('#carga span').textContent = `Baixando o jogo... ${mb(l)} de ${mb(t)} MB`; };
  await adiantar([arte('esculturas.bin'), arte('guardiao.bin'), ...['menino', 'menina', 'duelista_1', 'duelista_2', 'duelista_3', 'duelista_4', ...JA.map(k => k.join('_'))].map(modelo)], anda);
}
/** Os outros filhotes chegam aos poucos, com o jogo já aberto: só aparecem a partir do nível 15. */
async function buscarResto() { for (const e of L.ESPECIES) { await new Promise(r => setTimeout(r, 1200)); await buscarModelo(e, 'filhote'); } }
/** Desenha uma cena com o acabamento da qualidade escolhida. */
function pintar(c, k) { if (guardar.qualidade === 'Alta' && final) { final.desenhar(c, k); mundoT.pinta = final.conta; } else { R.setRenderTarget(null); R.render(c, k); mundoT.pinta = null; } }
/** Prepara na placa de vídeo tudo o que só aparece depois, para não engasgar na primeira luta. Tem de passar pelo mesmo
 *  caminho do jogo (acabamento da qualidade Alta): desenhando direto na tela, os programas compilados são outros. */
async function aquecer() { const vk = JA.map(([e, f]) => [e, f, new Vinkou()]); await Promise.all(vk.map(([e, f, v]) => v.trocar(e, f, false))); vk.forEach(([,, v], i) => { v.obj.position.set((i % 10 - 4.5) * .6, 4 + (i / 10 | 0), 0); cena.add(v.obj); });
  const g = new Guardiao({}); g.obj.position.set(0, 4, 0); cena.add(g.obj); for (const id of [...L.ESPECIES, 'vazio']) magia.poder(id, null, 0, 0); magia.impacto(0, 4, 0, 'coragem', 1.7); magia.peca(new BolaDeAr(magia, 'sonho', .2).obj, .1, () => {}); for (const q of magia.pecas) q.proprio = false; magia.atualizar(.05); combate.roda.por(0, 0, 3, 0xffffff); combate.marcas[0].por(0, 0, 1, 0xffffff, .5); historia.marca.por(0, 0, 2, 0xffffff); for (const m of combate.escudos) m.visible = true; combate.evo.aquecer(); combate.gv.aquecer(); cam.position.set(0, 5, 9); cam.lookAt(0, 4, 0); cam.updateMatrixWorld(); U.uArena.value.set(0, 0, 5, 1); noite.m.visible = true; const fora = []; cena.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; fora.push(o); } }); for (let i = 0; i < 2; i++) { if (guardar.qualidade === 'Alta' && final) final.desenhar(cena, cam); else { R.setRenderTarget(null); R.render(cena, cam); } R.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); magia.atualizar(.25); } U.uArena.value.w = 0; noite.m.visible = false; for (const o of fora) o.frustumCulled = true; for (const [,, v] of vk) cena.remove(v.obj); magia.atualizar(9); magia.atualizar(9); combate.roda.some(); combate.marcas[0].some(); historia.marca.some(); for (const m of combate.escudos) m.visible = false; combate.evo.esconder(); combate.gv.fim(); cena.remove(g.obj); }

// ---------- menu ----------
$('#ctrl').insertAdjacentHTML('beforebegin', '<button id="verselos" class="leve">Missões e selo</button>'); $('#verselos').onclick = () => { const i = ui.focos?.i || 0; ui.painelSelos(historia.painel(), () => { ui.focar(botoes.filter(b => !b.hidden), i, 0); }); };
if (PODE) { $('#ctrl').insertAdjacentHTML('beforebegin', '<button id="rede" class="leve"></button>'); $('#rede').onclick = () => { guardar.online = guardar.online === false; salvar(); online.conferir(); rotulos(); som('clique'); }; }
if (INTERNET) $('#sair').hidden = true; // na internet basta fechar a aba
if ((INTERNET || DE_TOQUE) && podeTelaCheia()) { $('#sair').insertAdjacentHTML('beforebegin', '<button id="cheia" class="leve">Tela cheia</button>'); $('#cheia').onclick = () => { telaCheia(); som('clique'); }; document.addEventListener('fullscreenchange', () => { $('#cheia').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; }); }
const botoes = [...document.querySelectorAll('#menu button')].filter(b => !b.hidden); let focoAntes = null; const pct = v => v <= .01 ? 'desligado' : Math.round(v * 100) + '%', gira = v => v > .99 ? 0 : Math.min(1, Math.round(v * 5 + 1) / 5);
function rotulos() { $('#vol').textContent = 'Volume: ' + pct(guardar.volume.geral); $('#mus').textContent = 'Música: ' + pct(guardar.volume.musica); $('#qual').textContent = 'Qualidade: ' + guardar.qualidade; if (PODE) $('#rede').textContent = guardar.online === false ? 'Online: desligado' : 'Online: ligado'; }
function abrirMenu(v, titulo = 'Pausa') { if (v === menu) return; menu = v; $('#menu h2').textContent = titulo; $('#menu').classList.toggle('on', v); if (v) { rotulos(); $('#verselos').hidden = historia.fase !== 'mundo' || !historia.p; focoAntes = ui.focos; ui.focos = null; document.exitPointerLock?.(); ui.focar(botoes.filter(b => !b.hidden), 0, 0); som('abre'); } else { $('#menu table').hidden = true; ui.camada('#selos', false); ui.soltar(); ui.focos = focoAntes; focoAntes?.l[focoAntes.i]?.classList.add('foco'); som('volta'); if (historia.fase === 'mundo') historia.salvar(); if (historia.fase === 'mundo' && !historia.ocupado) entrada.prender(); } }
$('#abre .bts button:last-child').onclick = () => abrirMenu(true, 'Opções');
tela.addEventListener('click', () => { if (historia?.fase === 'mundo' && !menu && !historia.ocupado && document.pointerLockElement !== tela) entrada.prender(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && historia.fase === 'mundo' && !historia.ocupado && !menu && document.hasFocus()) abrirMenu(true); });
addEventListener('blur', () => { if (historia?.fase === 'mundo' && !menu && !TESTE && document.hidden) abrirMenu(true); }); addEventListener('visibilitychange', () => { if (document.hidden && historia?.fase === 'mundo') { historia.salvar(); if (!TESTE) abrirMenu(true); } }); addEventListener('pagehide', () => { if (historia?.fase === 'mundo') historia.salvar(); });
$('#cont').onclick = () => abrirMenu(false); $('#qual').onclick = () => { qualidade(OPCOES[(OPCOES.indexOf(guardar.qualidade) + 1) % OPCOES.length]); som('clique'); }; $('#vol').onclick = () => { guardar.volume.geral = gira(guardar.volume.geral); mudarVolume(guardar.volume); salvar(); rotulos(); som('clique'); }; $('#mus').onclick = () => { guardar.volume.musica = gira(guardar.volume.musica); mudarVolume(guardar.volume); salvar(); rotulos(); som('clique'); };
$('#ctrl').onclick = () => { const t = $('#menu table'); t.hidden = !t.hidden; t.innerHTML = (entrada.modo === 'toque' ? [['Andar', 'círculo da esquerda (até a beira: corre)'], ['Olhar', 'arraste o dedo à direita'], ['Aproximar', 'dois dedos à direita'], ['Pular, falar e lutar', 'botões da direita'], ['Defender', 'segure Rebater'], ['Evoluir na luta', 'botão Evoluir, quando a barra enche']] : [['', 'Teclado e mouse', 'Controle de PS5'], ['Andar (e mover na luta)', 'W A S D ou setas', 'analógico esquerdo'], ['Correr', 'Shift', 'até o fim ou R2'], ['Olhar', 'mouse', 'analógico direito'], ['Pular', 'Espaço', '✕'], ['Falar e escolher', 'F', '○'], ['Ataques na luta', '1, 2, 3 e 4', '□ △ R1 L1'], ['Rolar na luta', 'Espaço + direção', '✕ + direção'], ['Rebater e defender', 'Q ou botão direito', '○'], ['Golpe do Vínculo', 'E', 'R2'], ['Evoluir na luta', 'R', 'L2'], ['Fugir', 'X', 'Create'], ['Pausa', 'Esc', 'Options']]).map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join(''); som('clique'); };
$('#sair').onclick = async () => { if (historia.fase === 'mundo') historia.salvar(); try { await fetch('/sair', { method: 'POST' }); } catch { /* servidor já fechou */ } window.close(); setTimeout(() => $('#fim').classList.add('on'), 400); };

// ---------- desenho das entidades ----------
// Cada tipo de entidade tem uma fábrica que devolve { obj, atualizar(e, dt) }. Quem entra ou sai das regras aparece ou some da tela sozinho.
const novoVinkou = () => new Vinkou(), fabricas = { jogador: e => new Pessoa(e), remoto: e => new Pessoa(e), duelista: e => new Pessoa(e), pedinte: e => { const p = new Pessoa(e); if (e.roupa) repintar(p.obj, e.roupa); return p; }, senhor: e => { const p = new Pessoa(e); repintar(p.obj, [[65, 175, 272, 1.15], [190, 262, 42, 1.2]]); return p; }, bolinha: novoVinkou, selvagem: novoVinkou, parceiro: novoVinkou, chefe: novoVinkou, guardiao: e => new Guardiao(e) };
export const registrar = (tipo, fabrica) => { fabricas[tipo] = fabrica; };
function desenhar(e) { let d = desenhos.get(e.id); if (!d && fabricas[e.tipo]) { d = fabricas[e.tipo](e); desenhos.set(e.id, d); cena.add(d.obj); } return d; }

// ---------- jogo ----------
let antes = 0, sobra = 0, seq = 0, onde = ''; const ant = new Map(), mundoT = { quadros: 0 };
const foto = () => { for (const e of sim.entidades.values()) ant.set(e.id, { x: e.x, y: e.y, z: e.z, rumo: e.rumo }); };
/** Posição entre dois passos das regras: liso em qualquer monitor. */
function entre(e, t) { if (e.naHora) return e; const a = ant.get(e.id) || e; if (Math.hypot(e.x - a.x, e.z - a.z) > 2) return e; let d = e.rumo - a.rumo; d = Math.atan2(Math.sin(d), Math.cos(d)); return { ...e, x: a.x + (e.x - a.x) * t, y: a.y + (e.y - a.y) * t, z: a.z + (e.z - a.z) * t, rumo: a.rumo + d * t }; }
const noite = { v: 0, m: new THREE.Mesh(new THREE.SphereGeometry(16, 32, 20), new THREE.MeshBasicMaterial({ color: 0x0c1038, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })) }; noite.m.renderOrder = 3; noite.m.visible = false; cena.add(noite.m); // escurece o mundo na evolução
const vista = { x: 0, y: 0 }; let camAnt = null, mistura = 0; const pv = new THREE.Vector3(), qv = new THREE.Quaternion(), NADA = { x: 0, y: -50, z: 0 };
/** Troca de câmera sem corte: a antiga desliza até a nova. corta = true muda na hora. */
function dirigir(j, dt) {
  const f = mundoT.camera || historia.camera; if (f !== camAnt) { const longe = !camAnt && !f; camAnt = f; mistura = longe ? 0 : 1; pv.copy(cam.position); qv.copy(cam.quaternion); mundoT.fov0 = cam.fov; }
  let fov = 58; if (f) fov = f(cam, dt) || 50; else ctl.atualizar(j, dt);
  if (mistura > 0) { mistura = Math.max(0, mistura - dt / .85); const k = THREE.MathUtils.smootherstep(1 - mistura, 0, 1); if (cam.position.distanceTo(pv) > 26) mistura = 0; else { cam.position.lerpVectors(pv, cam.position, k); cam.quaternion.slerpQuaternions(qv, cam.quaternion.clone(), k); fov = mundoT.fov0 + (fov - mundoT.fov0) * k; } }
  { // no toque a cena vai um pouco para o lado livre: na luta, longe dos botões; na conversa, acima do cartão
    const t = entrada.modo === 'toque', l = t && combate.ativo && combate.fase === 'luta', k = 1 - Math.exp(-4 * dt), fala = t && !l && !document.body.classList.contains('digita') && $('#fala').classList.contains('on'); vista.x += ((l ? .1 : 0) - vista.x) * k; vista.y += ((l ? -.07 : fala ? ($('#faixas').classList.contains('on') ? .05 : .17) : 0) - vista.y) * k; const usa = Math.abs(vista.x) + Math.abs(vista.y) > .002;
    if (usa || cam.view?.enabled) { if (usa) cam.setViewOffset(innerWidth, innerHeight, vista.x * innerWidth, vista.y * innerHeight, innerWidth, innerHeight); else cam.clearViewOffset(); } }
  if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); return !f && mistura <= 0;
}
/** Só a terra perto da câmera é desenhada. Ao longe ela desce atrás do horizonte, como um navio que se afasta; no meio do mar não há nenhuma. */
function mostrarTerras() { const G = { campo, sombria: ilha }; U.uFundo.value = 60; for (const t of TERRAS) { const d = Math.hypot(cam.position.x - t.x, cam.position.z - t.z), g = G[t.id]; if (!g) continue; g.visible = d < t.some[1]; if (!g.visible) continue; const f = THREE.MathUtils.smoothstep(d, ...t.some) * t.alto; g.position.y = -f; U.uFundo.value = f; } }
const NADA_APERTADO = { luta: {}, ui: {}, acao: {} };
function quadro(agora) {
  ajustar(agora - antes, !menu && historia.fase === 'mundo'); if (cel) { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = mundoT.quadros % cel.cada === 0; }
  const real = Math.min(.1, Math.max(0, (agora - antes) / 1000)) * (mundoT.rapido || 1); antes = agora; mundoT.quadros++; const vivo = !!combate?.rede, dt = menu && !vivo ? 0 : Math.min(real, .1 * (mundoT.rapido || 1)); U.uTempo.value += dt; relogio(dt);
  { const m = historia.fase === 'mundo', p = m && !menu && !palco.ativo; toque.quadro({ anda: p && !historia.ocupado && !combate.ativo, luta: p && combate.ativo && combate.fase === 'luta', pausa: p && (!combate.ativo || combate.fase === 'luta') }); }
  const i = entrada.ler(real, combate.ativo ? combate.giroCam : ctl.giro); ui.modo = entrada.modo; if (entrada.controle && !somDoControle) { somDoControle = true; ligarSom(); } let acao = acaoVazia(); const mundo = historia.fase === 'mundo';
  if (historia.vinkar && (i.agir || i.ui.ok) && !menu) historia.vinkar();
  if (palco.ativo && !menu && i.ui.ok) palco.pular();
  if (menu && i.menu) abrirMenu(false); else if (!menu && i.menu && mundo) abrirMenu(true); else if (!ui.entrada(i.ui) && mundo && !menu) { if (combate.ativo) combate.ordenar(i.luta); else if (!historia.ocupado) { ctl.girar(i.camX, i.camY); ctl.zoom(i.zoom); acao = { ...i.acao, seq: ++seq }; } }
  if (menu && vivo) combate.ordenar({}); // duelo com outra pessoa: o menu não para a luta
  if (mundoT.robo && !menu) acao = mundoT.robo(sim.entidades.get(eu), i) || acao; // só para os testes automáticos
  if (mundo && !menu) guardar.tempo = (guardar.tempo || 0) + dt;
  sim.aplicar(eu, historia.ocupado || combate.ativo ? acaoVazia() : acao); sobra += dt; let n = 0;
  while (sobra >= DT && n++ < 7 * (mundoT.rapido || 1)) { foto(); sim.avancar(); sobra -= DT; for (const ev of sim.eventos) { const e = sim.entidades.get(ev.id); if (mundo) { efeitos.evento(ev, e); if (ev.tipo === 'toque' && e?.dono === eu) som('quique'); if (ev.tipo === 'pouso') som('pouso'); if (ev.tipo === 'pulo') som('pulo'); } if (ev.tipo === 'toque') desenhos.get(ev.id)?.tocar?.(); if (ev.tipo === 'pouso') desenhos.get(ev.id)?.pousar?.(ev.forca); if (ev.tipo === 'cor') { guardar.colorido = ev.colorido; salvar(); } if (ev.tipo === 'surgir') ant.delete(ev.id); } } if (n >= 7 * (mundoT.rapido || 1)) sobra = 0;
  if (!menu || vivo) { historia.quadro(dt, menu ? NADA_APERTADO : i); palco.quadro(dt); } combate.quadro(dt); ui.eu(historia.fichaTela());
  const t = sobra / DT, corpos = [...sim.entidades.values()].map(e => entre(e, t)); frota.quadro(dt, corpos, cam, mundo && !sim.entidades.get(eu)?.barco ? terraDe(historia.terra)?.cais : null); const j = corpos.find(e => e.id === eu), b = corpos.find(e => e.dono === eu && e.tipo === 'bolinha') || NADA;
  for (const e of corpos) { const longe = e.id !== eu && Math.hypot(e.x - cam.position.x, e.z - cam.position.z) > (e.meioX !== undefined ? 200 : DE_TOQUE && e.tipo !== 'remoto' ? 48 : 75), d = desenhar(e); if (d) { d.obj.visible = !longe && e.oculto !== true; if (!longe) d.atualizar(e, dt); } } for (const [id, d] of desenhos) if (!sim.entidades.has(id)) { cena.remove(d.obj); d.sumir?.(); desenhos.delete(id); ant.delete(id); }
  { const n = noite.v += (historia.noite - noite.v) * (1 - Math.exp(-2.2 * dt)); noite.m.visible = n > .01; noite.m.material.opacity = n * .9; noite.m.position.set(j.x, j.y, j.z); const i = U.uIlha.value = mundo || historia.camera ? THREE.MathUtils.smoothstep(Math.hypot(cam.position.x - ILHA.x, cam.position.z - ILHA.z), 54, 135) * -1 + 1 : 0; sol.intensity = 2.75 * (1 - n * .86) * (1 - i * .42); ceuLuz.intensity = 1.95 * (1 - n * .62) * (1 - i * .18); sol.color.copy(LUZ[0]).lerp(LUZ[1], i); ceuLuz.color.copy(LUZ[2]).lerp(LUZ[3], i); ceuLuz.groundColor.copy(LUZ[4]).lerp(LUZ[5], i); cena.fog.near = 90 - i * 76; cena.fog.far = 760 - i * 650; }
  magia.atualizar(dt); const livre = dirigir(j, dt); { const d = desenhos.get(eu); if (d) d.obj.visible = mundo && (!livre || ctl.atual > .75); } ui.quadro(dt, cam); online.quadro(real, cam); placas.quadro(cam); lados.quadro(cam);
  if (mundo && !historia.ocupado && !combate.ativo) { const l = LUGARES.find(l => Math.hypot(j.x - l.x, j.z - l.z) < l.r); if (l && l.nome !== onde) ui.lugar(onde = l.nome, l.nome === 'Ilha Sombria' ? '#d9c2ff' : null); }
  U.uJog.value.set(j.x, j.y, j.z); U.uBola.value.set(b.x, b.y, b.z); if (!mundo) U.uAlvo.value.set(0, 4, 0); else if (!historia.camera && !mundoT.camera) U.uAlvo.value.set(j.x, j.y + .9, j.z); if (!combate.ativo && !historia.ocupado && U.uArena.value.w > 0) U.uArena.value.w = Math.max(0, U.uArena.value.w - dt);
  const f = cam.getWorldDirection(new THREE.Vector3()).setY(0).normalize(); U.uCentro.value.set(cam.position.x + f.x * 33, cam.position.z + f.z * 33);
  { // Vazio: a cor volta como uma onda que sai da caverna; o céu escurece só para quem está fora da vila
    const o = U.uOnda, cor = sim.mundo.colorido; o.value = cor ? Math.min(9000, o.value + dt * (o.value < 330 ? 38 : 3000)) : 0; const s = THREE.MathUtils, fora = s.smoothstep(Math.hypot(cam.position.x, cam.position.z), 26, 52) * (mundo ? 1 : 0) * (1 - s.smoothstep(o.value, 10, 170)); U.uCeuCinza.value += (fora - U.uCeuCinza.value) * (1 - Math.exp(-2.2 * dt)); U.uCeuCinza.value *= 1 - U.uIlha.value; cena.fog.color.set(NEVOA).lerp(NEVOA_CINZA, U.uCeuCinza.value).lerp(NEVOA_ILHA, U.uIlha.value); }
  { // sombra acompanha a câmera em passos inteiros, para não tremer
    const q = 72 / sol.shadow.mapSize.x * 8, x = Math.round((cam.position.x + f.x * 24) / q) * q, z = Math.round((cam.position.z + f.z * 24) / q) * q, y = 4; sol.target.position.set(x, y, z); sol.position.copy(U.uSol.value).multiplyScalar(90).add(sol.target.position); sol.target.updateMatrixWorld(); }
  if (palco.ativo) { pintar(palco.cena, palco.cam); return; } // na evolução só existe o palco
  mostrarTerras(); agua.userData.tick(cam); { if (ilha.visible && podarIlha) podarIlha(cam); ilha.userData.tick(dt, cam, U.uIlha.value, historia.fase === 'mundo' ? id => historia.estadoDoChefe(id) : null, combate.ativo && combate.mal ? combate.especies?.[1] : null); } ceu.userData.tick(dt, cam); if (campo.visible) { if (podar) podar(cam); vila.userData.tick(U.uTempo.value, cam); cantos.userData.tick(cam, id => historia.sinal(id), dt, corpos.filter(e => !e.oculto && (e.id === eu || e.tipo === 'selvagem' || e.tipo === 'remoto')).map(e => ({ x: e.x, z: e.z, bicho: e.tipo === 'selvagem', corre: Math.hypot(e.vx || 0, e.vz || 0) > 3 })), combate.ativo ? combate.centro : null, null); } efeitos.atualizar(dt, cam, mundo ? corpos.filter(e => !e.oculto) : []); pintar(cena, cam);
}
window.vinkou = Object.assign(mundoT, { sim: () => sim, eu: () => eu, onda: () => U.uOnda.value, ilha: () => U.uIlha.value, terras: () => ({ campo: campo.visible, ilha: ilha.visible }), bola: () => sim.bolinhaDe(eu), ctl: () => ctl, info: () => R.info, cam, R, cena, qualidade, desenhos, guardar, L, som: () => musicaAtual(), combate: () => combate, historia: () => historia, cantos: () => cantos, online: () => online, menu: () => menu, entrada: () => entrada, auto, degrau: () => cel && auto.n, palco: () => palco, quadro });
carregar().catch(e => { console.error(e); $('#carga span').textContent = INTERNET ? 'Não deu para baixar o jogo. Confira a internet e toque aqui para tentar de novo.' : 'O jogo não conseguiu abrir. Feche e tente de novo.'; if (INTERNET) $('#carga').onclick = () => location.reload(); });
// O celular pode tirar a placa de vídeo do jogo quando fica muito tempo em outra tela: guarda tudo e abre de novo.
if (INTERNET || DE_TOQUE) tela.addEventListener('webglcontextlost', () => { if (historia?.fase === 'mundo') historia.salvar(); R.setAnimationLoop(null); const volta = () => { if (!document.hidden && performance.now() > 20e3) location.reload(); }; volta(); addEventListener('visibilitychange', volta); });
/** Na internet: baixa em silêncio, uma por vez, as formas que o jogador já liberou e as do chefe mais perto, para a evolução na luta não esperar pelo desenho. */
async function adiantarFormas() {
  if (!INTERNET) return; const { ARENAS } = await import('./regras/terreno.js'), puxa = async (id, ate) => { for (const f of L.FORMAS.slice(0, L.FORMAS.indexOf(ate) + 1)) await buscarModelo(id, f).catch(() => {}); };
  for (;;) {
    const p = guardar.progresso; if (p?.especie) await puxa(p.especie, p.forma || 'bolinha');
    const e = historia.fase === 'mundo' && historia.eu, a = e && ARENAS.map(a => [Math.hypot(a.x - e.x, a.z - e.z), a.id]).sort((a, b) => a[0] - b[0])[0]; if (a && a[0] < 95 && L.CHEFES[a[1]]) await puxa(a[1], L.ATE_CHEFE[a[1]]);
    await new Promise(r => setTimeout(r, 1500));
  }
}
