// Os Vinkous na tela. Os modelos não têm esqueleto: o movimento vem de amassar, esticar, dobrar e girar pedaços da malha.
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/loaders/GLTFLoader.js';
import { SENTIMENTOS } from '../regras/mundo.js';
import { CHEFES } from '../luta/chefes.js';
import { baixar, modelo } from '../carga.js';
import { listar } from '../onde.js';
import { emagrecer } from './enxuto.js';

const loader = new GLTFLoader(), guardados = new Map(), M = THREE.MathUtils;
/** Quais arquivos existem hoje na pasta modelos. */
export async function listarModelos() { try { return new Set(await listar()); } catch { return new Set(); } }
export function listarBolinhas(tem) { const r = SENTIMENTOS.filter(s => tem.has(s.id + '_bolinha.glb')).map(s => s.id); return r.length ? r : ['coragem']; }
function substituto(id) { // bolinha simples enquanto o modelo não existe
  const s = corDe(id), g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(.15, 24, 18), new THREE.MeshStandardMaterial({ color: s.cor, roughness: .5 })); m.position.y = .15; g.add(m);
  for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 10), new THREE.MeshStandardMaterial({ color: 0x2a1a24, roughness: .2 })); o.scale.set(.8, 1.2, .5); o.position.set(k * .055, .18, .135); g.add(o); } return g;
}
/** Abre o modelo uma vez só. forma: 'bolinha' ou 'filhote' (final do nome do arquivo). */
export function buscarModelo(id, forma = 'bolinha') {
  const k = id + '_' + forma; if (forma === 'lendaria' && id !== 'mentira' && !guardados.has(k)) guardados.set(k, lendaria(id)); // a Ultra com a armadura feita por código
  if (id === 'mentira' && !guardados.has(k)) guardados.set(k, import('./mentira-corpo.js').then(m => m.corpoDaMentira(forma))); // este chefe é feito por código
  if (!guardados.has(k)) guardados.set(k, baixar(modelo(k)).then(b => loader.parseAsync(b, '')).then(g => emagrecer(g.scene)).catch(() => { guardados.delete(k); return substituto(id); })); // não veio: usa a bolinha simples e tenta de novo na próxima vez
  return guardados.get(k);
}

async function lendaria(id) {
  const { armaduraJunta, TAMANHO } = await import('./armadura.js'), base = await buscarModelo(id, 'ultra'), g = new THREE.Group(), A = await armaduraJunta(id).catch(x => { console.error(x); return null; }); g.add(base.clone()); if (A) { g.add(A); g.scale.setScalar(TAMANHO); } const f = new THREE.Group(); f.add(g); Lend ??= await import('./armadura.js'); return f; // a escala fica por dentro: quem usa o modelo põe a sua por fora
}
let Lend = null;

/** A placa de vídeo do jogo (principal.js liga). compilar: prepara os materiais do jeito que a qualidade de agora desenha. */
export const placa = { R: null, compilar: null };
const PINTURAS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'], respiro = () => new Promise(r => { let foi = false; const vai = () => { if (!foi) { foi = true; r(); } }; requestAnimationFrame(vai); setTimeout(vai, 80); });
let fila = Promise.resolve();
/** Leva um modelo para a placa de vídeo aos poucos: uma pintura por quadro e os programas por fora. Um modelo de cada vez: tudo junto parava o jogo por um quarto de segundo. */
export function levar(obj) {
  return fila = fila.then(async () => { if (!placa.R) return; const t = new Set(); obj.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) for (const n of PINTURAS) if (m[n]?.image) t.add(m[n]); }); for (const x of t) { await respiro(); placa.R.initTexture(x); } await respiro(); await placa.compilar(obj); await respiro(); }).catch(e => console.error(e));
}

