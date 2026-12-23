#!/usr/bin/env node
// One deterministic GL exposure per video frame. The browser only sends
// another RGBA buffer after the encoder has accepted the previous one.
import { WebSocketServer, WebSocket } from 'ws'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { spawn,execFileSync } from 'node:child_process'
import { mkdir,readFile,writeFile,rename,rm,statfs,stat,readdir } from 'node:fs/promises'
import { resolve,join } from 'node:path'
import { launch,filmPage,serve,bytes,run } from './browser.mjs'

const total=5400,width=1920,height=1080
const length=width*height*4
const temp=resolve('.capture'),release=resolve('_release_media')
const root=resolve(process.env.GENESIS_BUDGET_ROOT||'.')
const name='2027_Genesis_Birthday.mp4'
const pending=join(temp,'encode.pending.mp4')
const audio=join(temp,'score.wav'),cueName=join(temp,'spectrum.json')
const limit=3_500_000_000
const stats={started:new Date().toISOString(),width,height,frames:total,fps:60,submitted:0,
  samplesPerFrame:3,internalPixels:[3840,2160],maxBytes:0,maxPoints:0,rawFiles:0,events:{},log:[]}
async function checkDisk(reserve){
  const vol=await statfs(root)
  const free=vol.bavail*vol.bsize
  const size=await bytes(root)
  stats.maxBytes=Math.max(stats.maxBytes,size)
  if(size+reserve>=limit||free<reserve)throw Error('Insufficient workspace headroom for the next segment')
  return size
}
await mkdir(temp,{recursive:true})
await mkdir(release,{recursive:true})
// Do not clear user files. These are the pipeline's own disposable outputs.
for(const file of await readdir(temp)){
  if(/^(encode\.pending\.mp4|score\.wav|spectrum\.json|frame-\d+\.(?:png|rgba)|preview-pass[\d.-]*log(?:\.mbtree)?)$/.test(file))
    await rm(join(temp,file),{force:true})
}
console.log('Initial bytes:',await checkDisk(985_000_000))
await run(process.execPath,['scripts/score.mjs',audio,cueName],{stdio:'inherit'})
const cues=JSON.parse(await readFile(cueName,'utf8'))
if(cues.length!==total)throw Error('Incomplete spectrum')
const site=await serve()
let browser,wss,child,client
const errors=[]
try{
  let film
  for(const software of (process.env.SOFTWARE_GL==='1'?[true]:[false,true])){
    try{
      browser=await launch({software})
      film=await filmPage(browser,site.url,cues)
      break
    }catch(error){
      await browser?.close()
      if(software)throw error
      console.warn('GPU boot failed, retrying with software WebGL.',error.message.slice(0,120))
    }
  }
  const {page,renderer}=film
  stats.renderer=renderer
  stats.browser=browser.version()
  console.log('Render device:',renderer)
  const path='/frames/'+randomUUID()
  wss=new WebSocketServer({server:site.server,path,perMessageDeflate:false,maxPayload:length,
    verifyClient:({origin})=>origin===site.origin&&!client})
  const rate=Number(process.env.RENDER_THREADS)||12
  const args=['-hide_banner','-loglevel','warning','-nostats','-filter_threads','3',
    '-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate','60','-i','pipe:0',
    '-i',audio,'-map','0:v:0','-map','1:a:0',
    '-vf','vflip,scale=1920:1080:out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p',
    '-c:v','libx264','-threads:v',String(rate),'-profile:v','high','-level:v','4.2',
    '-preset','slow','-crf','13','-maxrate','60M','-bufsize','72M','-g','120',
    '-force_key_frames','3,12,20,28,35,42,49,50,60,63,65,70,76,83',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
    '-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',
    '-metadata','title=2027 跨年钟声与我的生日序章 · ChaoYuZhang',
    '-metadata','comment=GENESIS / Real-time WebGL 2 / 60p / Stereo',
    '-y',pending]
  child=spawn('ffmpeg',args,{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const started=Date.now()
  const live=join(temp,'progress.json')
  const stop=async error=>{
    errors.push(String(error).slice(0,640))
    client?.terminate()
    child.stdin.destroy()
    if(child.exitCode===null)child.kill()
  }
  const ended=once(child,'exit').then(([code])=>{
    if(code!==0||stats.submitted!==total)throw Error('Encoder ended at '+stats.submitted+' with status '+code)
    return code
  })
  ended.catch(stop)
  child.stdin.on('error',stop)
  wss.on('error',stop)
  wss.on('connection',socket=>{
    client=socket
    socket.on('error',stop)
    socket.on('message',(data,binary)=>{
      if(!binary||data.byteLength!==length||stats.submitted>=total)return stop('Bad exposure buffer')
      child.stdin.write(data,async err=>{
        if(err)return stop(err)
        const n=++stats.submitted
        try{
          if(n%300===0||n===1||n===180){
            const used=await checkDisk(100_000_000)
            const seconds=(Date.now()-started)/1000
            const status={frames:n,elapsed:+seconds.toFixed(1),renderFPS:+(n/seconds).toFixed(2),bytes:used}
            stats.log.push(status)
            console.log(JSON.stringify(status))
            await writeFile(live,JSON.stringify(status))
          }
          if(n===total)child.stdin.end()
          if(socket.readyState===WebSocket.OPEN)socket.send(String(n))
          else throw Error('Loopback transport closed')
        }catch(error){await stop(error)}
      })
    })
  })
  const draw=page.evaluate(({url,width,height,total})=>new Promise((resolve,reject)=>{
    const {draw,gl,world}=window.__capture
    const ws=new WebSocket(url)
    const raw=new Uint8Array(width*height*4)
    let n=0,maxPoints=0
    const events={}
    const submit=()=>{
      try{
        const s=draw(n,window.cues[n])
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw)
        const status=gl.getError()
        if(status||gl.isContextLost())throw Error('WebGL status '+status+' at '+n)
        if(n%60===0||[179,3599,3899,5399].includes(n)){
          events[n]={time:s.time,scene:s.seconds,particles:s.particles,triangles:s.triangles,
            formation:s.formation,countdown:world.type.countdown.visible,year:world.type.year.visible,
            name:world.type.message.visible,energy:window.cues[n],memory:{...world.renderer.info.memory}}
        }
        maxPoints=Math.max(maxPoints,s.particles)
        n++
        ws.send(raw)
      }catch(err){reject(err);ws.close()}
    }
    ws.onopen=submit
    ws.onerror=()=>reject(Error('Frame transport error'))
    ws.onclose=()=>{if(n!==total)reject(Error('Frame transport stopped at '+n))}
    ws.onmessage=e=>{
      if(+e.data!==n){reject(Error('Unexpected frame acknowledgement'));return}
      if(n<total)return submit()
      ws.close()
      resolve({events,maxPoints})
    }
  }),{url:site.origin.replace('http://','ws://')+path,width,height,total})
  const [observed]=await Promise.all([draw,ended])
  Object.assign(stats,observed)
  if(errors.length||film.errors.length)throw Error([...errors,...film.errors].join('\n'))
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',pending],{encoding:'utf8',windowsHide:true}))
  const [video,sound]=probe.streams
  if(+video.nb_frames!==total||video.width!==width||video.height!==height||video.avg_frame_rate!=='60/1'||
      +video.duration!==90||+sound.sample_rate!==48000||+sound.duration!==90||sound.channels!==2)throw Error('Container validation failed')
  stats.size=(await stat(pending)).size
  await rename(pending,join(release,name))
  await checkDisk(60_000_000)
  stats.wallSeconds=(Date.now()-started)/1000
  stats.finished=new Date().toISOString()
  stats.errors=errors.concat(film.errors)
  await writeFile(join(release,'render.json'),JSON.stringify(stats,null,2))
  console.log('Master complete',stats.size,'bytes,',stats.wallSeconds,'seconds, peak',stats.maxPoints,'points')
}finally{
  client?.terminate()
  wss?.close()
  if(child?.exitCode===null)child.kill()
  await browser?.close()
  site.close()
  for(const f of [audio,cueName,pending])await rm(f,{force:true,maxRetries:4,retryDelay:350}).catch(()=>{})
}
