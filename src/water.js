import * as T from 'three'
import {uni,NOISE} from './math.js'

// Projective mirror pass: mirror the eye and its up vector through y = 0.
// The displaced surface samples this world projection with a varying normal.
export function makeRiver(scene,renderer,uniforms,{mobile,master,hdr}) {
  const tex=new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
  const view=new T.PerspectiveCamera()
  const direction=new T.Vector3(), aim=new T.Vector3()
  const projection=new T.Matrix4()
  const u={...uniforms,...uni({mirror:tex.texture,projMirror:projection,texel:new T.Vector2()})}
  const m=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:/*glsl*/`
      varying vec3 wp;
      varying vec4 clip;
      uniform mat4 projMirror;
      uniform float uTime,uPulse;
      void main(){
        vec3 w=(modelMatrix*vec4(position,1.)).xyz;
        // Long gravity waves and the circular pressure front at midnight.
        float r=length(w.xz);
        float height=.067*sin(.29*w.x+.47*w.z+uTime*1.83)
                   +.055*sin(.51*w.x-.19*w.z+uTime*1.41)
                   +.035*sin(.72*w.z-uTime*.91)
                   +.13*sin(1.77*r-uTime*7.8)*exp(-.041*r);
        height+=.21*exp(-.041*pow(abs(r-(uTime-60.)*16.),2.));
        w.y=height;
        wp=w;
        clip=projMirror*vec4(w.x,0.,w.z,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 wp;
      varying vec4 clip;
      uniform sampler2D mirror;
      uniform vec2 texel;
      uniform float uTime,uPulse,uBass,uFormation;
      ${NOISE}
      vec2 ripples(vec2 p) {
        float t=uTime;
        vec2 q=p*.57;
        vec2 a=texture2D(uNoise,(q*vec2(.86,2.9)+t*vec2(.54,1.28))/256.).rg;
        vec2 b=texture2D(uNoise,(q*vec2(2.67,6.2)-t*vec2(.94,.86)+a)/256.).bg;
        vec2 c=texture2D(uNoise,(q*vec2(6.2,12.5)+t*vec2(-1.,1.7)+b)/256.).ra;
        vec2 d=texture2D(uNoise,(q*vec2(11.7,23.)+t*vec2(1.4,-1.04))/256.).ba;
        return (a-.5)*.29+(b-.5)*.20+(c-.5)*.115+(d-.5)*.061;
      }
      void main(){
        vec3 eye=cameraPosition-wp;
        float dist=length(eye);
        vec3 v=eye/max(.001,dist);
        vec2 p=wp.xz;
        vec2 rip=ripples(p);
        float ls=length(p);
        float rs=length(p-vec2(0.,47.));
        float a=.16*cos(.7*p.y+uTime*1.8)+.08*cos(p.x-uTime*.8);
        vec2 slope=rip*vec2(.18,.45)+vec2(.007,a*.09);
        slope+=.123*normalize(p+vec2(.001))*cos(1.77*ls-7.8*uTime)*exp(-.047*ls);
        slope+=.05*normalize(p-vec2(0.,47.01))*cos(2.7*rs-3.8*uTime)*exp(-.095*rs)*uFormation;
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 r=reflect(-v,n);
        float fres=.14+.86*pow(1.-clamp(dot(n,v),0.,1.),3.);
        vec2 uv=clip.xy/clip.w*.5+.5;
        vec2 offs=vec2(dot(slope,normalize(v.zx*vec2(1.,-1.)+.0001)),dot(slope,v.xz));
        uv+=offs*vec2(.086,.29)*(.48+.52*smoothstep(0.,20.,dist));
        uv+=vec2(.008*rip.x,.094*rip.y)*min(1.,31./dist);
        vec2 tap=texel*vec2(.64,1.12);
        vec3 reflectColor=texture2D(mirror,uv).rgb*.52;
        reflectColor+=.24*texture2D(mirror,uv+tap).rgb;
        reflectColor+=.24*texture2D(mirror,uv-tap).rgb;
        vec3 base=vec3(.004,.016,.036)+.009*vec3(0.,1.,1.7)*(.5+rip.x);
        vec3 col=mix(base,reflectColor*vec3(.72,.78,.86),.19+.59*fres);
        vec3 lightA=normalize(vec3(0.,14.,1.)-wp);
        vec3 lightB=normalize(vec3(0.,9.,47.)-wp);
        float glint=pow(max(dot(r,lightA),0.),150.)*(.7+uBass*.26+uPulse);
        glint+=pow(max(dot(r,lightB),0.),110.)*uFormation*.67;
        glint+=pow(max(dot(r,normalize(vec3(-.53,.3716,-1.))),0.),540.)*.62;
        col+=vec3(.93,.45,.18)*glint;
        col+=vec3(.006,.015,.028)*smoothstep(.36,.62,rip.x+rip.y);
        float ring=ls-(uTime-60.)*16.;
        col+=vec3(.84,.52,.19)*exp(-.6*ring*ring)*exp(-ls*.027);
        col=mix(col,vec3(.043,.066,.129),smoothstep(65.,197.,dist)*.74);
        gl_FragColor=vec4(max(col,vec3(0.)),1.);
      }
    `})
  const seg=mobile?86:master?300:168
  const plane=new T.Mesh(new T.PlaneGeometry(370,370,seg,seg).rotateX(-Math.PI/2),m)
  plane.name='镜河 · Planar reflection'
  plane.renderOrder=3;scene.add(plane)
  let frame=0
  return {
    resize(w,h){
      const factor=master?.8:mobile?.43:.56
      tex.setSize(Math.ceil(w*factor),Math.ceil(h*factor))
      u.texel.value.set(1/tex.width,1/tex.height)
      frame=0
    },
    reflect(camera,omit,force=false){
      if(mobile&&!force&&frame++%2) return
      view.position.copy(camera.position);view.position.y*=-1
      camera.getWorldDirection(direction);direction.y*=-1
      aim.copy(view.position).add(direction)
      view.up.set(0,1,0).applyQuaternion(camera.quaternion)
      view.up.y*=-1
      view.lookAt(aim)
      view.projectionMatrix.copy(camera.projectionMatrix)
      view.updateMatrixWorld()
      projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
      plane.visible=false
      const hidden=omit.filter(o=>o&&o.visible)
      for (const o of hidden)o.visible=false
      renderer.setRenderTarget(tex)
      renderer.render(scene,view)
      for (const o of hidden)o.visible=true
      plane.visible=true
    },
    dispose(){tex.dispose()}
  }
}
