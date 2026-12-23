import * as T from 'three'
import {TAU,addAttribute,rnd} from './math.js'

const {sin,cos,PI,sqrt}=Math
const ebony=[.032,.019,.021], rail=[.101,.035,.019], jade=[.007,.064,.079]
const stone=[.061,.074,.119], tile=[.014,.029,.057], brass=[.49,.191,.044]
const gold=[1.47,.51,.099], paper=[2.45,.82,.185], red=[1.86,.137,.035]
const mul=(c,a)=>[c[0]*a,c[1]*a,c[2]*a]
const vec=p=>new T.Vector3(...p)

class Workshop {
  p=[]; c=[]; i=[]
  panel(a,b,c,d,tint) {
    const i=this.p.length/3
    this.p.push(...a,...b,...c,...d)
    this.c.push(...tint,...tint,...tint,...tint)
    this.i.push(i,i+1,i+2,i+2,i+3,i)
  }
  box(x,y,z,w,h,d,c) {
    const a=x-w/2,b=x+w/2,k=y-h/2,l=y+h/2,e=z-d/2,f=z+d/2
    this.panel([a,k,f],[b,k,f],[b,l,f],[a,l,f],c)
    this.panel([a,k,e],[b,k,e],[b,l,e],[a,l,e],mul(c,.82))
    this.panel([a,k,e],[a,k,f],[a,l,f],[a,l,e],mul(c,.69))
    this.panel([b,k,e],[b,k,f],[b,l,f],[b,l,e],mul(c,.88))
    this.panel([a,l,e],[a,l,f],[b,l,f],[b,l,e],mul(c,1.12))
    this.panel([a,k,e],[a,k,f],[b,k,f],[b,k,e],mul(c,.55))
  }
  spar(a,b,r,c,end=r,n=4){
    const from=vec(a),to=vec(b),dir=to.clone().sub(from).normalize()
    const right=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.97?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize()
    const up=new T.Vector3().crossVectors(right,dir)
    const axis=t=>right.clone().multiplyScalar(cos(t*TAU/n)).addScaledVector(up,sin(t*TAU/n))
    for(let i=0;i<n;i++){
      const a=axis(i),b=axis(i+1)
      this.panel(from.clone().addScaledVector(a,r).toArray(),from.clone().addScaledVector(b,r).toArray(),
        to.clone().addScaledVector(b,end).toArray(),to.clone().addScaledVector(a,end).toArray(),mul(c,.78+.24*cos(TAU*i/n)))
    }
  }
  bake(scene,material,poses,name) {
    if(!poses.length)return
    const g=new T.BufferGeometry()
    addAttribute(g,'position',this.p)
    addAttribute(g,'albedo',this.c)
    g.setIndex(this.i)
    const mesh=new T.InstancedMesh(g,material,poses.length)
    const dummy=new T.Object3D()
    poses.forEach(([x,y,z,a,k=1],i)=>{
      dummy.position.set(x,y,z)
      dummy.rotation.y=a
      dummy.scale.setScalar(k)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
    })
    mesh.name=name
    scene.add(mesh)
    return mesh
  }
}

