#!/usr/bin/env node
// Browser acceptance tests. The default is a production build on a local
// project subpath. LIVE_URL and QA_RELAY=1 opt into the live HTTP/relay tests.
import { mkdir,writeFile,stat,rm,readFile } from 'node:fs/promises'
import { join,resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { launch,monitor,serve } from './browser.mjs'
import { rnd } from '../src/math.js'

const local=process.env.LIVE_URL?null:await serve()
const url=local?.url||process.env.LIVE_URL
const root=resolve('.capture',local?'qa':'live')
await mkdir(root,{recursive:true})
const report={start:new Date().toISOString(),route:local?'/genesis-2027/':url,tests:{},errors:[],failures:[]}
const notes=report.tests
const output=async()=>writeFile(join(root,'result.json'),JSON.stringify(report,null,2))
const fake=join(root,'test-air.wav')
// 0.88 s of ambient noise, then a synthetic wideband breath. The microphone
// stream is a Chromium test source. No hardware capture or real portraits.
const r=rnd(9871),rate=48000
const pcm=Buffer.alloc(44+rate*2*3)
pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22)
pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34)
pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40)
for(let i=0;i<rate*3;i++)pcm.writeInt16LE(Math.floor((r()-.5)*(i<rate*.88?80:46200)),44+2*i)
await writeFile(fake,pcm)
const browser=await launch({extra:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
  '--use-file-for-fake-audio-capture='+fake,'--mute-audio']})
report.browser=browser.version()

const shot=async(p,name)=>{
  await p.screenshot({path:join(root,name+'.jpg'),quality:94,scale:'css',timeout:10000})
}
const wait=(p,fn,time=8000,arg=null)=>p.waitForFunction(fn,arg,{timeout:time})
async function test(name,fn){
  console.log('Running',name)
  try{
    const details=await fn()
    notes[name]=details??true
    console.log('PASS',name)
  }catch(error){
    const reason=error.message.split('\n').slice(0,4).join(' ').slice(0,380).replace(/#room=[\w-]+/g,'[room]')
    console.warn('FAIL',name,reason)
    report.failures.push({name,reason})
    for(const c of browser.contexts())for(const p of c.pages())await shot(p,'failed-'+name).catch(()=>{})
  }
  await output()
}
async function tab(mobile=false){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1920,height:1080},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,locale:'zh-CN',
    timezoneId:'Asia/Shanghai',acceptDownloads:true})
  // Opening an invite should not overwrite the host's actual clipboard.
  await context.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}})
  })
  const page=await context.newPage()
  page.setDefaultTimeout(7000)
  const cdp=await context.newCDPSession(page)
  const issues=monitor(page,report.errors)
  const click=id=>page.locator(id.startsWith('#')?id:'#'+id)[mobile?'tap':'click']({timeout:4800})
  const tap=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  const navigate=async(what=url,slow=false,hash='')=>{
    await page.goto(what+'?audit=1'+hash,{waitUntil:'commit',timeout:42000})
    if(slow){
      await wait(page,()=>window.boot&&boot.history.length>2,20000)
      await shot(page,'mobile-loading')
      await wait(page,()=>!document.querySelector('#loadAlt')?.hidden,16000)
    }
    await wait(page,()=>window.__genesis||window.__initError,55000)
    assert.equal(await page.evaluate(()=>window.__initError),undefined)
    await wait(page,()=>!document.getElementById('loading'),6000)
    const loaded=await page.evaluate(()=>{
      const {world:w}=window.__genesis
      const h=boot.history
      const gl=w.renderer.getContext()
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      return {load:h.at(-1)[1],firstPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        steps:h.length,progress:h.map(([v])=>v),mobile:w.state.mobile,hdr:w.state.hdr,
        width:w.state.width,height:w.state.height,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        font:document.fonts.check('72px Celeste','2027')&&document.fonts.check('36px Song','星阙'),
        ready:document.getElementById('app').classList.contains('ready'),
        earlyMedia:performance.getEntriesByType('resource').filter(x=>/poster_2027|preview_web/.test(x.name)).length}
    })
    assert(loaded.ready&&loaded.font&&loaded.mobile===mobile)
    assert.equal(loaded.earlyMedia,0)
    assert(loaded.progress.every((v,i,a)=>!i||v>a[i-1])&&loaded.progress.at(-1)===100)
    if(slow)assert(loaded.steps>16)
    return loaded
  }
  return {page,context,issues,cdp,click,tap,navigate,close:()=>context.close()}
}