/** Tira da memória um modelo que ninguém mais usa. Se alguém ainda usar, a placa de vídeo só recebe tudo de novo. */
export function soltarModelo(id, forma) { const k = id + '_' + forma, p = guardados.get(k); if (!p) return; guardados.delete(k); p.then(g => g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) o.material[n]?.dispose(); o.material.dispose(); })); }
// pele: cor da pálpebra. pes: altura do quadril do filhote (0 = flutua). asa/cauda: quanto essas partes mexem.
// anda: jeito de quicar [altura, rapidez]. jeito: o que faz parado.
const V = (pele, pes, asa, cauda, jeito, tremor = .012) => ({ pele, pes, asa, cauda, jeito, tremor });
export const CORPO = {
  coragem: V(0xd83a2c, .17, .5, 1, 'valente', .02), verdade: V(0x4aa8e8, 0, .5, 0, 'calmo', .02), amizade: V(0xc98d4e, .16, .8, 1.4, 'carinhoso'),
  forca: V(0x5f5567, .17, .15, 0, 'pesado', .003), alegria: V(0xf7ece2, .16, .7, 0, 'bagunceiro', .02), liberdade: V(0xf2efe6, .15, 1.5, 1.2, 'solto'),
  paz: V(0xc9c4e6, .13, .4, .4, 'sereno', .012), sabedoria: V(0xdfe6f2, .09, .5, .4, 'pensativo', .004), esperanca: V(0xf5c7a6, .09, 1.3, 0, 'leve'), sonho: V(0xb79be6, 0, .4, 0, 'sonolento', .022),
};
for (const [id, c] of Object.entries(CHEFES)) CORPO[id] = V(c.cores.palpebra, c.flutua ? 0 : c.pes ?? .17, .4, 0, c.flutua ? 'calmo' : 'valente', c.flutua ? .02 : .008);
const corDe = id => CHEFES[id]?.cores || SENTIMENTOS.find(s => s.id === id) || SENTIMENTOS[0];
const CAB = `uniform float uAlt,uAnda,uPasso,uAsa,uAsaF,uCauda,uPes,uBraco,uTr; uniform vec2 uDobra;\n`;
const DEFORMA = `
{ float h=clamp(transformed.y/uAlt,0.,1.2), filhote=step(.45,uAlt), lx=abs(transformed.x)/uAlt, s=transformed.x<0.?-1.:1.;
  // asas, orelhas e braços abertos: giram em volta do ombro
  float wa=smoothstep(mix(.40,.20,filhote),mix(.66,.42,filhote),lx)*smoothstep(.15,.4,h); float an=uAsa+uAsaF*sin(uT*mix(7.,9.,filhote)); { float px=abs(transformed.x)-uAlt*.22, py=transformed.y-uAlt*.5, a=an*wa, c=cos(a), n=sin(a); transformed.x=s*(uAlt*.22+px*c-py*n*step(0.,px)); transformed.y+=(px*n)*wa; }
  // cauda
  float wc=smoothstep(.26,.7,-transformed.z/uAlt); transformed.x+=sin(uT*6.+transformed.z*14.)*wc*uCauda*uAlt*.16; transformed.y+=cos(uT*4.3)*wc*uCauda*uAlt*.05;
  // passos do filhote: cada lado vai e volta, com o pé subindo
  if(uPes>0.){ float w=smoothstep(uPes,uPes*.25,transformed.y)*filhote, f=uPasso+(s<0.?3.14159:0.), lado=smoothstep(.0,.03,abs(transformed.x)); transformed.z+=sin(f)*w*lado*uAnda*uAlt*.17; transformed.y+=max(0.,cos(f))*w*lado*uAnda*uAlt*.11; }
  else { float w=smoothstep(.45,0.,h); transformed.xz*=1.+w*.08*sin(uT*3.+transformed.x*20.+transformed.z*13.); transformed.z-=w*w*uAnda*uAlt*.16; }
  // braços do filhote acompanham o passo e avançam no golpe
  float wb=filhote*smoothstep(.10,.2,transformed.z/uAlt+lx*.35)*smoothstep(.26,.36,h)*smoothstep(.56,.48,h); transformed.z+=wb*(uBraco*.16+sin(uPasso)*s*uAnda*.07)*uAlt; transformed.y+=wb*(uBraco*.06+sin(uT*2.2)*.012)*uAlt;
  // tronco torce contra as pernas, topo balança mole
  { float a=-sin(uPasso)*uAnda*.14*filhote*smoothstep(.25,.6,h), c=cos(a), n=sin(a); transformed.xz=mat2(c,-n,n,c)*transformed.xz; }
  transformed.xz+=uDobra*h*h*uAlt; transformed.x+=sin(uT*5.+h*7.)*uTr*h*h*h*uAlt; }`;
