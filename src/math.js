import * as T from 'three'

export const TAU = Math.PI * 2
export const CAKE = new T.Vector3(0, 5, 47)
export const CLOCK = new T.Vector3(0, 14, 4.82)
export const NAME = 'ChaoYuZhang'
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a,b,q) => a + (b-a)*q
export const ramp = (a,b,t) => clamp((t-a)/(b-a))
export const smooth = (a,b,t) => { const q = ramp(a,b,t); return q*q*(3-2*q) }
export const pulse = (t, at, fall) => t < at ? 0 : Math.exp(-(t-at)*fall)
export const rnd = (seed = 2027) => () => {
  seed = Math.imul(seed,1664525) + 1013904223 | 0
  return (seed >>> 0) / 4294967296
}
export function addAttribute(g, key, data, dim = 3, instanced = false) {
  const Attribute = instanced ? T.InstancedBufferAttribute : T.BufferAttribute
  g.setAttribute(key, new Attribute(data instanceof Float32Array ? data : new Float32Array(data), dim))
  return g
}
export function noiseTile(size=256) {
  const data = new Uint8Array(size * size * 4)
  const random = rnd(36712)
  for(let i=0;i<data.length;i++) data[i]=random()*256
  const tex = new T.DataTexture(data,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}
export const uni = o => Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]))
export const NOISE = /*glsl*/ `
  uniform sampler2D uNoise;
  float hash(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    return texture2D(uNoise,(i+f*f*(3.-2.*f)+.5)/256.).r;
  }
  float fbm(vec2 p) {
    mat2 r=mat2(1.68,1.24,-1.24,1.68);
    float a=noise(p)*.52;
    p=r*p+11.2; a+=noise(p)*.263;
    p=r*p+12.3; a+=noise(p)*.13;
    p=r*p+7.9; a+=noise(p)*.065;
    return a;
  }
`
export const MAX_ROOM_NAME=16
export const clean=(s,n=MAX_ROOM_NAME)=>Array.from(String(s??'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join('')
export function releaseTree(root) {
  const seen=new Set()
  root.traverse(o=>{
    const mats=o.material ? (Array.isArray(o.material)?o.material:[o.material]) : []
    for(const obj of [o.geometry,...mats]) if(obj&&!seen.has(obj)){obj.dispose();seen.add(obj)}
  })
}