async function movie(p,click){
  await click('watch')
  await wait(p,()=>document.querySelector('#movie').currentTime>.17,22000)
  const state=await p.evaluate(()=>{
    const v=document.getElementById('movie')
    const result=[v.videoWidth,v.videoHeight,v.duration,v.error?.code||0]
    v.currentTime=65
    v.pause()
    return result
  })
  await wait(p,()=>{const v=document.getElementById('movie');return v.readyState>1&&!v.seeking},22000)
  assert.deepEqual(state,[960,540,90,0])
  await click('closeVideo')
  return state
}
async function wake(page){
  await page.mouse.move(133,42)
  if(await page.evaluate(()=>document.body.classList.contains('idle')))await page.mouse.move(141,61)
  await page.waitForTimeout(280)
}

async function performanceRun(tab,mobile){
  const {click,page:p}=tab
  await click('start')
  await wait(p,()=>__genesis.status.mode==='film'&&__genesis.status.time>0)
  // Measure real rAF intervals for one uninterrupted playback. In a short
  // smoke test, sample the dense midnight window instead.
  const full=local&&process.env.QA_SHORT!=='1'
  if(!full)await p.evaluate(()=>__genesis.jump(58.4))
  const res=await p.evaluate(async full=>{
    const q=window.__genesis
    const times=[],scales=new Set(),events=[],readings=[]
    let last,peak=0,low=0,high=0,mid=0,shown=0
    const marks=full?[1.25,3,28,50,60,65,76,89.9]:[60,65]
    return new Promise((resolve,reject)=>{
      const endAt=performance.now()+(full?112000:17000)
      function sample(t){
        if(performance.now()>endAt){reject(Error('Playback stopped advancing'));return}
        const s=q.status,w=q.world
        const now=s.time
        if(last){
          times.push(t-last)
          if(now>=60&&now<65)readings.push(t-last)
        }
        shown++
        last=t
        scales.add(w.state.width+'x'+w.state.height)
        peak=Math.max(peak,w.state.particles)
        low=Math.max(low,w.uniforms.uBass.value)
        high=Math.max(high,w.uniforms.uTreble.value)
        mid=Math.max(mid,w.uniforms.uMid.value)
        if(marks.length&&now>=marks[0])events.push({at:marks.shift(),actual:now,scene:w.state.seconds,
          formation:w.state.formation,year:w.type.year.visible,flame:s.flame})
        if(full?s.ended:now>66.25){
          function stats(a){
            const sorted=[...a].sort((x,y)=>x-y)
            const f=p=>+sorted[Math.floor((a.length-1)*p)].toFixed(2)
            return {samples:a.length,fps:+(a.length*1000/a.reduce((a,b)=>a+b,0)).toFixed(3),
              medianMs:f(.5),p95Ms:f(.95),p99Ms:f(.99),maxMs:f(1),over25:a.filter(x=>x>25).length,
              over50:a.filter(x=>x>50).length}
          }
          resolve({full:!!full,shown,peak,low,high,mid,events,scales:[...scales],all:stats(times),midnight:stats(readings),
            context:q.sound.context?.state,blocks:q.sound.blocks.filter(Boolean).length,ended:s.ended})
          return
        }
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
  },Boolean(full))
  console.log(mobile?'mobile':'desktop',JSON.stringify({all:res.all,midnight:res.midnight,peak:res.peak}))
  assert(res.events.some(e=>e.at===60&&e.year))
  assert(res.events.some(e=>e.at===65&&e.formation===1))
  assert(res.peak>=(mobile?131072:1048576))
  assert(res.low>.15&&res.high>.04&&res.mid>.16&&res.context==='running')
  if(full){
    assert(res.ended)
    await shot(p,(mobile?'mobile':'desktop')+'-end')
    await click('repeat')
    await wait(p,()=>!__genesis.status.ended&&__genesis.status.time<2)
  }
  await wake(p)
  await click('pause')
  await wait(p,()=>!__genesis.sound.active)
  const paused=await p.evaluate(()=>__genesis.status.time)
  await p.waitForTimeout(290)
  assert(Math.abs(await p.evaluate(()=>__genesis.status.time)-paused)<.1)
  await click('chapters')
  await click('#listPane button:nth-child(6)')
  await wait(p,()=>__genesis.status.time>=65&&__genesis.status.time<67&&__genesis.sound.active)
  await click('pilotTab')
  await wait(p,()=>__genesis.status.mode==='free')
  await click('directorTab')
  await wait(p,()=>__genesis.status.mode==='film')
  await p.waitForTimeout(1200)
  await click('home')
  return res
}

async function controls(tab,mobile){
  const {page:p,cdp,click,tap}=tab
  await click('explore')
  await p.waitForTimeout(1100)
  const pos=()=>p.evaluate(()=>[__genesis.pilot.targetYaw,__genesis.pilot.targetRadius,...__genesis.pilot.goal])
  const before=await pos()
  if(!mobile){
    await p.mouse.move(843,515);await p.mouse.down()
    await p.mouse.move(1057,496,{steps:15});await p.mouse.up()
    await p.mouse.wheel(0,-185)
    await p.keyboard.down('w');await p.waitForTimeout(410);await p.keyboard.up('w')
  }else{
    const input=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))})
    await input('touchStart',[[110,350]])
    await input('touchMove',[[212,355]])
    await input('touchEnd',[])
    await input('touchStart',[[110,410],[276,410]])
    await input('touchMove',[[77,410],[299,410]])
    await input('touchEnd',[])
    const joy=await p.locator('#joy').boundingBox()
    await input('touchStart',[[joy.x+50,joy.y+23]])
    await p.waitForTimeout(375);await input('touchEnd',[])
  }
  await p.waitForTimeout(260)
  const after=await pos()
  assert(Math.abs(after[0]-before[0])>.05&&Math.abs(after[1]-before[1])>1)
  assert(Math.abs(after[4]-before[4])>.7)
  await click('landmarks')
  await click('#listPane button:nth-child(2)')
  await p.waitForTimeout(830)
  const count=mobile?2:5
  for(let i=0;i<count;i++){
    await click('quest')
    await p.waitForTimeout(1260)
    const coords=await p.evaluate(()=>{
      const a=__genesis,v=a.play.beacon.position.clone().project(a.world.camera)
      return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,a.play.beacon.visible]
    })
    assert(coords[2])
    await tap(coords[0],coords[1])
    await wait(p,n=>__genesis.play.count===n,2200,i+1)
  }
  await click('landmarks')
  await click('#listPane button:last-child')
  await p.waitForTimeout(1440)
  await shot(p,(mobile?'mobile':'desktop')+'-cake')
  const [x,y]=await p.evaluate(()=>{
    const w=__genesis.world,v=w.cake.group.position.clone()
    v.y+=7.81;v.project(w.camera)
    return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
  })
  await tap(x,y)
  await wait(p,()=>__genesis.status.flame<.03,2500)
  await click('candles')
  await wait(p,()=>__genesis.status.flame>.98)
  await click('mic')
  await wait(p,()=>__genesis.mic.active&&__genesis.mic.stream,5000)
  await wait(p,()=>!__genesis.mic.active&&__genesis.status.flame<.03,7200)
  assert(await p.evaluate(()=>!__genesis.mic.stream))
  await click('candles')
  await wait(p,()=>__genesis.status.flame>.98)
  if(mobile){
    await p.setViewportSize({width:844,height:390})
    await p.waitForTimeout(870)
    await click('burst')
    await shot(p,'mobile-landscape')
    assert(await p.evaluate(()=>Math.abs(__genesis.world.camera.aspect-844/390)<.01))
    await p.setViewportSize({width:390,height:844})
    await p.waitForTimeout(600)
  }
  return {motion:true,stars:count,candleTap:true,fakeMic:true,tracksReleased:true,landscape:mobile}
}