const OLHO = `
float tampa=0.; { vec2 e=vec2(fract(vMapUv.x*2.),vMapUv.y*2.); if(vMapUv.y<.5 && uTemOlho>.5 && (vMapUv.x<.5 || uTemOlho>.9)){ float dentro=vMapUv.x<.5?e.x:1.-e.x;
  float cima=mix(.10,.95,uOlho)+uRaiva*(.42*dentro-.03)+uTriste*(.30*(1.-dentro)); float baixo=1.02-uFeliz*(.52-.9*(e.x-.5)*(e.x-.5)*2.);
  tampa=max(step(e.y,cima),step(baixo,e.y)); float borda=max(smoothstep(.055,.02,abs(e.y-cima))*step(.16,cima),smoothstep(.055,.02,abs(e.y-baixo))*step(.05,uFeliz));
  vec3 lid=mix((vMapUv.x<.5?uPeleB:uPele)*(.86+.14*e.y),vec3(.13,.06,.09),borda);
  if(uTonto>.5){ vec2 q=e-.5; float r=length(q), a=atan(q.y,q.x)*(vMapUv.x<.5?1.:-1.); float sp=smoothstep(.25,.45,abs(fract(r*5.2-a/6.2832-uT*1.3)-.5)); diffuseColor.rgb=mix(vec3(1.),vec3(.16,.1,.22),sp); tampa=0.; }
  else diffuseColor.rgb=mix(diffuseColor.rgb,lid,tampa); } }`;

