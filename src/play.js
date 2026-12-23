import * as T from 'three'
import {clamp,smooth,CAKE,TAU} from './math.js'

const stops=[
  ['钟楼',-9.8,10.8,7.6,-.57],['月桥',-10,8.85,-25,-.4],['樱岸',39,8.8,40,-.78],
  ['星空',14.7,22.7,13,.57],['生日',-6.8,8.1,49,-.48]
]
const point=(x,y,z)=>new T.Vector3(x,y,z)
function makeBeacon(){
  const lantern=new T.Group()
  const path=new T.Shape()
  for(let i=0;i<=16;i++){
    const r=i%2?.32:i%4===0?1.18:.66
    const a=i*TAU/16
    path[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
  }
  const jewel=new T.Mesh(new T.ExtrudeGeometry(path,{depth:.145,bevelSize:.045,bevelThickness:.056,bevelSegments:2}),
    new T.MeshStandardMaterial({color:0xffdd8b,metalness:.7,roughness:.17,emissive:0xffc462,emissiveIntensity:1.42}))
  const ring=new T.TorusGeometry(1.28,.023,5,72)
  const orbit=new T.Mesh(ring,new T.MeshBasicMaterial({color:new T.Color(1.21,.82,.34)}))
  const other=orbit.clone()
  other.scale.setScalar(.97)
  other.rotation.y=.96
  const gem=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshBasicMaterial({color:new T.Color(.54,2.15,2.26)}))
  gem.position.x=1.28
  orbit.add(gem)
  const flare=new T.Mesh(new T.PlaneGeometry(5.7,5.7),new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(vec3(1.25,.51,.1)*exp(-17.*dot(st,st)),1.);}`}))
  lantern.add(jewel,orbit,other,flare)
  lantern.name='愿星 · Collect me'
  return lantern
}

function wishTag(entry){
  const c=document.createElement('canvas')
  c.width=1152;c.height=188
  const x=c.getContext('2d')
  const fit=(s,max,size,weight='500')=>{
    const font='"Microsoft YaHei","PingFang SC",sans-serif'
    x.font=weight+' '+size+'px '+font
    while(size>22&&x.measureText(s).width>max)x.font=weight+' '+(--size)+'px '+font
  }
  function drawLine(text,y,max=1050){
    fit(text,max,53)
    x.fillStyle='#fff3d9'
    x.fillText(text,574,y,max)
  }
  const g=x.createLinearGradient(0,0,1152,0)
  g.addColorStop(0,'#12253bde');g.addColorStop(.86,'#121b35f5');g.addColorStop(1,'#272541ec')
  x.beginPath();x.roundRect(4,4,c.width-8,c.height-8,54)
  x.fillStyle=g;x.fill();x.lineWidth=3;x.strokeStyle='#ffda88aa';x.stroke()
  x.textBaseline='middle';x.textAlign='center'
  x.fillStyle='#ffd08b';fit(entry.name,750,39,'600')
  const title='✧   '+entry.name+'   ✧'
  x.fillText(title,576,46)
  x.font='500 53px "Microsoft YaHei","PingFang SC",sans-serif'
  const letters=Array.from(entry.text)
  if(x.measureText(entry.text).width>1680){
    const k=Math.ceil(letters.length/2)
    drawLine(letters.slice(0,k).join(''),99)
    drawLine(letters.slice(k).join(''),148)
  }else drawLine(entry.text,122)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry(1,188/1152,28,1)
  const pos=geo.getAttribute('position')
  for(let i=0;i<pos.count;i++)pos.setZ(i,-(pos.getX(i)**2)*.37)
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:true})
  const tag=new T.Mesh(geo,mat)
  tag.name='祝福 · '+entry.name
  tag.renderOrder=14
  return {tag,dispose(){geo.dispose();mat.dispose();tex.dispose();tag.removeFromParent()}}
}
export function makePlay(world,pilot){
  const {scene,camera,fire}=world
  const beacon=makeBeacon()
  scene.add(beacon)
  const tags=[]
  // The curved glass tags share the camera's perspective, but sit in front
  // of the lens effect so names stay readable even in macro focus.
  const wishes=new T.Scene()
  let index=0,collectedAt=-100,guide=false,serial=0
  const birth=new T.Vector3()
  const local=new T.Vector3()
  const screenPos=new T.Vector3()
  function addWish(entry,now) {
    if(tags.length>=4)tags.shift().dispose()
    const item=wishTag(entry)
    item.at=now;item.lane=serial++%4
    tags.push(item);wishes.add(item.tag)
  }
  function update(cam,t,now,enabled){
    beacon.visible=enabled&&index<stops.length&&now-collectedAt>.8
    if(beacon.visible){
      const [,x,y,z]=stops[index]
      const wave=Math.sin(now*2.)
      beacon.position.set(x,y+.27*wave,z)
      const d=beacon.position.distanceTo(camera.position)
      const factor=clamp(.037*d,.46,1.42)*smooth(.8,1.3,now-collectedAt)
      screenPos.copy(beacon.position).project(camera)
      if(!guide&&(d>58||Math.abs(screenPos.x)>.887||Math.abs(screenPos.y)>.73))beacon.visible=false
      beacon.scale.setScalar(factor*(1+.061*wave))
      beacon.quaternion.copy(cam.quaternion)
      beacon.children[0].rotation.y=.62*Math.sin(2.2*now)
      beacon.children[1].rotation.z=-now*1.1
      beacon.children[2].rotation.set(1.1,now*1.4,.75)
    }
    for(let i=tags.length-1;i>=0;i--){
      const item=tags[i],tag=item.tag
      const elapsed=now-item.at
      if(elapsed>11){
        tags.splice(i,1);item.dispose()
        continue
      }
      tag.visible=enabled
      if(!enabled)continue
      const f=elapsed/11
      const portrait=cam.aspect<1
      const d=clamp(pilot.radius*.37,3.2,13)
      const height=2.*Math.tan(cam.fov*Math.PI/360.)*d
      const y=(portrait?[-.12,.311,-.235,.012]:[-.024,-.154,.123,.267])[item.lane]
      const u=portrait?.779:clamp(.583/cam.aspect,.255,.45)
      const offset=portrait?.11:.273
      const x=(1.-smooth(0.,.09,f))*.91+offset*(1.-f*2.)-.84*smooth(.87,1.,f)
      local.set(x*height*cam.aspect,(y+.016*Math.sin(elapsed*1.4))*height,-d*(1.+.09*Math.cos(elapsed*.81)))
      tag.position.copy(cam.position).add(local.applyQuaternion(cam.quaternion))
      tag.quaternion.copy(cam.quaternion)
      tag.rotateY(-x*.45+.056*Math.sin(elapsed*1.71))
      tag.rotateZ(.036*Math.sin(elapsed*.7+item.lane))
      tag.scale.setScalar(u*height*cam.aspect)
      tag.material.opacity=smooth(0.,.36,elapsed)*(1.-smooth(9.91,10.96,elapsed))
    }
  }
  function hit(o,x,y,thresh){
    screenPos.copy(o).project(camera)
    const {width,height}=world.renderer.domElement.getBoundingClientRect()
    const dx=(screenPos.x+1)*width/2-x,dy=(1.-screenPos.y)*height/2-y
    return screenPos.z<1&&screenPos.z>0&&Math.hypot(dx,dy)<Math.max(thresh,.062*height)
  }
  function fireAt(x,y,now,scale=1) {
    const {width,height}=world.renderer.domElement.getBoundingClientRect()
    const ray=point(x/width*2-1,1-y/height*2,.45).unproject(camera).sub(camera.position).normalize()
    const d=clamp(pilot.radius*.77,14,47)
    const location=camera.position.clone().addScaledVector(ray,d)
    location.y=Math.max(3.77,location.y)
    fire.launch(location,now,Math.min(17,d*.283)*scale)
  }
  function guideNext(){
    if(index>=5)return ''
    const [name,x,y,z,yaw]=stops[index]
    pilot.goal.set(x,y,z)
    pilot.targetRadius=camera.aspect<1?17:21
    pilot.targetYaw=yaw+Math.round((pilot.yaw-yaw)/TAU)*TAU
    pilot.targetPhi=.097
    pilot.touch();guide=true
    return name
  }
  return {
    update,addWish,fireAt,guideNext,
    draw(){
      if(!tags.length)return
      const r=world.renderer
      r.autoClear=false
      r.clearDepth()
      r.render(wishes,camera)
      r.autoClear=true
    },
    get count(){return index},get pending(){return tags.length},get beacon(){return beacon},
    tap(x,y,now,t){
      birth.copy(CAKE);birth.y+=7.81
      if(beacon.visible&&hit(beacon.position,x,y,44)){
        const p=beacon.position.clone()
        fire.launch(p,now,.96+camera.position.distanceTo(p)*.109)
        beacon.visible=false
        collectedAt=now;index++;guide=false
        return 'star'
      }
      if(t>=65&&hit(birth,x,y,42))return 'wick'
      fireAt(x,y,now)
      return 'sky'
    },
    clear(){
      for(const item of tags)item.dispose()
      tags.length=0
    }
  }
}

// A short-lived, user-initiated level and broadband energy detector. Connect
// only to the analyser, never to speakers, storage or the network.
export class Breath {
  constructor(onState,success){this.onState=onState;this.success=success;this.token=0}
  stop(){
    this.token++;clearInterval(this.timer);clearTimeout(this.cutoff)
    this.src?.disconnect()
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=this.src=null
    this.active=false
    this.onState('off')
  }
  async start(ctx){
    if(this.active){this.stop();return}
    if(!ctx||!navigator.mediaDevices?.getUserMedia){this.onState('unsupported');return}
    this.active=true;this.onState('asking')
    const id=++this.token
    try{
      this.cutoff=setTimeout(()=>{this.stop();this.onState('timeout')},16000)
      const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}})
      if(this.token!==id){stream.getTracks().forEach(t=>t.stop());return}
      this.stream=stream
      const src=this.src=ctx.createMediaStreamSource(stream)
      const analyser=ctx.createAnalyser()
      analyser.fftSize=1024;analyser.smoothingTimeConstant=.28
      src.connect(analyser)
      const time=new Float32Array(1024)
      const freq=new Uint8Array(512)
      let ambient=0,samples=0,sustain=0
      this.onState('ready')
      this.timer=setInterval(()=>{
        analyser.getFloatTimeDomainData(time)
        analyser.getByteFrequencyData(freq)
        let sq=0,wide=0,peak=0
        for(let i=0;i<time.length;i++)sq+=time[i]**2
        for(let i=2;i<173;i++){wide+=freq[i];peak=Math.max(peak,freq[i])}
        const amplitude=Math.sqrt(sq/time.length)
        if(samples++<10){ambient+=amplitude*.1;return}
        const floor=clamp(ambient*2.7,.023,.117)
        const air=wide>peak*10.6&&amplitude>floor
        sustain=air||amplitude>Math.max(.085,floor*1.38)?sustain+1:Math.max(0,sustain-1)
        this.onState('signal',clamp(amplitude/floor))
        if(sustain>=6){this.stop();this.success()}
      },32)
    }catch{if(this.token===id){this.stop();this.onState('blocked')}}
  }
}
