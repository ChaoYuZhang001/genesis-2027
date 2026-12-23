import * as T from 'three'
import {TAU,rnd,addAttribute} from './math.js'
import {gpuCloud} from './fireworks.js'
const {sin,cos}=Math

const idMath=/*glsl*/`
  float rand(float n){
    vec3 p=fract(vec3(n)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  const float TAU=6.28318530718;
`
export function makeLights(scene,uniforms,mobile) {
  const random=rnd(7183)
  const profile=[[.26,0],[.31,.032],[.34,.26],[.44,.86],[.43,1.04],[.32,1.12],[.001,1.17]]
  const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),8,Math.PI/8)
  const pos=[],seed=[]
  for(let i=0;i<(mobile?100:255);i++){
    const a=random()*TAU,r=20+Math.sqrt(random())*86
    const x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.hypot(x,z-47)<20 ||(Math.abs(x)<17&&z>0&&z<88)) continue
    pos.push(x,random()*42,z)
    seed.push(.45+random()*.89,random(),random())
  }
  const control=/*glsl*/`
    uniform float uTime,uPulse,uBass;
    attribute vec3 lift;
    attribute vec3 phase;
    vec3 anchor(){
      float t=uTime*(.54+.38*phase.y);
      float y=mod(lift.y+t,48.)-2.;
      return vec3(lift.x+1.6*sin(t*.55+lift.y),y,lift.z+1.4*cos(t*.32+lift.x));
    }
    float strength(vec3 p) {
      return (.93+.07*sin(5.*uTime+lift.x)+.14*uBass)*
        (1.-smoothstep(36.,46.,p.y))*smoothstep(.2,5.,p.y)*smoothstep(4.,15.,length(p-cameraPosition));
    }
  `
  const body=new T.InstancedBufferGeometry().copy(g)
  addAttribute(body,'lift',pos,3,true);addAttribute(body,'phase',seed,3,true)
  body.instanceCount=pos.length/3
  const lamps=new T.Mesh(body,new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:/*glsl*/`
      ${control}
      varying vec3 paperUV;
      varying float light;
      void main(){
        vec3 base=anchor();
        light=strength(base);
        vec3 local=position;
        float a=.19*sin(lift.x+uTime*.86);
        local.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xy;
        paperUV=vec3(uv.x,position.y,phase.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(base+local*phase.x,1.);
        if(light<.07)gl_Position=vec4(2.,2.,2.,1.);
      }
    `,fragmentShader:/*glsl*/`
      varying vec3 paperUV;
      varying float light;
      void main(){
        vec3 high=mix(vec3(1.08,.094,.022),vec3(1.89,.43,.08),paperUV.z);
        float y=paperUV.y;
        float flame=exp(-4.2*abs(y-.124));
        vec3 c=mix(high,vec3(5.,2.86,.66),flame);
        float brace=smoothstep(.0,.05,abs(fract(paperUV.x*8.)-.5));
        c*=.71+.29*brace;
        if(y<.043||y>1.067)c*=.16;
        gl_FragColor=vec4(c*light,1.);
      }
    `
  }))
  lamps.frustumCulled=false
  lamps.name='放灯 · Sky lanterns'
  scene.add(lamps)
  const glow=new T.BufferGeometry()
  addAttribute(glow,'position',pos);addAttribute(glow,'lift',pos);addAttribute(glow,'phase',seed)
  const aura=new T.Points(glow,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      ${control}
      uniform float uHeight;
      varying float amp;
      void main(){
        vec3 p=anchor();
        vec4 v=viewMatrix*vec4(p+vec3(0.,.37*phase.x,0.),1.);
        amp=strength(p);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(uHeight*2.47*phase.x*projectionMatrix[1][1]/max(.5,-v.z),1.,280.);
      }
    `,fragmentShader:/*glsl*/`
      varying float amp;
      void main(){
        vec2 d=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(.65,.154,.027)*amp*exp(-23.*dot(d,d)),1.);
      }
    `}))
  aura.frustumCulled=false;aura.renderOrder=5;scene.add(aura)

  const paths=gpuCloud(scene,uniforms,mobile?8500:26100,/*glsl*/`
    uniform float uTime,uHeight,uFormation,uMid,uBass,uPulse;
    uniform vec3 uCake;
    varying vec3 flux;
    ${idMath}
    void main(){
      float id=float(gl_VertexID);
      float a=rand(id+12.);
      float b=rand(id+1911.);
      float c=rand(id+32.);
      float f=rand(id+653.);
      float dust=pow(c,3.);
      float lane=mod(id,6.);
      float width=.005+dust*.57;
      vec3 p=vec3(0.);
      vec3 color=vec3(1.,.50,.113);
      float gain=1.;
      float t=uTime;
      float tail=fract(a+t*.138);
      float s=mod(id,9.);
      if(lane<2.){
        // Two elliptical bands of the tower's moving astrolabe.
        float u=tail*TAU;
        float r=11.3+lane*1.72+width*(2.*b-1.);
        p.xz=vec2(cos(u),sin(u))*r;
        p.y=4.64+lane*13.6+(1.6+lane*2.32)*cos(u+.27*t+lane*3.)+width*(2.*f-1.);
        gain=(.48+2.3*pow(a,3.))*(.67+uMid*.32+uPulse*1.6);
        if(lane>.5)color=vec3(.22,.78,1.);
      }else{
        float shift=(lane-3.)*.082;
        float spiral=a*TAU*1.51+.69*(t-65.)+shift+.56;
        float r=(7.8-4.83*a)+.85*sin(a*3.14)+(b-.5)*width*2.67;
        p.xz=vec2(sin(spiral),cos(spiral))*r*(1.+(1.-uFormation)*2.2);
        p.y=-.66+a*9.26+.69*sin(spiral+1.24)+(f-.5)*width*2.21+shift*3.4;
        p+=uCake;
        float comet=pow(fract(.43*t-a),6.);
        gain=smoothstep(.005,.29,uFormation)*(.47+2.87*pow(f,2.))*(1.28-.46*abs(lane-3.)+.91*(1.-uFormation));
        gain*=(.41+1.89*comet)*smoothstep(.0,.118,a)*(1.-smoothstep(.87,.997,a));
        gain*=1.-.67*smoothstep(67.,70.,t)+.22*smoothstep(75.7,77.,t);
        color=mix(vec3(1.,.319,.099),vec3(1.,.7,.28),b);
        if(s<1.)color=vec3(.22,.86,.99);
      }
      vec4 v=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      float pix=(1.32+2.25*b+4.52*step(.971,f))*uHeight/1080.*clamp(27./max(1.,-v.z),.67,2.);
      gl_PointSize=clamp(pix,1.,9.);
      flux=color*gain*(.94+.42*sin(5.1*t+15.*b)+.71*step(.96,f))*(.84+.42*uBass)
        *smoothstep(1.,10.,-v.z)*min(1.,pix);
      if(gain<.001)gl_Position=vec4(2.,2.,2.,1.);
    }
  `,'光轨 · Orbital dust',/*glsl*/`
    varying vec3 flux;
    void main(){
      vec2 d=gl_PointCoord-.5;
      float k=exp(-24.*dot(d,d));
      if(k<.08)discard;
      gl_FragColor=vec4(flux*k,1.);
    }
  `)
  paths.material.depthWrite=true
  const drift=gpuCloud(scene,uniforms,mobile?1550:5400,/*glsl*/`
    uniform float uTime,uHeight,uPulse,uMid,uFormation;
    varying vec3 flux;
    ${idMath}
    void main(){
      float id=float(gl_VertexID),t=uTime;
      float a=rand(id+23.),b=rand(id+53.),c=rand(id+434.),d=rand(id+122.);
      float y=mod(a*32.+t*(.13+.37*c),32.);
      float x=(b-.5)*87.+1.56*sin(t*.7+c*141.);
      float z=c*108.-32.+1.6*cos(t*.8+a*24.);
      vec3 p=vec3(x,y,z);
      vec4 v=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((.32+d*.68)*uHeight*.109/max(1.,-v.z),1.,17.);
      float blink=pow(.56+.43*cos(d*TAU+t*(1.+d)),3.);
      flux=mix(vec3(.21,.42,.83),vec3(1.,.52,.144),step(.43,d))*
        blink*(.37+2.*pow(d,4.)+.43*uPulse)*smoothstep(0.,3.,y)*(1.-smoothstep(21.,32.,y))
        *smoothstep(1.,7.,-v.z);
    }
  `,'微尘 · Fireflies')
  const pads=new T.Group()
  const flame=new T.MeshBasicMaterial({color:new T.Color(4.,1.27,.25)})
  const paper=new T.MeshBasicMaterial({color:new T.Color(.98,.097,.025),side:T.DoubleSide})
  const buds=new T.InstancedMesh(new T.SphereGeometry(.102,6,4),flame,107)
  const leaves=new T.InstancedMesh(new T.ConeGeometry(.32,.17,6,1,true).rotateX(Math.PI),paper,107)
  const plan=[]
  for(let i=0;i<107;i++){
    const a=random()*TAU,r=11+random()*51
    const x=r*Math.sin(a),z=r*Math.cos(a)+12
    plan.push([x,z,.47+random()*.84])
  }
  pads.add(buds,leaves);scene.add(pads)
  const d=new T.Object3D()
  function update(time){
    for(let i=0;i<plan.length;i++){
      const [x,z,k]=plan[i],t=time*.81+.87*i
      d.scale.set(k,k,k)
      d.position.set(x+.27*sin(t),.18+.09*sin(.94*t),z+.43*cos(.7*t))
      d.rotation.set(.12*cos(t),.3*t,.11*sin(t))
      d.updateMatrix(); leaves.setMatrixAt(i,d.matrix)
      d.position.y+=.126*k;d.scale.y*=1.67
      d.updateMatrix();buds.setMatrixAt(i,d.matrix)
    }
    buds.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true
  }
  update(0)
  return {update,paths,drift}
}
