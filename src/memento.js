import qrcode from 'qrcode-generator'
import {NAME,clean,rnd,TAU} from './math.js'
import {filmPose} from './director.js'

const gold='#ffdfa5'
const serif='Celeste, "Times New Roman", serif'
const song='Song, "Songti SC", "Noto Serif SC", "Microsoft YaHei", serif'
const W=1080,H=1920
function spark(ctx,x,y,r,fill=gold){
  ctx.save();ctx.translate(x,y)
  ctx.beginPath()
  for(let i=0;i<8;i++){
    const l=i%2?r*.22:r
    const a=TAU*i/8
    ctx.lineTo(Math.cos(a)*l,Math.sin(a)*l)
  }
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore()
}
function line(ctx,x,y,x2,y2,color=gold,width=2){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2)
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function medallion(ctx,x,y,image,name,second=false){
  ctx.save();ctx.translate(x,y)
  const ring=(r,w,c)=>{
    ctx.lineWidth=w;ctx.strokeStyle=c
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()
  }
  ctx.beginPath();ctx.arc(0,0,122,0,TAU);ctx.fillStyle='#081322';ctx.fill()
  ring(122,2,'#dfa96aaa');ring(111,4,gold)
  for(let i=0;i<40;i++){
    const a=TAU*i/40
    line(ctx,Math.cos(a)*121,Math.sin(a)*121,Math.cos(a)*(i%5?125:134),Math.sin(a)*(i%5?125:134),'#dfb270')
  }
  ctx.save()
  ctx.beginPath();ctx.arc(0,0,107,0,TAU);ctx.clip()
  if(image){
    const width=image.width,height=image.height,side=Math.min(width,height)
    ctx.drawImage(image,(width-side)/2,(height-side)/2,side,side,-108,-108,216,216)
  }else{
    const g=ctx.createLinearGradient(-30,-104,55,109)
    g.addColorStop(0,second?'#193760':'#573242');g.addColorStop(1,second?'#268887':'#b3694c')
    ctx.fillStyle=g;ctx.fillRect(-109,-109,218,218)
    const random=rnd(second?545:82)
    for(let i=0;i<39;i++)spark(ctx,random()*235-117,random()*228-114,1+random()*5,'#fff2cd93')
    ctx.font='118px '+serif;ctx.fillStyle='#fff2d6'
    if(second&&name==='好友'){
      ctx.strokeStyle=gold;ctx.lineWidth=3
      ctx.beginPath();ctx.ellipse(0,0,78,24,-.52,0,TAU);ctx.stroke()
      ring(49,2,'#ffdfa581')
      spark(ctx,0,0,65,'#fff3d9');spark(ctx,44,-43,12);spark(ctx,-41,51,8)
    }else ctx.fillText(Array.from(name)[0]?.toUpperCase()||'✦',0,3,140)
  }
  ctx.restore()
  ctx.font='44px '+serif+', "Microsoft YaHei"';ctx.fillStyle='#fff3d9';ctx.fillText(name,0,188,376)
  ctx.restore()
}
function qr(ctx,url){
  const qr=qrcode(0,'M')
  qr.addData(url);qr.make()
  const count=qr.getModuleCount()
  const pitch=Math.floor(243/(count+8))
  const size=pitch*(count+8)
  const left=905-Math.floor(size/2),top=1740-Math.floor(size/2)
  ctx.fillStyle='#fff0cf';ctx.beginPath();ctx.roundRect(left,top,size,size,10);ctx.fill()
  ctx.fillStyle='#0a1631'
  for(let r=0;r<count;r++)for(let c=0;c<count;c++)
    if(qr.isDark(r,c))ctx.fillRect(left+(c+4)*pitch,top+(r+4)*pitch,pitch,pitch)
}

