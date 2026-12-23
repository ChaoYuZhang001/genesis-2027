import * as T from 'three'
import { uni, clamp } from './math.js'

// Linear HDR throughout. A soft threshold is applied just once, before the
// five-scale dual-filter chain. The final pass is the only display transform.
const tri = new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3))
const vertexShader = /*glsl*/`
  varying vec2 st;
  void main(){ st=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }
`
const down = /*glsl*/`
  varying vec2 st;
  uniform sampler2D frame;
  uniform vec2 pixel;
  uniform float cut;
  void main(){
    vec2 a=pixel*.78;
    vec3 c=texture2D(frame,st).rgb*4.;
    c+=texture2D(frame,st+a).rgb;
    c+=texture2D(frame,st-a).rgb;
    c+=texture2D(frame,st+vec2(a.x,-a.y)).rgb;
    c+=texture2D(frame,st-vec2(a.x,-a.y)).rgb;
    c*=.125;
    float b=max(c.r,max(c.g,c.b));
    float soft=clamp(b-.46,0.,.98);
    float k=max(b-.95,soft*soft/1.96)/max(.00001,b);
    gl_FragColor=vec4(min(c,vec3(9.))*mix(1.,k,cut),1.);
  }
`
const up = /*glsl*/`
  varying vec2 st;
  uniform sampler2D frame;
  uniform sampler2D fine;
  uniform vec2 pixel;
  uniform float spread;
  void main(){
    vec2 x=vec2(pixel.x,0.)*1.48;
    vec2 y=vec2(0.,pixel.y)*1.48;
    vec3 c=texture2D(frame,st+x+y).rgb+texture2D(frame,st-x-y).rgb+
           texture2D(frame,st+x-y).rgb+texture2D(frame,st-x+y).rgb;
    c+=2.*(texture2D(frame,st+x).rgb+texture2D(frame,st-x).rgb+
           texture2D(frame,st+y).rgb+texture2D(frame,st-y).rgb);
    gl_FragColor=vec4(texture2D(fine,st).rgb+spread*c/12.,1.);
  }
`
const resolve = /*glsl*/`
  varying vec2 st;
  uniform sampler2D frame,halo,zBuffer;
  uniform float focus,latitude,stops,shade,portrait,titleDimming;
  uniform vec2 pixel;
  uniform float exposure,glow,vignette,flare,envelope,grain,clock,lowpass,weight;
  #include <tonemapping_pars_fragment>
  vec3 aces(vec3 c) {
    const mat3 toAP1=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);
    const mat3 toSRGB=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    c=toAP1*c*(exposure/.6);
    return max(vec3(0.),toSRGB*RRTAndODTFit(c));
  }
  vec3 read(vec2 p){return texture2D(frame,p).rgb;}
  float light(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 edgeAA(vec3 c) {
    vec3 nw=read(st-pixel*.5), ne=read(st+vec2(.5,-.5)*pixel);
    vec3 sw=read(st+vec2(-.5,.5)*pixel), se=read(st+pixel*.5);
    vec2 dir=vec2(light(sw+se-nw-ne),light(nw+sw-ne-se));
    float threshold=.055*light(nw+se+sw+ne)+.001;
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+threshold),-4.,4.)*pixel;
    vec3 along=.5*(read(st+dir*.213)+read(st-dir*.213));
    return mix(c,along,.54*smoothstep(.035,.24,abs(light(nw+se+sw+ne)*.25-light(c))));
  }
  void main(){
    vec2 uv=st-.5;
    vec3 c=read(st);
    if(lowpass>.5)c=edgeAA(c);
    vec3 bloom=texture2D(halo,st).rgb;
    float depth=texture2D(zBuffer,st).r;
    float dist=(.24*424.)/(424.-depth*(424.-.24));
    float amount=1.-focus/max(dist,.24);
    float coc=max(0.,abs(amount)-latitude);
    float radius=clamp(coc*stops,0.,.012);
    float mask=smoothstep(.18,.66,amount);
    vec2 ctr=mix(vec2(.262,.535),vec2(.5,.778),portrait);
    vec2 d=(st-ctr)*mix(vec2(3.,3.5),vec2(1.6,4.1),portrait);
    float atten=1.-titleDimming*exp(-1.52*dot(d,d))*smoothstep(.15,.44,amount);
    float fade=(1.-mask*shade)*atten;
    if(radius>pixel.y*.49){
      vec3 sum=c;
      float w=1.;
      vec2 dir=vec2(1.,0.);
      for(int i=0;i<TAPS;i++){
        float q=(float(i)+.5)/float(TAPS);
        vec2 f=dir*sqrt(q)*radius*vec2(pixel.x/pixel.y,1.);
        dir=mat2(-.7373689,.6754903,-.6754903,-.7373689)*dir;
        vec3 sampleColor=read(st+f);
        float wt=1.+clamp(light(sampleColor)-.2,.0,1.)*.66;
        w+=wt;sum+=sampleColor*wt;
      }
      c=mix(c,sum/w,smoothstep(pixel.y*.49,pixel.y*1.29,radius));
    }
    c*=fade;
    c+=glow*bloom*mix(1.,fade,.85);
    c*=1.-vignette*smoothstep(.09,.56,dot(uv,uv));
    c+=vec3(1.,.59,.29)*flare*(.82+.42*exp(-dot(uv,uv)*12.));
    c=aces(c);
    float l=light(c);
    c=mix(vec3(l),c,1.055);
    c+=vec3(.0017,.0031,.0072)*(1.-smoothstep(.0,.23,l));
    c*=vec3(1.015,1.,.992);
    c=clamp(c,0.,1.);
    if(weight>0.){gl_FragColor=vec4(c*weight,1.);return;}
    c=mix(c*12.92,1.055*pow(c,vec3(.4166667))-.055,step(.0031308,c));
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*24.)*.27,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4((c+dither*grain)*envelope,1.);
  }
`
export function makeGrade(renderer,{master,mobile,hdr}) {
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const target=(depth=false)=>new T.WebGLRenderTarget(2,2,{type,depthBuffer:depth,stencilBuffer:false,generateMipmaps:false})
  const main=target(true)
  main.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  main.samples=master ? 4 : mobile ? 0 : 2
  const n=mobile?4:5
  const layers=Array.from({length:n},()=>target())
  const blur=Array.from({length:n-1},()=>target())
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({uniforms:uni(uniforms),vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false})
  const reduce=pass(down,{frame:null,pixel:new T.Vector2(),cut:0})
  const widen=pass(up,{frame:null,pixel:new T.Vector2(),fine:null,spread:.84})
  const film=pass(resolve.replaceAll('TAPS',String(master?27:mobile?5:11)),{frame:main.texture,halo:blur[0].texture,pixel:new T.Vector2(),exposure:.92,
    zBuffer:main.depthTexture,focus:40,latitude:.2,stops:.005,shade:.2,portrait:0,titleDimming:0,
    glow:.46,vignette:.27,flare:0,envelope:1,clock:0,grain:master?.010:.005,lowpass:mobile?1:0,weight:0})
  const shutter=master?target():null
  const develop=master?pass(/*glsl*/`
    varying vec2 st;
    uniform sampler2D frame;
    uniform float envelope,clock,grain;
    void main(){
      vec3 c=clamp(texture2D(frame,st).rgb,0.,1.);
      c=mix(c*12.92,1.055*pow(c,vec3(.4166667))-.055,step(.0031308,c));
      float dither=fract(52.982*fract(dot(gl_FragCoord.xy+floor(clock*24.)*.27,vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4((c+dither*grain)*envelope,1.);
    }
  `,{frame:null,pixel:new T.Vector2(),envelope:1,clock:0,grain:.008}):null
  if(master){
    film.transparent=true
    film.blending=T.AdditiveBlending
  }
  const card=new T.Mesh(tri,reduce)
  card.frustumCulled=false
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  function draw(mat,from,to){
    mat.uniforms.frame.value=from.texture
    mat.uniforms.pixel.value.set(1/from.width,1/from.height)
    card.material=mat
    renderer.setRenderTarget(to)
    renderer.render(card,lens)
  }
  return {
    main,
    resize(w,h,scale=1){
      const samples=master?4:mobile||scale<.85?0:2
      if(main.samples!==samples){main.samples=samples;main.dispose()}
      film.uniforms.lowpass.value=Number(!samples)
      main.setSize(w,h)
      shutter?.setSize(w>>1,h>>1)
      for(let i=0;i<n;i++){
        w=Math.max(2,w>>1);h=Math.max(2,h>>1)
        layers[i].setSize(w,h)
        blur[i]?.setSize(w,h)
      }
    },
    compose(time,energy,flare=0,envelope=1,lens){
      let prev=main
      for(let i=0;i<n;i++){
        reduce.uniforms.cut.value=+(i===0)
        draw(reduce,prev,layers[i])
        prev=layers[i]
      }
      for(let i=n-2;i>=0;i--){
        widen.uniforms.fine.value=layers[i].texture
        draw(widen,prev,blur[i])
        prev=blur[i]
      }
      const u=film.uniforms
      u.clock.value=time
      u.focus.value=lens.distance
      u.latitude.value=lens.range
      u.stops.value=lens.aperture*(mobile?.62:1)
      u.shade.value=lens.shade
      u.titleDimming.value=lens.title
      u.portrait.value=lens.portrait
      u.envelope.value=clamp(envelope)
      u.flare.value=flare
      u.glow.value=(hdr?.409:.65)+.07*energy.high
      u.exposure.value=.85+.022*energy.low
      const sub=lens.shutter
      if(sub&&shutter){
        u.weight.value=sub.weight
        renderer.autoClear=sub.first
        draw(film,main,shutter)
        renderer.autoClear=true
        if(sub.last){
          develop.uniforms.clock.value=time
          develop.uniforms.envelope.value=u.envelope.value
          draw(develop,shutter,null)
        }
      }else{
        u.weight.value=0
        draw(film,main,null)
      }
    },
    dispose(){
      shutter?.dispose();develop?.dispose()
      for(const x of [main,...layers,...blur,reduce,widen,film])x.dispose()
    }
  }
}
