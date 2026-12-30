// A cena de evolução. Tem lugar, luz e câmera só dela: enquanto roda, o mundo nem é desenhado.
// Não conhece regras nem jogo salvo: recebe { especie, de, para, velho, novo } e avisa quando acabou. Serve para qualquer forma.
// Linha inteira: ao chegar na Super, Suprema ou Ultra, passam todas as formas desde a bolinha. As já vividas são ELOS rápidos de 3 s
// (o mesmo trilho da cena, percorrido depressa) e a última transformação é a cena completa. Com uma transformação só, nada disto entra.
// Tudo é função do tempo t (segundos da cena), o mesmo relógio que a música segue. Medidas: a forma nova sempre aparece com 0,60 m.
import * as THREE from 'three';
import { COLUNAS } from './visual/simbolos.js';
import { CHEFES } from './luta/chefes.js';
import { U, GLSL, tela } from './visual/materiais.js';
import { altura } from './regras/terreno.js';
import { Magia, MAGIA, F } from './visual/magia.js';
import { Vinkou, buscarModelo } from './visual/vinkou.js';
import { cores } from './interface.js';
import { som, voz, trilhaEvolucao } from './som.js';
import { temArmadura } from './visual/armadura.js';
import { preparar, INICIO, FIM } from './evolucao-lendaria.js';

const M = THREE.MathUtils, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, rnd = (a, b) => a + Math.random() * (b - a), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const vai = (a, b, t) => M.clamp((t - a) / (b - a), 0, 1), liso = (a, b, t) => M.smootherstep(t, a, b), Y = altura(0, 0), MEIO = .98, H = .6; // MEIO: altura em que ele flutua
/** Momentos da cena. A música em som.js usa os mesmos números. */
export const T = { acende: 2, golpes: [3, 4, 5], solta: .34, vira: 6.65, closes: [7, 7.75, 8.5], junta: 9.25, estouro: 10, nome: 11, fim: 13.6 };
/** Elo rápido: pausa a cena em t = PARA, corre 3 s pelo trilho [segundo do elo, tempo da cena] e segue para o próximo ou para a cena completa. */
const PARA = 2.03, ELO = 3, TRILHO = [[0, 4.1], [.66, 4.66], [1, 5], [1.6, 6.65], [1.98, 9.98], [2, 10], [3, 10.98]], trilho = s => { for (let i = 1; i < TRILHO.length; i++) if (s <= TRILHO[i][0]) return M.lerp(TRILHO[i - 1][1], TRILHO[i][1], (s - TRILHO[i - 1][0]) / (TRILHO[i][0] - TRILHO[i - 1][0])); return 10.98; };
const LEND = ' Lendário', TITULO = { super: 'Super', suprema: 'Suprema', ultra: 'Ultra' };
// nomes provisórios das formas altas, ainda sem aprovação do dono
const ALTAS = { coragem: { super: 'Bravorn', suprema: 'Bravantar', ultra: 'Bravalion' }, verdade: { super: 'Cristalume', suprema: 'Cristalmar', ultra: 'Cristavéris' }, amizade: { super: 'Folhardo', suprema: 'Folhaguar', ultra: 'Folhabrigo' }, forca: { super: 'Pedragor', suprema: 'Pedraserra', ultra: 'Pedramonte' }, alegria: { super: 'Rizaraio', suprema: 'Rizatrom', ultra: 'Rizafesta' }, liberdade: { super: 'Vivalísio', suprema: 'Vivendaval', ultra: 'Vivalivre' }, sonho: { super: 'Soninauta', suprema: 'Sonhaluar', ultra: 'Sonhastro' }, esperanca: { super: 'Solalvor', suprema: 'Solarcanjo', ultra: 'Solaurora' }, paz: { super: 'Nuvefloco', suprema: 'Nuvelunar', ultra: 'Nuvesereno' }, sabedoria: { super: 'Sabirujante', suprema: 'Sabigênio', ultra: 'Sabilúmen' } };
/** Nome da forma. Enquanto as formas altas não têm nome próprio, usa o nome do Vinkou e a forma. */
export const nomeForma = (L, id, forma) => L.CHEFES[id] ? L.nomeDe(id, forma) : (forma === 'lendaria' ? (ALTAS[id]?.ultra ?? L.nomeDe(id, 'filhote')) + LEND : ALTAS[id]?.[forma]) ?? (TITULO[forma] ? `${L.nomeDe(id, 'filhote')} ${TITULO[forma]}` : L.nomeDe(id, forma));
/** Valor entre pontos [t, v], com passagem suave. */
const curva = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return M.lerp(P[i - 1][1], P[i][1], M.smoothstep(t, P[i - 1][0], P[i][0])); return P.at(-1)[1]; };

// ---------- o jeito de cada sentimento ----------
// modo: desenho do feixe. vento: para onde o fundo corre. tam/raio/voltas/gira: tamanho, distância do centro, voltas ao subir e giro de cada pedaço da matéria.
const J = {
  coragem: { modo: 0, cores: [0xf02a08, 0xff5410, 0xff8a14], base: 0xffd23a, tam: .13, raio: .17, voltas: .6, gira: 0, vento: [0, 1.5], est: [1, .45], brilho: .75 },
  verdade: { modo: 1, cores: [0x2f8fe0, 0x5cc4ff, 0xc8f6ff], tam: .085, raio: .2, voltas: 1.6, gira: 0, vento: [.5, .1], est: [.45, 1.6], brilho: .35 },
  amizade: { modo: 2, cores: [0x3f9a34, 0x74c748, 0xc2ec62], tam: .14, raio: .2, voltas: 1.3, gira: 3, vento: [.15, .3], est: [1, 1], brilho: .2 },
  forca: { modo: 3, cores: [0x7d5a40, 0xa87a50, 0xd9a868], tam: .11, raio: .17, voltas: .15, gira: 4, vento: [0, .25], est: [1.5, 1.5], brilho: .08 },
  alegria: { modo: 4, cores: [0xffd21e, 0xfff07a, 0xff6fc0], tam: .15, raio: .22, voltas: .3, gira: 9, vento: [1.2, .8], est: [1.3, .7], brilho: .7 },
  liberdade: { modo: 5, cores: [0x2fbfae, 0xf2fffb, 0x8cf0dc], tam: .16, raio: .32, voltas: 2.2, gira: 2, vento: [2.2, .3], est: [.35, 1.9], brilho: .25 },
  paz: { modo: 6, cores: [0x8fd0f5, 0xdaf4ff, 0xb8b4ff], tam: .13, raio: .2, voltas: .8, gira: 1.4, vento: [.12, -.3], est: [1, 1], brilho: .3 },
  sabedoria: { modo: 7, cores: [0xa9bad4, 0xf0b93a, 0xd8e2f0], tam: .12, raio: .23, voltas: .5, gira: 5, vento: [.2, .2], est: [2.2, .5], brilho: .12 },
  esperanca: { modo: 8, cores: [0xffc94a, 0xfff0b8, 0xffb0c4], tam: .1, raio: .19, voltas: 0, gira: 1.5, vento: [0, .7], est: [1.8, .22], brilho: .8 },
  sonho: { modo: 9, cores: [0x7a4fd8, 0xc49aff, 0xfff0a8], tam: .12, raio: .3, voltas: 1.4, gira: 1.5, vento: [-.4, .15], est: [.8, .8], brilho: .45 },
};
const FUNDO = { coragem: [0x12041c, 0x86200c], verdade: [0x020a26, 0x0f4f9c], amizade: [0x03170c, 0x1f6a2c], forca: [0x0c0a16, 0x5c3a1e], alegria: [0x160a34, 0x7a3a86], liberdade: [0x02181c, 0x127a72], paz: [0x080f2a, 0x4a78b8], sabedoria: [0x090d1c, 0x4a5676], esperanca: [0x12123a, 0x8c4a62], sonho: [0x0a0420, 0x4a2496] };

// ---------- formas da matéria ----------
const extr = (pts, h = .16, b = .05) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }).translate(0, 0, -h / 2); };
const dobra = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...v); } g.computeVertexNormals(); return g; };
const FORMA = {
  coragem: () => dobra(new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const h = i / 14; return new THREE.Vector2(.40 * S(Math.PI * Math.min(1, h ** .55)) ** .8 * (1 - h * .35) + .001, h * 1.7 - .6); }), 12), (x, y, z) => { const h = (y + .6) / 1.7, w = S(h * 6.5) * .17 * h, k = 1 - .25 * h * Math.max(0, S(Math.atan2(z, x) * 3 + h * 5)); return [x * k + w, y, z * k + w * .4]; }),
  verdade: () => dobra(new THREE.SphereGeometry(.45, 14, 12), (x, y, z) => { const h = Math.max(0, y / .45), k = 1 - h * h * .55; return [x * k, y + h * h * .5, z * k]; }),
  amizade: () => dobra(new THREE.SphereGeometry(.5, 12, 14), (x, y, z) => { const h = y / .5, k = (1 - h * h * .3) * (1 - Math.max(0, h) * .5); return [x * .85 * k, y * 1.35, z * .12 + Math.abs(x) * .45 - h * h * .22]; }),
  forca: () => dobra(new THREE.IcosahedronGeometry(.55, 1), (x, y, z) => { const k = .78 + .4 * Math.abs(S(x * 9 + y * 7) * C(z * 8 + x * 3)); return [x * k, y * k, z * k]; }),
  alegria: () => extr([[.12, .75], [-.36, -.08], [-.05, -.08], [-.2, -.75], [.4, .16], [.08, .16], [.34, .75]]),
  liberdade: () => dobra(new THREE.SphereGeometry(.5, 10, 16), (x, y, z) => { const h = y / .5; return [x * .5 * (1 - Math.max(0, -h) * .7) + h * h * .28, y * 1.7, z * .1 + h * h * .12]; }),
  paz: () => dobra(new THREE.CylinderGeometry(.3, .3, 1.7, 6, 3).toNonIndexed(), (x, y, z) => { const k = Math.abs(y) > .8 ? .06 : 1; return [x * k, y, z * k]; }),
  sabedoria: () => { const s = new THREE.Shape(); for (let i = 0; i <= 32; i++) { const a = i * TAU / 32, r = i % 4 < 2 ? .62 : .46; s[i ? 'lineTo' : 'moveTo'](C(a) * r, S(a) * r); } const h = new THREE.Path(); h.absarc(0, 0, .2, 0, TAU); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -.07); },
  esperanca: () => extr(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? .24 : i % 4 ? .5 : .85, a = i * TAU / 16; return [S(a) * r, C(a) * r]; }), .08),
  sonho: () => extr([...Array.from({ length: 15 }, (_, i) => { const a = .75 + i / 14 * (TAU - 1.5); return [C(a) * .62, S(a) * .62]; }), ...Array.from({ length: 13 }, (_, i) => { const a = -(.95 + i / 12 * (TAU - 1.9)); return [.26 + C(a) * .44, S(a) * .44]; })], .16, .008),
};
const formas = {}; const forma = id => formas[id] ??= FORMA[id]();
/** A matéria do sentimento, para a transformação no meio da luta (evoluir-luta.js). */
export const materia = id => CHEFES[id] ? { geo: forma(CHEFES[id].materia.de), j: { ...J[CHEFES[id].materia.de], base: undefined, cores: CHEFES[id].materia.cores } } : { geo: forma(id), j: J[id] };

