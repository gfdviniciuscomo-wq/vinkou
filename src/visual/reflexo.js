// Os Reflexos: os mesmos Vinkous, feitos de cristal. Só muda o acabamento; corpo, rosto e movimento são os de sempre.
import { Vinkou } from './vinkou.js';
import { Grandes } from './grandes.js';
const CRISTAL = f => `{ vec3 nW=normalize(inverseTransformDirection(normalize(normal),viewMatrix)), V=normalize(inverseTransformDirection(normalize(vViewPosition),viewMatrix)); vec3 nq=normalize(floor(nW*2.4+.5)+nW*.25); float nv=max(dot(nW,V),0.), f=pow(1.-nv,2.2), l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); vec3 r=reflect(-V,normalize(mix(nW,nq,.6))); float h=abs(r.y);
  vec3 ceu=mix(mix(vec3(1.,.66,.5),vec3(.84,.5,.74),smoothstep(0.,.2,h)),mix(vec3(.45,.38,.86),vec3(.13,.42,.86),smoothstep(.45,.95,h)),smoothstep(.12,.5,h)); vec3 tom=mix(vec3(.05,.50,.78),mix(vec3(.86,.16,.52),vec3(.26,.16,.80),smoothstep(-.4,.5,nq.x)),smoothstep(-.6,.8,nq.y+nq.z*.4)); tom=mix(tom,diffuseColor.rgb/(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)+.05),.38);
  float face=.78+.34*fract(sin(dot(floor(nW*2.4+.5),vec3(12.9,78.2,37.7)))*43758.5); vec3 c=tom*(.15+1.1*l+.35*sqrt(l))*face*(.42+.85*max(0.,nW.y*.5+.5)); c=mix(c,ceu*1.1,.07+.5*f); c+=(.5+.5*cos(6.2832*(nv*1.5+nq.x*.4+vec3(0.,.33,.67))))*f*.22; float g=smoothstep(.965,1.,fract(nv*2.3+nq.y*1.7-uT*.22)); c+=g*.35; float s=pow(max(dot(reflect(-V,normalize(mix(nW,nq,.4))),normalize(vec3(.52,.74,.43))),0.),46.); c+=s*.9; outgoingLight=mix(outgoingLight,c,${f}); }\n#include <opaque_fragment>`;
/** Troca o acabamento de um material já vestido (vinkou.js). O rosto muda só um pouco, para os olhos continuarem claros. */
function vidrar(m, rosto) { const antes = m.onBeforeCompile, chave = m.customProgramCacheKey(), olhos = rosto && !!m.map; m.transparent = false; m.onBeforeCompile = (s, R) => { antes(s, R); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', CRISTAL(olhos ? '.12' : '.86')); }; m.customProgramCacheKey = () => chave + '|reflexo' + olhos; }
export class Reflexo extends Vinkou { acabamento(m, rosto) { vidrar(m, rosto); } }
/** Os selvagens grandes da ilha: iguais aos outros, preparados já em cristal. */
export class GrandesReflexos extends Grandes { novo() { return new Reflexo(); } }