function eaves(w,y,r,h,detail) {
  const n=detail?10:6
  for(let s=0;s<4;s++){
    const a=s*PI*.5
    function point(u,v,lift=0){
      const radius=r*(1.-.91*v)
      const bend=h*(.35*v+.65*v*v)+.197*r*(Math.abs(u)**3.4)*(1-v)**1.9
      return [radius*(u*cos(a)+sin(a)),y+bend+lift,radius*(cos(a)-u*sin(a))]
    }
    for(let i=0;i<n;i++) {
      const u=i/n*2-1,b=(i+1)/n*2-1
      for(let j=0;j<3;j++){
        const v=j/3,t=(j+1)/3
        const col=mul(jade,(.44+.26*j)*(i%2===0?1.3:1))
        w.panel(point(u,v),point(u,t),point(b,t),point(b,v),col)
        if(i===0||detail&&i===n/2)w.spar(point(u,v,.014),point(u,t,.024),.068,i===0?brass:tile)
      }
      w.panel(point(u,0),point(b,0),point(b,0,-.16),point(u,0,-.16),rail)
      w.panel(point(u,0,.03),point(b,0,.03),point(b,0,-.022),point(u,0,-.022),gold)
    }
    const tip=point(-1,0)
    w.spar(tip,[tip[0]*1.06,tip[1]+.39,tip[2]*1.06],.075,gold,.005)
    if(detail){
      const [x,t,z]=point(-.83,0)
      w.spar([x,t,z],[x,t-1,z],.017,brass)
      w.spar([x,t-.34,z],[x,t-.81,z],.16,red,.12,6)
      w.spar([x,t-.42,z],[x,t-.62,z],.167,paper,.167,6)
    }
  }
}
function buildHouse(stories,detail) {
  const w=new Workshop()
  w.box(0,.45,0,8.8,1.5,8.8,stone)
  w.box(0,1.25,0,9,.26,9,tile)
  w.box(0,1.43,0,8.7,.11,8.7,brass)
  let y=1.45,r=3.25
  for(let k=0;k<stories;k++){
    const h=k===0?3.6:2.9
    w.box(0,y+h*.5,0,1.5*r,h,1.5*r,ebony)
    w.box(0,y+.19,0,r*2.04,.32,r*2.04,rail)
    w.box(0,y+.26,0,r*2.06,.067,r*2.06,brass)
    for(let i=0;i<4;i++){
      const a=i*PI*.5
      const p=(u,v,f=.76)=>[r*(u*cos(a)+f*sin(a)),y+v,r*(f*cos(a)-u*sin(a))]
      const panes=detail?9:6
      for(let j=0;j<panes;j++){
        const u=-.7+j*1.4/panes,v=u+1.01/panes
        const tint=mul(paper,.19+.46*(.5+.5*cos(j*2.7+a+2*k)))
        w.panel(p(u,.75),p(v,.75),p(v,h-.57),p(u,h-.57),tint)
        w.panel(p(u,h-.45),p(v,h-.45),p(v,h-.25),p(u,h-.25),brass)
      }
      const count=detail?4:2
      for(let j=0;j<count;j++)w.spar(p((j/count-.5)*1.87,0,.94),p((j/count-.5)*1.87,h,.94),.108,rail)
      w.spar(p(-1,h-.17,1),p(1,h-.17,1),.17,brass)
      if(detail) {
        w.spar(p(-1,.98,1),p(1,.98,1),.057,gold)
        w.spar(p(-1,h-.83,.78),p(1,h-.83,.78),.047,ebony)
        for(let j=0;j<9;j++) w.spar(p(j/4.5-1,.29,1),p(j/4.5-1,.99,1),.043,rail)
      }
    }
    y+=h
    eaves(w,y,r*1.36,k===stories-1?2.34:1.63,detail)
    y+=.82
    r*=.83
  }
  w.spar([0,y+.8,0],[0,y+3.39,0],.16,brass,.019,7)
  w.spar([0,y+1.65,0],[0,y+2.01,0],.29,gold,.07,8)
  return w
}
function buildBridge(detail) {
  const w=new Workshop()
  const deck=x=>1.6+4.8*cos(x*PI/58)**2
  for(const [a,b,h] of [[-29,-23,1],[-22,-12,2.8],[-11,11,5.48],[12,22,2.8],[23,29,1]]){
    const mid=(a+b)/2,r=(b-a)/2
    const n=detail?30:16
    for(let i=0;i<n;i++){
      const u=i*PI/n,v=(i+1)*PI/n
      const x=mid+r*cos(u),y=-.4+h*sin(u)
      const X=mid+r*cos(v),Y=-.4+h*sin(v)
      for(const s of [-1,1]){
        const z=s*1.46
        w.panel([x,y,z],[X,Y,z],[X,deck(X),z],[x,deck(x),z],mul(stone,.72+.17*(i%2)))
        w.panel([x,y,z+.035*s],[X,Y,z+.035*s],[X,Y+.15,z+.035*s],[x,y+.15,z+.035*s],brass)
      }
      w.panel([x,y,-1.46],[X,Y,-1.46],[X,Y,1.46],[x,y,1.46],tile)
    }
    if(b<28)w.box(b+.5,deck(b)*.5-.4,0,1,deck(b)+.9,3.05,stone)
  }
  for(let i=0;i<58;i++){
    const x=i-29,y=deck(x),Y=deck(x+1)
    w.panel([x,y,-1.57],[x+1,Y,-1.57],[x+1,Y,1.57],[x,y,1.57],stone)
    for(const s of [-1,1]){
      const z=s*1.52
      w.spar([x,y,z],[x+1,Y,z],.097,rail)
      w.spar([x,y+.78,z],[x+1,Y+.78,z],.059,brass)
      w.spar([x,y,z],[x,y+.97,z],.087,stone)
      if(i%3===2){
        w.spar([x,y+.89,z],[x,y+1.47,z],.17,paper,.19,6)
        w.spar([x,y+1.47,z],[x,y+1.7,z],.29,rail,.014,6)
      }
    }
  }
  return w
}