// ---------- desenhos de luz (GLSL) ----------
const SAIDA = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const FEIXE = GLSL + `uniform float modo,uTopo,uPe,uOp,uT2,uCasca; uniform vec3 c1,c2,c3; varying vec2 q; varying vec3 n,v;
void main(){ float a=abs(q.x*2.-1.), h=q.y, t=uT2, f=abs(dot(normalize(n),v)), x=0.; vec3 c=c2; float y=h*3.2;
  if(modo<.5){ float r=rdf(vec2(a*7.,y*2.2-t*5.5)), r2=rdf(vec2(a*15.+9.,y*4.-t*9.)); x=smoothstep(.34,.62,r*.65+r2*.45); c=mix(c1,c3,smoothstep(.42,.75,r2*.6+r*.4+f*.18)); x*=1.25; }
  else if(modo<1.5){ float r=rdf(vec2(a*5.+sin(y*1.4-t*2.)*.8,y*1.6-t*4.)); float l=smoothstep(.09,.0,abs(r-.5)); x=.38+.8*l+.35*smoothstep(.5,.8,r); c=mix(c1,c2,r*1.3)+c3*l*.9; f=mix(f,1.-f*.6,.5); }
  else if(modo<2.5){ float w=q.x*6.2832, l=max(smoothstep(.55,.95,cos(w-y*4.+t*1.5)),smoothstep(.7,.97,cos(w*2.+y*5.-t))); float r=rdf(vec2(a*6.,y*3.-t*2.)); x=.22+l*.95+.3*smoothstep(.55,.8,r); c=mix(c2,c3,.35+r*.6)*mix(1.,.8,l); }
  else if(modo<3.5){ float r=rdf(vec2(a*6.,y*2.-t*3.)), l=smoothstep(.055,.0,abs(r-.52)); x=.42*smoothstep(.36,.7,r)+l*1.1; c=mix(c1,c2,r)+vec3(1.,.62,.18)*l*1.4; }
  else if(modo<4.5){ float k=floor(t*16.); for(float i=0.;i<4.;i++){ float j=rd(vec2(y*5.+k*3.7+i*17.,i*9.+k))*.5+rd(vec2(y*13.+k*7.,i*5.))*.18+i*.19-.05; x+=smoothstep(.05,.0,abs(fract(a*.5+j)-.5))*(.7+.5*rd(vec2(k,i))); } c=mix(c1,vec3(1.,1.,.85),min(1.,x)); x=x*1.15+.16; }
  else if(modo<5.5){ float w=q.x*6.2832, r=rdf(vec2(h*3.+a,q.x*0.+y-t)); float l=pow(.5+.5*cos(w-y*5.+t*9.),7.)+.7*pow(.5+.5*cos(w-y*7.5+t*12.+2.),12.); x=l*(.55+r*.7)+.10; c=mix(c1,c2,l*.8); }
  else if(modo<6.5){ float r=rdf(vec2(a*9.,y*2.5-t*1.4)), g=smoothstep(.72,.9,rd(vec2(a*34.,y*22.-t*3.))); float l=smoothstep(.06,.0,abs(fract(a*3.+floor(y*3.)*.37)-.5))*.35; x=.24+.4*r+g*1.1+l; c=mix(c1,c2,r+g); }
  else if(modo<7.5){ float s=floor(y*7.-floor(t*8.)), b=step(.18,fract(y*7.)), d=step(.32,rd(vec2(floor(a*9.)*3.1,s*1.7))); x=.14+b*d*.75+(1.-b)*.5; c=mix(c1,c2*1.25,step(.6,rd(vec2(s*2.3,floor(a*9.))))); }
  else if(modo<8.5){ float r=rd(vec2(a*16.,t*.9)), r2=rd(vec2(a*31.+7.,-t*1.4)); x=.25+.75*smoothstep(.4,.8,r)+.4*smoothstep(.6,.9,r2); c=mix(c1,c2,r*.8+.2); }
  else { float r=rdf(vec2(a*4.+sin(y*1.7+t)*.7,y*1.3-t*1.8)), g=step(.965,rd(vec2(a*46.,y*30.-t*4.))); x=.2+.85*smoothstep(.36,.7,r)+g*1.6; c=mix(c1*.8,c2,r)+c3*g; }
  float ponta=exp(-max(0.,uTopo-h)*9.)*step(uTopo,1.2); x*=smoothstep(uTopo+.01,uTopo-.10,h+(rd(vec2(a*12.,t*7.))-.5)*.10)*smoothstep(uPe-.12,uPe+.12,h); if(uCasca<.5) x*=mix(1.,.10,smoothstep(.72,.90,h)); x+=ponta*x*.8; c=mix(c,c3,ponta*.5);
  x*=mix(smoothstep(.0,.65,f),.04+1.15*pow(1.-f,2.2),uCasca);
  c*=modo<.5?vec3(.80,.55,.34):vec3(1.); x*=smoothstep(-.02,.13,h+uCasca); gl_FragColor=vec4(c,1.);${SAIDA}gl_FragColor=vec4(gl_FragColor.rgb,clamp(x*uOp,0.,1.)); }`;
const SIMBOLO = GLSL + `uniform sampler2D simb; uniform vec3 cor,luz; uniform float ind,uDes,uAceso,uAng,uOp,uAneis,uCarga; varying vec2 u;
float sb(vec2 p){ vec2 k=p*.5+.5; if(k.x<.015||k.x>.985||k.y<.01||k.y>.99) return 0.; return textureLod(simb,vec2((ind+k.x)/${COLUNAS}.,k.y),0.).a; }
void main(){ float r=length(u), a=atan(u.x,u.y), ca=cos(uAng), sa=sin(uAng); vec2 p=mat2(ca,-sa,sa,ca)*u; vec2 q=p/.70;
  float d=.022, s=smoothstep(.35,.65,sb(q)), e=0.; for(int i=0;i<8;i++){ float w=float(i)*.7854; e+=smoothstep(.3,.7,sb(q+vec2(cos(w),sin(w))*d)); } e/=8.; float borda=smoothstep(.0,.35,abs(e-s))+smoothstep(.05,.5,e)*(1.-s)*.6;
  float pa=atan(p.x,p.y)/6.2832+.5; float traco=smoothstep(0.,.02,uDes*1.12-pa), ponta=smoothstep(.06,.0,abs(pa-uDes*1.12))*step(uDes,.985);
  float x=borda*traco*(1.1-.35*uAceso)+s*(uAceso*(.92+.08*sin(uTempo*5.))+traco*.10); x+=ponta*smoothstep(.95,.2,r)*(borda*3.+.25);
  float aro=smoothstep(.735,.75,r)*smoothstep(.79,.775,r), g=a+uTempo*.35, g2=a-uTempo*.55, giro=smoothstep(0.,.02,uAneis-fract(g/6.2832+.5));
  x+=(aro+smoothstep(.83,.84,r)*smoothstep(.885,.875,r)*step(.4,fract(g*5.7296))*.8+smoothstep(.93,.95,r)*smoothstep(1.,.98,r)*(.35+.65*step(.12,fract(g2*1.9099))))*giro;
  for(float i=0.;i<3.;i++){ float w=1.-fract(uTempo*1.25+i/3.); x+=smoothstep(.07,.0,abs(r-w*.98))*uCarga*.42*w; } x+=uAceso*.16*smoothstep(1.,.1,r)+uCarga*.8*smoothstep(.34,.0,r);
  vec3 c=mix(cor,luz,.30+.38*uAceso*s)*(.92+uCarga*.25)+ponta*.6; gl_FragColor=vec4(c,1.);${SAIDA}gl_FragColor=vec4(gl_FragColor.rgb,clamp(x,0.,1.)*uOp); }`;
