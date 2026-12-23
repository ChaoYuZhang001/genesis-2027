import './style.css'
import {mountIcons} from './icons.js'
import {createWorld} from './world.js'
import {Soundtrack} from './audio.js'
import {experience} from './experience.js'

const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()))
const canvas=document.getElementById('stage')
const params=new URLSearchParams(location.search)
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const master=local&&params.get('capture')==='1'
const mobile=!master&&(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:720px)').matches)
async function init(){
  mountIcons()
  const boot=window.boot
  const audio=master?null:new Soundtrack()
  const typefaces=Promise.allSettled([document.fonts.load('36px Song','星阙'),document.fonts.load('72px Celeste','2027')])
  const textures=await boot.assets
  boot.stage(58)
  await nextFrame()
  const world=await createWorld(canvas,{textures,mobile,master,onStage:async n=>{boot.stage(n);await nextFrame()}})
  await typefaces
  await world.warmup()
  if(master){
    world.resize(1920,1080)
    const gl=world.renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    window.__capture={
      renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL 2.0',
      world,gl,
      draw(frame,energy){
        // Three full 4K poses within a half-frame shutter. Positive sample
        // offsets keep every attack and cut on the intended first frame.
        // Accumulate in reverse order so the reported state is the true PTS.
        for(let i=0;i<3;i++){
          const state=world.draw({mode:'film',time:(frame+(2-i)/6)/60,energy,still:true,
            shutter:{first:i===0,last:i===2,weight:1/3}})
          if(i===2)return state
        }
      }
    }
    boot.finish();return
  }
  const api=experience(world,audio)
  if(params.has('audit'))window.__genesis=api
  await nextFrame()
  boot.finish()
}
init().catch(error=>{
  console.error('GENESIS initialization:',error)
  window.boot.fail('三维场景暂不可用，可先观看影片')
  window.__initError=error.message
})
