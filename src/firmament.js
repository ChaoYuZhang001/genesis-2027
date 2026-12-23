import * as T from 'three'
import {TAU,NOISE,uni,rnd,addAttribute} from './math.js'

// A compact analytic lighting rig. The visible sky is a separate shader so that
// lamp highlights stay sharp and the tint of the enamel is independent of fog.
export function studio(renderer,hdr){
  const w=256,h=128, data=hdr?new Uint16Array(w*h*4):new Uint8Array(w*h*4)
  const conv=hdr?T.DataUtils.toHalfFloat:(v=>255*Math.min(1,v))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=(i/w-.5)*TAU, q=(j/h-.5)*Math.PI
    const y=Math.sin(q)
    const warm=Math.pow(Math.max(0,Math.cos(3*p+.3)),14)*Math.exp(-7*(q-.38)**2)
    const cool=Math.pow(Math.max(0,Math.cos(4*p-1.2)),26)*Math.exp(-4*(q-.22)**2)
    const band=Math.exp(-220*(q+.16)**2)*(.6+.34*Math.sin(p*13)+.04*Math.cos(p*23))
    const skylight=Math.max(y,0)**1.4
    const k=4*(i+j*w)
    data[k]=conv(.074+.55*skylight+4.9*warm+.4*cool+3.9*band)
    data[k+1]=conv(.073+.66*skylight+3.2*warm+1.7*cool+1.65*band)
    data[k+2]=conv(.14+skylight+1.7*warm+3.6*cool+.44*band)
    data[k+3]=conv(1)
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,hdr?T.HalfFloatType:T.UnsignedByteType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.needsUpdate=true
  tex.magFilter=tex.minFilter=T.LinearFilter
  if(!hdr) return {texture:tex,dispose:()=>tex.dispose()}
  const pmrem=new T.PMREMGenerator(renderer)
  const env=pmrem.fromEquirectangular(tex)
  tex.dispose()
  pmrem.dispose()
  return env
}

export function lightRig(scene){
  const dome=new T.HemisphereLight(0xfff0d5,0x5e648c,1.25)
  const sun=new T.DirectionalLight(0xffdda7,2.2)
  const rim=new T.DirectionalLight(0x7bcbff,2.2)
  const fill=new T.DirectionalLight(0xff926e,.65)
  sun.position.set(-8,16,12)
  rim.position.set(6,9,-10)
  fill.position.set(12,2,4)
  const flash=new T.PointLight(0xffb873,0,55,1.65)
  const gold=new T.PointLight(0xff9850,0,24,1.5)
  gold.position.set(0,14,12)
  scene.add(dome,sun,rim,fill,flash,gold)
  return function(t,energy,midnight,localGlow,formation){
    sun.intensity=2.15+.13*energy.mid+midnight*1.35
    rim.intensity=2.14+.37*energy.high+localGlow
    dome.intensity=1.19+.12*energy.low+.36*midnight
    gold.intensity=8+energy.low*11+midnight*135
    flash.position.set(Math.sin(t*1.35)*8,16,39+8*formation)
    flash.intensity=localGlow*120+midnight*310+(13+energy.mid*9)*formation
  }
}

