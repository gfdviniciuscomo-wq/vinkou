import * as THREE from 'three';
import { GRADE, GRADE_ILHA, ILHA, PASSO, CELULAS, LADO } from '../regras/terreno.js';
import { sorteio } from '../regras/ruido.js';
import { arte, baixar } from '../carga.js';

/** Valores que todos os desenhos usam ao mesmo tempo. */
export const U = {
  uTempo: { value: 0 }, uJog: { value: new THREE.Vector3() }, uBola: { value: new THREE.Vector3() }, uAlvo: { value: new THREE.Vector3() },
  uEspelho: { value: 0 }, /* quanto a câmera está na Ilha dos Espelhos */ uIL: { value: new THREE.Vector4(ILHA.x0, ILHA.z0, ILHA.x0 + ILHA.larg, ILHA.z0 + ILHA.comp) }, /* de que ilha é a uAlturaI: troca em praia.js */
  uIlha: { value: 0 }, /* quanto a câmera está na ilha do mal */ uFundo: { value: 0 }, /* quanto a terra à vista já desceu atrás do horizonte */ uOnda: { value: 0 }, uCeuCinza: { value: 0 }, // Vazio: até onde a cor já voltou, em metros a partir da caverna
  uArena: { value: new THREE.Vector4(0, 0, 0, 0) }, uSelv: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, -99, 0)) }, // mato baixa na roda da luta e em volta dos selvagens
  uCentro: { value: new THREE.Vector2() }, uRalo: { value: new THREE.Vector4(12, 0, 1, 1) }, // capim de longe: a partir de quantos metros rareia, quanto as folhas alargam, quanto delas sobra, e quanto do mato há perto
  uSol: { value: new THREE.Vector3(.52, .74, .43).normalize() },
};
export const linear = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

