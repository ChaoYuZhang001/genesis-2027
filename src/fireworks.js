import * as T from 'three'
import {TAU,rnd,clamp,uni,pulse} from './math.js'
import {filmPose} from './director.js'
import {FIREWORKS} from './score.js'

const RAND=/*glsl*/`
  // Integer permutation keeps the last 100,000 sparks as independent as the
  // first 100,000 on GPUs with reduced floating point mantissas.
  float dice(uint id){
    id=1664525u*id+1013904223u;
    id=(id^(id>>16u))*2246822519u;
    id=(id^(id>>13u))*3266489917u;
    return float(id^(id>>16u))*(1./4294967296.);
  }
  float r(float n){return dice(uint(n)*37u+1861u);}
  vec3 shell(float a,float h){
    float b=sqrt(max(0.,1.-h*h));
    return vec3(cos(a)*b,h,sin(a)*b);
  }
  const float TAU=6.28318530718;
  vec3 colorWheel(float k){
    if(k<.5)return vec3(1.,.46,.11);
    if(k<1.5)return vec3(1.,.069,.032);
    if(k<2.5)return vec3(.035,.68,1.);
    if(k<3.5)return vec3(1.,.64,.24);
    if(k<4.5)return vec3(.81,.27,.68);
    return vec3(1.,.82,.44);
  }
`
const spark=/*glsl*/`
  varying vec3 flux;
  void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float d=dot(q,q);
    float f=exp(-4.9*d)+.085*max(0.,1.-d);
    gl_FragColor=vec4(flux*f,1.);
  }
`
export function gpuCloud(scene,uniforms,count,vertexShader,name,fragmentShader=spark) {
  const g=new T.BufferGeometry()
  // A byte per point tells WebGL how many vertex invocations to dispatch.
  // All particle states are reconstructed from gl_VertexID and the film clock.
  g.setAttribute('position',new T.Uint8BufferAttribute(new Uint8Array(count),1))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,12,20),240)
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const points=new T.Points(g,mat)
  points.frustumCulled=false
  points.renderOrder=6
  points.name=name
  scene.add(points)
  return points
}
const slots=36
const shells=/*glsl*/`
  uniform vec4 sites[${slots}];
  uniform vec4 params[${slots}];
  uniform float uHeight,uTreble,uBass;
  uniform int perShell,perTrail;
  varying vec3 flux;
  ${RAND}
  void main(){
    int j=gl_VertexID/perShell;
    int i=gl_VertexID-j*perShell;
    vec4 emit=sites[j],style=params[j];
    float id=style.x*337.+float(i/perTrail);
    float trail=float(i%perTrail)/float(perTrail);
    float life=emit.w;
    float kind=style.y;
    float power=style.z;
    float s=dice(uint(gl_VertexID)+uint(style.x)*77u);
    float hue=style.w;
    float a=r(id)*TAU;
    float b=r(id+513.11);
    float h=b*2.-1.;
    float speed=.73+.36*r(id+203.6);
    if(kind<.5){
      speed=.87+.17*r(id+117.);
      if(b<.18)speed*=.57;
    } else if(kind<1.5){
      speed=1.12+.17*r(id+112.);
      h=h*.96+.04;
    } else if(kind<2.5) {
      h=.08*sign(h)*r(id+712.);
      h+=.41*sin(a+.49*style.x);
      speed=.93+.11*r(id+716.);
    } else if(kind<3.5){
      h=b*.85+.12;
      speed=1.27+.27*r(id+716.);
    }
    float age=max(0.,life);
    float len=(kind>1.5?.72:1.21)*(.88+.3*b);
    float t=max(0.,age-trail*min(age,len));
    vec3 dir=shell(a,h);
    vec3 p=emit.xyz;
    float bright=1.;
    float size=1.;
    vec3 base=colorWheel(hue);
    if(life<0.){
      float rocket=clamp(1.+life*.93,0.,1.);
      float head=max(0.,rocket-trail*.27);
      p.y=p.y*(1.0-pow(1.-head,1.35));
      p.x+=power*(1.-head)*.32;
      p+=dir*trail*s*.52;
      bright=.018*(1.-trail)*rocket;
      if(i>=perTrail*5)bright=0.;
      size=mix(5.8,1.,trail);
      base=vec3(1.,.51,.129);
    }else{
      float distance=power*speed*(1.-exp(-1.55*t));
      float g=(kind>2.5?4.1:2.31)*mix(.84,1.14,r(id+53.));
      p+=dir*distance;
      p.y-=g*t*t;
      p.x+=t*t*.76;
      p+=shell(s*TAU,r(id+613.)*2.-1.)*(.14+.72*trail)*s*min(1.,t);
      if(kind>.5&&kind<1.5) p.y-=t*t*.38;
      float decay=1.-smoothstep(1.26+.32*b,3.06+.76*b,age);
      float flicker=.63+.37*sin(61.*age+id*5.27+s*5.);
      bright=(.135+.39*flicker+1.12*exp(-trail*24.))*
             pow(max(.0,1.-trail),1.52)*decay*smoothstep(-.084,.085,age);
      if(s<.16)bright*=.26;
      if(s>.986)bright*=4.;
      if(kind>2.5)base=mix(base,vec3(1.,.71,.23),.5);
      base=mix(base,vec3(1.,.79,.45),trail*.63);
      base=mix(base,vec3(1.,.91,.71),.45*exp(-9.*age));
      if(b>.85)base=mix(base,colorWheel(mod(hue+1.,6.)),.6);
      size=(2.6+4.45*exp(-trail*7.))*(.69+.54*s);
    }
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    float k=clamp(56./max(6.,-v.z),.55,2.);
    float pixels=uHeight/1080.*size*k;
    gl_PointSize=clamp(pixels,1.,13.);
    bright*=.79+.44*uTreble+.18*uBass;
    flux=base*bright*min(1.,pixels)*smoothstep(0.,1.,p.y)*smoothstep(.2,4.,-v.z);
    if(bright<.0001||p.y<0.)gl_Position=vec4(2.,2.,2.,1.);
  }
`