function orchard(scene,uniforms,material,locations,mobile) {
  const branches=new Workshop(),random=rnd(91)
  const pos=[],hues=[]
  const wood=[.051,.019,.019]
  function taper(base,dir,radius,depth){
    const end=base.clone().add(dir)
    branches.spar(base.toArray(),end.toArray(),radius,wood,.65*radius,5)
    if(depth>0){
      for(let k=0;k<3;k++) {
        const a=2*PI*(k/3+random()*.23)+depth*1.3
        const d=new T.Vector3(cos(a),.32+.51*random(),sin(a)).multiplyScalar(dir.length()*(.44+random()*.29))
        d.addScaledVector(dir,.22)
        taper(end,d,radius*.535,depth-1)
      }
    } else {
      for(let j=0;j<(mobile?14:46);j++){
        const a=random()*TAU,l=random()**.46*1.26
        const h=.81*(random()-.37)*(1.41-l*.51)
        pos.push(end.x+cos(a)*l,end.y+h,end.z+sin(a)*l)
        hues.push(random(),.14+.29*random(),.34+.29*random()+.55*h)
      }
    }
  }
  for(const [x,y,z,k] of locations)taper(new T.Vector3(x,y,z),new T.Vector3(.72*(random()-.5),2.35*k,.5*(random()-.5)),.27*k,3)
  branches.bake(scene,material,[[0,0,0,0]],'樱岸 · Cherry branches')
  const p=addAttribute(addAttribute(new T.BufferGeometry(),'position',pos),'seed',hues)
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:/*glsl*/`
      attribute vec3 seed;
      uniform float uTime,uHeight,uPulse;
      varying vec3 vTint;
      void main(){
        vec3 pos=position;
        pos.x+=.063*sin(pos.x*.53+pos.z*.74+1.1*uTime);
        vec4 v=viewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(seed.y*uHeight*projectionMatrix[1][1]*.42/max(.1,-v.z),1.,110.);
        vTint=mix(vec3(.19,.012,.034),vec3(.92,.245,.326),seed.x)*max(.05,seed.z)*(1.+.7*uPulse);
        vTint=mix(vTint,vec3(.075,.067,.142),smoothstep(18.,122.,-v.z)*.8);
      }
    `,fragmentShader:/*glsl*/`
      varying vec3 vTint;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float f=length(v);
        if(f>.85+.135*cos(5.*atan(v.y,v.x)))discard;
        gl_FragColor=vec4(vTint*(.8-.34*v.y+.15*f),1.);
      }
    `})
  const petals=new T.Points(p,mat)
  petals.name='樱岸 · Clusters of blossoms'
  scene.add(petals)
}