const CEU = GLSL + `uniform vec3 f1,f2,luz; uniform vec2 vCorre,est; uniform float uForca,uRaios,uTt; uniform vec3 uOlho; varying vec3 d; void main(){ vec3 n=normalize(d); float a=abs(atan(n.x,n.z))/3.14159; vec2 p=vec2(a*9.*est.x,n.y*5.*est.y);
  vec2 w=vCorre*uTt*.55; float r=rdf(p-w), r2=rdf(p*1.9+vec2(r*2.2,-r)-w*1.7+7.), r3=rd(p*vec2(5.,5.)-w*3.); float k=smoothstep(.30,.86,r*.55+r2*.55);
  vec3 c=f1*(.55+.45*smoothstep(-1.,.4,n.y))+f2*k*(.20+.42*uForca)*smoothstep(1.05,.1,abs(n.y+.05)); c+=f2*.55*smoothstep(-.1,-.95,n.y)*(.35+uForca); c+=luz*smoothstep(.5,1.3,k*r3*1.5)*.10*(.4+uForca);
  c*=.8; float g=acos(clamp(dot(n,uOlho),-1.,1.)); vec3 up=vec3(0.,1.,0.), dx=normalize(cross(up,uOlho)), dy=cross(uOlho,dx); float an=atan(dot(n,dy),dot(n,dx)); float ra=pow(.5+.5*sin(an*9.+uTt*.5),3.)+.6*pow(.5+.5*sin(an*14.-uTt*.8),5.); c+=(f2*1.2+luz*.16)*ra*uRaios*smoothstep(1.1,.05,g)*.55+luz*uRaios*.18*smoothstep(.55,.0,g);
  gl_FragColor=vec4(c,1.);${SAIDA}}`;
const TUNEL = GLSL + `uniform vec3 cor; uniform float uOp,uTt; varying vec2 q; void main(){ float a=abs(q.x*2.-1.)*70., i=floor(a), r=rd(vec2(i*1.7,3.)), v=fract(q.y*(.6+r*.5)-uTt*(.5+r*1.1)+r*7.); float x=smoothstep(.5,.0,abs(fract(a)-.5))*smoothstep(.62,.95,rd(vec2(i*3.1,9.)))*smoothstep(0.,.5,v)*smoothstep(1.,.93,v)*smoothstep(0.,.25,q.y)*smoothstep(1.,.7,q.y); gl_FragColor=vec4(cor*1.2,1.);${SAIDA}gl_FragColor.a=x*uOp; }`;
const CACO_V = `attribute vec3 iP,iD,iR; uniform float uQ,uTam; varying vec3 n; varying float vida; mat3 rot(vec3 e,float a){ e=normalize(e); float c=cos(a),s=sin(a),k=1.-c; return mat3(c+e.x*e.x*k,e.x*e.y*k+e.z*s,e.x*e.z*k-e.y*s,e.x*e.y*k-e.z*s,c+e.y*e.y*k,e.y*e.z*k+e.x*s,e.x*e.z*k+e.y*s,e.y*e.z*k-e.x*s,c+e.z*e.z*k); }
void main(){ float v=1.5+iR.x*3.2; vec3 p=iP+iD*v*(1.-exp(-2.3*uQ))/2.3-vec3(0.,(.35+iR.y*.5)*uQ*uQ,0.); vida=1.-smoothstep(.55+iR.y*.5,1.+iR.y*.9,uQ); mat3 m=rot(iR-.5,iR.z*6.3+uQ*(3.+iR.x*8.)); n=normalMatrix*(m*vec3(0.,0.,1.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+m*position*uTam*(.5+iR.z)*(.35+.65*vida),1.); }`;
const mat = (vertexShader, fragmentShader, uniforms, mais = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...mais }), u = v => ({ value: v }), cor3 = () => u(new THREE.Color());

export class Evolucao {
  constructor(S2, ui) {
    this.ui = ui; this.ativo = false; this.t = 0; const c = this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(40, 1, .05, 120); const z = this.raiz = new THREE.Group(); c.add(z); // tudo o que cresce junto com o Vinkou: símbolo, feixe, matéria e corpo
    this.g = new Magia(z, S2); { const m = this.g.p.m.material; m.vertexShader = m.vertexShader.replace('viewMatrix*vec4(iPos,1.)', 'modelViewMatrix*vec4(iPos,1.)').replace('*iDado.x;', '*iDado.x*length(modelMatrix[0].xyz);'); } { // brilhos que somem devagar na borda: os da luta deixam um disco marcado no fundo escuro
      const px = (f) => tela(256, 256, k => { const d = k.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = (i % 256 - 127.5) / 128, y = ((i >> 8) - 127.5) / 128, r = Math.min(1, Math.hypot(x, y)); d.data.set([255, 255, 255, 255 * M.clamp(f(r, Math.atan2(y, x)), 0, 1)], i * 4); } k.putImageData(d, 0, 0); }); this.g.halo = px(r => (1 - r) ** 3.2); this.g.raios = px((r, a) => (1 - r) ** 2.2 * (.12 + .5 * Math.max(0, S(a * 7 + .4)) ** 5 + .75 * Math.max(0, S(a * 11 + 2)) ** 9)); }
   
