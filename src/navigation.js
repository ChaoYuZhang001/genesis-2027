import {clamp} from './math.js'

export function bindControls(pilot,handlers){
  const canvas=document.querySelector('#stage')
  const joy=document.querySelector('#joy')
  const stick=joy.firstElementChild
  const pressed=new Map()
  let click=null,pinch=null,stickX=0,stickY=0
  const size=()=>Math.min(innerWidth,innerHeight)
  canvas.addEventListener('pointerdown',e=>{
    if(handlers.mode()==='home')return
    canvas.setPointerCapture(e.pointerId)
    pressed.set(e.pointerId,{x:e.clientX,y:e.clientY})
    click=pressed.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null
    if(pressed.size===2){
      const [a,b]=Array.from(pressed.values())
      pinch=Math.max(3,Math.hypot(a.x-b.x,a.y-b.y))
    }
  })
  canvas.addEventListener('pointermove',e=>{
    const p=pressed.get(e.pointerId)
    if(!p||handlers.mode()!=='free')return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(click&&Math.hypot(e.clientX-click.x,e.clientY-click.y)>7)click=null
    p.x=e.clientX;p.y=e.clientY
    if(pressed.size===2){
      const [a,b]=Array.from(pressed.values())
      const scale=Math.max(3,Math.hypot(a.x-b.x,a.y-b.y))
      if(pinch)pilot.zoom(pinch/scale)
      pinch=scale
      pilot.walk(-dx*pilot.radius/size()*.4,0,dy*pilot.radius/size()*.4)
    }else if(!click){
      if(e.buttons&2||e.shiftKey)pilot.walk(-dx*pilot.radius/size(),0,dy*pilot.radius/size())
      else pilot.rotate(3.2*dx/size(),2.17*dy/size())
    }
  })
  function release(e) {
    pressed.delete(e.pointerId)
    if(pressed.size!==2)pinch=null
    if(e.type==='pointerup'&&click&&performance.now()-click.t<700&&Math.hypot(click.x-e.clientX,click.y-e.clientY)<9)handlers.tap(click.x,click.y)
    click=null
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    if(handlers.mode()!=='free')return
    e.preventDefault();pilot.zoom(Math.exp(clamp(e.deltaY*.0011,-.32,.32)))
  },{passive:false})
  window.addEventListener('keydown',e=>{
    if(!document.querySelector('dialog[open]')&&!(e.target instanceof HTMLInputElement)&&!e.metaKey&&!e.ctrlKey&&!e.altKey) {
      handlers.wake()
      const key=e.key.toLowerCase()
      if(handlers.mode()==='free')pilot.keys.add(key)
      if(e.repeat)return
      if(key==='m')handlers.audio()
      if(key==='f')handlers.expand()
      if(key==='escape'&&handlers.mode()!=='home'&&!document.fullscreenElement)handlers.home()
      if(key===' '&&handlers.mode()!=='home'){
        e.preventDefault()
        if(handlers.mode()==='film')handlers.pause()
        else handlers.burst()
      }
      if(key==='tab')pilot.keys.clear()
    }
  })
  window.addEventListener('keyup',e=>pilot.keys.delete(e.key.toLowerCase()))
  function joystick(e){
    const r=joy.getBoundingClientRect()
    let x=(e.clientX-r.x-r.width*.5)/(r.width*.36), y=(e.clientY-r.y-r.height*.5)/(r.height*.36)
    const len=Math.max(1,Math.hypot(x,y))
    stickX=x/len;stickY=y/len
    stick.style.transform=`translate(${stickX*r.width*.31}px,${stickY*r.height*.31}px)`
  }
  joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);joystick(e)})
  joy.addEventListener('pointermove',e=>{if(joy.hasPointerCapture(e.pointerId))joystick(e)})
  function reset(){stickX=stickY=0;stick.style.transform='none';pressed.clear();pilot.keys.clear()}
  joy.addEventListener('lostpointercapture',reset)
  window.addEventListener('blur',reset)
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')handlers.wake()})
  return dt=>{if(stickX||stickY)pilot.walk(stickX*dt*13,stickY*dt*13,0)}
}