const million=/*glsl*/`
  uniform float uTime,uHeight,uBass,uMid,uTreble,uDensity;
  uniform vec3 uCake;
  varying vec3 flux;
  ${RAND}
  // Radial fall from rest under an inverse-square attraction. In the
  // substitution R/R0=cos(theta)^2, normalized time is
  // 2/pi * (theta + sin(theta)cos(theta)). Invert with bounded Newton steps.
  float radial(float t){
    float target=t*1.57079633;
    float q=.78*target;
    for(int i=0;i<4;i++){
      float c=cos(q);
      q=clamp(q-(q+sin(q)*c-target)/max(.005,2.*c*c),0.,1.57079633);
    }
    return t>=1.?0.:cos(q)*cos(q);
  }
  void main(){
    uint vid=uint(gl_VertexID);
    uint bucket=vid%37u;
    float j=float(bucket)+101.;
    float a=dice(vid*7u),b=dice(vid*7u+1u),c=dice(vid*7u+2u);
    float h=dice(vid*7u+3u),e=dice(vid*7u+4u),f=dice(vid*7u+5u);
    float seconds=uTime-60.;
    float age=seconds-.46*r(j)*r(j);
    float az=r(j+15.)*TAU;
    vec3 center=vec3(48.*cos(az),13.+r(j+18.)*27.,8.+41.*sin(az));
    vec3 dir=shell(a*TAU,2.*b-1.);
    vec3 p=center+dir*(2.+(1.-exp(-1.6*max(0.,age)))*(8.+c*17.));
    p.y-=max(age,0.)*max(age,0.)*(1.5+1.71*f);
    p.x+=3.*sin(age*.7+j);
    float lag=1.02+1.16*c+.36*b;
    float x=clamp((seconds-lag)/(2.1+.44*h),0.,1.);
    float radius=radial(x);
    float tier=floor(h*3.);
    float z=fract(h*3.);
    float angle=e*TAU;
    float wall=4.13-tier*1.14;
    float alt=.34+tier*1.73+z*1.72;
    if(c<.19)alt=.34+tier*1.73;
    if(f<.1){wall=5.03;alt=.05;}
    if(f>.924){wall=.27;alt=5.4+2.31*b;}
    // Guides are part of the same explosion. Capture a subset on four
    // rotating streamlines, progressing from the platter up to the wick.
    // Positive pending means the parcel has not yet reached its tier.
    bool guide=vid%13u==0u;
    float pending=2.68+2.24*h-seconds;
    vec3 start=p;
    vec3 target=uCake+vec3(wall*cos(angle),alt,wall*sin(angle));
    vec3 q=p-target;
    float rot=(1.-radius)*3.24;
    q.xz=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*q.xz;
    p=target+radius*q;
    p.y+=sin(3.14159*x)*(1.-x)*12.;
    float gather=1.-radius;
    float fade=1.-smoothstep(.865,1.,x);
    float sparkle=.31+.69*pow(.5+.5*sin(9.*age+TAU*e),6.);
    float s=.024+.073*f+step(.988,e)*1.73;
    s*=fade*sparkle*(.31+.69*smoothstep(0.,.73,age))*uDensity;
    s*=1.-.48*smoothstep(.43,.93,gather);
    vec3 color=mix(colorWheel(floor(r(j+31.)*6.)),vec3(1.,.51,.156),gather);
    float flare=1.;
    if(guide&&seconds>1.42){
      float key=clamp(1.-pending/.97,0.,1.);
      float fall=radial(key);
      float lock=smoothstep(1.42,1.98,seconds)*smoothstep(0.,.49,key);
      float arm=float(vid%4u);
      float fuzz=(.055+.83*f*f*f)*(1.+fall);
      float t=1.03+arm*1.57079633+7.7*h+.12*seconds-5.4*fall+fuzz*.22*(c-.5);
      float R=max(.088,5.07-4.7*h-1.9*smoothstep(.81,1.,h))+fall*14.;
      float y=.18+h*7.36+(b-.5)*fuzz*1.84;
      y+=fall*(.26+5.51*sin(arm*.46+2.48*h))+.54*sin(t*1.91)*fall;
      R+=.47*fuzz*(2.*a-1.);
      vec3 lane=uCake+vec3(cos(t)*R,y,sin(t)*R);
      p=mix(start,lane,lock);
      vec3 gold=mix(vec3(1.,.295,.045),vec3(1.,.87,.56),e);
      if(arm>2.5&&e>.44)gold=vec3(.16,.73,1.);
      color=mix(color,gold,lock);
      float twinkle=.18+.82*pow(.5+.5*sin(age*21.+a*TAU),5.);
      float coda=smoothstep(-.076,.065,pending);
      float glow=(.37+1.17*c*c+step(.968,e)*3.8)*twinkle*coda;
      s=mix(s,glow*uDensity,lock);
      x=pending<-.076?1.:0.;
      flare+=lock*(.57+1.2*step(.968,e));
    }
    vec4 v=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.7+1.66*a+step(.993,e)*2.8)*uHeight/1080.*(49./max(-v.z,24.))*flare,1.,9.);
    flux=color*s*(.75+.45*uMid+.38*uTreble)*smoothstep(.1,1.,p.y)*smoothstep(.1,7.,-v.z);
    if(p.y<.05||x>=1.||age<0.)gl_Position=vec4(2.,2.,2.,1.);
  }
`
function arrange(at,seed,offset,rand){
  const sceneAt=at<3?63.75+at:at
  const p=filmPose(sceneAt,16/9)
  const dir=p.look.clone().sub(p.eye).normalize()
  const across=new T.Vector3().crossVectors(dir,new T.Vector3(0,1,0)).normalize()
  const up=new T.Vector3().crossVectors(across,dir)
  const r=sceneAt>62.8
  const d=p.eye.distanceTo(p.look)+(r?24+rand()*21:19+rand()*25)
  const span=d*Math.tan(p.fov*Math.PI/360)
  const sign=offset%2===1?-1:1
  const x=(.81+rand()*.71)*span*sign
  const y=(.42+rand()*.52)*span
  const point=p.eye.clone().addScaledVector(dir,d).addScaledVector(across,x).addScaledVector(up,y)
  point.y=Math.max(10,point.y)
  const size=clamp(span*(.32+.26*rand()),5,20)
  return {at,point,size,seed,kind:Math.floor(rand()*4),color:Math.floor(rand()*6)}
}
export function fireworks(scene,uniforms,{mobile,master}) {
  const rand=rnd(9625)
  let seed=0
  const events=[]
  for(const t of FIREWORKS){
    const n=t===60?10:t===65?5:t>59&&t<63?3:t<3?3:t>=77?2:1
    for(let i=0;i<n;i++)events.push(arrange(t+(i===0?0:rand()*.13),++seed,seed,rand))
  }
  // Pre-roll joins a volley already in flight, matching the action at 63.75.
  for(let i=0;i<5;i++)events.push(arrange(-.22-i*.21,++seed,seed,rand))
  const sites=Array.from({length:slots},()=>new T.Vector4())
  const params=Array.from({length:slots},()=>new T.Vector4())
  const perTrail=mobile?26:master?86:56, perShell=perTrail*(mobile?73:master?197:134)
  const shell=gpuCloud(scene,{...uniforms,...uni({sites,params,perShell,perTrail})},slots*perShell,shells,'焰 · Ballistic firework trails')
  const maxCount=mobile?131072:1048576
  const density={value:mobile?3.3:1}
  const rain=gpuCloud(scene,{...uniforms,uDensity:density},maxCount,million,'星陨 · Midnight')
  const manual=[]
  let count=0
  function launch(point,seconds,radius=12) {
    const eventsToKeep=11
    manual.push({at:seconds,point:point.clone(),size:radius,kind:seed%4,seed:++seed,color:seed%6})
    if(manual.length>eventsToKeep)manual.shift()
  }
  function update(t,now,isHome,reduce=false){
    let bright=0
    count=0
    function push(e,dt){
      if(dt< -1.08||dt>3.91||count>=slots)return
      sites[count].set(e.point.x,e.point.y,e.point.z,dt)
      params[count].set(e.seed,e.kind,e.size,e.color)
      bright+=pulse(dt,0,4.2)*.56
      count++
    }
    for(const e of manual)push(e,now-e.at)
    if(isHome){
      for(const e of events)if(e.at>=41&&e.at<49)push(e,((now-e.at+1600+1.1)%8)-1.1)
    }else{
      for(const e of events)if((e.at<3)===(t<3))push(e,t-e.at)
    }
    shell.visible=count>0
    shell.geometry.setDrawRange(0,count*perShell)
    rain.visible=!isHome&&((t>=60&&t<65.02)||t<1.27)
    const num=reduce?Math.min(131072,maxCount):maxCount
    density.value=num<maxCount?3.25:mobile?3.3:1
    rain.geometry.setDrawRange(0,num)
    return Math.min(1.6,bright)
  }
  return {launch,update,shell,rain,get points(){return count*perShell+(rain.visible?rain.geometry.drawRange.count:0)}}
}