const rampa = (a, b, piso) => {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { let t = Math.min(1, Math.max(0, (i / (n - 1) - a) / (b - a))); t = t * t * (3 - 2 * t); const v = (piso + (1 - piso) * t) * 255; d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
export const RAMPA = rampa(.44, .72, 0), RAMPA_FOLHA = rampa(.15, .8, .16);

{ // ruído em textura, que se repete sem emenda
  const n = 128, r = sorteio(9), d = new Uint8Array(n * n * 4).map(() => r() * 255);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  U.uRuido = { value: t };
}
{ const t = new THREE.DataTexture(GRADE, CELULAS + 1, CELULAS + 1, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; U.uAltura = { value: t }; U.uMapa = { value: null }; }
{ const t = new THREE.DataTexture(GRADE_ILHA, ILHA.nx + 1, ILHA.nz + 1, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; U.uAlturaI = { value: t }; }

export const GLSL = /* glsl */`
uniform float uTempo; uniform vec3 uJog, uBola, uAlvo, uSol; uniform vec2 uCentro; uniform vec4 uRalo; uniform vec4 uArena; uniform vec3 uSelv[6]; uniform float uOnda, uCeuCinza, uIlha, uFundo, uEspelho; uniform vec4 uIL; uniform sampler2D uRuido, uMapa; uniform highp sampler2D uAltura, uAlturaI;
float rd(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return textureLod(uRuido,(i+f+.5)/128.,0.).r; }
float rdf(vec2 p){ return rd(p)*.55+rd(p*2.1+13.7)*.3+rd(p*4.3+5.1)*.15; }
#define IL uIL
bool naIlha(vec2 p){ return p.y>IL.y && p.y<IL.w && p.x>IL.x && p.x<IL.z; }
float ilhaEm(vec2 p){ return smoothstep(66.,48.,distance(p,vec2(${ILHA.x}.,${ILHA.z}.)))*(1.-smoothstep(4.,26.,uFundo)); }
float alturaIlha(vec2 p){ vec2 q=(p-IL.xy)/${PASSO}; ivec2 i=ivec2(q); vec2 f=q-vec2(i); float a=texelFetch(uAlturaI,i,0).r,b=texelFetch(uAlturaI,i+ivec2(1,0),0).r,c=texelFetch(uAlturaI,i+ivec2(0,1),0).r,d=texelFetch(uAlturaI,i+ivec2(1,1),0).r; return f.x+f.y<=1.? a+(b-a)*f.x+(c-a)*f.y : d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
float alturaCampo(vec2 p){ vec2 q=clamp((p+${(LADO / 2).toFixed(1)})/${(LADO / CELULAS).toFixed(4)},0.,${CELULAS - .001}); ivec2 i=ivec2(q); vec2 f=q-vec2(i);
  float a=texelFetch(uAltura,i,0).r,b=texelFetch(uAltura,i+ivec2(1,0),0).r,c=texelFetch(uAltura,i+ivec2(0,1),0).r,d=texelFetch(uAltura,i+ivec2(1,1),0).r;
  return f.x+f.y<=1.? a+(b-a)*f.x+(c-a)*f.y : d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
float alturaEm(vec2 p){ return naIlha(p)?alturaIlha(p):alturaCampo(p); }
vec4 mapaEm(vec2 p){ return textureLod(uMapa,p/${LADO.toFixed(1)}+.5,0.); }
vec3 corGrama(vec2 p){ float a=rdf(p*.055), b=rdf(p*.21+40.);
  vec3 c=mix(${linear(0x4c9c40)},${linear(0x7dbf4b)},smoothstep(.28,.72,a)); c=mix(c,${linear(0xb3d163)},smoothstep(.5,.85,b)*.5); return mix(c,${linear(0x3f9450)},smoothstep(.6,.25,b)*.32); }
vec3 cinza(vec3 c){ float l=dot(c,vec3(.25,.62,.13)); return mix(vec3(l)*vec3(.86,.88,1.),c,.07)*.86; }
// fora da vila tudo é cinza até a onda de cor passar
vec3 vazio(vec3 c,vec3 p){ if(uOnda>5000.&&uIlha<=0.&&p.z<IL.y-20.) return c; /* mundo já colorido e longe da ilha: nada muda */ float d=distance(p.xz,vec2(-22.,-80.))+(rd(p.xz*.16)-.5)*9.; float k=smoothstep(uOnda-5.,uOnda,d)*smoothstep(35.,50.,length(p.xz)+(rd(p.xz*.12+9.)-.5)*10.); float borda=smoothstep(7.,0.,abs(d-uOnda+3.))*step(1.,uOnda)*smoothstep(330.,250.,uOnda); float il=ilhaEm(p.xz); k*=(1.-il)*(1.-uEspelho); borda*=(1.-il)*(1.-uEspelho); c=mix(c,c*vec3(.92,.84,1.),il); c*=mix(vec3(1.),vec3(.5,.46,.78),uIlha*(1.-il)); return mix(c,cinza(c),k)+vec3(1.,.8,.4)*borda*.55; }
// sombra das nuvens passando pelo chão
float nuvens(vec2 p){ return mix(.76,1.,smoothstep(.36,.56,rd(p*.021-vec2(uTempo*.03,uTempo*.012))*.7+rd(p*.055-vec2(uTempo*.05,0.))*.3)); }
// luz dos cristais nas paredes e no chão da caverna
vec3 cristais(vec3 p){ float a=smoothstep(3.6,2.4,abs(p.x+22.))*smoothstep(-75.5,-80.,p.z)*smoothstep(-96.,-93.,p.z)*smoothstep(9.5,4.5,p.y); if(a<=0.) return vec3(0.); float q=.5+.5*sin(p.z*1.1+p.x*.9+1.); float fundo=smoothstep(-84.,-93.,p.z); return mix(vec3(.10,.55,.72),vec3(.42,.24,.85),q)*a*(.16+.3*fundo+.12*rd(p.xz*1.3+p.y))*(1.+.12*sin(uTempo*1.5+p.z)); }
// pedra com camadas, rachaduras e grãos, vista de qualquer lado. rgb = cor multiplicada, a = relevo
float rachas(vec2 p){ float a=abs(rd(p)-.5), b=abs(rd(p*1.7+19.)-.5); return min(a,b*1.25); }
vec4 pedraEm(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z; vec2 a=p.zy, b=p.xz, c=p.xy;
  float g=rdf(a*vec2(2.1,3.2))*w.x+rdf(b*2.4)*w.y+rdf(c*vec2(2.1,3.2))*w.z, f=rdf(a*9.)*w.x+rdf(b*9.)*w.y+rdf(c*9.)*w.z, m=rdf(a*.7)*w.x+rdf(b*.7)*w.y+rdf(c*.7)*w.z;
  float r=rachas(a*vec2(.55,.8)+m)*w.x+rachas(b*.6+m)*w.y+rachas(c*vec2(.55,.8)+m)*w.z, r2=rachas(a*2.3+m*2.)*w.x+rachas(b*2.3+m*2.)*w.y+rachas(c*2.3+m*2.)*w.z;
  float bloco=smoothstep(.0,.035,r), fio=smoothstep(.0,.05,r2); float camada=.5+.5*sin(p.y*3.4+m*9.);
  float alt=g*.5+f*.16+bloco*.42+fio*.10+camada*.10; vec3 k=vec3(.70+.42*g+.20*(f-.5))*mix(.56,1.,bloco)*mix(.84,1.,fio)*(.93+.12*camada); k*=mix(vec3(.96,.95,1.06),vec3(1.10,1.03,.95),smoothstep(.35,.7,m)); return vec4(k,alt); }
float peneira(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 vento(vec2 p){ float g=rd(p*.07-vec2(uTempo*.42,uTempo*.2)); g=smoothstep(.25,.9,g); return vec2(.8,.36)*(g*.85+.12*sin(uTempo*2.6+p.x*1.7+p.y)); }
`;
/** Relevo da pedra na luz (só na cor: usa derivadas). */
export const RELEVO = `vec3 relevo(vec3 n, vec3 p, float alt, float f){ vec3 dx=dFdx(p), dy=dFdy(p); vec3 r1=cross(dy,n), r2=cross(n,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(alt)*r1+dFdy(alt)*r2); return normalize(abs(d)*n-g*f); }\n`;
/** Abre um furinho pontilhado no que fica entre a câmera e a criança. */
export const FURO = `{ float dc=distance(vPosM,cameraPosition), pn=peneira(gl_FragCoord.xy); if(dc<3.2 && pn>smoothstep(.9,3.2,dc)) discard; vec3 s=uAlvo-cameraPosition; float t=clamp(dot(vPosM-cameraPosition,s)/dot(s,s),0.,1.); if(t<.96 && distance(vPosM,cameraPosition+s*t)<.95 && pn>.16) discard; }`;
/** Acrescenta trechos a um material pronto do three.js. */
export function remendar(mat, { vert = {}, frag = {}, cabVert = '', cabFrag = '', vivo = false, chave }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = GLSL + 'varying vec3 vPosM;\n' + cabVert + s.vertexShader; s.fragmentShader = GLSL + 'varying vec3 vPosM;\n' + cabFrag + s.fragmentShader;
    if (!('project_vertex' in vert)) vert.project_vertex = '';
    for (const [k, t] of Object.entries(vert)) {
      const inc = `#include <${k}>`; if (!s.vertexShader.includes(inc)) throw Error('trecho ausente ' + k);
      const pos = k === 'project_vertex' ? '\nvec4 pm_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npm_=instanceMatrix*pm_;\n#endif\nvPosM=(modelMatrix*pm_).xyz;\n' : '';
      s.vertexShader = s.vertexShader.replace(inc, (t.startsWith('=') ? t.slice(1) : inc + '\n' + t) + pos);
    }
    if (!vivo) s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=vazio(gl_FragColor.rgb*nuvens(vPosM.xz),vPosM)+cristais(vPosM);\n#include <tonemapping_fragment>');
    for (const [k, t] of Object.entries(frag)) {
      const inc = `#include <${k}>`; if (!s.fragmentShader.includes(inc)) throw Error('trecho ausente ' + k);
      s.fragmentShader = s.fragmentShader.replace(inc, t.startsWith('=') ? t.slice(1) : inc + '\n' + t);
    }
  };
  mat.customProgramCacheKey = () => chave + vivo; return mat;
}
// brilho suave no contorno, que dá o ar de desenho animado
export const CONTORNO = f => `{ float rl=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.8)*rl*${f.toFixed(2)}*smoothstep(-.3,.6,(inverseTransformDirection(normal,viewMatrix)).y); }`;

/** Rocha esculpida: cor dos pontos, mais rachaduras e relevo de pedra. */
export function rochosa() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMPA_FOLHA });
  return remendar(m, { chave: 'rochosa', cabFrag: RELEVO, frag: { color_fragment: 'vec3 nR=normalize(cross(dFdx(vPosM),dFdy(vPosM))); vec4 pdR=pedraEm(vPosM,nR); float mus=smoothstep(.02,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)); diffuseColor.rgb*=mix(pdR.rgb*1.12,vec3(.86+.3*rdf(vPosM.xz*4.)),mus);', normal_fragment_maps: '{ float per=smoothstep(60.,12.,distance(vPosM,cameraPosition)); normal=normalize(mix(normal,(viewMatrix*vec4(relevo(inverseTransformDirection(normal,viewMatrix),vPosM,pdR.a,.20),0.)).xyz,per*(1.-mus*.8))); }', opaque_fragment: '=' + CONTORNO(.2) + '\n#include <opaque_fragment>' } });
}
export function pintura({ lado = THREE.FrontSide, contorno = .5, balanco = 0, fura = false, vivo = false, rampa = RAMPA, cor = 0xffffff, cores = true } = {}) {
  const m = new THREE.MeshToonMaterial({ color: cor, vertexColors: cores, gradientMap: rampa, side: lado });
  return remendar(m, { vivo, chave: 'pintura' + contorno + '/' + balanco + fura, vert: balanco ? { begin_vertex: `{ vec2 v=vento(position.xz*3.); transformed.xz+=v*${balanco.toFixed(3)}*sin(uTempo*3.+position.x*2.+position.z*2.); }` } : {}, frag: { ...(fura ? { alphatest_fragment: FURO } : {}), ...(vivo ? {} : { color_fragment: 'diffuseColor.rgb*=.92+.16*rdf(vPosM.xz*1.9+vPosM.y*vec2(2.3,1.7));' }), opaque_fragment: '=' + CONTORNO(contorno) + '\n#include <opaque_fragment>' } });
}

