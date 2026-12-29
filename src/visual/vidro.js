// Os materiais da Ilha dos Espelhos: cristal, vidro, espelho e a areia de vidro. Todos usam o mesmo céu (CEU_E, em praia.js): é isso que faz tudo combinar sem gastar com reflexo de verdade.
import * as THREE from 'three';
import { ESPELHOS, ARENA_E, GRADE_E, PASSAGEM_E, distTrilhaE, distPocaE, capimE } from '../regras/espelhos.js';
import { PASSO } from '../regras/terreno.js';
import { U, GLSL, linear, remendar, RELEVO } from './materiais.js';
import { CEU_E } from './praia.js';

/** Cristal: faces retas, luz por dentro, o céu na beirada e um fio de arco-íris. */
export function cristal({ brilho = .34 } = {}) {
  return remendar(new THREE.MeshLambertMaterial({ vertexColors: true }), { vivo: true, chave: 'cristalE' + brilho, cabFrag: CEU_E, frag: { opaque_fragment: `={ vec3 V=normalize(cameraPosition-vPosM), n=normalize(inverseTransformDirection(normal,viewMatrix)); float nv=max(dot(n,V),0.), f=pow(1.-nv,2.4); vec3 r=reflect(-V,n); r.y=abs(r.y)*.9+.06; vec3 d=refract(-V,n,.72);
    float veio=smoothstep(.62,.9,rdf(vPosM.xz*1.3+vPosM.y*vec2(.9,-.7)+d.xy*1.8)); float raio=.5+.5*sin(dot(vPosM,vec3(2.1,3.7,1.3))+d.x*7.); vec3 dentro=diffuseColor.rgb*(.62+.4*raio*raio)+perola(d.x*.6+d.y*.9+vPosM.y*.05)*.10;
    outgoingLight=mix(outgoingLight*.62+dentro*${brilho.toFixed(2)},ceuE(r),.16+.62*f)+vec3(1.)*veio*.16+perola(nv*1.6+vPosM.y*.12)*f*.16; float cint=pow(max(dot(reflect(-V,n),uSol),0.),40.); outgoingLight+=vec3(1.,.95,.86)*cint*.7; }\n#include <opaque_fragment>` } });
}
/** Vidro transparente: quase some de frente e brilha de lado. A cor vem dos pontos. */
export const vidro = (corpo = .5) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec3 color; varying vec3 vC,vP,vN; void main(){ vC=color; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: GLSL + CEU_E + `varying vec3 vC,vP,vN; void main(){ vec3 V=normalize(cameraPosition-vP), n=normalize(vN); float f=pow(1.-abs(dot(n,V)),2.2); vec3 r=reflect(-V,n); r.y=abs(r.y); vec3 c=mix(vC*1.08,ceuE(r),.1+.6*f)+perola(f*1.4+vP.y*.2)*f*.14; float s=pow(max(dot(reflect(-V,n),uSol),0.),70.), j=smoothstep(.74,.8,n.y*.6+n.x*.5)*smoothstep(.95,.88,n.y*.6+n.x*.5); c+=s+j*.28; gl_FragColor=vec4(c,clamp(${corpo.toFixed(2)}+.5*f+s+j*.35,0.,.97));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
/** Espelho de pé: mostra o céu, com um risco de luz que passa. */
export const espelho = () => new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP,vN; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: GLSL + CEU_E + `varying vec3 vP,vN; varying vec2 vU; void main(){ vec3 V=normalize(cameraPosition-vP), n=normalize(vN); vec3 r=reflect(-V,n); float chao=smoothstep(.02,-.06,r.y); r.y=abs(r.y); vec3 c=mix(ceuE(r),${linear(0xdcc6dc)}*(.8+.3*rd(vec2(atan(r.x,r.z)*9.,r.y*8.))),chao*.75)*vec3(.93,.97,1.02); float x=vU.x+vU.y*.7; c+=smoothstep(.10,.0,abs(fract(x-uTempo*.07)-.5)*1.)*.20; c+=smoothstep(.36,.5,length(vU-.5))*.14; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });

