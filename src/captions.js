import * as T from 'three'
import {smooth,uni} from './math.js'

// The two typeset intertitles are drawn with the local display fonts. The
// moving clock face, ten countdown numerals and birthday type are 3D meshes.
export function makeCaptions(renderer,mobile){
  const c=document.createElement('canvas')
  c.width=mobile?1100:1680;c.height=c.width/4
  const pen=c.getContext('2d')
  const tex=new T.CanvasTexture(c)
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  const material=new T.ShaderMaterial({
    uniforms:uni({caption:tex,rect:new T.Vector2(),center:0,level:0,mask:0}),
    depthWrite:false,depthTest:false,transparent:true,toneMapped:false,
    vertexShader:/*glsl*/`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:/*glsl*/`
      uniform float center,level,mask;
      uniform sampler2D caption;
      uniform vec2 rect;
      varying vec2 st;
      void main(){
        vec2 p=(st-vec2(.5,center))/rect+.5;
        float a=(1.-smoothstep(.0,center+rect.y*.72,st.y))*mask;
        // Local falloff keeps the small digits crisp over polished brass.
        vec2 q=(p-.5)*vec2(2.54,2.19);
        a=1.-(1.-a)*(1.-.88*exp(-2.71*dot(q,q)));
        vec4 glyph=vec4(0.);
        if(all(greaterThanEqual(p,vec2(0.)))&&all(lessThanEqual(p,vec2(1.))))glyph=texture2D(caption,p);
        float alpha=mix(a,1.,glyph.a);
        gl_FragColor=vec4(mix(vec3(.008,.025,.067),glyph.rgb,glyph.a/max(.0001,alpha)),alpha*level);
      }
    `})
  const card=new T.Mesh(new T.PlaneGeometry(2,2),material)
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  card.frustumCulled=false
  let last=-1
  function compose(sec){
    pen.setTransform(c.width/1680,0,0,c.width/1680,0,0)
    pen.clearRect(0,0,1680,420)
    pen.shadowColor='#03081d';pen.shadowBlur=12;pen.shadowOffsetY=2
    pen.textAlign='center';pen.textBaseline='middle'
    const open=sec<=10
    const y=open?293:210
    if(open){
      pen.font='94px Song,"Noto Serif SC",SimSun,serif'
      pen.fillStyle='#fff0cc'
      pen.letterSpacing='16px'
      pen.fillText('跨年钟声与我的生日序章',848,158)
    }
    pen.fillStyle='#ffe5b9'
    pen.letterSpacing=open?'8px':'6px'
    pen.font=(open?'55px':'89px')+' Celeste,Georgia,serif'
    const clock='23 : 59 : '+String(sec).padStart(2,'0')
    const label=open?'2026.12.31    /    '+clock:clock
    pen.fillText(label,843,y)
    const offset=(open?474:293)
    for(const s of [-1,1]){
      pen.save()
      pen.translate(840+offset*s,y)
      pen.scale(s,1)
      const grad=pen.createLinearGradient(0,0,184,0)
      grad.addColorStop(0,'#ffdb95');grad.addColorStop(1,'#ffdb9500')
      pen.fillStyle=grad;pen.fillRect(0,-1,184,2)
      pen.rotate(Math.PI/4);pen.fillRect(-6,-6,12,12)
      pen.restore()
    }
    if(!open){
      for(let j=0;j<60;j++){
        const h=j%5===0?16:7
        pen.fillStyle=j<=sec?'#ffe3ab':'#ffe4b055'
        pen.fillRect(840+(j-29.5)*14-1,284-h/2,2,h)
      }
    }
    tex.needsUpdate=true
  }
  return {
    draw(t,w,h){
      if(t<3.22||t>=50)return
      const sec=Math.floor(t)
      if(sec!==last){compose(sec);last=sec}
      const open=t<11,aspect=w/h
      const width=open?Math.min(w*1.06,h*.95):Math.min(w*.85,h*.65)
      const u=material.uniforms
      u.rect.value.set(width/w,width*.25/h)
      u.center.value=open?(aspect<1?.167:.134):aspect<1?.119:.083
      u.mask.value=open?.88:.71
      u.level.value=open?smooth(3.23,4.37,t)*(1.-smooth(9.6,10.87,t)):smooth(11,11.73,t)*(1.-smooth(49.26,49.97,t))*.94
      renderer.autoClear=false
      renderer.render(card,camera)
      renderer.autoClear=true
    },
    dispose(){tex.dispose();card.geometry.dispose();material.dispose()}
  }
}
