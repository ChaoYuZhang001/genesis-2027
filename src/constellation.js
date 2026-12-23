import * as T from 'three'
import {rnd,uni,CAKE} from './math.js'

// Sample the actual type meshes, with more sparks where the strokes carry
// more surface area. A single call animates all three lines on the GPU.
export function constellation(parent,words,mobile){
  const random=rnd(190175)
  const count=mobile?11400:38500
  const marks=new Float32Array(count*3)
  const p=new T.Vector3(),q=p.clone(),r=p.clone(),v=p.clone()
  const faces=[]
  let area=0
  for(const mesh of words){
    const {geometry:g,position:offset}=mesh
    const {position}=g.attributes
    const caps=g.groups[0]
    for(let i=caps.start;i<caps.start+caps.count;i+=3){
      p.fromBufferAttribute(position,g.index.getX(i))
      q.fromBufferAttribute(position,g.index.getX(i+1))
      r.fromBufferAttribute(position,g.index.getX(i+2))
      if(p.z<=0||q.z<=0||r.z<=0)continue
      q.sub(p);r.sub(p)
      area+=v.crossVectors(q,r).length()
      faces.push({position,offset,idx:g.index,i,area})
    }
  }
  let face=0
  for(let n=0;n<count;n++){
    const threshold=(n+random())*area/count
    while(faces[face].area<threshold)face++
    const {idx,position,offset,i}=faces[face]
    p.fromBufferAttribute(position,idx.getX(i))
    q.fromBufferAttribute(position,idx.getX(i+1))
    r.fromBufferAttribute(position,idx.getX(i+2))
    const a=Math.sqrt(random()),b=random()
    v.copy(p).multiplyScalar(1-a).addScaledVector(q,a*b).addScaledVector(r,a*(1-b)).add(offset)
    v.z+=.04
    v.toArray(marks,3*n)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(marks,3))
  const uniforms=uni({t:0,wick:new T.Vector3(),power:mobile?2.45:4.8})
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:/*glsl*/`
      uniform float t,power;
      uniform vec3 wick;
      varying vec3 light;
      float rnd(float id){return fract(sin(id*7.8913)*19439.187);}
      void main(){
        float id=float(gl_VertexID);
        float a=rnd(id+13.),b=rnd(id+5.),c=rnd(id+9.);
        float delay=.29*a+.18*(.5-position.x/12.)+.065*c;
        float f=clamp((t-delay)*1.10,0.,1.);
        float k=smoothstep(0.,1.,f);
        vec3 p=mix(wick,position,k);
        float bow=sin(f*3.14159265);
        float angle=f*5.3331853+floor(b*3.)*2.0944+a*.24;
        p.y+=bow*(.36+1.45*cos(angle)+.85*(b-.5));
        p.z+=bow*(1.66*sin(angle)+1.2*(c-.5));
        p.x+=bow*(c-.5)*1.4;
        float alpha=smoothstep(0.,.24,f)*(1.-smoothstep(1.16,1.70,t+.11*b));
        float sparkle=.11+.89*pow(.5+.5*cos(22.*t+id),5.);
        vec3 hue=mix(vec3(1.,.42,.08),vec3(1.,.87,.61),a);
        if(b>.88)hue=vec3(.14,.63,1.);
        light=hue*alpha*power*sparkle*(.68+1.17*b)*(.19+.81*bow);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=(1.49+2.8*c+4.*step(.971,a))*(.74+bow*.27);
      }
    `,fragmentShader:/*glsl*/`
      varying vec3 light;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(light*exp(-4.*dot(p,p)),1.);
      }
    `
  })
  const dust=new T.Points(g,m)
  dust.name='烛愿 · Sparks to brass'
  dust.frustumCulled=false
  dust.renderOrder=12
  parent.add(dust)
  return (t,free)=>{
    dust.visible=!free&&t>=76&&t<78
    if(!dust.visible)return
    uniforms.t.value=t-76
    parent.worldToLocal(uniforms.wick.value.copy(CAKE).setY(12.81+.117*Math.sin(1.3*t)))
  }
}