async function send(p,click,who,text){
  await p.locator('#friend').fill(who)
  await p.locator('#blessing').fill(text)
  await click('#form button')
  await wait(p,()=>!document.getElementById('panel').open&&__genesis.play.pending>0)
}

async function souvenir(tab,mobile){
  const {page:p,click}=tab
  const which=mobile?'mobile':'desktop'
  await click('wish')
  await send(p,click,'小星','新岁常欢愉，愿你每个心愿都亮起来。')
  await p.waitForTimeout(1900)
  await shot(p,which+'-wish')
  const requests=[]
  p.on('request',r=>{if(r.method()==='POST')requests.push(r.resourceType())})
  await click('photo')
  await wait(p,()=>document.getElementById('card').naturalHeight===1920&&!document.getElementById('save').disabled)
  assert.equal(await p.locator('#cardFriend').inputValue(),'小星')
  await shot(p,which+'-card')
  if(!mobile){
    const samples=await p.evaluate(()=>['#08a6bc','#da4753'].map((color,i)=>{
      const c=document.createElement('canvas')
      c.width=420;c.height=360
      const x=c.getContext('2d')
      x.fillStyle=color;x.fillRect(0,0,420,360)
      x.fillStyle='#fff6c7'
      x.textBaseline='middle';x.textAlign='center';x.font='bold 196px Georgia'
      x.fillText(i?'S':'C',210,186)
      return c.toDataURL().split(',')[1]
    }))
    for(const [i,id] of ['selfPic','friendPic'].entries()){
      const src=await p.locator('#card').getAttribute('src')
      await p.locator('#'+id).setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(samples[i],'base64')})
      await wait(p,src=>document.getElementById('card').src!==src&&!document.getElementById('save').disabled,6000,src)
    }
  }
  const download=p.waitForEvent('download')
  await click('save')
  const f=join(root,which+'-memento.png')
  await (await download).saveAs(f)
  const b=await readFile(f)
  assert(b.readUInt32BE(16)===1080&&b.readUInt32BE(20)===1920)
  assert.equal(requests.length,0)
  await click('exit')
  return {uploaded:0,inputs:mobile?0:2,pngBytes:b.length,size:[1080,1920]}
}


