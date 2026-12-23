import * as T from 'three'
import {constellation} from './constellation.js'
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js'
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js'
import type from './type.json'
import {smooth,clamp,NAME,TAU,uni} from './math.js'

const font=new FontLoader().parse(type)
function noble(color,light){
  const face=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:light,roughness:.31,metalness:.53,
    transparent:true,depthWrite:true})
  const bevel=new T.MeshStandardMaterial({color:0xd47d39,emissive:0xff8f34,emissiveIntensity:.28,roughness:.24,metalness:.8,
    transparent:true,depthWrite:true})
  return [face,bevel]
}
function letters(str,paint,width,depth=.046,quality=4) {
  const g=new TextGeometry(str,{font,size:1,depth,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:1,curveSegments:quality})
  g.computeBoundingBox()
  const box=g.boundingBox, center=box.getCenter(new T.Vector3())
  g.translate(-center.x,-center.y,-center.z)
  const group=g.groups
  // All caps use material 0 and the extrusion uses 1. Concatenate the index
  // runs per finish so a long inscription still costs only two draw calls.
  const sorted=[[],[]]
  for(const {start,count,materialIndex} of group){
    for(let i=start;i<start+count;i++) sorted[materialIndex].push(i)
  }
  g.clearGroups();g.setIndex(sorted[0].concat(sorted[1]))
  g.addGroup(0,sorted[0].length,0);g.addGroup(sorted[0].length,sorted[1].length,1)
  const scale=width/(box.max.x-box.min.x)
  g.scale(scale,scale,scale)
  const text=new T.Mesh(g,paint)
  text.name=str
  text.renderOrder=10
  return text
}

export function makeType(scene,mobile) {
  const countInk=noble(0xffe9bc,1.32)
  const titleInk=noble(0xffe0af,.91)
  const dateInk=noble(0xffd69a,.71)
  const yearInk=noble(0xffebbc,1.1)
  const countdown=new T.Group()
  const shade=new T.Mesh(new T.PlaneGeometry(10,10),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:uni({strength:0}),
    vertexShader:/*glsl*/`
      varying vec2 v;
      void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:/*glsl*/`
      varying vec2 v;
      uniform float strength;
      void main(){
        float d=length(v);
        float ring=1.-smoothstep(.0008,.0025,abs(d-.399));
        vec3 c=mix(vec3(.003,.009,.026),vec3(1.53,.76,.23),ring);
        gl_FragColor=vec4(c,(1.-smoothstep(.334,.485,d))*.9*strength);
      }
    `}))
  shade.position.z=-.53;shade.renderOrder=8
  countdown.add(shade)
  countdown.position.set(0,14,6.72)
  const digits=[]
  for(let i=1;i<=10;i++){
    const glyph=letters(String(i),countInk,1,.052,5)
    glyph.geometry.computeBoundingBox()
    const b=glyph.geometry.boundingBox
    const scale=4.08/(b.max.y-b.min.y)
    glyph.geometry.scale(scale,scale,scale)
    digits.push(glyph);countdown.add(glyph)
  }
  const year=new T.Group()
  const y=letters('2027',yearInk,19,.045,6)
  const yu=letters('新 年 快 乐',yearInk,10.7,.032,3)
  yu.position.y=-4.8
  year.add(y,yu)
  const message=new T.Group()
  const title=letters('HAPPY BIRTHDAY',titleInk,9.42,.036,3)
  const name=letters(NAME,titleInk,12.25,.037,mobile?3:5)
  const date=letters('·   2027.01.01   ·',dateInk,6.2,.027,3)
  title.position.y=2.19;date.position.y=-2.07
  message.add(title,name,date)
  const gather=constellation(message,[title,name,date],mobile)
  const accent=new T.MeshBasicMaterial({color:new T.Color(1.73,.8,.24),transparent:true})
  for(const s of [-1,1]){
    const line=new T.Mesh(new T.BoxGeometry(1.89,.018,.025),accent)
    line.position.set(s*4.54,-2.07,.04)
    const gem=new T.Mesh(new T.OctahedronGeometry(.127),accent)
    gem.position.set(s*5.65,-2.07,0)
    message.add(line,gem)
  }
  scene.add(countdown,year,message)
  const temp=new T.Vector3()
  function update(t,camera,free,home){
    countdown.visible=!home&&t>=49.82&&t<60
    if(countdown.visible){
      const n=Math.min(10,60-Math.floor(t))
      const f=Math.max(0,t-50)%1
      const appear=smooth(49.82,50.07,t)
      const power=.935+.145*Math.exp(-6*f)
      for(let i=0;i<10;i++)digits[i].visible=i===n-1
      const glyph=digits[n-1]
      glyph.scale.setScalar(power)
      glyph.rotation.y=-.16*Math.exp(-9*f)
      countInk[0].emissiveIntensity=1.06+.43*Math.exp(-7*f)
      shade.material.uniforms.strength.value=appear
      countInk.forEach(m=>m.opacity=appear)
    }
    year.visible=!home&&t>=60&&t<62.76
    if(year.visible){
      const f=smooth(60,60.53,t)
      const a=.18+.82*f
      yearInk.forEach(m=>m.opacity=a*(1.-smooth(61.48,62.21,t)))
      year.position.set(0,26.4+1.05*f,30+1.7*f)
      year.rotation.y=-.25*(1.-f)-.075*(t-60.)
      year.scale.setScalar((.36+.64*f)*clamp(camera.aspect/.91,.67,1))
    }
    message.visible=!home&&(free?t>=65:t>=76&&t<90)
    if(!message.visible)return
    const alpha=free?smooth(65,65.75,t):smooth(76.72,77.57,t)*(1.-smooth(88.35,89.55,t))
    const portrait=smooth(1.46,.58,camera.aspect)
    if(free){
      message.position.set(0,16.12+.13*Math.sin(t*1.33),47)
      const size=camera.aspect<1?.76:.611
      message.scale.setScalar(size)
      message.rotation.set(0,Math.atan2(camera.position.x,camera.position.z-47),0)
      // A roaming eye can pass behind the title. Retire the complete
      // inscription if an outer corner would touch the controls or be clipped.
      for(const x of [-6.4,6.4])for(const y of [-2.5,2.7]){
        temp.set(x*size,y*size,0).applyQuaternion(message.quaternion).add(message.position).project(camera)
        if(temp.z<0||temp.z>1||Math.abs(temp.x)>.945||temp.y>(camera.aspect>2?.66:.785)||temp.y<-.67)message.visible=false
      }
    }else{
      const d=camera.position.distanceTo(new T.Vector3(0,8.8,47))*.87
      const height=2.*Math.tan(camera.fov*Math.PI/360.)*d
      const width=camera.aspect*height
      const x=-.238*width*(1.-portrait)
      const y=height*(.035+.243*portrait)
      temp.set(x,y,-d).applyQuaternion(camera.quaternion)
      message.position.copy(camera.position).add(temp)
      message.quaternion.copy(camera.quaternion)
      message.rotateY(.105*(1.-portrait)-.045*Math.sin(t*.74))
      message.scale.setScalar((.399+portrait*.397)*width/12.25*(.976+.024*alpha))
    }
    gather(t,free)
    for(const mat of [...titleInk,...dateInk,accent]){
      mat.opacity=alpha
      mat.visible=alpha>.01
    }
  }
  return {update,message,year,countdown}
}