export function makeMemento(world,room){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=W;c.height=H
  const shot=document.createElement('canvas')
  shot.width=1080;shot.height=1144
  const images=[null,null]
  const frame=document.getElementById('card')
  const input=document.getElementById('cardFriend')
  const save=document.getElementById('save'),share=document.getElementById('share')
  let url,blob,revision=0,entry
  function capture(flame){
    const {width,height,scale}=world.state
    const hidden=world.scene.children.filter(x=>x.visible&&(x.name?.startsWith('祝福')||x.name?.startsWith('愿星')))
    for(const x of hidden)x.visible=false
    try{
      const p=filmPose(65.64,1.78)
      p.fov=43.8
      // Re-render the live geometry into a portrait gate. No video or poster
      // frame is sampled. Pose and aspect are restored on the next draw.
      world.resize(shot.width,shot.height)
      world.draw({time:65.64,now:65.64,pose:p,flame,clean:true,still:true})
      shot.getContext('2d').drawImage(world.renderer.domElement,0,0)
    }finally{
      for(const x of hidden)x.visible=true
      world.resize(width/scale,height/scale,scale)
    }
  }
  async function render(){
    const current=++revision
    const friend=clean(input.value)||'好友'
    save.disabled=share.disabled=true
    ctx.fillStyle='#081222';ctx.fillRect(0,0,W,H)
    ctx.drawImage(shot,0,218)
    const fade=ctx.createLinearGradient(0,0,0,H)
    for(const [y,color] of [[0,'#0b162c'],[216,'#091429'],[438,'#07132400'],[1028,'#07102000'],[1360,'#081426'],[1920,'#050c1a']])fade.addColorStop(y/H,color)
    ctx.fillStyle=fade;ctx.fillRect(0,0,W,H)
    const random=rnd(42)
    for(let i=0;i<270;i++){
      const x=random()*W,y=random()*H
      if(y<290||y>1220)spark(ctx,x,y,random()**3*3.55+1,'#f9d69d85')
    }
    ctx.strokeStyle='#f3c88074';ctx.lineWidth=1.5;ctx.strokeRect(35,35,W-70,H-70)
    for(const x of [35,W-35])for(const y of [35,H-35])spark(ctx,x,y,15)
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=gold
    ctx.font='39px '+serif;ctx.fillText('H A P P Y    B I R T H D A Y',540,105)
    line(ctx,134,103,227,103,'#d49f65');line(ctx,853,103,946,103,'#d49f65')
    spark(ctx,231,103,9);spark(ctx,849,103,9)
    ctx.font='139px '+serif;ctx.fillStyle='#ffe6b7';ctx.fillText(NAME,540,222,941)
    ctx.font='45px '+serif;ctx.fillText('2 0 2 7   ·   0 1   ·   0 1',540,329)
    medallion(ctx,328,1342,images[0],NAME)
    medallion(ctx,752,1342,images[1],friend,true)
    line(ctx,470,1342,608,1342,'#d39b5a94')
    spark(ctx,540,1342,24)
    line(ctx,81,1593,999,1593,'#d5a25c77')
    ctx.textAlign='left'
    ctx.font='45px '+song;ctx.fillStyle='#fff0d5'
    const txt=entry?.text||'新岁平安，生日快乐。'
    const letters=Array.from(txt)
    const label=letters.slice(0,30).join('')+(letters.length>30?'…':'')
    const split=Math.ceil(label.length/2)
    if(ctx.measureText(label).width>689){
      ctx.font='39px '+song
      ctx.fillText(label.slice(0,split),88,1675,672)
      ctx.fillText(label.slice(split),88,1730,672)
    }else ctx.fillText(label,88,1708,677)
    ctx.font='31px '+serif;ctx.fillStyle=gold;ctx.fillText('G E N E S I S   /   2 0 2 7',90,1811)
    ctx.textAlign='center';qr(ctx,room.url)
    const result=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
    if(current!==revision||!result)return
    blob=result
    if(url)URL.revokeObjectURL(url)
    url=URL.createObjectURL(blob)
    frame.src=url
    save.disabled=share.disabled=false
  }
  for(const [i,id] of ['selfPic','friendPic'].entries()){
    const el=document.getElementById(id)
    el.addEventListener('change',async()=>{
      const file=el.files?.[0]
      if(!file)return
      try{
        const temp=URL.createObjectURL(file)
        const image=new Image()
        try{image.src=temp;await image.decode()}finally{URL.revokeObjectURL(temp)}
        const target=document.createElement('canvas')
        target.width=target.height=512
        const n=Math.min(image.width,image.height)
        target.getContext('2d').drawImage(image,(image.width-n)/2,(image.height-n)/2,n,n,0,0,512,512)
        images[i]=target
        el.parentNode.lastChild.textContent=i?'更换好友':'更换寿星'
        await render()
      }catch{el.parentNode.lastChild.textContent='请换张照片'}
      el.value=''
    })
  }
  input.addEventListener('input',render)
  function download(){
    if(!url)return
    const a=document.createElement('a')
    a.href=url;a.download='GENESIS_2027_ChaoYuZhang.png'
    document.body.append(a);a.click();a.remove()
  }
  save.addEventListener('click',download)
  share.addEventListener('click',async()=>{
    if(!blob)return
    const files=[new File([blob],'GENESIS_2027.png',{type:'image/png'})]
    try{
      if(navigator.canShare?.({files})){
        await navigator.share({title:'星阙 · 生日纪念',text:'生日快乐，ChaoYuZhang！',files})
      }else if(navigator.clipboard?.write&&window.ClipboardItem){
        await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
        share.lastChild.textContent='已复制纪念图'
      }else download()
    }catch(e){if(e.name!=='AbortError')download()}
  })
  return {
    open(flame){
      entry=room.messages[0]
      if(entry)input.value=entry.name
      if(!input.value)input.value=clean(document.getElementById('friend').value)
      share.lastChild.textContent='分享给好友'
      capture(flame)
      return render()
    },
    dispose(){if(url)URL.revokeObjectURL(url)}
  }
}