export function makeSky(scene,uniforms,nebula,mobile){
  const u={...uniforms,...uni({uDome:nebula})}
  const m=new T.ShaderMaterial({
    uniforms:u,
    side:T.BackSide,depthTest:true,depthWrite:false,
    vertexShader:/*glsl*/`
      varying vec3 vDir;
      void main(){
        vDir=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 vDir;
      uniform sampler2D uDome;
      uniform float uTime,uPulse,uBass,uBurst;
      ${NOISE}
      vec3 skyMap(vec2 uv){
        // Blend two phase-offset samples only at the 360 degree wrap.
        float t=abs(fract(uv.x)-.5)*2.;
        vec3 a=texture2D(uDome,uv).rgb;
        vec3 b=texture2D(uDome,vec2(uv.x+.5,uv.y)).rgb;
        return mix(a,b,smoothstep(.80,.998,t));
      }
      float ridge(vec2 q) {
        float a=0.;
        for(int i=0;i<4;i++){
          a+=(.53/pow(2.,float(i)))*(1.-abs(2.*noise(q)-1.));
          q=q*2.19+vec2(12.4,7.6);
        }
        return a;
      }
      void main(){
        vec3 D=normalize(vDir);
        vec3 dir=normalize(vec3(D.x,.88*D.y,D.z));
        vec2 uv=vec2(atan(dir.z,dir.x)*.15915494+.72+uTime*.00041,
                     asin(clamp(dir.y,-1.,1.))*.43+.554);
        float h=dir.y;
        vec3 sky=vec3(.0035,.008,.030)+vec3(.011,.021,.054)*exp(-2.5*abs(h));
        vec3 neb=skyMap(uv);
        sky+=neb*vec3(.64,.79,.94)*(.84+.15*uBass);
        float haze=exp(-11.*abs(h-.042));
        sky+=haze*vec3(.085,.090,.143);
        vec3 moonDir=normalize(vec3(-.53,.3716,-1.));
        float m=length(D-moonDir);
        float orb=(1.-smoothstep(.027,.028,m))*
                  (.52+.39*fbm(107.*dir.xy)+.23*fbm(dir.xy*390.));
        sky+=vec3(1.,.80,.6)*(orb*1.12+.16*exp(-21.*m)+.05*exp(-6.*m));
        // Drifting banks of charged vapor along the horizon.
        if(h<.4){
          vec2 a=dir.xz*(5./max(.11,h+.19))+uTime*vec2(.046,-.018);
          float cloud=fbm(a+3.*noise(a*.4));
          float cn=smoothstep(.41,.765,cloud)*exp(-15.*abs(h-.12));
          sky+=cn*vec3(.104,.086,.149)*(1.+uPulse*1.65+uBurst*.68);
        }
        if(h<.19){
          vec2 p=dir.xz*13.;
          float mountain=ridge(p)*.126-.013;
          vec3 fog=vec3(.031,.059,.115)+uPulse*vec3(.06,.033,.023);
          sky=mix(sky,fog*(.68+mountain*2.),1.-smoothstep(mountain-.002,mountain+.002,h));
          float second=ridge(p*1.37+21.)*.089-.016;
          sky=mix(sky,fog*.59,1.-smoothstep(second-.001,second+.001,h));
        }
        sky+=vec3(.16,.073,.045)*(uPulse+.16*uBurst)*exp(-2.*abs(h));
        gl_FragColor=vec4(sky,1.);
      }
    `
  })
  const dome=new T.Mesh(new T.SphereGeometry(1,32,24),m)
  dome.frustumCulled=false
  dome.renderOrder=5
  scene.add(dome)
  const rand=rnd(9001)
  const stars=[],sig=[]
  for(let i=0;i<(mobile?3300:9200);i++){
    const a=rand()*TAU,h=rand()**1.65
    const r=Math.sqrt(1-h*h)
    stars.push(r*Math.sin(a),h,r*Math.cos(a))
    sig.push(rand()**5,rand()*TAU,rand())
  }
  const g=addAttribute(addAttribute(new T.BufferGeometry(),'position',stars),'sig',sig)
  const s=new T.Points(g,new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      uniform float uTime,uHeight;
      attribute vec3 sig;
      varying vec3 tint;
      void main(){
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
        float twinkle=.72+.28*sin(uTime*(1.5+sig.x)+sig.y);
        gl_PointSize=clamp((.66+sig.x*3.2)*uHeight/1080.,1.,6.);
        tint=mix(vec3(.41,.72,1.2),vec3(1.,.83,.53),sig.z)
          *(.38+sig.x*1.46)*twinkle*smoothstep(.09,.19,position.y);
      }
    `,fragmentShader:/*glsl*/`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(tint*exp(-15.*dot(p,p)),1.);
      }
    `}))
  s.renderOrder=1;s.frustumCulled=false;scene.add(s)
}

// Render analytic, finite-height shafts by integrating density along the eye
// ray inside a bounding cylinder. Depth testing clips the volume at the tower.
export function shafts(scene,uniforms,mobile){
  const mat=new T.ShaderMaterial({
    uniforms,side:T.FrontSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:/*glsl*/`
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 wp;
      uniform float uTime,uPulse,uBass;
      ${NOISE}
      void main(){
        vec3 eye=cameraPosition;
        vec3 ray=normalize(wp-eye);
        const int STEPS=${mobile?5:11};
        float stepD=18./float(STEPS);
        vec3 p=wp+ray*stepD*(.5+.06*hash(floor(gl_FragCoord.xy)));
        float s=0.;
        for(int i=0;i<STEPS;i++){
          float h=clamp(p.y/40.,0.,1.);
          vec2 axis=p.xz*(1./(5.+h*11.));
          float q=length(axis);
          float a=atan(axis.y,axis.x)*4.+uTime*.09;
          float beam=.1+.9*pow(max(0.,cos(3.*a+sin(a*2.))),4.);
          float density=beam*max(0.,1.-q)*sin(3.14159*h);
          s+=density*(.4+.6*noise(axis*5.+uTime*.045));
          p+=ray*stepD;
        }
        gl_FragColor=vec4(s*stepD*vec3(.014,.02,.038)*(.6+.4*uBass+uPulse*2.4),1.);
      }
    `})
  const shaft=new T.Mesh(new T.CylinderGeometry(18,8,40,30),mat)
  shaft.position.y=20;shaft.renderOrder=2
  scene.add(shaft)
  return shaft
}
