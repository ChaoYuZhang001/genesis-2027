import * as T from 'three'
import {addAttribute,rnd,TAU} from './math.js'

// Perimeter districts. One batch for all walls, penthouses, crown luminaires,
// stepped setbacks and spires. Facade metrics are in metres, independent of UV.
export function skyline(scene,uniforms,mobile) {
  const pos=[],facade=[],profile=[],indices=[]
  const random=rnd(2420)
  function drum(x,z,y,top,r,rt,sides,rotation,id,kind) {
    const roof=kind===1||kind===3
    const h=top-y
    for(let k=0;k<sides;k++){
      const a=rotation+TAU*k/sides,b=rotation+TAU*(k+1)/sides
      const ax=Math.cos(a),az=Math.sin(a),bx=Math.cos(b),bz=Math.sin(b)
      const span=Math.max(.15,2*r*Math.sin(Math.PI/sides))
      const idx=pos.length/3
      const factor=.65+.32*Math.sin(a+Math.PI/sides+2.4)
      pos.push(x+ax*r,y,z+az*r, x+bx*r,y,z+bz*r, x+bx*rt,top,z+bz*rt, x+ax*rt,top,z+az*rt)
      facade.push(0,0,span,0,span,h,0,h)
      for(let i=0;i<4;i++)profile.push(id+(.015*k),span,h,kind+factor*.1)
      indices.push(idx,idx+2,idx+1, idx+2,idx,idx+3)
      if(rt>.05&&k>0&&k<sides-1){
        const first=idx-k*4+3
        indices.push(first,idx+2,idx+3)
      }
    }
  }
  const total=mobile?288:518
  for(let i=0;i<total;i++){
    const row=i%4
    const a=TAU*i/total+(random()-.5)*.056
    const radius=118+row*22+random()*14
    const x=radius*Math.sin(a),z=radius*Math.cos(a)
    const r=2.1+random()*4.4
    const island=.5+.5*Math.sin(a*7.3+1.6)
    const tall= i%27===0|| (island>.7&&random()>.82)
    const h=(6+random()**1.3*(10+row*4)+island*5)+(tall?22*random()+8:0)
    const n=random()<.67?4:random()<.63?6:8
    const turn=.24*Math.round(a*4)+random()*1.1
    const id=i+1
    const taper=(tall?.8:.94)+random()*.08
    drum(x,z,-.2,h,r,r*taper,n,turn,id,0)
    drum(x,z,h-.06,h+.25,r*taper+.045,r*taper+.045,n,turn,id,1)
    if(random()>.52||tall){
      const tip=tall?h*.14:1.05
      drum(x,z,h+.25,h+tip,r*.64,r*.5,n,turn,id,0)
      if(tall){
        drum(x,z,h+tip,h+tip+2.7,r*.5,.21,n,turn,id,2)
        drum(x,z,h+tip+2.7,h+tip+6.7,.12,.06,5,turn,id,3)
      }
    }
  }
  const g=new T.BufferGeometry()
  addAttribute(g,'position',pos)
  addAttribute(g,'facade',facade,2)
  addAttribute(g,'profile',profile,4)
  g.setIndex(indices)
  const m=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:/*glsl*/`
      attribute vec2 facade;
      attribute vec4 profile;
      varying vec3 wp;
      varying vec4 pr;
      varying vec2 metric;
      void main(){
        wp=position;
        metric=facade;
        pr=profile;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform float uTime,uPulse,uBass,uMid,uTreble;
      varying vec3 wp;
      varying vec4 pr;
      varying vec2 metric;
      float n(vec2 p){return fract(sin(dot(p,vec2(72.2,44.3)))*12591.41);}
      void main(){
        float id=floor(pr.x);
        float kind=floor(pr.w);
        float edge=min(metric.x,pr.y-metric.x);
        float base=n(vec2(id,13.8));
        float high=step(.79,base);
        vec2 uv=metric*vec2(mix(.84,1.66,base),1.1+.27*high);
        vec2 grid=fract(uv);
        vec2 cell=floor(uv);
        vec2 feather=min(fwidth(uv)*.53,vec2(.27));
        vec2 w=1.-smoothstep(vec2(.27,.22)-feather,vec2(.27,.22)+feather,abs(grid-.5));
        float active1=n(cell+pr.x*118.);
        float on=step(.38+.28*base,active1);
        float line=mod(cell.y+id,6.);
        float band=mix(.2,1.,smoothstep(.0,.6,edge));
        float bright=on*w.x*w.y*band*(.24+active1*.75);
        vec3 cold=mix(vec3(.13,.46,.91),vec3(.33,.98,1.18),base);
        vec3 warm=mix(vec3(1.,.41,.18),vec3(1.35,.93,.52),base);
        vec3 lamp=mix(cold,warm,step(.42,n(vec2(id,1.71))+.07*active1));
        float dist=length(cameraPosition-wp);
        float r=length(wp.xz);
        float wave=exp(-.014*pow(abs(r+wp.y*.75-(uTime-60.)*55.),2.));
        float shimmer=.98+.05*sin(uTime*1.9+pr.x+cell.y)+.25*uTreble;
        float stripe=(1.-smoothstep(.038,.22,edge))*high*.83;
        if(kind>.5)bright=kind>2.5?1.65:kind>1.5?.38:.64;
        else bright+=stripe+step(5.,line)*.16*w.y;
        vec3 c=vec3(.007,.018,.046)*(1.+7.*fract(pr.w)+.8*base);
        c+=vec3(.018,.016,.029)*exp(-.04*wp.y);
        c+=lamp*bright*shimmer*(.55+.45*uBass+wave*4.+uPulse*.77);
        c+=vec3(.63,.24,.08)*wave*.37;
        vec3 mist=mix(vec3(.13,.109,.175),vec3(.032,.056,.119),smoothstep(0.,24.,wp.y));
        float haze=1.-exp(-pow(.00625*dist,2.));
        c=mix(c,mist,min(.93,haze));
        gl_FragColor=vec4(c,1.);
      }
    `
  })
  const mesh=new T.Mesh(g,m)
  mesh.name='城郭 · Ring of towers'
  scene.add(mesh)
  return mesh
}