    // luzes: principal, preenchimento, contorno colorido por trás e a do símbolo, por baixo
    this.sol = new THREE.DirectionalLight(0xfff4e4, 2.3); this.sol.position.set(1.6, 3, 3); this.hemi = new THREE.HemisphereLight(0xdfe6ff, 0x40405a, 1.25); this.contra = new THREE.DirectionalLight(0xffffff, 2); this.contra.position.set(-2, 1.5, -3); this.baixo = new THREE.PointLight(0xffffff, 0, 5, 1.6); this.baixo.position.set(0, Y + .25, 0); c.add(this.sol, this.hemi, this.contra, this.baixo);
    const uf = this.uf = { ...U, f1: cor3(), f2: cor3(), luz: cor3(), vCorre: u(new THREE.Vector2()), est: u(new THREE.Vector2(1, 1)), uForca: u(0), uRaios: u(0), uTt: u(0), uOlho: u(V3(0, 0, -1)) };
    const ceu = this.ceu = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), mat('varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', CEU, uf, { side: THREE.BackSide, blending: THREE.NoBlending, transparent: false })); ceu.renderOrder = -10; c.add(ceu);
    this.ut = { ...U, cor: cor3(), uOp: u(0), uTt: uf.uTt }; const tn = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 9, 48, 1, true), mat('varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', TUNEL, this.ut)); tn.position.y = Y + 1.5; tn.renderOrder = -5; c.add(tn);
    // símbolo: três folhas de luz, uma sobre a outra, para ter corpo
    this.us = { ...U, simb: u(this.g.simbolos), cor: cor3(), luz: cor3(), ind: u(0), uDes: u(0), uAceso: u(0), uAng: u(0), uAneis: u(0), uCarga: u(0) }; this.folhas = [[0, 1], [.03, .2], [.06, .1]].map(([y, op], i) => { const m = new THREE.Mesh(this.gPlano ??= new THREE.PlaneGeometry(2, 2), mat('varying vec2 u; void main(){ u=vec2(position.x,position.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', SIMBOLO, { ...this.us, uOp: u(op) })); m.rotation.x = -Math.PI / 2; m.position.y = Y + y; m.userData.op = op; m.renderOrder = 1 + i; z.add(m); return m; });
    this.disco = new THREE.Mesh(this.gPlano, mat('varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `varying vec2 u; uniform vec3 cor; uniform float uOp; void main(){ float r=length(u); gl_FragColor=vec4(cor*(.35+.5*smoothstep(.5,1.,r)),uOp*smoothstep(1.,.9,r));${SAIDA}}`, { cor: uf.f1, uOp: u(.72) }, { blending: THREE.NormalBlending })); this.disco.rotation.x = -Math.PI / 2; this.disco.position.y = Y - .01; this.disco.scale.setScalar(1.02); z.add(this.disco);
    // feixe (duas camadas) e casca de energia em volta do corpo
    const VF = 'uniform float uRaio,uBase,uT2,modo; varying vec2 q; varying vec3 n,v; void main(){ q=uv; vec3 p=position; if(uBase>0.){ float r=uRaio*(1.+uBase*pow(1.-uv.y,5.)+.16*sin(uv.y*13.-uT2*9.)*step(.5,modo)); p.xz*=r; } n=normalize(normalMatrix*normal); vec4 w=modelViewMatrix*vec4(p,1.); v=-normalize(w.xyz); gl_Position=projectionMatrix*w; }';
    const nf = (geo, raio, base, casca, ordem) => { const k = { ...U, modo: u(0), uTopo: u(0), uPe: u(0), uOp: u(0), uT2: uf.uTt, uCasca: u(casca), c1: cor3(), c2: cor3(), c3: cor3(), uRaio: u(raio), uBase: u(base) }, m = new THREE.Mesh(geo, mat(VF, FEIXE, k)); m.renderOrder = ordem; m.frustumCulled = false; if (!casca) m.material.side = THREE.FrontSide; z.add(m); return { m, k }; };
    const tubo = new THREE.CylinderGeometry(1, 1, 1, 40, 40, true).translate(0, .5, 0); this.fx = nf(tubo, .17, 1.5, 0, 6); this.fx2 = nf(tubo, .075, 1.8, 0, 7); for (const f of [this.fx, this.fx2]) { f.m.position.y = Y + .02; f.m.scale.y = MEIO + .05; } this.casca = nf(new THREE.SphereGeometry(1, 40, 28), 1, 0, 1, 9); this.casca.k.uTopo.value = 2; this.casca.k.uPe.value = -1;
    this.cab = this.g.sprite(this.g.halo, 0xffffff); this.cab2 = this.g.sprite(this.g.raios, 0xffffff); for (const s of [this.cab, this.cab2]) { s.visible = false; z.add(s); } // ponta do poder enquanto ele voa
    // matéria: os pedaços que sobem do símbolo, batem e ficam girando em volta dele
    this.um = { luz: cor3(), brilho: u(0), uEsc: u(1), base: cor3(), uGrad: u(0) }; this.mm = new THREE.ShaderMaterial({ uniforms: this.um, side: THREE.DoubleSide, vertexShader: 'uniform vec3 base; uniform float uGrad; varying vec3 n,v,c; void main(){ mat4 m=modelViewMatrix*instanceMatrix; n=mat3(m)*normal; vec4 p=m*vec4(position,1.); v=-normalize(p.xyz); c=mix(instanceColor,base,uGrad*smoothstep(.55,-.45,position.y)); gl_Position=projectionMatrix*p; }', fragmentShader: `uniform vec3 luz; uniform float brilho,uEsc; varying vec3 n,v,c; void main(){ vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.); float l=smoothstep(-.35,.55,dot(N,normalize(vec3(.35,.75,.55)))), f=pow(1.-abs(dot(N,v)),2.2); vec3 k=c*(.34+.56*l+brilho*.30)+luz*f*(.30+brilho*.25)+vec3(1.)*smoothstep(.93,.985,dot(N,normalize(vec3(.3,.75,.7))))*.45; gl_FragColor=vec4(k*uEsc,1.);${SAIDA}}` });
    this.umf = { ...this.um, luz: cor3(), uEsc: u(.3) }; this.mf = this.mm.clone(); this.mf.uniforms = this.umf;
    this.ped = Array.from({ length: 78 }, (_, i) => ({ g: i < 14 ? 0 : i < 36 ? 1 : 2, i, a: i * 2.39996, b: Math.random(), c: Math.random(), d: Math.random(), p: V3() })); { const n = [0, 0, 0]; for (const p of this.ped) p.o = n[p.g]++; for (const p of this.ped) p.o /= n[p.g]; }
    // cacos do estouro
    { const N = 340, g = this.gc = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .55, -.25, 0, .1, .6, 0, -.5, -.4, 0, .1, .6, 0, -.6, .25, 0], 3)); for (const k of ['iP', 'iD', 'iR']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); g.instanceCount = N; this.uc = { cor: cor3(), luz: cor3(), uQ: u(0), uTam: u(.06) }; this.cacos = new THREE.Mesh(g, mat(CACO_V, `uniform vec3 cor,luz; varying vec3 n; varying float vida; void main(){ if(vida<.01) discard; float f=abs(normalize(n).z); gl_FragColor=vec4(mix(cor,luz,f)*(.8+1.1*f),1.);${SAIDA}gl_FragColor.a=vida*(.45+.55*f); }`, this.uc)); this.cacos.frustumCulled = false; this.cacos.renderOrder = 10; this.cacos.visible = false; z.add(this.cacos); }
    document.querySelector('#pular').onclick = () => this.pular(); this.O = new THREE.Object3D(); this.pos = V3(); this.alvo = V3(); this.olho = V3(); this.W = 1; this.tem = null;
  }
  medir(aspecto) { this.cam.aspect = aspecto; this.cam.updateProjectionMatrix(); }

  // ---------- montar ----------
  #vestir(id) { // cores e matéria do sentimento
    const q = MAGIA[id], j = J[id], c = this.cena; this.id = id; this.q = q; this.j = j; this.f.f1.value.set(FUNDO[id][0]); this.f.f2.value.set(FUNDO[id][1]); this.f.luz.value.set(q.luz); this.f.vCorre.value.set(...j.vento); this.f.est.value.set(...j.est); this.ut.cor.value.set(q.cor).lerp(new THREE.Color(q.luz), .4);
    this.us.cor.value.set(q.cor); this.us.luz.value.set(q.luz); this.us.ind.value = q.i; for (const f of [this.fx, this.fx2, this.casca]) { f.k.modo.value = j.modo; f.k.c1.value.set(j.cores[0]); f.k.c2.value.set(j.cores[1]); f.k.c3.value.set(j.cores[2]); }
    this.um.luz.value.set(q.luz); this.umf.luz.value.set(q.cor); this.um.brilho.value = j.brilho; this.um.base.value.set(j.base ?? 0xffffff); this.um.uGrad.value = j.base ? .9 : 0; this.baixo.color.set(q.luz).lerp(new THREE.Color(q.cor), .4); this.contra.color.set(q.luz); this.uc.cor.value.set(q.cor); this.uc.luz.value.set(q.luz);
    this.mat?.removeFromParent(); this.mat?.dispose(); this.longe?.removeFromParent(); this.longe?.dispose(); const K = new THREE.Color(), m = this.mat = new THREE.InstancedMesh(forma(id), this.mm, this.ped.length), l = this.longe = new THREE.InstancedMesh(forma(id), this.mf, 34); m.frustumCulled = l.frustumCulled = false; this.ped.forEach((p, i) => m.setColorAt(i, K.set(j.cores[i % 3]))); for (let i = 0; i < 34; i++) l.setColorAt(i, K.set(j.cores[i % 2 && id !== 'liberdade' ? 1 : 0])); this.raiz.add(m); c.add(l);
    this.longes ??= Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4 + rnd(-.3, .3), r: rnd(4.6, 11), y: rnd(-4, 5), s: rnd(.25, .8), v: rnd(.05, .22), w: rnd(-.5, .5), e: rnd(0, 6) }));
  }
  get f() { return this.uf; }
  async #ator(id, fo, alt) { const p = { uBolo: u(0), uRaioB: u(.15), uMeio: u(alt / 2), uBorda: u(0), uRacha: u(0), uRijo: u(fo in TITULO ? 1 : 0), uCorte: u(new THREE.Vector2()), uCorS: u(new THREE.Color(MAGIA[id].cor)) }, v = new Vinkou(p); await v.trocar(id, fo, false); v.cresce = 1; v.gr = new THREE.Group(); v.gr.add(v.obj); v.alt = alt; v.rijo = fo in TITULO; v.gr.visible = false; v.s = { especie: id, forma: fo, x: 0, y: 0, z: 0, rumo: 0, noChao: true, vy: 0 }; this.raiz.add(v.gr); return v; }
  async #montar(id, formas) {
    const caixa = async f => new THREE.Box3().setFromObject(await buscarModelo(id, f)).max.y, h = await Promise.all(formas.map(caixa)), n = formas.length, h1 = h[n - 1]; this.#vestir(id); this.atores = []; for (let i = 0; i < n; i++) this.atores.push(await this.#ator(id, formas[i], h[i]));
    // tam: tamanho na tela de cada forma (a última tem 0,60). mundo: escala do lugar inteiro em cada uma; símbolo e câmera crescem com ele
    const real = h.map(x => (x / h1) ** .7); this.mundo = n > 2 ? real.map(x => x ** .35) : [1, 1]; this.tams = n > 2 ? real.map((x, i) => H * x / this.mundo[i]) : [Math.max(H * h[0] / h1, h[0] / h1 < .7 ? .34 : .4), H]; this.elos = n - 2; this.#par(0);
  }
  /** Prepara a transformação i: forma i (velha) para i + 1 (nova). */
  #par(i) {
    this.n = i; this.a = this.atores[i]; this.b = this.atores[i + 1]; this.k0 = this.tams[i] / this.a.alt; this.k = this.tams[i + 1] / this.b.alt; for (const v of this.atores) v.gr.visible = false; this.cacos.visible = false; this.humor = null;
    { const g = this.gc, P = []; this.b.obj.traverse(o => { if (o.isMesh) P.push(o.geometry.attributes.position); }); const A = g.attributes, N = A.iP.count, v = V3(), w = V3(); for (let i = 0; i < N; i++) { const p = P[Math.random() < .93 ? 0 : P.length - 1]; v.fromBufferAttribute(p, Math.random() * p.count | 0); v.multiplyScalar(this.k); v.y -= this.tams[this.n + 1] / 2; w.copy(v).normalize(); w.x += rnd(-.35, .35); w.y += rnd(-.2, .5); w.z += rnd(-.35, .35); w.normalize(); A.iP.setXYZ(i, v.x, v.y, v.z); A.iD.setXYZ(i, w.x, w.y, w.z); A.iR.setXYZ(i, Math.random(), Math.random(), Math.random()); } for (const k of ['iP', 'iD', 'iR']) A[k].needsUpdate = true; }
  }
  #limpar() { this.L?.sumir(); this.L = null; for (const v of this.atores || []) { v.gr.removeFromParent(); v.sumir(); } this.atores = this.a = this.b = null; this.W = 1; this.g.atualizar(30); this.g.atualizar(30); }
  /** Existe modelo dessa forma? (this.tem: arquivos da pasta modelos) */
  existe(id, f) { if (f === 'lendaria') return temArmadura(id) && this.existe(id, 'ultra'); return !this.tem || this.tem.has(`${id}_${f}.glb`); }
  /** Desenha uma vez cada sentimento e forma na luz daqui, na tela de carregar: sem isso a primeira evolução engasga. */
  async aquecer(especies, formasL, desenhar) {
    const l = []; for (const id of especies) for (const f of formasL) if (f !== 'lendaria' && this.existe(id, f)) l.push(await this.#ator(id, f, .5)); l.forEach((v, i) => { v.gr.visible = true; v.gr.position.set((i % 10 - 4.5) * .5, Y + (i / 10 | 0) * .8, 0); v.u.uSil.value = .5; }); this.cam.position.set(0, Y + 1, 6); this.cam.lookAt(0, Y + .6, 0); this.cacos.visible = true; this.fx.k.uOp.value = this.fx2.k.uOp.value = this.casca.k.uOp.value = this.ut.uOp.value = .5; this.fx.k.uTopo.value = this.fx2.k.uTopo.value = 1;
    for (const id of especies) { this.#vestir(id); this.g.p.solta({ x: 0, y: Y + 1, z: 0, n: 3 }); this.g.clarao(0, Y + 1, 0, 0xffffff, 1); this.#raios(0xffffff, 1, 1); this.g.onda(0, Y, 0, 0xffffff, 1); this.g.poder(id, null, 0, 0, .5); this.g.atualizar(.03); desenhar(this.cena, this.cam); } for (const v of l) v.gr.removeFromParent(); this.prontos = l; /* ficam guardados: se os materiais fossem apagados, a placa jogaria fora os programas já compilados */ this.g.atualizar(30); this.g.atualizar(30); this.cacos.visible = false;
  }

  // ---------- tocar ----------
  /** Devolve uma promessa que termina com a tela escura (cena vista até o fim, ou pulada).
   *  linha: todas as formas em ordem, da bolinha até a que ele alcançou; a cena usa só as que têm modelo. nomes: nome de cada uma. velho/novo: letreiro final. */
  async tocar({ especie, linha, nomes = [], velho = '', novo = '', lendaria = '', aoVivo }) {
    if (linha.at(-1) === 'lendaria') { linha = linha.slice(0, -1); lendaria = novo; novo = velho; velho = nomes.at(-3) || ''; nomes = nomes.slice(0, -1); } // a Lendária é a última fase da cena da Ultra
    const ha = linha.map((f, i) => [f, nomes[i] || '']).filter(([f], i) => i >= linha.length - 1 || this.existe(especie, f)); if (ha.length < 2) return; this.nomes = ha.map(x => x[1]);
    await this.#montar(especie, ha.map(x => x[0])); this.lendaria = lendaria; this.L = null; this.sm = 1; if (lendaria) { const n = this.elos; this.#par(n); this.L = await preparar(this, { aro: (...a) => this.#aro(...a), onda: (...a) => this.#onda(...a), raios: (...a) => this.#raios(...a), atras: d => this.#atras(d) }); this.#par(0); } this.t = 0; this.s = -1; this.feitos = new Set(); this.saindo = 0; this.velho = velho; this.novo = novo; this.trauma = 0; this.mola = { y: 0, vy: 0, am: 0, vam: 0, rx: 0, vrx: 0 }; this.W = this.mundo[0]; this.camA = null; this.camM = 0; this.camU = null; this.sv = {}; this.trilha = trilhaEvolucao(especie, !!this.L); for (const p of this.ped) p.p.set(0, 0, 0); this.ativo = true; document.body.classList.add('evolucao'); this.quadro(0); aoVivo?.(); return new Promise(ok => { this.ok = ok; });
  }
  /** Pular: escurece e termina. Não mexe em mais nada. */
  pular() { if (this.ativo && !this.saindo && this.t > .25) { this.#sair(true); som('confirma'); return true; } return false; }
  #sair(pulou) { this.saindo = .001; this.trilha.parar(pulou ? .35 : 1.2); this.ui.preto(true); }
  #fim() { this.ativo = false; this.trilha.parar(.1); this.ui.nomeGrande('', null, null, 0); document.querySelector('#nomeE').classList.remove('on', 'menor', 'longo'); document.body.classList.remove('evolucao'); this.#limpar(); const ok = this.ok; this.ok = null; ok?.(); }
  #uma(k, t0, f) { if (this.t >= t0 && !this.feitos.has(k)) { this.feitos.add(k); f(); } }
  #raios(cor, tam, dura) { const s = this.g.sprite(this.g.raios, cor); s.material.rotation = Math.random() * 6; this.g.peca(s, dura, k => { s.position.copy(this.#atras()); s.scale.setScalar(tam * (.55 + (1 - (1 - k) ** 3) * .8)); s.material.opacity = (1 - k) ** 1.3 * .85; }); }

  quadro(dt) {
    if (!this.ativo) return; if (this.saindo) { this.saindo += dt; if (this.saindo > .56) return this.#fim(); } const { g } = this; if (this.elos && this.n < this.elos && this.t + dt >= PARA) return this.#elo(dt); const t = this.t += dt; if (this.elos) this.#mundo(t); this.uf.uTt.value += dt * (1 + 1.6 * this.uf.uForca.value); if (!this.saindo) this.trilha.passo(t); this.ui.pular();
    if (this.L && t >= INICIO) { this.#uma('lenda', 0, () => this.#corte()); this.sm = 1 - vai(INICIO, INICIO + 1, t); this.L.quadro(t, dt); this.#materia(t, dt); this.#luzes(t, dt); this.L.luzes(dt); this.#camera(t - INICIO, dt, false, this.L.planos); g.atualizar(dt); if (t >= FIM && !this.saindo) this.#sair(false); return; }
    this.#eventos(t); this.#corpo(t, dt); this.#materia(t, dt); this.#luzes(t, dt); this.#camera(t, dt); g.atualizar(dt); if (!this.L && t >= T.fim + (this.elos ? 1 : 0) && !this.saindo) this.#sair(false);
  }
  // cena completa no fim da linha: o lugar termina de crescer junto com a última forma
  #mundo(t) { const n = this.mundo.length; this.#escala(M.lerp(this.mundo[n - 2], 1, t < T.vira ? 0 : liso(T.junta, T.estouro + .2, t))); if (this.elos && this.nomes[0]) this.#uma('nome0', .7, () => this.#nomeMenor(this.nomes[0], 1.1)); }
  #escala(w) { this.W = this.s < 0 && this.n === 0 && this.t < PARA ? this.mundo[0] : w; this.raiz.scale.setScalar(this.W); this.raiz.position.y = Y * (1 - this.W); this.baixo.position.y = Y + .25 * this.W; }
  #nomeMenor(nome, seg) { document.querySelector('#nomeE').classList.add('menor'); this.ui.nomeGrande(nome, null, cores(this.id).c2, this.lento || seg, true); }
  // um elo da linha: três segundos, com poder, pancada, silhueta e a forma nova
  #elo(dt) {
    const { g, q, id } = this; if (this.s < 0) { this.s = 0; this.#corte(); } this.s += dt; if (this.s >= ELO) { this.s -= ELO; this.#par(this.n + 1); if (this.n >= this.elos) { this.s = -1; this.t = PARA; this.#corte(); return this.quadro(dt ? 1e-4 : 0); } this.#corte(); }
    const s = this.s, n = this.n, t = trilho(s), p = this.pos, f = n + 1; this.uf.uTt.value += dt * (1.4 + n * .5); this.ui.pular(); if (!this.saindo) this.trilha.elo(n, s, this.elos); const uma = (k, a, fn) => { if (s >= a) this.#uma('elo' + n + k, 0, fn); };
    this.#escala(M.lerp(this.mundo[n], this.mundo[n + 1], liso(1.45, 2.15, s)));
    uma('j', .1, () => som('junta', .8 + n * .2)); uma('s', .66, () => { som(id); this.#onda(q.luz, .9, .35); }); uma('b', 1, () => { this.#bate(Math.min(2, n + 1)); this.humor = 'bravo'; }); uma('v', 1.5, () => { som('vira'); this.#aro(q.luz, 1, .5, .3); });
    uma('e', 2, () => { som('bate', .9 + n * .25); this.trauma = .5 + n * .15; this.cacos.visible = true; const w = this.#atras(.4); g.clarao(p.x, p.y, p.z, 0xffffff, .6, .12); g.clarao(w.x, w.y, w.z, q.luz, 1.7 + n * .25, .45); this.#raios(q.luz, 1.6 + n * .25, .4); this.#aro(q.luz, 1.4 + n * .25, .6, .12); this.#aro(q.cor, 1.7 + n * .3, .8, .6); this.#onda(q.luz, 1.7 + n * .2, .7); g.p.solta({ x: p.x, y: p.y, z: p.z, n: 24 + n * 10, esp: .25, espY: .25, vel: 3.8, sobe: 1.1, peso: 1.6, tam: .12, vida: 1, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.1, q.brilha), gira: 8, freia: 1.6 }); voz(id, 'forte', 1.2); if (!this.b.rijo) this.b.gestar('crescer', .7); this.#nomeMenor(this.nomes[f], 1.05); });
    this.rapido = true; this.#corpo(t, dt); this.#materia(t, dt); this.#luzes(t, dt); this.rapido = false; this.#camera(s, dt, true); g.atualizar(dt);
  }
  /** Emenda sem corte: guarda a câmera de agora, que desliza até o plano novo. */
  #corte() { this.camA = this.camU; this.camM = 1; }
  // na linha inteira os valores da luz deslizam entre um elo e outro; na cena simples passam direto
  #suave(k, v, dt) { if (!this.elos) return v; const a = this.sv[k] ?? v; return this.sv[k] = a + (v - a) * (dt ? 1 - Math.exp(-(this.rapido && this.s > 1.95 ? 16 : 9) * dt) : 0); }
  /** Ponto logo atrás do corpo, visto da câmera: a luz contorna o Vinkou em vez de tapar. */
  #atras(d = .3) { return V3().copy(this.pos).sub(this.olho).normalize().multiplyScalar(d).add(this.pos); }
  // batida n: o poder chega no corpo
  #bate(n) {
    const f = [.62, .85, 1.25][n], p = this.pos, { q, g } = this, m = this.mola; som('bate', f); this.trauma = Math.min(1.1, .45 + n * .28); m.vy += 1.15 + n * .55; m.vam -= 5.5 + n * 2; m.vrx -= 5 + n * 2.5; this.a.u.uFlash.value = .55; voz(this.id, n === 0 ? 'ai' : n === 1 ? 'oi' : 'forte', 1.2); this.humor = n ? 'bravo' : 'dor';
    const w = this.#atras(); g.clarao(w.x, w.y, w.z, 0xffffff, .8 * f, .16); g.clarao(w.x, w.y, w.z, q.luz, 1.5 * f, .4); g.clarao(p.x, p.y - .2, p.z, q.luz, .4 * f, .16); this.#raios(q.luz, 1.15 * f, .3); this.#aro(q.luz, .85 * f, .5, .12); if (n) this.#aro(q.cor, .95 * f, .65, .55); if (n > 1) this.#aro(q.luz, 1.0 * f, .75, -.6); this.#onda(q.luz, 1.2 + n * .35, .55);
    g.p.solta({ x: p.x, y: p.y - .05, z: p.z, n: 14 + n * 10, esp: .16, espY: .14, vel: 3.6 * f, sobe: .5 * f, tam: .1, vida: .7, peso: 1.6, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.12, q.brilha), gira: 8, freia: 1.4 }); g.p.solta({ x: p.x, y: p.y, z: p.z, n: 10 + n * 7, vel: 4.6 * f, sobe: 1.5 * f, tam: .075, vida: .42, cor: [q.luz, q.cor], frame: F.faisca, freia: 4, gira: 9 });
  }
  #aro(cor, raio, dura, inc, chao) { const m = new THREE.Mesh(this.gAro ??= new THREE.TorusGeometry(1, .011, 8, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.set(inc, 0, inc * .7); m.position.copy(this.pos); if (chao) m.position.y = Y + .02; m.renderOrder = 8; return this.g.peca(m, dura, k => { const e = 1 - (1 - k) ** 3; m.scale.set(raio * e + .02, (raio * e + .02) * (1 - k), raio * e + .02); m.material.opacity = (1 - k) * .9; }), m; }
  /** Anel fino de luz correndo pelo chão do símbolo. */
  #onda(cor, raio, dura) { this.#aro(cor, raio, dura, 0, true); }
  #eventos(t) {
    const { q, g, id } = this, p = this.pos;
    this.#uma('des', .3, () => som('desenha')); this.#uma('acende', T.acende, () => { som('acende'); som('vinculo'); this.#onda(q.luz, 1.7, .8); g.p.solta({ x: 0, y: Y + .05, z: 0, n: 50, esp: .95, sobe: 1.3, tam: .1, vida: 1.1, espera: .2, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.2, q.brilha), gira: 4 }); this.a.gestar('olhar', .8); });
    T.golpes.forEach((b, n) => { this.#uma('j' + n, b - .75, () => som('junta', .7 + n * .25)); this.#uma('s' + n, b - T.solta, () => { som(id); this.#onda(q.luz, .8, .35); g.clarao(0, Y + .12, 0, q.luz, 1 + n * .3, .3); }); this.#uma('b' + n, b, () => this.#bate(n)); });
    this.#uma('vira', T.vira - .25, () => { som('vira'); this.#aro(q.luz, 1.1, .6, .3); this.#aro(0xffffff, .8, .5, -.4); g.clarao(p.x, p.y, p.z, q.luz, 1.3, .5); }); T.closes.forEach((c, n) => this.#uma('c' + n, c, () => { som('vira'); this.trauma = Math.max(this.trauma, .22); }));
    this.#uma('junta', T.junta, () => som('junta', 1.4)); this.#uma('estouro', T.estouro, () => {
      som('estoura'); this.trauma = 1.25; this.cacos.visible = true; const w = this.#atras(.4); g.clarao(p.x, p.y, p.z, 0xffffff, .8, .12); g.clarao(w.x, w.y, w.z, q.luz, 2.6, .5); this.#raios(q.luz, 2.2, .4); this.#aro(q.luz, 2.2, .7, .12); this.#aro(q.cor, 2.6, .9, .6); this.#onda(q.luz, 2.6, .9);
      g.p.solta({ x: p.x, y: p.y, z: p.z, n: 60, esp: .2, espY: .3, vel: 4.6, sobe: 1.2, peso: 1.6, tam: .13, vida: 1.2, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.1, q.brilha), gira: 8, freia: 1.6 }); g.brilhos(p.x, p.y, p.z, q.luz, 20, .6); });
    this.#uma('poder', T.nome - .3, () => { som(id); });
    this.#uma('nome', T.nome, () => { if (!this.b.rijo) this.b.gestar('crescer', 1.1); voz(id, 'forte', 1.5); this.trauma = .5; document.querySelector('#nomeE').classList.remove('menor'); this.ui.nomeGrande(this.novo + '!', this.velho ? `${this.velho} evoluiu!` : null, cores(id).c2, this.lento || this.L && 1.9 || (this.elos ? 3.3 : 2.5), true); this.#aro(q.luz, 1.7, .8, 0); this.#onda(q.luz, 2.2, .9); });
    this.#uma('final', 12.25, () => { if (!this.b.rijo) this.b.gestar('crescer', 1.1); som(id); this.trauma = .55; this.#aro(q.luz, 1.5, .9, .1); this.#aro(q.cor, 1.8, 1, .5); this.#onda(q.luz, 1.9, .9); const w = this.#atras(.5); g.clarao(w.x, w.y, w.z, q.luz, 2.2, .7); g.p.solta({ x: 0, y: p.y - .1, z: 0, n: 48, esp: .62, espY: .3, vel: 3.4, sobe: 1.6, peso: 1.8, tam: .13, vida: 1.1, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.12, q.brilha), gira: 7, freia: 1.7 }); });
    this.#uma('voz2', T.nome + 1.35, () => { voz(id, 'feliz', 1.2); });
  }
  #corpo(t, dt) {
    const { a, b, mola: m, k, k0 } = this, bate = T.golpes, rijo = b.rijo, [v0, v1] = this.rapido ? [5.8, 8] : [5.85, 7], velhoOn = t < (rijo ? v1 : T.vira), novoOn = rijo ? t > v0 : !velhoOn, R = curva([[5, .15], [6.2, .2], [T.vira, .225], [7, .23]], t) * (this.elos ? (this.tams[this.n] + this.tams[this.n + 1]) : 1);
    if (dt) { m.vy += (-m.y * 60 - m.vy * 7) * dt; m.y += m.vy * dt; m.vam += (-m.am * 240 - m.vam * 12) * dt; m.am = M.clamp(m.am + m.vam * dt, -.42, .42); m.vrx += (-m.rx * 90 - m.vrx * 8) * dt; m.rx += m.vrx * dt; }
    const flut = S(t * 1.9) * .025, surge = 1 - (1 - vai(0, .8, t)) ** 3, cai = t < T.estouro || this.rapido ? 0 : liso(T.estouro + .25, T.nome, t); this.pos.set(0, Y + MEIO + m.y * .45 + flut * (1 - cai) - (1 - surge) * .1 - cai * (MEIO - .52 - S(t * 1.9) * .015), 0);
    a.gr.visible = velhoOn; b.gr.visible = novoOn; const treme = this.trauma ** 2 * .02, aEnd = rijo ? this.tams[this.n + 1] * .8 / a.alt : k;
    // formas grandes não viram bola: uma faixa de luz sobe por elas, apaga a velha e deixa a nova no lugar, sem uma entrar na outra
    const varre = rijo && t > v0 && t < v1, faixa = varre ? M.lerp(-.62, .62, liso(v0, v1, t)) * this.tams[this.n + 1] * .8 : 0, corta = (v, e, lado) => v.u.uCorte.value.set(.5 + faixa / (v.alt * e), varre ? lado : 0);
    if (velhoOn) {
      const bolo = curva([[5.35, 0], [5.6, .34], [5.95, .12], [6.12, .62], [6.35, .45], [6.6, 1]], t), inc = liso(5, 6.6, t), e = M.lerp(k0, aEnd, inc) * (1 + .1 * S(vai(5.4, 5.8, t) * Math.PI) + .14 * S(vai(5.95, 6.35, t) * Math.PI)); a.u.uSil.value = liso(5.02, 5.45, t); a.u.uBorda.value = .55 * (1 - liso(6, 6.6, t)); a.u.uBolo.value = rijo ? 0 : bolo; corta(a, e, 1); a.u.uRaioB.value = R / e; a.gr.scale.setScalar(e); const du = a.rijo ? .25 : 1; // du: as grandes quase não amassam
      if (t > bate[0] - .1) { const n = bate.filter(x => t >= x).length, ten = Math.max(0, ...bate.map(x => t < x ? vai(x - .7, x, t) : 0)); a.pose = { y: 0, rx: m.rx * .22, rz: a.rijo ? 0 : treme * 6 * S(t * 61), amassa: (m.am - ten * .07 * (rijo ? 1 : 1 - bolo)) * du, braco: n ? .6 : ten * .5, asa: Math.min(.9, n * .3), asaF: .12 + n * .14, humor: t < bate[0] + .45 ? this.humor : 'bravo' }; } else a.pose = null; if (t < 2.9 && t > .9) a.humor = t < 1.9 ? null : 'feliz'; else a.humor = null;
      a.s.rumo = .12 * S(t * 1.1) * (1 - inc); a.atualizar(a.s, dt); a.eixo.position.y *= 1 - inc; a.gr.position.copy(this.pos); a.gr.position.y -= a.alt * e / 2; a.gr.position.x += S(t * 67) * treme; if (t < .4) a.gr.scale.multiplyScalar(.7 + .3 * surge);
    }
    if (novoOn) {
      const P = T.closes, bolo = curva([[T.vira, 1], [6.95, .86], [P[0] + .25, .58], [P[0] + .45, .64], [P[1], .5], [P[1] + .3, .26], [P[1] + .45, .32], [P[2], .22], [P[2] + .3, .06], [T.junta, 0], [9.45, -.08], [9.65, .04], [9.85, -.1], [10, .05], [10.12, 0]], t), e = this.k * (curva([[T.vira, .8], [9.25, .8], [9.38, .92], [9.5, .87], [9.63, 1], [9.75, .94], [9.88, 1.07], [T.estouro - .02, .98], [T.estouro + .1, 1.14], [T.estouro + .5, 1]], t)) * (this.elos && !this.rapido ? 1 + .07 * liso(9.9, 10.3, t) : 1);
      b.u.uBolo.value = rijo ? 0 : bolo; corta(b, e, -1); b.u.uRaioB.value = R / e; b.u.uSil.value = 1 - vai(T.estouro + .02, T.estouro + .3, t); b.u.uBorda.value = (rijo ? liso(6.2, 7.1, t) : liso(6.75, 7.1, t)) * (1 - .75 * liso(9.6, 10, t)); b.u.uRacha.value = vai(T.junta + .1, T.estouro, t) * (t < T.estouro ? 1 : 0); b.gr.scale.setScalar(e);
      b.pose = t < T.nome ? { rx: -.06 - .1 * vai(T.junta, T.estouro, t) * (t < T.estouro ? 1 : 0), amassa: m.am * (rijo ? .1 : .4) + (t > T.estouro ? (rijo ? .03 : .1) * Math.exp(-(t - T.estouro) * 3) : 0), braco: t > T.junta ? .7 : .2, asa: t > T.estouro ? .8 * (1 - liso(10.6, 11, t)) : t > T.junta ? .25 : 0, asaF: .15, rz: rijo ? 0 : treme * 5 * S(t * 61), humor: t > T.estouro && t < T.estouro + .3 ? 'dorme' : 'bravo' } : { y: S(t * 2) * .012, rx: -.07 - .05 * Math.exp(-Math.max(0, t - 12.25) * 2) * (t > 12.25 ? 1 : 0), ry: S(t * 1.3) * .07, amassa: S(t * 3) * .015, braco: .75 + .25 * S(t * 3), asa: .28 + .2 * S(t * 2.4), asaF: .3 }; // pose de herói: peito aberto, braços e asas prontos
      b.humor = t < T.nome + .9 ? 'bravo' : 'feliz';
      b.s.rumo = t < T.estouro || this.rapido ? 0 : (this.az || 0) * liso(T.estouro, T.nome, t) * .85; b.atualizar(b.s, dt); if (t < T.nome) b.eixo.position.y *= t < T.estouro ? 0 : liso(T.estouro, T.nome, t); b.gr.position.copy(this.pos); b.gr.position.y -= b.alt * e / 2; b.gr.position.x += S(t * 67) * treme * .6;
    }
    this.cacos.position.copy(this.pos); if (this.cacos.visible) { this.cacos.position.y = Y + MEIO; this.uc.uTam.value = this.elos ? .045 : .06; this.uc.uQ.value = (t - T.estouro) * (this.rapido ? 1.7 : 1); if (t > T.estouro + 2.2) this.cacos.visible = false; }
  }
  // caminho de cada pedaço: roda do símbolo -> centro -> sobe -> bate -> gira em volta -> estoura para fora
  #materia(t, dt) {
    const { j, id, O, mat: m } = this, P = this.pos, MD = j.modo, tt = this.uf.uTt.value;
    this.ped.forEach((p, i) => {
      const hit = T.golpes[p.g] + p.o * (p.g === 2 ? .55 : .16), sai = hit - T.solta, junta = sai - .62; let s = 0, x = 0, y = 0, z = 0, rx = 0, ry = p.a + tt * j.gira * (p.b - .3), rz = 0;
      if (t > junta && t < sai) { const k = vai(junta, sai, t), r = (1.0 - k * k * .86), a = p.a + k * 2.2; x = C(a) * r; z = S(a) * r; y = Y + .06 + .1 * S(k * Math.PI); s = j.tam * liso(0, .3, k) * .8; }
      else if (t >= sai && t < hit) { const k = vai(sai, hit, t), kk = MD === 7 ? (Math.floor(k * 5) + M.smoothstep(k * 5 % 1, .4, 1)) / 5 : MD === 6 ? Math.sqrt(k) * .5 + k * .5 : k ** 1.5; let r = j.raio * (.55 + .7 * p.b) * (1 - kk * .55), a = p.a + kk * j.voltas * TAU; if (MD === 4) { const w = Math.floor(t * 28 + p.c * 9); a += S(w * 12.9 + i) * 1.4; r *= 1 + .7 * S(w * 7.7 + i); } if (MD === 9) r *= 1 + .4 * S(kk * 7 + p.c * 6); x = C(a) * r; z = S(a) * r; y = M.lerp(Y + .06, P.y, kk); s = j.tam * (.85 + .5 * p.c); }
      else if (t >= hit && t < T.estouro) { // agarrado nele: abre com a pancada e volta a girar
        const d = t - hit, e = Math.exp(-d * 5), perto = 1 - .14 * liso(6, 6.6, t) + .5 * liso(6.95, 7.1, t) * (1 - liso(9.2, 9.35, t)) - .4 * vai(T.junta + .1, T.estouro, t) ** 2, r = (.33 + .10 * p.b) * perto * (1 + 1.1 * (1 - Math.exp(-d * 18)) * e), v = (1.6 + p.c * 1.4) * (1 + liso(5, 6.4, t) * 1.8), a = p.a + d * v * (MD === 3 || MD === 7 ? .6 : 1) + tt * .2, h = MD === 7 ? (Math.floor(p.d * 3) - 1) * .7 : p.d * 1.7 - .85; const c = Math.sqrt(Math.max(.05, 1 - h * h)); x = C(a) * r * c; z = S(a) * r * c; y = P.y + h * r * 1.05 + S(d * 3 + p.c * 6) * .02; s = j.tam * (.5 + .28 * p.c); const fr = S(this.az || 0) * x + C(this.az || 0) * z; s *= (1 - .9 * M.smoothstep(fr / r, -.05, .45) * (1 - .55 * e)) * (1 - .3 * liso(6.9, 7.1, t)); }
      else if (t >= T.estouro) { const d = t - T.estouro, v = 1.4 + p.b * 2.2, h = p.d * 1.6 - .6, f = v * (1 - Math.exp(-2 * d)) / 2; x = C(p.a) * (.25 + f); z = S(p.a) * (.25 + f); y = Y + MEIO + h * (.25 + f) - .5 * d * d * (MD === 3 || MD === 7 ? 2.2 : MD === 5 || MD === 2 || MD === 6 ? .25 : .8); s = j.tam * .75 * (1 - vai(.8, 1.7, d + p.c * .4)); }
      if (t > T.nome - .55 && i % 2 && !this.rapido) { // coroa: a matéria sobe de novo da borda do símbolo, agora obedecendo a ele
        const d = t - T.nome + .55, k = (d * (.42 + .16 * p.c) + p.d) % 1, a = p.a + d * (MD === 3 || MD === 7 ? .5 : 1.1) + k * j.voltas * .8, r = .66 + .10 * p.b + (MD === 9 || MD === 5 ? .1 * S(k * 6 + i) : 0); const fz = C(a) * S(this.az || 0) + S(a) * C(this.az || 0); x = C(a) * r; z = S(a) * r; y = Y + .02 + k * (.95 - .45 * M.smoothstep(fz, -.3, .5)); s = j.tam * .85 * S(k * Math.PI) ** .6 * liso(0, .5, d) * (1 - .45 * M.smoothstep(fz, 0, .7)); }
      // direção: chama, gota e cristal apontam para onde sobem; o resto roda
      if (MD === 0 || MD === 8) { rz = S(t * 7 + i) * .3; if (MD === 8) { ry = this.az || 0; rz = tt * .8 + i; } } else if (MD === 1) { rz = S(t * 3 + i) * .4; } else if (MD === 3) { rx = tt * 3 * p.b + i; rz = tt * 2.3 * p.c; } else if (MD === 4 || MD === 9) { rz = S(t * 6 + i) * .7; ry = (this.az || 0) + S(t * 3 + i) * .8; } else if (MD === 7) { rx = p.c > .5 ? Math.PI / 2 : 0; ry = p.a; rz = tt * 4 * (i % 2 ? 1 : -1); } else { rx = S(t * 2.6 + i) * .8; rz = S(t * 2.1 + i * 2) * .9; }
      if (this.rapido && t >= T.estouro) s *= 1 - .95 * M.smoothstep((S(this.az || 0) * x + C(this.az || 0) * z) / Math.hypot(x, z), -.15, .35); // a frente fica livre para ver a forma nova
      if (this.rapido) s *= (p.g < 2 ? liso(0, .45, this.s) : 1) * (1 - liso(2.45, 2.95, this.s));
      O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(Math.max(1e-4, s * this.sm)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
    }); m.instanceMatrix.needsUpdate = true; m.visible = t > 1.9 && this.sm > .01;
    const sobe = this.uf.uForca.value; this.longes.forEach((l, i) => { l.a += l.v * dt * .5; l.y += dt * (.12 + l.v * 2 + sobe * 1.4) * (MD === 6 ? -.6 : 1); if (l.y > 5.5) l.y -= 10; if (l.y < -4.5) l.y += 10; O.position.set(C(l.a) * l.r, Y + l.y + .5, S(l.a) * l.r); O.rotation.set(MD === 0 ? 0 : l.e + t * l.w, l.e, MD === 0 ? S(t + i) * .2 : t * l.w * .6); O.scale.setScalar(l.s * Math.min(1, (5.5 - Math.abs(l.y - .5)) * .8)); O.updateMatrix(); this.longe.setMatrixAt(i, O.matrix); }); this.longe.instanceMatrix.needsUpdate = true;
  }
  #luzes(t, dt) {
    const s = this.us, { q, g, j } = this, G = T.golpes, carga = Math.max(...G.map(b => vai(b - .8, b - T.solta, t) * (1 - vai(b - T.solta + .05, b + .15, t))), t > T.junta ? vai(T.junta, T.estouro, t) * (1 - vai(T.estouro, T.estouro + .2, t)) : 0); let forca = curva([[0, .05], [2, .12], [2.4, .4], [5, .8], [7, .75], [9.2, .8], [10, 1.2], [10.6, .55], [13, .45]], t) * (this.rapido ? .75 + this.n * .15 : 1); forca = this.#suave('forca', forca, dt); this.uf.uForca.value = forca;
    s.uDes.value = vai(.35, 1.85, t); s.uAneis.value = vai(.2, 1.7, t) * 1.05; s.uAceso.value = t < T.acende ? 0 : .8 + .5 * Math.exp(-(t - T.acende) * 4) + carga * .3; s.uCarga.value = carga; s.uAng.value = (this.az || 0) + .16 * S(t * .6); const tm = this.#suave('tm', this.rapido ? .8 : curva([[2.4, 1], [3.2, .84], [10, .84], [10.8, .62]], t), dt); this.disco.scale.setScalar(1.02 * tm); this.folhas.forEach((f, i) => { f.position.y = Y + i * (.028 + carga * .05); f.material.uniforms.uOp.value = f.userData.op * (1 - .45 * (this.op || 0)); f.scale.setScalar((1 + (i ? carga * .05 * i : 0)) * tm); });
    this.ut.uOp.value = curva([[2, 0], [3, .1], [5, .35], [6.5, .6], [9.2, .5], [10, .8], [10.6, .1], [13, .06]], t); this.uf.uRaios.value = curva([[9.9, 0], [10.3, 1], [11, .8], [13.5, .65]], t); if (this.elos) { this.ut.uOp.value = this.#suave('tunel', this.ut.uOp.value, dt); this.uf.uRaios.value = this.#suave('raios', this.uf.uRaios.value * (this.rapido ? .7 : 1.15), dt); }
    // feixe: a frente sobe, bate e o rabo vem atrás; no terceiro golpe fica ligado até ele virar luz
    let topo = 0, pe = 0, op = 0; for (let n = 0; n < 3; n++) { const b = G[n], sai = b - T.solta; if (t >= sai) { topo = vai(sai, b, t) ** 1.4; pe = n < 2 ? vai(b + .1, b + .5, t) : 0; op = [.7, .9, 1.1][n]; if (n === 2) op *= 1 - liso(6.5, 7, t); } } if (t > T.junta) { topo = vai(T.junta, 9.5, t); pe = 0; op = .85 * (1 - vai(T.estouro - .1, T.estouro + .15, t)); }
    this.op = Math.min(1, op) * (1 - pe); const larg = [.75, .95, 1.25][Math.max(0, G.filter(b => t >= b - T.solta).length - 1)]; for (const [f, w, o] of [[this.fx, .17, 1], [this.fx2, .075, .6]]) { f.m.visible = op > .01; f.k.uTopo.value = topo * 1.1; f.k.uPe.value = pe * 1.1 - .12; f.k.uOp.value = op * o; f.k.uRaio.value = w * larg * (1 + .06 * S(t * 31)); f.m.scale.y = this.pos.y - Y - .02; }
    { let k = -1, n = 0; G.forEach((b, i) => { if (t >= b - T.solta && t < b) { k = vai(b - T.solta, b, t); n = i; } }); for (const c of [this.cab, this.cab2]) { c.visible = k >= 0; if (k < 0) continue; c.position.set(0, Y + .05 + (this.pos.y - Y - .1) * k ** 1.4, 0); c.scale.setScalar((c === this.cab ? .5 : .75) * (.8 + n * .25)); c.material.color.set(q.luz); c.material.rotation = t * 9; } }
    const ca = curva([[4.95, 0], [5.1, .9], [6, .75], [6.8, .85], [7.05, .0], [9.25, 0], [9.9, .5], [10, 0]], t), cr = curva([[5, .3], [6.6, .34], [7, .5], [9.3, .5], [10, .36]], t); this.casca.m.visible = ca > .01; this.casca.k.uOp.value = ca * .8; this.casca.m.position.copy(this.pos); this.casca.m.scale.setScalar(cr * (1 + .04 * S(t * 23))); this.casca.m.rotation.y = t * 1.5;
    this.baixo.intensity = (t < T.acende ? vai(.4, 2, t) * .5 : 1.3 + carga * 3) * (j.modo === 8 || j.modo === 6 ? .6 : 1); this.contra.intensity = 1.2 + forca * 1.8; this.sol.intensity = curva([[0, 1.3], [2, 1.7], [10, 1.8], [10.8, 2.5]], t);
    if (!dt) return; const chance = n => Math.random() < n * dt * 60;
    if (t < 2 && t > .3 && chance(.6)) { const a = (vai(.35, 1.85, t) * 1.12 - .5) * TAU + s.uAng.value, r = rnd(.2, .8); g.p.solta({ x: S(a) * r, y: Y + .05, z: -C(a) * r, sobe: .5, tam: .07, vida: .6, cor: [q.luz, 0xffffff], frame: F.faisca, gira: 4 }); }
    if (carga > .05 && t < 5 && chance(.9)) { const a = Math.random() * TAU; g.p.solta({ x: C(a) * 1.15, y: Y + rnd(.03, .3), z: S(a) * 1.15, n: 2, tam: .09, vida: .42, cor: [q.cor, q.luz], frame: Math.random() < .6 ? q.det : F.faisca, adit: Math.max(.25, q.brilha), puxa: { x: 0, y: Y + .08, z: 0 }, gira: 5 }); }
    if (op > .3 && chance(.9)) { const y = Math.random() * topo; g.p.solta({ x: 0, y: Y + y * MEIO, z: 0, n: 2, esp: .16 * larg, vel: .25, sobe: 1.6, tam: .1, vida: .45, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.2, q.brilha), gira: 5 }); }
    if (chance(.35 + forca * .3)) g.p.solta({ x: 0, y: Y + rnd(-.8, 1.6), z: 0, esp: 2.6, sobe: .3 + forca * .8, tam: rnd(.03, .09), fim: .8, vida: 2, cor: [q.cor, q.luz], frame: Math.random() < .4 ? q.det : F.bola, adit: Math.max(.3, q.brilha), alfa: .7, gira: 1, freia: .1 });
    if (t > T.junta && t < T.estouro && chance(.9)) g.juntar(this.pos.x, this.pos.y, this.pos.z, this.id, 2, 1.1); if (t > T.nome - .3 && !this.rapido && this.sm === 1 && chance(.7)) { const a = Math.random() * TAU, r = rnd(.5, .66); g.p.solta({ x: C(a) * r, y: Y + .05, z: S(a) * r, sobe: 1.5, tam: .14, vida: .9, cor: [q.cor, q.luz], frame: q.det, adit: Math.max(.12, q.brilha), gira: 4, freia: .5 }); }
  }
  // ---------- câmera: planos [início, fim, de{}, até{}] (az = volta, el = altura do olhar, d = distância, y = para onde olha, x = para o lado) ----------
  #camera(t, dt, elo = false, planos = null) {
    const B = MEIO, L = planos || (elo ? PLANOS_ELO(B) : PLANOS(B)); let p = L[0]; for (const x of L) if (t >= x[0]) p = x; const k0 = vai(p[0], p[1], t), k = p[4] === 'reto' ? k0 : M.smoothstep(k0, 0, 1), v = n => M.lerp(p[2][n] ?? 0, p[3][n] ?? p[2][n] ?? 0, k); let c5 = [v('az'), v('el'), v('d'), v('y'), v('x')];
    if (elo && this.n % 2) c5[0] *= -1; if (this.camM > 0) { this.camM = Math.max(0, this.camM - dt / .55); if (this.camA) { const m = 1 - M.smootherstep(this.camM, 0, 1), a = this.camA; c5 = c5.map((x, i) => { let y = a[i]; if (!i) y = x + Math.atan2(S(y - x), C(y - x)); return M.lerp(y, x, m); }); } } this.camU = c5;
    const [az, el, d0, y0, lx] = c5; this.az = az; const estreito = Math.max(1, 1.5 / this.cam.aspect), d = d0 * estreito, ty = Y + y0 + (this.elos && !elo ? .035 * (planos ? 0 : liso(10, 11, t)) : 0);
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const tr = Math.min(1, this.trauma) ** 2 * .035 * Math.min(1, d / 1.6), sx = S(t * 71) * tr + S(t * 113 + 1) * tr * .5, sy = S(t * 83 + 2) * tr + S(t * 127) * tr * .5, c = this.cam;
    this.alvo.set(C(az) * lx + sx * .5, ty + sy, -S(az) * lx); c.position.set(this.alvo.x + S(az) * C(el) * d + C(az) * sx, ty + S(el) * d + sy, this.alvo.z + C(az) * C(el) * d - S(az) * sx); this.olho.copy(c.position); if (this.W !== 1) { const m = q => { q.x *= this.W; q.z *= this.W; q.y = Y + (q.y - Y) * this.W; }; m(c.position); m(this.alvo); } c.lookAt(this.alvo); c.updateMatrixWorld(); this.uf.uOlho.value.copy(this.alvo).sub(c.position).normalize();
  }
}
const PLANOS = B => [
  [0, 2.35, { az: -.45, el: .84, d: 3.1, y: .5 }, { az: -.2, el: .68, d: 2.75, y: .52 }],
  [2.35, 3.45, { az: -.2, el: .68, d: 2.75, y: .52 }, { az: -.05, el: .42, d: 2.2, y: .62 }],
  [3.45, 4.45, { az: .8, el: .2, d: 2.1, y: .62 }, { az: .6, el: .12, d: 1.85, y: .68 }, 'reto'],
  [4.45, 5.35, { az: -.15, el: .5, d: 2.45, y: .56 }, { az: 0, el: .36, d: 2.05, y: .66 }, 'reto'],
  [5.35, 7, { az: 0, el: .36, d: 2.05, y: .66 }, { az: TAU * .95, el: .06, d: 1.12, y: B }],
  [7, 7.75, { az: -.5, el: .1, d: .74, y: B + .1 }, { az: -.12, el: .02, d: .6, y: B + .1 }, 'reto'],
  [7.75, 8.5, { az: 1.15, el: -.05, d: .85, y: B - .02, x: .05 }, { az: .7, el: .1, d: .72, y: B - .02, x: .08 }, 'reto'],
  [8.5, 9.25, { az: Math.PI - .9, el: .3, d: .95, y: B }, { az: Math.PI + .15, el: .12, d: .85, y: B }, 'reto'],
  [9.25, 10, { az: -.45, el: -.1, d: 1.35, y: B - .02 }, { az: -.05, el: .04, d: 1.75, y: B - .06 }],
  [10, 11, { az: -.05, el: .06, d: 2.0, y: B - .08 }, { az: .2, el: .42, d: 2.05, y: .57 }],
  [11, 14.4, { az: .2, el: .42, d: 2.05, y: .57 }, { az: .38, el: .36, d: 1.76, y: .585 }],
];
// câmera de um elo rápido: chega, dá uma volta inteira durante a silhueta e para de frente para a forma nova
const PLANOS_ELO = B => [
  [0, 1.05, { az: .35, el: .4, d: 2.2, y: .62 }, { az: .12, el: .3, d: 1.95, y: .7 }],
  [1.05, 2.02, { az: .12, el: .3, d: 1.95, y: .7 }, { az: TAU - .1, el: .12, d: 1.38, y: B - .02 }],
  [2.02, 3, { az: -.1, el: .12, d: 1.42, y: B - .03 }, { az: .14, el: .24, d: 1.7, y: .87 }],
];