const tempo = { value: 0 };
export const relogio = dt => { tempo.value += dt; };
// Só na cena de evolução: o corpo vira uma bola de luz e desabrocha na forma nova. No jogo normal nada disto entra no programa.
// uRijo = 1 (super, suprema e ultra): corpo, braços, espada e escudo não se deformam; a troca é uma faixa de luz (uCorte) que apaga uma forma e mostra a outra.
// Tamanho de verdade dos modelos de cada forma, em metros. Nas três grandes o corpo é rígido: arma e escudo não entortam.
const ALTO = { bolinha: .3, filhote: .6, super: 1, suprema: 1.45, ultra: 1.8, lendaria: 1.99 }, RIJO = new Set(['super', 'suprema', 'ultra', 'lendaria']);
const PALCO_V = `uniform float uBolo,uRaioB,uMeio,uRijo; varying vec3 vPL;\n`, PALCO_F = `uniform vec2 uCorte; uniform float uBorda,uRacha; uniform vec3 uCorS; varying vec3 vPL;
vec3 h33(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
float trinca(vec3 p){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z); float d=length(o+h33(i+o)-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return b-a; }\n`;
const BOLO = `{ vPL=transformed/(uMeio*2.); vec3 ce=vec3(0.,uMeio,0.), d=transformed-ce; float ext=smoothstep(.13,.42,length(vec2(d.x,min(d.z,0.)))/(uMeio*2.)), b=clamp(uBolo*1.6-.6*(1.-ext)*smoothstep(0.,.2,uBolo),-.1,1.); vec3 n=normalize(d+vec3(0.,.0001,0.)); transformed=mix(transformed,ce+n*uRaioB*(1.+.035*sin(uT*9.+n.y*7.+n.x*5.)),b);
  #ifndef FLAT_SHADED
  vNormal=normalize(mix(vNormal,normalize(normalMatrix*n),clamp(b,0.,1.)));
  #endif
}`;
const LUZ = rosto => `{ vec3 nn=normalize(normal), vv=normalize(vViewPosition); float f=1.-abs(dot(nn,vv)), faixa=.5+.5*sin(vPL.y*26.-uT*11.+vPL.x*4.); float re=.5+.5*sin(vPL.y*17.+sin(vPL.x*13.+uT*4.)*1.8+sin(vPL.z*15.-uT*5.)*1.5-uT*8.); vec3 cheia=mix(uCorS*.55+uLuz*.5,uLuz*1.2+.12,re*re)+uLuz*1.3*pow(f,2.6); vec3 rel=mix(uCorS,uLuz,.42)*(.46+.34*faixa)+uLuz*2.2*pow(f,1.6)+vec3(1.)*pow(f,4.); ${rosto ? 'float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); rel=mix(uCorS*.12,uLuz*1.9,smoothstep(.12,.8,l));' : ''} vec3 s=mix(cheia,rel,uBorda); if(uRacha>.01){ float k=trinca(vPL*7.5); s+=(uLuz*2.+1.)*smoothstep(.02+uRacha*.17,.0,k)*uRacha; } if(uCorte.y!=0.){ float q=(vPL.y-uCorte.x)*uCorte.y+.012*sin(vPL.x*40.+uT*9.); if(q<0.) discard; s+=(uLuz*1.6+.8)*smoothstep(.09,0.,q); } gl_FragColor.rgb=mix(gl_FragColor.rgb,s,uSil); gl_FragColor.a=mix(gl_FragColor.a,1.,uSil); }\n#include <tonemapping_fragment>`;
function vestir(mat, u, rosto, palco, rijo = false) {
  const m = mat.clone(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.uniforms.uT = tempo;
    s.vertexShader = 'uniform float uT;\n' + CAB + (rijo && !palco ? s.vertexShader : s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + DEFORMA));
    s.fragmentShader = 'uniform float uT,uOlho,uRaiva,uTriste,uFeliz,uTonto,uTemOlho,uSil,uFlash,uBrasa; uniform vec3 uPele,uPeleB,uLuz;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.6),uFlash*.75); gl_FragColor.rgb=mix(gl_FragColor.rgb,uLuz*1.5+.35,uSil);\n#include <tonemapping_fragment>');
    if (rosto) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + OLHO).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-tampa*.9; if(vMapUv.y<.5) totalEmissiveRadiance+=uLuz*uBrasa*(1.-tampa*.6);');
    if (palco) { s.vertexShader = PALCO_V + s.vertexShader.replace(DEFORMA, '\nif(uRijo<.5)' + DEFORMA + BOLO); s.fragmentShader = PALCO_F + s.fragmentShader.replace('gl_FragColor.rgb=mix(gl_FragColor.rgb,uLuz*1.5+.35,uSil);\n#include <tonemapping_fragment>', LUZ(rosto)); }
  };
  m.customProgramCacheKey = () => 'vinkou' + !!rosto + (palco ? 'palco' : rijo ? 'rijo' : ''); return m;
}

