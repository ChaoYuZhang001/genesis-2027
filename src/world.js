import * as T from 'three'
import {CAKE,clamp,ramp,smooth,uni,noiseTile,pulse,releaseTree} from './math.js'
import {homePose,applyPose,filmPose,movieTime} from './director.js'
import {makeCake} from './cake.js'
import {makeTower} from './tower.js'
import {makeType} from './inscriptions.js'
import {studio,lightRig,makeSky,shafts} from './firmament.js'
import {makeGrade} from './grade.js'
import {makeCaptions} from './captions.js'
import {makeRiver} from './water.js'
import {skyline} from './skyline.js'
import {district} from './district.js'
import {makeLights} from './lanterns.js'
import {fireworks} from './fireworks.js'

export async function createWorld(canvas,{textures,master=false,mobile=false,onStage=()=>{}}) {
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false,
    depth:true,preserveDrawingBuffer:master,stencil:false})
  renderer.info.autoReset=false
  renderer.setPixelRatio(1)
  const gl=renderer.getContext()
  const hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float')
  const options={master,mobile,hdr}
  // A 4K HDR buffer feeds a 1080p resolve for every master exposure.
  const ss=master?2:1
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(42,1,.24,424)
  const noise=noiseTile()
  const u=uni({uTime:0,uHeight:1,uNoise:noise,uBass:0,uMid:0,uTreble:0,uPulse:0,uFormation:0,
    uBurst:0,uCake:CAKE.clone()})
  const [nebula,filigree]=textures.map(image=>{
    const texture=new T.Texture(image)
    texture.colorSpace=T.SRGBColorSpace
    texture.wrapS=T.RepeatWrapping
    texture.needsUpdate=true
    return texture
  })
  filigree.wrapS=filigree.wrapT=T.MirroredRepeatWrapping
  filigree.anisotropy=mobile?2:4
  const env=studio(renderer,hdr)
  scene.environment=env.texture
  scene.environmentIntensity=.68
  scene.fog=new T.FogExp2(0x233658,.0083)
  const rig=lightRig(scene)
  const key=scene.children.find(o=>o.isDirectionalLight)
  const wantShadow=!mobile&&hdr
  if(wantShadow){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    key.castShadow=true
    key.shadow.mapSize.setScalar(master?2048:1024)
    key.shadow.bias=-.00017
    key.shadow.normalBias=.024
    scene.add(key.target)
  }
  makeSky(scene,u,nebula,mobile)
  skyline(scene,u,mobile)
  district(scene,u,mobile)
  const mist=shafts(scene,u,mobile)
  await onStage(68)
  const tower=makeTower({mobile})
  const cake=makeCake({mobile,texture:filigree})
  const mainParts=[tower.group,cake.group]
  if(wantShadow){
    tower.group.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true}})
  }
  cake.group.position.copy(CAKE)
  scene.add(...mainParts)
  const lights=makeLights(scene,u,mobile)
  const fire=fireworks(scene,u,options)
  const river=makeRiver(scene,renderer,u,options)
  const grade=makeGrade(renderer,options)
  const captions=makeCaptions(renderer,mobile)
  await onStage(76)
  const type=makeType(scene,mobile)
  const omit=[mist,fire.rain,lights.drift,type.message]
  const state={seconds:0,width:0,height:0,scale:1,pose:null,mode:'home',hdr,master,mobile,formation:0,
    triangles:0,calls:0,particles:0}
  function resize(w,h,scale=1){
    state.scale=scale
    const width=Math.max(2,Math.round(w*scale/2)*2),height=Math.max(2,Math.round(h*scale/2)*2)
    if(state.width===width&&state.height===height)return
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    river.resize(width*ss,height*ss)
    grade.resize(width*ss,height*ss,scale)
    state.width=width;state.height=height
  }
  const chooseShadow=(birthday)=>{
    if(!wantShadow)return
    const x=birthday?7.6:18
    const y=birthday?8.2:14
    const z=birthday?47:0
    key.position.set(-16,y+32,z+24)
    key.target.position.set(0,y,z)
    const c=key.shadow.camera
    if(c.top!==x){
      Object.assign(c,{top:x,bottom:-x,left:-x,right:x,near:4,far:88})
      c.updateProjectionMatrix()
    }
  }
  function draw({time,mode='film',now=time,energy={low:.5,mid:.52,high:.48},pose,
                 flame=1,still=false,clean=false,beforeDraw,shutter,elapsedLoops=0}){
    renderer.info.reset()
    const home=mode==='home',free=mode==='free'
    const t=home?12+now%36:movieTime(time)+(free?elapsedLoops:0)
    const major=home?0:pulse(t,60,1.87)
    const third=home?0:pulse(time,3,6.4)
    const candle=home?0:pulse(t,65,4.2)
    const f=home?0:ramp(61.94,65,t)
    Object.assign(state,{mode,time,seconds:t,formation:f})
    const p=pose||(home?homePose(now,camera.aspect):filmPose(t,camera.aspect))
    state.pose=p
    applyPose(camera,p)
    chooseShadow(f>.08)
    const phase=home?now+24:t
    const hover=.127*Math.sin(.91*phase)
    const cakeHover=.117*Math.sin(1.3*phase)
    u.uHeight.value=state.height*ss
    u.uTime.value=phase
    u.uBass.value=energy.low;u.uMid.value=energy.mid;u.uTreble.value=energy.high
    u.uPulse.value=major;u.uFormation.value=f
    u.uCake.value.y=CAKE.y+cakeHover
    tower.group.position.y=hover
    tower.update(t,energy)
    cake.group.visible=f>.00005
    if(cake.group.visible){
      cake.group.position.y=CAKE.y+cakeHover
      cake.group.rotation.y=.26*Math.sin(.39*(t-65))+(1-f)*.9
      cake.update(t,f,flame*(t>=65?1:0),energy)
    }
    lights.update(phase)
    type.update(t,camera,free,home)
    if(clean)type.message.visible=false
    const bursts=fire.update(time,now,home,state.scale<.68&&!master)
    u.uBurst.value=bursts
    rig(phase,energy,major,bursts*.37+.66*candle,f)
    if(beforeDraw)beforeDraw(camera,t,now)
    // Render the shadow atlas once and reuse it while drawing the reflected eye.
    if(wantShadow){
      renderer.shadowMap.autoUpdate=false
      renderer.shadowMap.needsUpdate=true
    }
    river.reflect(camera,omit,still)
    renderer.setRenderTarget(grade.main)
    renderer.render(scene,camera)
    const flare=.26*pulse(t,60,8.)+.16*third+.095*candle+(home?.0:.003*bursts)
    const envelope=mode==='film'?1.-smooth(89.1,90,time):1
    const birthday=!home&&t>=63
    const macro=!free&&!home&&(t>=28&&t<35||t>=70&&t<76)
    const title=mode==='film'?smooth(75.99,77.15,t)*(1.-smooth(88.79,89.65,t)):0
    const nearMidnight=!home&&t>=60&&t<63
    const range=p.eye.distanceTo(p.look)
    const focus=free?.92*range:macro?(t>=70?range-1.9:range-.13):nearMidnight?range*.79:
                birthday?range-2.1:range-3.2
    grade.compose(phase,energy,flare,envelope,{
      shutter,distance:Math.max(2,focus),portrait:smooth(1.46,.58,camera.aspect),
      range:macro?.158:birthday?.198:.257,
      aperture:macro?.014:nearMidnight?.0024:birthday?.0086:home?.006:.0047,
      shade:macro?.67:birthday?.59:nearMidnight?.12:.28,title:.94*title
    })
    if(mode==='film'&&!clean&&(!shutter||shutter.last))captions.draw(time,state.width,state.height)
    const info=renderer.info.render
    state.triangles=info.triangles;state.calls=info.calls;state.particles=fire.points
    return state
  }
  async function warmup(){
    await onStage(81)
    resize(352,198,1)
    draw({time:65.6,still:true})
    await onStage(89)
    draw({time:60.25,still:true})
    await onStage(93)
    draw({time:55.5,still:true})
    draw({time:4.8,still:true})
    await onStage(96)
    draw({time:77.3,still:true})
    await onStage(98)
  }
  function dispose(){
    river.dispose();grade.dispose();captions.dispose();env.dispose()
    noise.dispose();nebula.dispose();filigree.dispose()
    mainParts.forEach(g=>g.traverse(m=>{if(m.isInstancedMesh)m.dispose()}))
    key.shadow?.dispose()
    releaseTree(scene);renderer.dispose()
  }
  return {scene,renderer,camera,resize,draw,warmup,dispose,state,fire,omit,cake,tower,type,uniforms:u}
}