/** O chão da ilha: areia de vidro que cintila, trilha de pedrinhas polidas, poças-espelho, o salão e a falésia de cristal. */
export function chaoDeVidro() {
  const E = ESPELHOS, nx = E.nx + 1, nz = E.nz + 1, P = new Float32Array(nx * nz * 3), N = new Float32Array(nx * nz * 3), K = new Float32Array(nx * nz * 3), I = [], v = new THREE.Vector3(), g = (i, j) => GRADE_E[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 3) { const x = E.x0 + i * PASSO, z = E.z0 + j * PASSO; P.set([x, g(i, j), z], k); v.set(g(i - 1, j) - g(i + 1, j), 2 * PASSO, g(i, j - 1) - g(i, j + 1)).normalize().toArray(N, k); K.set([Math.max(0, 1 - distTrilhaE(x, z) / 3.2), Math.min(6, distPocaE(x, z)), capimE(x, z)], k); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (Math.max(GRADE_E[a], GRADE_E[a + 1], GRADE_E[a + nx], GRADE_E[a + nx + 1]) < -7.5) continue; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const geo = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['aMapa', K]]) geo.setAttribute(n, new THREE.BufferAttribute(a, 3)); geo.setIndex(I);
  const mat = remendar(new THREE.MeshLambertMaterial(), { chave: 'areiaDeVidro', vivo: true, cabVert: 'attribute vec3 aMapa; varying vec3 vMp;\n', cabFrag: CEU_E + RELEVO + 'varying vec3 vMp; float espE=0.,lisE=0.,altE=0.; vec3 refE=vec3(0.),facE=vec3(0.,1.,0.);\n', vert: { begin_vertex: 'vMp=aMapa;' }, frag: {
    color_fragment: `
      vec2 p=vPosM.xz; float y=vPosM.y+uFundo, dist=distance(vPosM,cameraPosition), n1=rdf(p*.21), n2=rdf(p*1.7+9.); vec3 nM=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)), V=normalize(cameraPosition-vPosM);
      vec3 c=mix(${linear(0xf8e0cf)},${linear(0xdcc4e4)},smoothstep(.3,.66,n1)); c=mix(c,${linear(0xb4d2ee)},smoothstep(.48,.74,rdf(p*.11+31.))*.8); c=mix(c,${linear(0xbfe6e2)},vMp.b*.5);
      float on=sin((p.x*.8+p.y*1.7)*1.5+n1*13.+rd(p*.5)*3.); altE=on*.5+n2*.6; c*=.89+.075*on*smoothstep(50.,14.,dist)+.05*(n2-.5);
      // trilha: pedrinhas de vidro polido
      float tr=smoothstep(.36,.56,vMp.r+(n2-.5)*.42); if(tr>.01){ vec2 q=p*2.1, i=floor(q); float m1=9.,m2=9.,id=0.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 o=vec2(a,b), h=vec2(textureLod(uRuido,(i+o+.5)/128.,0.).r,textureLod(uRuido,(i+o+37.5)/128.,0.).r); float d=length(o+h*.8+.1-(q-i)); if(d<m1){ m2=m1; m1=d; id=h.x; } else if(d<m2) m2=d; } float junta=smoothstep(.03,.17,m2-m1); vec3 s=id<.33?${linear(0x9edfe0)}:id<.62?${linear(0xf7ead6)}:id<.84?${linear(0xc8b6ee)}:${linear(0xf5bcd2)}; s*=.86+.3*smoothstep(.55,.0,m1); c=mix(c,mix(${linear(0xcdb9d2)},s,junta),tr); lisE=tr*junta*.35; altE=mix(altE,junta*1.2,tr); }
      // areia molhada na beira
      float mo=smoothstep(.95,.25,y+(n1-.5)*.5); c*=mix(vec3(1.),vec3(.72,.76,.86),mo); lisE=max(lisE,mo*.55*smoothstep(-.3,.2,y));
      // falésia e barrancos: colunas de cristal
      float ro=smoothstep(.84,.70,nM.y+(n1-.5)*.12); if(ro>.01){ facE=normalize(cross(dFdx(vPosM),dFdy(vPosM))); if(dot(facE,V)<0.) facE=-facE; vec2 w=abs(facE.x)>abs(facE.z)?vPosM.zy:vPosM.xy; float co=w.x*.62+rd(vec2(floor(w.x*.62),3.))*.5, cel=rd(vec2(floor(co)*7.3,floor(w.y*.16+rd(vec2(floor(co),9.))*4.))), bd=smoothstep(.0,.07,min(fract(co),1.-fract(co))); vec3 k=mix(${linear(0x7f9be2)},${linear(0xa88fe6)},smoothstep(.2,.8,cel)); k=mix(k,${linear(0xf0a8cf)},smoothstep(.62,.95,rdf(p*.09+vPosM.y*.05))*.7); k=mix(k,${linear(0xd4f3f6)},smoothstep(3.,15.,y)*.55); k*=(.72+.5*cel)*mix(.62,1.,bd)*(.9+.2*rd(w*vec2(3.,.7))); c=mix(c,k,ro); float a=(cel-.5)*1.5; refE=mix(refE,ceuE(normalize(reflect(-V,normalize(facE+vec3(a,.15,-a)))*vec3(1.,.6,1.)+vec3(0.,.35,0.))),1.); lisE=max(lisE*(1.-ro),ro*(.2+.3*pow(1.-max(dot(facE,V),0.),2.))); altE=mix(altE,bd,ro); }
      // poças: um pedaço do céu no chão
      float po=vMp.g+(rd(p*.9)-.5)*.5, pa=smoothstep(.10,-.10,po)*(1.-ro); float beira=smoothstep(.9,.05,po)*(1.-pa); c*=mix(vec3(1.),vec3(.80,.85,.95),beira*.8); lisE=max(lisE,beira*.45);
      // o salão: ladrilhos de espelho com fios de ouro
      float ra=distance(p,vec2(${ARENA_E.x.toFixed(1)},${ARENA_E.z.toFixed(1)})), sa=smoothstep(9.05,8.98,ra); float ouro=0.; if(ra<9.3){ float an=atan(p.y-(${ARENA_E.z.toFixed(1)}),p.x-(${ARENA_E.x.toFixed(1)}))/6.2832, px=fwidth(ra)*.8+.012; vec3 rr=abs(ra-vec3(8.75,5.6,2.3)); ouro=smoothstep(.055+px,.055,min(rr.x,min(rr.y,rr.z))); float se=ra>5.6?16.:8., lin=abs(fract(an*se)-.5)/se*6.2832*ra; ouro=max(ouro,smoothstep(.03+px,.03,lin)*step(2.3,ra)); }
      vec3 rf=reflect(-V,normalize(vec3((n2-.5)*.016,1.,(n1-.5)*.016))); if(pa+sa>.01||lisE>.02&&ro<.5) refE=mix(refE,ceuE(rf),1.-ro);
      espE=max(pa,sa*(1.-ouro)); if(sa>.01){ c=mix(c,mix(${linear(0xe9dcf2)},${linear(0xf0c878)},ouro),sa); }
      float fora=smoothstep(9.9,9.15,ra)*(1.-sa); c=mix(c,${linear(0xfaf0ea)},fora); diffuseColor.rgb=c;`,
    normal_fragment_maps: 'if(dist<46.&&espE<.9) normal=normalize(mix(normal,(viewMatrix*vec4(relevo(inverseTransformDirection(normal,viewMatrix),vPosM,altE,.10),0.)).xyz,smoothstep(46.,16.,dist)*(1.-espE)*.8));',
    opaque_fragment: `={ float luz=dot(outgoingLight,vec3(.3,.6,.1))/max(.02,dot(diffuseColor.rgb,vec3(.3,.6,.1))); outgoingLight=mix(outgoingLight,refE*mix(.72,1.,smoothstep(.35,.95,luz)),max(espE*.9,lisE));
      // cintilar: grãos que acendem conforme o olhar muda
      if(dist<38.){ vec2 g=vPosM.xz*17.; vec2 i=floor(g); float h=textureLod(uRuido,(i+.5)/128.,0.).r, h2=textureLod(uRuido,(i+61.5)/128.,0.).r; float q=fract(h*7.+dot(V,vec3(3.1,1.7,2.3))*2.2+h2*3.); float pt=smoothstep(.42,.1,length(fract(g)-.5)); outgoingLight+=perola(h2+h)*.5*pt*step(.72,h2)*smoothstep(.93,1.,q)*smoothstep(38.,10.,dist)*(1.-espE)*2.2+pt*step(.8,h)*smoothstep(.95,1.,q)*.6*(1.-espE)*smoothstep(38.,8.,dist); } }\n#include <opaque_fragment>` } });
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'chaoE'; return m;
}
/** O grande espelho da passagem. uAceso: 0 embaçado, 1 com a Floresta de Cristal do outro lado. */
export function portal() {
  const u = { ...U, uAceso: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP,vN; varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: GLSL + CEU_E + `uniform float uAceso; varying vec3 vP,vN; varying vec2 vU;
      float torres(float x,float s,float h){ float i=floor(x*s), f=fract(x*s)-.5, a=rd(vec2(i*3.7,s*5.)); return h*(.35+a*.9)-abs(f)*(1.6-.9*a)*h*1.3; }
      void main(){ vec2 q=vU*vec2(1.,1.); float forma=length(vec2(q.x,max(0.,q.y+.0)*1.)); if(q.y>0.&&forma>1.) discard; vec3 V=normalize(cameraPosition-vP), n=normalize(vN), r=reflect(-V,n); r.y=abs(r.y); float nv=rdf(vP.zy*vec2(.8,.6)+vec2(uTempo*.05,-uTempo*.03)); vec3 baco=mix(ceuBaseE(vec3(r.x*.5,.25+q.y*.2,r.z)),vec3(.93,.9,.98),.35+.35*nv);
        baco+=smoothstep(.07,0.,abs(q.x*.6+q.y*.5-.25))*.10;
        vec3 t=vec3(dot(V,vec3(n.z,0.,-n.x)),V.y,0.); vec2 w=vec2(q.x*2.6-t.x*2.2,q.y*2.2+.75+t.y*.8); vec3 f=mix(${linear(0xffd9c8)},${linear(0x7f8fe8)},smoothstep(.2,2.6,w.y)); f+=vec3(1.,.8,.6)*.5*exp(-length(w-vec2(.2,1.1))*1.6);
        for(int k=0;k<3;k++){ float e=float(k), h=torres(w.x*(1.-e*.12)+e*3.3+t.x*e*.6,1.1+e*.5,2.1-e*.55)-w.y+e*.05; vec3 cc=mix(${linear(0xb7b2f2)},k==1?${linear(0x6fb7e0)}:${linear(0x6a5fc4)},e*.5); f=mix(f,cc*(.8+.5*smoothstep(.0,.5,h)),smoothstep(0.,.03,h)); f+=smoothstep(.05,0.,abs(h))*.25; }
        f+=vec3(1.)*step(.988,rd(w*13.+vec2(0.,-uTempo*.6)))*.8; float onda=.5+.5*sin(length(q)*16.-uTempo*2.2); f+=onda*.04; float en=smoothstep(uAceso*1.6,uAceso*1.6-.3,length(q)*.95+(nv-.5)*.3); vec3 c=mix(baco,f*1.05,en*step(.001,uAceso)); c+=perola(length(q)*1.2-uTempo*.08)*smoothstep(.72,1.,forma)*(.12+.3*uAceso); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.userData.u = u; const p = PASSAGEM_E; m.position.set(p.x, p.y + p.alto * .5, p.z); m.rotation.y = p.rot; m.scale.set(p.larg, p.alto, 1); return m;
}