const eixoR = new THREE.Vector3(), quatR = new THREE.Quaternion(), suave = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));
/** Um Vinkou vivo. Serve de desenho para a entidade ({obj, atualizar}) e aceita pose de luta em this.pose. */
export class Vinkou {
  /** palco: uniformes extras da cena de evolução (uBolo, uRaioB, uMeio, uBorda, uRacha, uCorS, uRijo, uCorte). */
  constructor(palco = null) {
    this.palco = palco;
    this.obj = new THREE.Group(); this.eixo = new THREE.Group(); this.obj.add(this.eixo); this.guardados = new Map(); this.especie = null; this.forma = null;
    this.am = 0; this.vam = 0; this.cresce = 1; this.fase = Math.random() * 6; this.t = Math.random() * 20; this.v = 0; this.pisca = 1 + Math.random() * 3; this.rumoA = 0; this.dob = new THREE.Vector2(); this.vdob = new THREE.Vector2(); this.ant = null; this.gesto = null;
    this.pose = null; this.humor = null; this.esc = this.maior = this.maiorA = 1; this.olho = 0; this.rai = 0; this.fel = 0; this.tri = 0;
    const f = v => ({ value: v }); this.u = { uAlt: f(.3), uAnda: f(0), uPasso: f(0), uAsa: f(0), uAsaF: f(0), uCauda: f(0), uPes: f(0), uBraco: f(0), uTr: f(0), uDobra: f(new THREE.Vector2()), uOlho: f(0), uRaiva: f(0), uTriste: f(0), uFeliz: f(0), uTonto: f(0), uTemOlho: f(1), uSil: f(0), uFlash: f(0), uBrasa: f(0), uPele: f(new THREE.Color()), uPeleB: f(new THREE.Color()), uLuz: f(new THREE.Color(1, 1, 1)), ...palco };
  }
  async trocar(id, forma = 'bolinha', surge = true) {
    if (this.especie !== id) this.esquecer(); this.especie = id; this.forma = forma; let m = this.guardados.get(forma); // já vestido por guardar(): troca neste mesmo quadro
    if (!m) { const base = await buscarModelo(id, forma); if (this.especie !== id || this.forma !== forma) return; m = this.guardados.get(forma) || this.#montar(base, forma); }
    const c = this.c = CORPO[id] || CORPO.coragem, u = this.u, s = corDe(id);
    u.uAlt.value = /ultra|lendaria/.test(forma) && CHEFES[id] ? 1.95 : ALTO[forma] ?? .6; u.uPes.value = forma === 'bolinha' ? 0.001 : Array.isArray(c.pes) ? c.pes[Object.keys(ALTO).indexOf(forma)] : c.pes; u.uPele.value.set(c.pele); u.uPeleB.value.set(CHEFES[id]?.cores.palpebraB ?? c.pele); u.uLuz.value.set(s.luz); u.uTemOlho.value = forma !== 'bolinha' ? 1 : id === 'paz' ? 0 : id === 'alegria' ? .75 : 1; /* .75: só um olho aberto; a boca fica no lugar do outro */ u.uCauda.value = c.cauda * .5; u.uTr.value = c.tremor;
    this.eixo.clear(); for (const g of this.guardados.values()) if (g !== m) { g.visible = false; this.eixo.add(g); } m.visible = true; m.scale.setScalar(1); m.userData.aquece = 0; if (m.userData.faltam) { for (const o of m.userData.faltam) o.visible = true; m.userData.faltam = null; } this.eixo.add(m); if (surge) this.cresce = .15;
  }
  /** Deixa uma forma pronta para aparecer sem travar: monta o corpo e desenha alguns quadros dele, minúsculo, para a placa de vídeo conhecer. */
  async guardar(forma) {
    const id = this.especie, k = id + forma; if (!id || this.guardados.has(forma) || this.vindo?.has(k)) return; (this.vindo ??= new Set()).add(k); try { await this.#guardar(id, forma); } finally { this.vindo.delete(k); }
  }
  async #guardar(id, forma) {
    const base = await buscarModelo(id, forma); if (this.especie !== id || this.guardados.has(forma)) return;
    if (this.forma === forma) { const atual = this.eixo.children.find(m => m.visible); if (atual) this.guardados.set(forma, atual); return; }
    const m = this.#montar(base, forma); await levar(m); if (this.especie !== id || this.guardados.has(forma) || this.forma === forma) { m.traverse(o => { if (o.isMesh) o.material.dispose(); }); return; }
    m.scale.setScalar(1e-4); m.userData.aquece = 4; const l = m.userData.faltam = []; m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.visible = false; l.push(o); } }); this.guardados.set(forma, m); this.eixo.add(m); // cada quadro mostra mais uma peça
  }
  /** Solta as formas guardadas que não estão na tela. */
  esquecer() { for (const m of this.guardados.values()) if (!m.visible || m.userData.aquece) { m.removeFromParent(); m.traverse(o => { if (o.isMesh) o.material.dispose(); }); } this.guardados.clear(); }
  #montar(base, forma) {
    const m = base.clone(), u = this.u, rijo = RIJO.has(forma); let arm = null; m.userData.asas = [];
    m.traverse(o => { if (o.userData.asa) m.userData.asas.push(o); if (!o.isMesh) return; if (o.userData.arm) { arm ??= Lend.vestirArmadura(o.userData.id, u, tempo); o.material = arm[o.userData.arm]; o.castShadow = o.userData.arm === 'metal'; return; } const rosto = o.name.includes('rosto') || /rosto/.test(o.material.name); o.material = vestir(o.material, u, rosto && !!o.material.map, !!this.palco, rijo); this.acabamento?.(o.material, rosto); o.castShadow = !rosto; o.receiveShadow = true; if (o.material.transparent) { o.material.depthWrite = true; o.material.opacity = Math.max(.8, o.material.opacity); o.renderOrder = 2; } });
    if (!/bolinha|filhote/.test(forma)) { // formas altas de água: primeiro só a profundidade, depois a cor. Assim uma perna não aparece em retalhos por cima da outra; o manto vem por último
      const agua = []; m.traverse(o => { if (o.isMesh && !o.userData.arm && o.material.transparent) agua.push(o); });
      for (const o of agua) { const n = /manto/.test(o.material.name) ? 4 : 2, f = o.clone(); f.material = vestir(o.material, u, false, !!this.palco, rijo); f.material.colorWrite = false; f.castShadow = f.receiveShadow = false; f.renderOrder = n; o.renderOrder = n + 1; o.parent.add(f); }
    }
    return m;
  }
  tocar() { this.vam -= 3.6; }
  pousar(f) { this.vam -= Math.min(7, f); }
  empurrao(v) { this.vam += v; }
  /** Gestos curtos: 'pular', 'girar', 'olhar', 'sacudir', 'festa', 'crescer'. */
  gestar(nome, dura = .8) { this.gesto = { nome, t: 0, dura }; }
  sumir() { this.eixo.traverse(o => { if (o.isMesh) o.material.dispose(); }); }

  atualizar(e, dt) {
    if (e.especie !== this.especie || (e.forma || 'bolinha') !== this.forma) this.trocar(e.especie, e.forma, !this.semSurgir);
    for (const m of this.guardados.values()) if (m.userData.faltam) { m.userData.faltam.shift().visible = true; if (!m.userData.faltam.length) m.userData.faltam = null; } else if (m.userData.aquece && !--m.userData.aquece) { m.visible = false; m.traverse(o => { if (o.isMesh) o.frustumCulled = true; }); }
    if (this.forma === 'lendaria') { const m = this.guardados.get('lendaria') || this.eixo.children.find(q => q.visible); if (m?.userData.asas) for (const o of m.userData.asas) { const a = Math.sin(this.t * 1.9) * .06 + (this.pose?.asa || 0) * .22; o.rotation.set(0, a * o.userData.asa, 0); } }
    const u = this.u, c = this.c || CORPO.coragem, fil = this.forma !== 'bolinha', p = this.pose, t = this.t += dt, flut = fil && c.pes === 0; if (!dt) dt = 1e-4;
    // quanto andou de verdade neste quadro
    const a = this.ant || e, dx = e.x - a.x, dz = e.z - a.z, d = Math.hypot(dx, dz); this.ant = { x: e.x, z: e.z }; const vel = d > 1 ? 0 : d / dt; this.v = suave(this.v, vel, 12, dt); this.fase += Math.min(16, this.v * (fil ? 7.6 : 5)) * dt;
    const anda = fil && e.noChao !== false ? Math.min(1, this.v / 1.1) : 0; u.uAnda.value = suave(u.uAnda.value, flut ? Math.min(1, this.v / 2.5) : anda, 10, dt); u.uPasso.value = this.fase;
    // mola do corpo: estica no ar, achata no chão
    const alvo = (e.noChao ? 0 : M.clamp(Math.abs(e.vy || 0) * .045, 0, .2)) * (fil ? .5 : 1) + (p?.amassa || 0); this.vam += ((alvo - this.am) * 260 - this.vam * 16) * dt; this.am = M.clamp(this.am + this.vam * dt, -.5, .5);
    this.cresce = Math.min(1, this.cresce + dt * 3.2); const cr = (this.cresce < 1 ? .5 - Math.cos(this.cresce * Math.PI) * .5 + Math.sin(this.cresce * Math.PI) * .22 : 1) * this.esc * (this.maiorA += (this.maior - this.maiorA) * (1 - Math.exp(-4 * dt)));
    // moleza: o topo atrasa quando o corpo acelera
    { const co = Math.cos(e.rumo), si = Math.sin(e.rumo), fx = (dx * co - dz * si) / dt, fz = (dx * si + dz * co) / dt, k = d > 1 ? 0 : .035; const ax = M.clamp(-fx * k, -.3, .3) + (p?.dobraX || 0), az = M.clamp(-fz * k, -.3, .3) + (p?.dobraZ || 0); this.vdob.x += ((ax - this.dob.x) * 150 - this.vdob.x * 11) * dt; this.vdob.y += ((az - this.dob.y) * 150 - this.vdob.y * 11) * dt; this.dob.addScaledVector(this.vdob, dt); this.dob.clampScalar(-.6, .6); u.uDobra.value.copy(this.dob); }
    let dr = e.rumo - this.rumoA; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); this.rumoA = e.rumo;
    let y = 0, rx = 0, ry = 0, rz = 0, sy = this.am, asa = 0, asaF = .06, braco = 0;
    const parado = this.v < .3 && !p, j = c.jeito, S = Math.sin;
    if (parado) { // respira e age conforme a personalidade
      sy += S(t * (j === 'sereno' || j === 'sonolento' ? 1.7 : j === 'bagunceiro' ? 4.2 : 2.6)) * (j === 'pesado' ? .012 : .024);
      if (j === 'valente') { rx = -.07; braco = .3 * Math.max(0, S(t * 1.3)); } else if (j === 'bagunceiro') { rz = S(t * 5) * .11; ry = S(t * 2.3) * .25; } else if (j === 'carinhoso') { rz = S(t * 2.1) * .07; } else if (j === 'pensativo') { rz = S(t * .7) > .3 ? .17 : -.02; rz = suave(this.rzA || 0, rz, 5, dt); this.rzA = rz; ry = S(t * .45) * .4; } else if (j === 'sonolento') { rx = Math.max(0, S(t * .8)) * .13; } else if (j === 'solto') { asaF = S(t * .9) > .2 ? .4 : .05; } else if (j === 'leve') { asaF = .22; } else if (j === 'sereno') { rz = S(t * .9) * .05; }
    } else if (!p) { rx = fil ? Math.min(.16, this.v * .03) : e.noChao ? 0 : M.clamp(-(e.vy || 0) * .035, -.18, .18); if (j === 'solto' || j === 'leve') asaF = .5; else asaF = .16; }
    if (fil && !flut) { rz += S(this.fase) * .085 * u.uAnda.value; y += Math.abs(Math.cos(this.fase)) * .03 * u.uAnda.value; }
    if (flut || (j === 'leve' && fil)) y += .05 + S(t * 2) * .022; if (!fil && (j === 'sonolento' || j === 'leve') && parado) y += .015 + S(t * 2) * .012;
    rz += M.clamp(-dr / dt * .012, -.14, .14);
    if (this.gesto) { // gesto por cima de tudo
      const g = this.gesto, q = g.t / g.dura, arco = S(Math.min(1, q) * Math.PI); g.t += dt; if (g.t >= g.dura) this.gesto = null;
      if (g.nome === 'pular' || g.nome === 'festa') { const n = g.nome === 'festa' ? 3 : 1, k = q * n % 1; y += S(k * Math.PI) * .2; sy += k < .12 || k > .88 ? -.2 : .12; if (g.nome === 'festa') { ry += q * Math.PI * 2 * (n - 1); asaF = .6; braco = .6; } } else if (g.nome === 'girar') { ry += M.smootherstep(q, 0, 1) * Math.PI * 2; y += arco * .12; } else if (g.nome === 'olhar') { ry += S(q * Math.PI * 2) * .5; } else if (g.nome === 'sacudir') { ry += S(q * 30) * .25 * (1 - q); sy += S(q * 24) * .06 * (1 - q); } else if (g.nome === 'crescer') { sy += arco * .25; rx -= arco * .2; asa = arco * .6; }
    }
    if (p) { y += p.y || 0; rx += p.rx || 0; ry += p.ry || 0; rz += p.rz || 0; asa += p.asa || 0; asaF = p.asaF ?? .2; braco = p.braco || 0; }
    u.uAsa.value = suave(u.uAsa.value, asa * c.asa, 14, dt); u.uAsaF.value = suave(u.uAsaF.value, asaF * c.asa, 8, dt); u.uBraco.value = suave(u.uBraco.value, braco, 18, dt);
    // rosto
    const hu = this.humor || p?.humor; this.pisca -= dt; if (this.pisca < -.15) this.pisca = 1.6 + Math.random() * 3.2; const base = j === 'sonolento' ? .16 : j === 'sereno' ? .14 : 0; let fecha = this.pisca < 0 ? 1 : base; if (hu === 'dor' || hu === 'dorme') fecha = 1;
    this.olho = suave(this.olho, fecha, 34, dt); this.rai = suave(this.rai, hu === 'bravo' ? 1 : 0, 10, dt); this.fel = suave(this.fel, hu === 'feliz' || this.gesto?.nome === 'festa' ? 1 : 0, 12, dt); this.tri = suave(this.tri, hu === 'triste' ? 1 : 0, 8, dt);
    u.uOlho.value = this.olho; u.uRaiva.value = this.rai; u.uFeliz.value = this.fel; u.uTriste.value = this.tri; u.uTonto.value = hu === 'tonto' ? 1 : 0; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 7);
    if (!this.palco && RIJO.has(this.forma)) sy *= .3; const Y = 1 + M.clamp(sy, -.55, .55), X = 1 / Math.sqrt(Y); this.eixo.scale.set(X * cr, Y * cr, X * cr);
    const meio = u.uAlt.value * .5 * cr; // rolar e girar em volta do meio do corpo, não dos pés
    this.eixo.rotation.set(rx, ry, rz, 'YXZ'); this.eixo.position.set(0, y, 0); if (p?.rola) { this.eixo.rotation.x += p.rola; const q = p.rola; this.eixo.position.y += meio * (1 - Math.cos(q)); this.eixo.position.z -= meio * S(q); }
    if (p?.tomba) { const { x: lx, z: lz, a } = p.tomba; quatR.setFromAxisAngle(eixoR.set(lz, 0, -lx), a); this.eixo.quaternion.premultiply(quatR); this.eixo.position.x -= lx * meio * S(a); this.eixo.position.z -= lz * meio * S(a); this.eixo.position.y += meio * (1 - Math.cos(a)); }
    this.obj.position.set(e.x + (p ? e.ox || 0 : 0), e.y, e.z + (p ? e.oz || 0 : 0)); this.obj.rotation.y = e.rumo;
  }
}