async function pressure(tab,mobile){
  const {page:p,click,cdp}=tab
  await click('burst')
  await wait(p,()=>__genesis.play.pending===0&&__genesis.sound.bursts.size===0,16000)
  async function memory(){
    await cdp.send('HeapProfiler.collectGarbage')
    const heap=await cdp.send('Runtime.getHeapUsage')
    const objects=await p.evaluate(()=>{
      const a=__genesis
      return {gpu:{...a.world.renderer.info.memory},dom:document.querySelectorAll('*').length,
        tags:a.play.pending,sources:a.sound.bursts.size,blocks:a.sound.blocks.filter(Boolean).length,
        messages:a.room.messages.length,programs:a.world.renderer.info.programs.length}
    })
    return {...objects,heap:heap.usedSize,backing:heap.backingStorageSize}
  }
  const before=await memory()
  const count=mobile?48:120
  const pressure=await p.evaluate(async count=>{
    const a=__genesis
    const button=document.getElementById('burst')
    let fx=0,simultaneous=0,points=0
    for(let j=0;j<count;j++){
      button.click()
      if(j%3===0)a.room.send('星灯 '+j,'烟花绽放，生日快乐！')
      if(j%4===0)await new Promise(r=>requestAnimationFrame(r))
      simultaneous=Math.max(simultaneous,a.play.pending)
      fx=Math.max(fx,a.sound.bursts.size)
      points=Math.max(points,a.world.state.particles)
    }
    return {count,wishes:Math.ceil(count/3),fx,simultaneous,points}
  },count)
  await p.waitForTimeout(12600)
  const after=await memory()
  assert.equal(after.tags,0)
  assert.equal(after.sources,0)
  assert(pressure.fx<=12&&pressure.simultaneous<=4&&pressure.points>0)
  assert(after.messages<=12&&after.dom-before.dom<=25)
  assert(after.gpu.textures<=before.gpu.textures+1&&after.gpu.geometries<=before.gpu.geometries+1)
  assert(after.heap-before.heap<12_000_000)
  return {before,pressure,after}
}

