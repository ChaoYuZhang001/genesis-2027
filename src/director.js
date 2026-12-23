import * as T from 'three'
import {smooth,mix,clamp,TAU,ramp,CAKE} from './math.js'

const {sin,cos,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const ease=x=>.5-.5*cos(PI*x)
const origin=v(0,0,0)
const asPose=(eye,look,fov=42,roll=0)=>({eye,look,fov,roll})
const orbit=(angle,r,y,focus,at=origin,fov=42,roll=0)=>asPose(v(at.x+r*sin(angle),y,at.z+r*cos(angle)),focus,fov,roll)
export const movieTime = t => t<3 ? 63.75+t : t
export const shotTimes=[0,3,12,20,28,35,42,49,60,63,65,70,76,83,90]
export function interpolate(a,b,q){
  const eye=a.eye.clone().lerp(b.eye,q),look=a.look.clone().lerp(b.look,q)
  // Bend a mode-change path around the sculptures whenever the straight
  // track would cross them. Keep the two endpoints and the target intact.
  for(const [z,r,top] of [[0,11.5,31],[47,6.35,15]]){
    if(eye.y>=top+7)continue
    const ax=a.eye.x,az=a.eye.z-z,bx=b.eye.x,bz=b.eye.z-z
    const dx=bx-ax,dz=bz-az
    const k=clamp(-(ax*dx+az*dz)/(dx*dx+dz*dz+.000001))
    const nearest=Math.hypot(ax+k*dx,az+k*dz)
    if(nearest>=r+3)continue
    const start=Math.atan2(ax,az),turn=Math.atan2(az*bx-ax*bz,ax*bx+az*bz)
    const angle=start+turn*q,dist=mix(Math.hypot(ax,az),Math.hypot(bx,bz),q)
    const amount=smooth(r+3,r,nearest)*smooth(top+7,top,eye.y)
    eye.x=mix(eye.x,dist*sin(angle),amount)
    eye.z=mix(eye.z,z+dist*cos(angle),amount)
  }
  return asPose(eye,look,mix(a.fov,b.fov,q),mix(a.roll,b.roll,q))
}

export function filmPose(t,aspect=16/9){
  const portrait=smooth(1.46,.58,aspect)
  // Shot timing is expressed on the scene clock. Pre-roll maps onto the same
  // segment of the third dolly, including all its easing and physical events.
  let p
  if(t<12){
    const f=ramp(3,12,t),s=.3*f+.7*ease(f)
    p=asPose(v(6+12*sin(2.2*s),3.2+9.6*s,76-30*s),v(1.3-1.3*s,12+1.8*s,0),39+3*s,-.015*(1-s))
  }else if(t<20){
    const f=ramp(12,20,t),s=.6*f+.4*ease(f)
    p=orbit(-.41-1.23*s,31-4.5*s,2.1+14.1*s,v(0,10.9+3.5*s,0),origin,53-7*s,.026*sin(f*PI))
  }else if(t<28){
    const f=ramp(20,28,t),s=.55*f+.45*ease(f)
    p=orbit(1.57-1.42*s,25-5.5*s,35.5-16*s,v(0,21-5*s,0),origin,42-3*s,-.023*sin(f*PI))
  }else if(t<35){
    const f=ramp(28,35,t),s=.35*f+.65*ease(f)
    // A close pass across the brass escapement. The eye stays outside z=8.
    p=asPose(v(-6.1+10.9*s,12.6+3.3*s,11.44+4.5*s),v(-.78+.89*s,13.2+.93*s,4.85),43+3*s,-.041+.075*s)
  }else if(t<42){
    const f=ramp(35,42,t),s=.34*f+.66*ease(f)
    p=asPose(v(-19.3+15.7*s,3.57+6*s,-20.6-2.4*s),v(1.5,12.35+3.4*s,1),58-7*s,.021-.038*s)
  }else if(t<49){
    const f=ramp(42,49,t),s=.45*f+.55*ease(f)
    p=orbit(.79-.74*s,37+20*s,32-24*s,v(0,12+3*s,0),origin,45-9*s,.022*(1-s))
  }else if(t<60){
    const f=ramp(49,60,t)
    const s=.32*f+.58*ease(f)+.1*smooth(58.9,60,t)
    p=orbit(-.34*(1-s),55-24*s,9.5+4.5*s,v(0,14,3+3*s),origin,39+2*s)
  }else if(t<63){
    const f=ramp(60,63,t)
    const s=f*.5+ease(f)*.5
    const tilt=smooth(61.55,63,t)
    p=asPose(v(1.5-13.5*s,4.35+4.6*s,91-21*s),v(0,19.5-10.4*tilt,13.+34.*tilt),47-6*s,-.018*sin(f*PI))
  }else if(t<70){
    const f=ramp(63,70,t)
    const s=.32*f+.68*ease(f)
    const g=smooth(63,65.18,t)
    p=orbit(-.65+.53*s,24.8-5.0*g+2.4*s,8.25+5.72*s,v(0,8.82-.26*s,47),CAKE,40-.9*s,-.011*(1-g))
  }else if(t<76){
    const f=ramp(70,76,t)
    const s=.52*f+.48*ease(f)
    p=orbit(.16+.84*s,13.85-1.17*s,9.53+5.44*s,v(0,8.72+2.96*s,47),CAKE,39-3*s,.013*sin(f*PI))
  }else{
    const f=ramp(76,90,t),s=.34*f+.66*ease(f)
    const shift=(1-portrait)*mix(5.56,7.9,s)*Math.min(1,aspect/1.68)
    const a=.39+.48*s
    const target=v(-shift*cos(a),8.92+portrait*2.7,47+shift*sin(a))
    p=orbit(a,22.9+8.3*s,10.8-1.4*s,target,CAKE,39+2*s)
  }
  if(portrait){
    const scale=t>=60&&t<63?1.55:t>=63&&t<70?1.57:t>=76?1.43:t>=28&&t<35?1.48:1.23
    p.fov*=mix(1,scale,portrait)
  }
  return p
}

export function homePose(time,aspect){
  const portrait=smooth(1.15,.70,aspect)
  const a=-.38+.075*sin(.19*time)
  const cameraX=sin(a)*55, cameraZ=cos(a)*55
  const dx=-13.6*(1-portrait)*clamp(aspect/1.72,.65,1.13)
  return asPose(v(cameraX,10+1.86*sin(.23*time),cameraZ),v(dx*cos(a),13.3-portrait*7.1,-dx*sin(a)),39+portrait*15)
}
export function applyPose(camera,p){
  camera.position.copy(p.eye)
  camera.up.set(0,1,0)
  camera.lookAt(p.look)
  camera.rotateZ(p.roll)
  camera.fov=p.fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}

export class Pilot {
  constructor() {
    this.aim=v(0,14,0)
    this.goal=this.aim.clone()
    this.phi=this.targetPhi=.15
    this.yaw=this.targetYaw=-.36
    this.radius=this.targetRadius=48
    this.fov=43
    this.drag=null
    this.keys=new Set()
    this.lastMove=0
  }
  touch() { this.lastMove=performance.now() }
  setFrom(p){
    const d=p.eye.clone().sub(p.look)
    this.aim.copy(p.look)
    this.goal.copy(p.look)
    this.radius=this.targetRadius=d.length()
    this.yaw=this.targetYaw=Math.atan2(d.x,d.z)
    this.phi=this.targetPhi=Math.asin(d.y/this.radius)
    this.fov=p.fov
    this.touch()
  }
  setPlace(place,aspect) {
    const compact=aspect<.9
    const places={
      cake:[0,10.2,47,-.61,.075,compact?30.6:26.5],
      tower:[0,13.7,0,-.37,.05,compact?57:50],
      dial:[0,14,4.75,.16,.042,compact?24:15.8],
      bridge:[-5,5,-29,-.46,.15,compact?39:31],
      garden:[51,7.8,30,-.87,.003,compact?41:32],
      sky:[0,11,14,.74,.61,compact?78:65],
    }
    const [x,y,z,a,b,r]=places[place]||places.tower
    this.goal.set(x,y,z)
    this.targetYaw=a+Math.round((this.yaw-a)/TAU)*TAU
    this.targetPhi=b
    this.targetRadius=r
    this.touch()
  }
  rotate(x,y){
    this.targetYaw-=x
    this.targetPhi=clamp(this.targetPhi+y,-.37,1.38)
    this.touch()
  }
  zoom(factor) {
    this.targetRadius=clamp(this.targetRadius*factor,5,93)
    this.touch()
  }
  walk(x,z,y){
    const {yaw,goal}=this
    goal.x=clamp(goal.x+x*cos(yaw)+z*sin(yaw),-83,83)
    goal.y=clamp(goal.y+y,2,43)
    goal.z=clamp(goal.z-x*sin(yaw)+z*cos(yaw),-82,85)
    this.touch()
  }
  update(dt,aspect,auto){
    const speed=(this.keys.has('shift')?28:11)*dt
    const k=(a,b)=>+this.keys.has(a)-this.keys.has(b)
    const x=k('d','a')+k('arrowright','arrowleft'), z=k('s','w')+k('arrowdown','arrowup'),y=k('e','q')
    if(x||y||z)this.walk(x*speed,z*speed,y*speed)
    const a=1-Math.exp(-dt*4.5), b=1-Math.exp(-dt*10)
    if(auto&&performance.now()-this.lastMove>7500)this.targetYaw+=.028*dt
    this.yaw=mix(this.yaw,this.targetYaw,b)
    this.phi=mix(this.phi,this.targetPhi,b)
    this.fov=mix(this.fov,aspect<.9?56:43,a)
    this.aim.lerp(this.goal,a)
    this.radius=mix(this.radius,this.targetRadius,a)
    const p=orbit(this.yaw,this.radius*cos(this.phi),this.aim.y+sin(this.phi)*this.radius,this.aim,this.aim,this.fov)
    // The two moving sculptures have generous clearance volumes for orbit
    // gestures. The eye can still dive low enough to see the underside.
    p.eye.y=clamp(p.eye.y,1.25,80)
    for(const [cx,cz,r,top] of [[0,0,11.4,31],[0,47,6.1,14]]){
      const dx=p.eye.x-cx,dz=p.eye.z-cz,l=Math.hypot(dx,dz)
      if(l<r&&p.eye.y<top&&p.eye.y>1.55) {
        const a=Math.atan2(dx,dz)
        p.eye.x=cx+r*sin(a);p.eye.z=cz+r*cos(a)
      }
    }
    return p
  }
}
