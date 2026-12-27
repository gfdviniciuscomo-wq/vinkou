import * as THREE from 'three';
import { sorteio } from '../regras/ruido.js';
import { NIVEL_LAGO, LAGO } from '../regras/terreno.js';
import { U, GLSL, linear, tela, remendar } from './materiais.js';

export const NEVOA = 0xbfe3f2;
export function criarCeu() {
  const G = new THREE.Group();
  const dom = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: GLSL + `varying vec3 d; void main(){ vec3 n=normalize(d); float h=max(n.y,0.);
      vec3 c=mix(${linear(NEVOA)},${linear(0x7ccbf3)},smoothstep(0.,.22,h)); c=mix(c,${linear(0x3f93e6)},smoothstep(.12,.8,h));
      float s=max(dot(n,uSol),0.); c+=vec3(1.,.82,.5)*(pow(s,9.)*.16+pow(s,90.)*.3); c=mix(c,vec3(1.35,1.28,1.1),smoothstep(.9988,.9993,s));
      vec2 q=n.xz/(h+.18); float f=rdf(q*vec2(1.6,4.2)+vec2(uTempo*.006,0.)); c=mix(c,vec3(1.),smoothstep(.52,.86,f)*smoothstep(.1,.45,h)*.3);
      c=mix(c,cinza(c)*.96,uCeuCinza);
      if(uIlha>.002){ vec3 e=mix(${linear(0x3a2860)},${linear(0x170d38)},smoothstep(0.,.55,h)); float w=rdf(q*vec2(1.1,2.2)+vec2(uTempo*.012,7.)); e=mix(e,${linear(0x6a3fa8)},smoothstep(.45,.8,w)*smoothstep(.02,.3,h)*.55); float lu=dot(n,normalize(vec3(-.35,.42,.84))); e+=vec3(.62,.45,.95)*pow(max(lu,0.),60.)*.45; e=mix(e,vec3(.93,.88,1.),smoothstep(.9966,.9972,lu)); e+=vec3(.8,.75,1.)*step(.985,rd(q*34.))*smoothstep(.2,.6,h)*.6; c=mix(c,e,uIlha); }
      gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  dom.renderOrder = -10; dom.frustumCulled = false; G.add(dom);
  // nuvens pintadas: bolas de luz por cima de bolas de sombra
  const r = sorteio(88), nuvem = i => tela(512, 256, (c, w, h) => {
    const b = [], n = 15 + i * 2; for (let k = 0; k < n; k++) { const t = k / (n - 1) * 2 - 1, alt = (1 - t * t) * (.55 + r() * .5); b.push([w / 2 + t * w * .36, h * .74 - alt * h * .36, 22 + alt * 46 + r() * 10]); }
    b.sort((p, q) => p[1] - q[1]);
    c.beginPath(); for (const [x, y, q] of b) { c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); } c.rect(w * .15, h * .66, w * .7, h * .13); c.save(); c.clip();
    let g = c.createLinearGradient(0, h * .15, 0, h * .85); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f3f8ff'); g.addColorStop(1, '#a9c8ec'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, q] of b) { g = c.createRadialGradient(x + q * .3, y - q * .42, q * .1, x, y, q * 1.02); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
    c.restore(); c.globalCompositeOperation = 'destination-in'; g = c.createLinearGradient(0, h * .6, 0, h * .82); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  const mats = [0, 1, 2, 3].map(i => new THREE.MeshBasicMaterial({ map: nuvem(i), transparent: true, depthWrite: false, fog: false, toneMapped: false })), nuvens = new THREE.Group();
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + r() * .25, d = 760, e = .1 + r() * .3, s = 170 + r() * 170, m = new THREE.Mesh(new THREE.PlaneGeometry(1, .5), mats[i % 4]); m.position.set(Math.cos(a) * d, d * e, Math.sin(a) * d); m.scale.set(s * (r() < .5 ? -1 : 1), s, 1); m.material.side = THREE.DoubleSide; m.lookAt(0, 0, 0); m.renderOrder = -9; nuvens.add(m); }
  G.add(nuvens);
  G.userData.tick = (dt, cam) => { const k = 1 - U.uCeuCinza.value * .2, i = U.uIlha.value; for (const m of mats) { m.color.setRGB(k * (1 - i * .68), k * (1 - i * .78), k * (1.02 - i * .5)); m.opacity = 1 - i * .35; } nuvens.rotation.y += dt * .0016; G.position.set(cam.position.x, 0, cam.position.z); };
  return G;
}

export function criarAgua() {
  const G = new THREE.Group();
  const mat = (nivel, lago) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true,
    vertexShader: GLSL + '#include <fog_pars_vertex>\nvarying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y+=(sin(w.x*.35+uTempo*1.1)+sin(w.z*.42+w.x*.12+uTempo*.9))*' + (lago ? '.015' : '.05') + '; p=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: GLSL + `#include <common>\n#include <fog_pars_fragment>\nvarying vec3 p; void main(){
      float prof=max(abs(p.x),abs(p.z))<149.||naIlha(p.xz)? ${nivel.toFixed(2)}-alturaEm(p.xz) : 8.; if(prof<-.12) discard;
      vec2 q=p.xz; float t=uTempo; vec3 V=cameraPosition-p; float dist=length(V); V/=dist;
      float a=rdf(q*.5+vec2(t*.22,t*.13)), b=rdf(q*.85-vec2(t*.17,-t*.2)); float ex=.25; float a2=rdf(q*.5+vec2(t*.22+ex,t*.13)), b2=rdf(q*.85-vec2(t*.17,-t*.2-ex));
      float calma=1./(1.+dist*.02); vec3 n=normalize(vec3((a-a2)*1.4*calma,1.,(b-b2)*1.4*calma));
      vec3 raso=${linear(lago ? 0x7fe3d6 : 0x86ecdc)}, meio=${linear(lago ? 0x38b3c8 : 0x35bfd6)}, fundo=${linear(lago ? 0x2585b8 : 0x2a86cf)};
      vec3 c=mix(raso,meio,smoothstep(.05,1.1,prof)); c=mix(c,fundo,smoothstep(.9,${lago ? '2.8' : '6.5'},prof));
      c*=.93+.16*smoothstep(.3,.75,a*.5+b*.5);
      float fr=pow(1.-max(dot(n,V),0.),4.); vec3 R=reflect(-V,n); vec3 ceu=mix(${linear(NEVOA)},${linear(0x5fb2f0)},smoothstep(0.,.6,R.y)); c=mix(c,ceu,fr*.62);
      // riscos de luz de desenho
      float cr=abs(a-b); float traco=smoothstep(.022,.006,cr)*smoothstep(.45,.62,rd(q*.18+t*.05)); c+=traco*vec3(.55,.6,.55)*calma*smoothstep(.3,1.,prof);
      float sol=pow(max(dot(R,uSol),0.),240.); c+=vec3(1.,.93,.75)*smoothstep(.15,.6,sol)*.9;
      // espuma na beira
      float on=sin(prof*${lago ? '16.' : '5.5'}-t*1.3+a*5.)*.5+.5; float larg=${lago ? '.16' : '.62'}; float esp=smoothstep(larg,0.,prof+(b-.5)*larg*.9)*.95; esp=max(esp,smoothstep(.72,.86,on)*smoothstep(larg*2.6,larg*.4,prof)*smoothstep(.38,.55,b)*${lago ? '.4' : '.85'});
      vec2 jd=q-uJog.xz; float jr=length(jd); float mol=step(uJog.y,${nivel.toFixed(2)}-.04)*smoothstep(.8,.86,sin(jr*9.-t*7.)*.5+.5)*smoothstep(1.7,.35,jr); esp=max(esp,mol*.7);
      c=mix(c,vec3(1.),clamp(esp,0.,1.));
      c=vazio(c,p);
      float al=clamp(smoothstep(-.04,.9,prof)*.66+.2+fr*.4,0.,.95); al=max(al,esp); al*=smoothstep(-.12,.02,prof);
      gl_FragColor=vec4(c,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`,
  });
  const mar = new THREE.Mesh(new THREE.CircleGeometry(880, 96).rotateX(-Math.PI / 2), mat(0, false)); mar.position.y = 0;
  const perto = new THREE.PlaneGeometry(320, 320, 90, 90).rotateX(-Math.PI / 2);
  // mar longe = coroa; mar perto = malha com ondas
  const anel = new THREE.RingGeometry(159, 880, 72, 1).rotateX(-Math.PI / 2); mar.geometry = anel; const m2 = new THREE.Mesh(perto, mar.material);
  const lago = new THREE.Mesh(new THREE.CircleGeometry(36, 40).rotateX(-Math.PI / 2), mat(NIVEL_LAGO, true)); lago.position.set(LAGO.x, NIVEL_LAGO, LAGO.z);
  mar.renderOrder = m2.renderOrder = 1; lago.renderOrder = 2; mar.frustumCulled = m2.frustumCulled = false; G.add(mar, m2, lago);
  // ilhas ao longe, só para dar vontade de explorar
  const r = sorteio(12), im = remendar(new THREE.MeshLambertMaterial({ color: 0x7fb98a }), { chave: 'ilha' });
  for (const [a, d, s] of [[.7, 560, 60], [1.05, 640, 40], [2.5, 600, 75], [-.35, 620, 52], [3.35, 580, 38]]) for (let k = 0; k < 4; k++) { const g = new THREE.SphereGeometry(1, 18, 9, 0, 6.3, 0, 1.6), m = new THREE.Mesh(g, im); m.position.set(Math.cos(a) * d + (r() - .5) * s * 1.6, -3, Math.sin(a) * d + (r() - .5) * s * 1.6); m.scale.set(s * (.5 + r() * .5), s * (.25 + r() * .5), s * (.5 + r() * .5)); G.add(m); }
  return G;
}