export function district(scene,uniforms,mobile) {
  const random=rnd(7202)
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:/*glsl*/`
      attribute vec3 albedo;
      varying vec3 tint,world;
      uniform float uTime,uPulse,uBass,uMid;
      void main(){
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        world=p;
        float r=length(p.xz);
        float d=(r+p.y*1.32-(uTime-60.)*43.);
        float ring=exp(-d*d*.016);
        float lum=smoothstep(.28,1.6,albedo.r);
        tint=albedo*(.87+.23*uMid+lum*(uBass*.5+1.35*ring+uPulse))
          +vec3(.017,.033,.07)*(.34+.45*max(0.,sin(p.x*.34+p.z*.09)))
          +vec3(.109,.041,.009)*ring;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,fragmentShader:/*glsl*/`
      varying vec3 tint,world;
      void main(){
        float d=length(world-cameraPosition);
        float f=1.-exp(-d*d*.000075);
        float height=world.y;
        vec2 cell=vec2(world.x+world.z*.86+world.y*.24,world.y);
        float h=fract(sin(dot(floor(cell*vec2(.57,.81)),vec2(19.3,5.17)))*17399.17);
        float grain=fract(sin(dot(floor(cell*24.),vec2(41.713,17.9)))*19214.35);
        float foot=smoothstep(-.3,4.3,height);
        float pattern=.72+.26*h+.067*grain;
        vec3 surface=tint*(.54+.24*foot)*mix(1.,pattern,.87);
        surface*=1.-.24*exp(-22.*fract(cell.y*.76));
        surface+=vec3(.003,.007,.015);
        surface*=.35+.65*smoothstep(-.9,1.8,world.y);
        vec3 fog=mix(vec3(.04,.046,.096),vec3(.018,.036,.083),smoothstep(1.,15.,world.y));
        gl_FragColor=vec4(mix(surface,fog,f*.9),1.);
      }
    `
  })
  const houses=[],pagodas=[],tea=[],trees=[]
  const shelf=new Workshop()
  for(let i=0;i<60;i++){
    const a=TAU*i/60
    const r=98+random()*10
    const x=r*sin(a),z=r*cos(a)
    const floor=random()*3.4
    shelf.box(x,floor*.5-.55,z,14,floor+1.5,14,stone)
    const k=.85+random()*.46
    ;(i%7===1?pagodas:houses).push([x,floor,z,a,k])
    if(i%4===0)houses.push([x*1.07,floor+6,z*1.07,a,.72])
  }
  const near=[
    [-27,-32,1.58,3],[27,-32,1.42,2],[-39,-23,.93,1],[37,-16,1.27,2],
    [-49,12,.93,3],[-40,31,.82,1],[-55,50,.97,2],[51,30,.98,3],[54,58,.98,2],
    [44,15,.81,1],[33,-45,.92,2],[-51,-6,1.04,2],[54,3,1.,2],
    [34,85,.85,3],[-38,82,.94,2],[-67,53,1.15,3],[67,-19,1.05,3]
  ]
  const stage=new Workshop()
  stage.box(0,.39,0,13,1.15,13,stone)
  stage.box(0,.99,0,13.5,.27,13.5,rail)
  stage.box(0,1.14,0,13.64,.13,13.64,brass)
  for(const k of [-1,1]){
    for(let i=-3;i<=3;i++){
      const x=i*2,z=k*6.4
      for(const [u,v] of [[x,z],[z,x]]){
        stage.spar([u,1.13,v],[u,2.04,v],.065,rail)
        if(i%2===0)stage.spar([u,2.04,v],[u,2.35,v],.127,paper,.16,6)
      }
    }
    stage.spar([-6.4,1.86,6.4*k],[6.4,1.86,6.4*k],.055,brass)
    stage.spar([6.4*k,1.86,-6.4],[6.4*k,1.86,6.4],.055,brass)
  }
  const stages=[]
  for(const [x,z,k,kind] of near){
    const a=Math.atan2(-x,-z)
    stages.push([x,0,z,a,k])
    ;[null,houses,tea,pagodas][kind].push([x,1.19*k,z,a,k])
    for(const s of [-1,1])trees.push([x+k*(s*4.95*cos(a)+3*sin(a)),1.03*k,z+k*(3*cos(a)-s*4.95*sin(a)),k*.92])
  }
  shelf.bake(scene,material,[[0,0,0,0]],'层岩 · Embankments')
  stage.bake(scene,material,stages,'水榭 · Terraces')
  buildHouse(1,false).bake(scene,material,houses,'万家 · Riverside')
  buildHouse(2,!mobile).bake(scene,material,tea,'茶楼 · Tea houses')
  buildHouse(4,!mobile).bake(scene,material,pagodas,'楼阁 · Pagodas')
  buildBridge(!mobile).bake(scene,material,[[0,0,-32,0,1],[-57,0,24,1.41,.86],[61,0,25,1.72,.9]],'月桥 · Moon bridges')
  orchard(scene,uniforms,material,trees,mobile)
}