/** Lê o arquivo gerado por ferramentas/esculpir.mjs. */
export async function carregarEsculturas() {
  const b = await baixar(arte('esculturas.bin')), n = new DataView(b).getUint32(0, true), S = {};
  for (const m of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) {
    let p = 4 + n + m.ini; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, p, m.nv * 3), 3)); p += m.nv * 12;
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, p, m.nv * 4), 4, true)); p += m.nv * 4;
    const c = new Uint8Array(b, p, m.nv * 4); p += m.nv * 4;
    if (m.nome === 'rosto') { const u = new Float32Array(m.nv * 2); for (let i = 0; i < m.nv; i++) { u[i * 2] = c[i * 4] / 255; u[i * 2 + 1] = c[i * 4 + 1] / 255; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
    else { const l = new Float32Array(m.nv * 3), k = new THREE.Color(); for (let i = 0; i < m.nv; i++) k.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(l, i * 3); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, p, m.ni), 1)); S[m.nome] = g;
  }
  return S;
}

/** Junta muitas peças pintadas numa malha só (menos trabalho para a placa de vídeo). */
export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; }
  /** cor: número ou função(x,y,z do mundo) -> THREE.Color */
  por(geo, m, cor, { sujo = 0, y0 = 0, tinta = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), k = new THREE.Color(cor);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      const f = tinta * (sujo ? 1 - sujo * Math.max(0, 1 - (v.y - y0) / 1.1) ** 2 : 1); this.c.push(k.r * f, k.g * f, k.b * f);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
    }
    return this;
  }
  malha(mat, sombra = true) {
    const g = new THREE.BufferGeometry(); for (const [a, l] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(a, new THREE.Float32BufferAttribute(l, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = sombra; m.matrixAutoUpdate = false; return m;
  }
}
export function tela(w, h, desenho, cor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; desenho(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