async function relay(){
  const a=await tab(),b=await tab(true)
  try{
    await a.navigate()
    await a.click('wishCover')
    await a.click('invite')
    await wait(a.page,()=>__genesis.room.online,18000)
    const hash=await a.page.evaluate(()=>new URL(document.getElementById('joinUrl').value).hash)
    assert(hash.startsWith('#room=')&&hash.length===49)
    await b.navigate(url,false,hash)
    assert(await b.page.evaluate(()=>!__genesis.room.active&&document.getElementById('panel').open))
    await b.click('invite')
    await wait(b.page,()=>__genesis.room.online,18000)
    await b.click('exit')
    await send(a.page,a.click,'星灯甲','新年快乐！')
    await wait(b.page,()=>__genesis.room.messages[0]?.name==='星灯甲'&&__genesis.play.pending>0,10000)
    const ab=await b.page.evaluate(()=>Date.now()-__genesis.room.messages[0].when)
    await b.click('wish')
    await send(b.page,b.click,'星灯乙','祝你生日快乐。')
    await wait(a.page,()=>__genesis.room.messages[0]?.name==='星灯乙'&&__genesis.play.pending>0,10000)
    const ba=await a.page.evaluate(()=>Date.now()-__genesis.room.messages[0].when)
    await a.page.waitForTimeout(1200)
    await shot(a.page,'friends')
    await a.click('wish')
    await a.click('leaveRoom')
    assert(await a.page.evaluate(()=>!__genesis.room.active&&!__genesis.room.secret&&!location.hash))
    return {isolatedContexts:true,optIn:true,bidirectional:true,ms:[ab,ba],left:true}
  }finally{await a.close();await b.close()}
}
async function exercise(mobile){
  const t=await tab(mobile),p=t.page
  const prefix=mobile?'mobile-':'desktop-'
  try{
    const slow=mobile&&!!local
    await test(prefix+'startup',async()=>{
      if(slow){
        await t.cdp.send('Network.enable')
        await t.cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
        await t.cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,
          downloadThroughput:200000,uploadThroughput:100000,connectionType:'cellular3g'})
      }
      const state=await t.navigate(url,slow)
      if(slow)await t.cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
      await shot(p,prefix+'home')
      return {...state,throttle:slow?'1.6 Mbit/s down, 150 ms latency, no cache':null}
    })
    if(!notes[prefix+'startup'])return
    await test(prefix+'preview',()=>movie(p,t.click))
    await test(prefix+'film',()=>performanceRun(t,mobile))
    if(!notes[prefix+'film'])await p.evaluate(()=>__genesis.goHome())
    await test(prefix+'controls',()=>controls(t,mobile))
    if(!notes[prefix+'controls'])await p.evaluate(()=>{const g=__genesis;g.goHome();g.enterFree(66)})
    await test(prefix+'card',()=>souvenir(t,mobile))
    if(!notes[prefix+'card'])await p.evaluate(()=>document.getElementById('panel').close())
    if(local)await test(prefix+'pressure',()=>pressure(t,mobile))
  }finally{await t.close()}
}
try{
  for(const mobile of [false,true])await exercise(mobile)
  if(local)await test('portable',async()=>{
    const t=await tab(),p=t.page
    try{
      const loaded=await t.navigate(pathToFileURL(resolve('dist','index.html')).href)
      assert(p.url().includes('offline.html'))
      await movie(p,t.click)
      await t.click('start')
      await wait(p,()=>__genesis.sound.context?.state==='running'&&__genesis.status.time>.45)
      await p.evaluate(()=>__genesis.jump(78))
      await p.waitForTimeout(1350)
      await shot(p,'offline')
      return {loaded,video:true,webAudio:true}
    }finally{await t.close()}
  })
  if(process.env.QA_RELAY==='1')await test('relay',relay)
}finally{
  await browser.close()
  local?.close()
  await rm(fake,{force:true})
  report.end=new Date().toISOString()
  await output()
}
console.log('Completed',Object.keys(notes).length,'checks.',JSON.stringify({errors:report.errors,failures:report.failures}).slice(0,1500))
if(report.errors.length||report.failures.length)process.exitCode=1
