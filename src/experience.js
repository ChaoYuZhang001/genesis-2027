import {Pilot,filmPose,interpolate,movieTime} from './director.js'
import {smooth,clamp,clean} from './math.js'
import {Room} from './room.js'
import {makeMemento} from './memento.js'
import {icon} from './icons.js'
import {bindControls} from './navigation.js'
import {Breath,makePlay} from './play.js'

const $=id=>document.getElementById(id)
const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
const chapterList=[
  [0,'序曲 · 星火汇聚'],[3,'第一幕 · 全城跨年'],[28,'钟楼里的齿轮'],[50,'最后十秒'],
  [60,'零点 · 新年快乐'],[65,'第二幕 · 生日许愿'],[76,'献给 ChaoYuZhang']
]
const places=[
  ['tower','悬浮钟楼'],['dial','天文星盘'],['bridge','月桥水道'],
  ['garden','樱花水榭'],['sky','星云穹顶'],['cake','生日蛋糕']
]
export function experience(world,sound){
  const body=document.body,panel=$('panel'),video=$('fallback')
  const mobile=world.state.mobile
  const pilot=new Pilot(),play=makePlay(world,pilot)
  let mode='home',time=0,now=0,flame=1,wantFlame=1,transition=null,lastFrame=performance.now()
  let wakeAt=0,frameId=0,ended=false,hiddenPlaying=false,firstFree=true,previousTime=0,dialogPaused=false
  let elapsedLoops=0
  let quality='auto',scale=1,adapt=1,lastAdapt=-1,estimate=16,frameCount=0
  let room,toastTimer,hintTimer,unload=false
  const pending=[]
  const updateUI=()=>{
    body.classList.toggle('playing',sound.active)
    body.classList.toggle('muted',sound.muted)
    body.classList.toggle('ended',ended)
    body.dataset.mode=mode
    $('sound').setAttribute('aria-label',sound.muted?'打开声音':'静音')
    $('pause').setAttribute('aria-label',sound.active?'暂停':'播放')
    $('pause').innerHTML=icon(sound.active?'pause':'play')
    $('pilotTab').setAttribute('aria-pressed',mode==='free')
    $('directorTab').setAttribute('aria-pressed',mode==='film')
    $('finale').hidden=!ended
    $('collected').textContent=play.count===5?'星灯 5/5':'寻星灯 '+play.count+'/5'
    $('burst').lastElementChild.textContent=play.count===5?'连环烟花':'放烟花'
  }
  function wake(){wakeAt=now;body.classList.remove('idle')}
  function toast(msg,duration=2400){
    clearTimeout(toastTimer)
    $('toast').textContent=msg
    toastTimer=setTimeout(()=>$('toast').textContent='',duration)
  }
  function hint(msg,duration=4100){
    clearTimeout(hintTimer)
    $('hint').textContent=msg
    hintTimer=setTimeout(()=>$('hint').textContent='',duration)
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    const limit=quality==='low'?580000:quality==='high'?mobile?1880000:3200000:mobile?1050000:2110000
    const dpr=Math.min(devicePixelRatio||1,mobile?2:1.65)
    scale=Math.min(Math.sqrt(limit/(w*h)),dpr)*(quality==='auto'?adapt:1)
    world.resize(w,h,scale)
    for(const button of document.querySelectorAll('[data-quality]'))button.setAttribute('aria-pressed',button.dataset.quality===quality)
    $('qualityInfo').textContent='当前渲染 '+world.state.width+' × '+world.state.height+'  ·  '+(mobile?'移动版':'桌面版')+'  ·  '+(world.state.hdr?'HDR':'SDR')
  }
  function adaptQuality(ms){
    if(quality!=='auto'||now<1.6||ms>140||panel.open||video.open)return
    estimate=.922*estimate+.078*ms
    frameCount++
    if(now-lastAdapt<3||frameCount<40)return
    const old=adapt
    if(estimate>19.3)adapt=Math.max(.58,Math.round((adapt-.1)*100)/100)
    else if(estimate<16.95&&now-lastAdapt>10)adapt=Math.min(1,Math.round((adapt+.07)*100)/100)
    if(old!==adapt){
      lastAdapt=now;frameCount=0;estimate=16.67;resize()
    }
  }
  function startAudio(at){
    sound.pause();sound.seek(at)
    const unlock=sound.unlock()
    sound.play(at);time=at
    unlock.then(ok=>{if(!ok&&!sound.muted&&mode!=='home')toast('浏览器暂未允许播放声音，点右上角开启')})
    updateUI()
  }
  function goHome(){
    if(panel.open)panel.close()
    sound.pause();sound.seek(0)
    mode='home';transition=null;time=0;ended=false;elapsedLoops=0
    flame=wantFlame=1
    mic.stop();play.clear();hint('');wake();pending.length=0
    updateUI()
  }
  function start(at=0){
    if(panel.open)panel.close()
    ended=false;transition=null;mode='film';elapsedLoops=0
    wantFlame=flame=1
    mic.stop();play.clear();hint('');pending.length=0
    startAudio(at);wake()
  }
  function enterFree(at){
    if(mode==='free'&&at===undefined)return
    const home=mode==='home'
    const end=ended
    const from=world.state.pose
    mode='free';ended=false;elapsedLoops=0
    transition=null;pilot.setFrom(from)
    if(home||end||at!==undefined){
      startAudio(at??(end?66.15:12.5))
      pilot.setPlace(time>=63?'cake':'tower',world.camera.aspect)
    }else if(!sound.active){
      startAudio(time)
    }
    if(firstFree&&!end){
      hint(mobile?'单指转向 · 双指缩放 · 点星灯收集':'拖动转向 · WASD 移动 · 点星灯收集')
      firstFree=false
    }
    wake();updateUI()
  }
  function toggleMode(target){
    if(target===mode&&!ended)return
    if(target==='free'){enterFree();return}
    if(ended){start();return}
    transition={from:world.state.pose,at:now}
    mode='film'
    mic.stop();hint('');play.clear();pending.length=0
    flame=wantFlame=1
    if(!sound.active)startAudio(time)
    updateUI();wake()
  }
  function pause(){
    if(ended){start();return}
    if(sound.active)sound.pause()
    else startAudio(time)
    wake();updateUI()
  }
  function jump(t){
    transition=null
    elapsedLoops=0
    time=clamp(+t,0,89.98)
    sound.seek(time);ended=false;previousTime=time
    updateUI();wake()
  }
  function audio(){
    if(sound.muted)sound.unlock()
    sound.setMuted(!sound.muted)
    if(mode==='home'){
      if(sound.muted)sound.pause()
      else startAudio(7)
    }
    updateUI()
  }
  async function expand(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else toast('可使用浏览器菜单进入全屏')
    }catch{toast('当前浏览器暂不支持全屏')}
  }
  function locateCake(){
    if(mode!=='free')enterFree(65.47)
    else if(time<65)jump(65.47)
    pilot.setPlace('cake',world.camera.aspect)
    hint('点烛火许愿，或开启麦克风吹气')
  }
  function doBurst(x,y){
    const w=innerWidth,h=innerHeight
    const X=x??w*(.2+.61*Math.random()),Y=y??h*(.125+.2*Math.random())
    play.fireAt(X,Y,now)
    sound.burst()
  }
  function burst(){
    if(mode!=='free')return
    doBurst()
    if(play.count===5&&pending.length<18){
      for(let i=0;i<5;i++)pending.push({at:now+(i+1)*.125,x:.1+i*.19,y:.12+Math.random()*.2})
    }
  }
  function blow(){
    mic.stop()
    if(time<65&&time>=3)locateCake()
    wantFlame=0
    hint('心愿已收好。生日快乐，ChaoYuZhang！')
    for(let i=0;i<5;i++)pending.push({at:now+.22+i*.19,x:[.24,.86,.16,.7,.5][i],y:.1+(i%3)*.075})
  }
  function wick(){
    if(time<65){locateCake();return}
    if(pilot.aim.distanceTo(world.cake.group.position)>11)pilot.setPlace('cake',world.camera.aspect)
    if(wantFlame)blow()
    else{wantFlame=1;hint('烛火重新点亮')}
  }
  function tap(x,y){
    if(mode==='film'){
      if(ended)return
      if(body.classList.contains('idle'))wake()
      else if(sound.active){body.classList.add('idle');wakeAt=now-10}
      else pause()
      return
    }
    if(mode!=='free')return
    const what=play.tap(x,y,now,time)
    if(what==='star'){
      updateUI();sound.burst()
      if(play.count===5){burst();hint('集齐五盏星灯，已解锁连环烟花！')}
      else hint('已点亮第 '+play.count+' 盏星灯 · 点「寻星灯」继续')
    }else if(what==='wick')wick()
    else sound.burst()
  }
  const mic=new Breath((status,value)=>{
    const active=['asking','ready','signal'].includes(status)
    $('mic').setAttribute('aria-pressed',active)
    $('mic').style.setProperty('--mic',value||0)
    if(status==='asking')hint('等待麦克风权限…',14000)
    if(status==='ready')hint('请对着麦克风持续吹一口气',14000)
    if(status==='blocked'||status==='unsupported')hint('麦克风不可用，点烛火也能许愿')
    if(status==='timeout')hint('已结束聆听。可重试或直接点烛火')
    if(status==='off')hint('')
  },blow)
  const navigation=bindControls(pilot,{mode:()=>mode,wake,tap,pause,audio,expand,home:goHome,burst})

  function renderMessages(entry,own){
    if(mode==='free')play.addWish(entry,now)
    else if(!own)toast('收到来自 '+entry.name+' 的祝福')
    if(mode==='free'&&!own)doBurst()
    const item=document.createElement('li')
    const author=document.createElement('b'),message=document.createElement('span')
    author.textContent=entry.name;message.textContent=entry.text
    item.append(author,message)
    const list=$('messages')
    list.prepend(item)
    while(list.children.length>8)list.lastChild.remove()
  }
  function status(text){
    $('roomState').textContent=text
    $('roomState').dataset.online=String(text==='同游已连接')
    $('invite').textContent=text==='收到同游邀请'?'加入同游':room?.active?'复制邀请链接':'邀请好友同游'
    if(room?.active)$('leaveRoom').hidden=false
  }
  room=new Room(renderMessages,status)
  const card=makeMemento(world,room)
  function close(){panel.close()}
  function open(name,title,caption){
    pilot.keys.clear();mic.stop()
    if(mode==='film'&&sound.active){dialogPaused=true;sound.pause();updateUI()}
    panel.classList.toggle('photo',name==='photo')
    $('panelTitle').textContent=title;$('panelCaption').textContent=caption
    for(const s of panel.querySelectorAll('section'))s.hidden=s.id!==name+'Pane'
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
    wake()
  }
  function wishes(){
    open('wish','写下你的祝福','A WISH FOR 2027')
    if(room.secret&&!room.active)$('roomHelp').textContent='你收到了同游邀请。加入后发送的祝福可被此刻在线的好友看到。只在本机发送也可以。'
    if(!mobile){($('friend').value?$('blessing'):$('friend')).focus()}
  }
  async function invite(){
    const url=await room.join()
    if(!url){$('roomHelp').textContent='此浏览器不能连接同游房间，祝福会在本机显示。';return}
    if(mode==='home')enterFree(65.72)
    $('joinUrl').value=url;$('joinUrl').hidden=false;$('leaveRoom').hidden=false
    $('invite').textContent='复制邀请链接'
    $('roomHelp').textContent='把链接发给好友，双方加入并保持在线。房间只同步新祝福，合影二维码也会包含邀请链接。'
    try{
      if(!navigator.clipboard?.writeText)throw Error('Use the visible link')
      await navigator.clipboard.writeText(url)
      $('invite').textContent='链接已复制'
    }catch{$('joinUrl').focus();$('joinUrl').select()}
  }
  $('invite').onclick=invite
  $('leaveRoom').onclick=()=>{
    room.leave();$('joinUrl').hidden=true;$('joinUrl').value='';$('leaveRoom').hidden=true
    $('roomHelp').textContent='已退出同游。你可以重新创建房间。'
  }
  $('form').onsubmit=e=>{
    e.preventDefault()
    const name=clean($('friend').value),message=clean($('blessing').value,60)
    if(!name||!message){(!name?$('friend'):$('blessing')).focus();return}
    close()
    if(mode!=='free')enterFree(65.72)
    room.send(name,message)
    $('blessing').value=''
    hint(room.active?(room.online?'祝福已送往同游房间':'已在本机显示，连接后将发送'):'祝福已在本机升空',2100)
    doBurst()
  }
  function showList(film){
    const box=$('listPane');box.replaceChildren()
    const list=film?chapterList:places
    list.forEach(([target,name],i)=>{
      const b=document.createElement('button')
      const n=document.createElement('small')
      n.textContent=film?format(target):String(i+1).padStart(2,'0')
      b.append(n,document.createTextNode(name))
      const arrow=document.createElement('i');arrow.innerHTML=icon('go');b.append(arrow)
      b.onclick=()=>{
        dialogPaused=false;close()
        if(film){start(target);return}
        if(target==='cake')locateCake()
        else{
          pilot.setPlace(target,world.camera.aspect)
          if(time<3)jump(8)
          hint(name,1550)
        }
      }
      box.append(b)
    })
    open('list',film?'章节':'飞往地标',film?'FILM CHAPTERS':'AROUND THE CITY')
  }
  function showFilm(){
    if(panel.open)panel.close()
    if(sound.active){sound.pause();hiddenPlaying=true}
    window.boot.fallback()
  }
  video.addEventListener('close',()=>{
    if(hiddenPlaying&&mode!=='home')startAudio(time)
    hiddenPlaying=false
  })
  $('home').onclick=goHome;$('helpHome').onclick=goHome
  $('start').onclick=()=>start();$('explore').onclick=()=>enterFree()
  $('repeat').onclick=()=>start();$('stay').onclick=()=>enterFree(66.4)
  $('pause').onclick=pause;$('seek').oninput=()=>jump($('seek').value)
  $('directorTab').onclick=()=>toggleMode('film')
  $('pilotTab').onclick=()=>toggleMode('free')
  $('landmarks').onclick=()=>showList(false)
  $('chapters').onclick=()=>showList(true)
  $('sound').onclick=audio;$('expand').onclick=expand
  $('watch').onclick=$('helpVideo').onclick=showFilm
  $('options').onclick=()=>open('prefs','操作与画质','PLAYER SETTINGS')
  $('wishCover').onclick=$('wish').onclick=wishes
  $('burst').onclick=burst;$('candles').onclick=wick
  $('photo').onclick=()=>{
    open('photo','星阙纪念合影','A MOMENT TO KEEP')
    card.open(flame).catch(()=>{$('card').alt='暂时无法生成合影，请关闭后重试'})
  }
  $('mic').onclick=async()=>{
    if(mic.active){mic.stop();return}
    if(time<65||pilot.aim.distanceTo(world.cake.group.position)>11)locateCake()
    wantFlame=1
    await sound.unlock()
    if(mode==='free'&&!panel.open)mic.start(sound.context)
  }
  $('quest').onclick=()=>{
    if(play.count===5){burst();return}
    const name=play.guideNext()
    if(play.count===4&&time<65)jump(66.06)
    hint('飞往'+name+' · 点亮金色四芒星')
  }
  $('exit').onclick=close
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return
    const r=panel.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  })
  panel.addEventListener('close',()=>{
    if(dialogPaused&&mode==='film'&&!video.open&&!ended)startAudio(time)
    dialogPaused=false;wake()
  })
  document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{
    quality=b.dataset.quality;adapt=1;resize()
  })
  document.addEventListener('fullscreenchange',()=>{
    const fs=!!document.fullscreenElement
    $('expand').innerHTML=icon(fs?'exitFull':'fullscreen')
    $('expand').setAttribute('aria-label',fs?'退出全屏':'进入全屏')
    resize()
  })
  let wasPlaying=false
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      wasPlaying=sound.active;mic.stop();sound.pause()
    }else{
      lastFrame=performance.now()
      if(wasPlaying&&!video.open&&!panel.open)startAudio(time)
      wasPlaying=false
    }
    updateUI()
  })
  function updateClock(){
    const delta=Math.max(0,Math.floor((Date.parse('2027-01-01T00:00:00+08:00')-Date.now())/1000))
    const day=Math.floor(delta/86400)
    const clock=[Math.floor(delta/3600)%24,Math.floor(delta/60)%60,delta%60].map(i=>String(i).padStart(2,'0')).join(' : ')
    $('realtime').textContent=delta?'距新年  '+day+' 天   '+clock:'2027  ·  01  ·  01'
  }
  const clockTimer=setInterval(updateClock,1000)
  updateClock()
  function tick(timestamp){
    if(unload)return
    frameId=requestAnimationFrame(tick)
    if(document.hidden||video.open)return
    const ms=timestamp-lastFrame
    const dt=clamp(ms/1000,.0001,.11)
    if(panel.open&&ms<39)return
    now+=dt;lastFrame=timestamp
    adaptQuality(ms)
    if(mode==='home'){
      if(sound.active&&sound.currentTime()>35)sound.play(7)
    }else if(!ended){
      time=sound.currentTime()
      if(time>=89.992){
        if(mode==='film'){
          ended=true;sound.pause();wake();updateUI()
        }else{
          // Replay the music-box coda without rewinding moving geometry.
          elapsedLoops+=24
          time=66;sound.play(66)
        }
      }
    }
    if(mode==='free'&&previousTime<62&&time>=62&&time<63&&play.count!==4)pilot.setPlace('cake',world.camera.aspect)
    if(mode==='free'&&previousTime<3&&time>=3&&time<4)pilot.setPlace('tower',world.camera.aspect)
    previousTime=time
    if(mode==='film'){
      $('played').textContent=format(time)
      $('seek').value=String(time)
      $('seek').style.setProperty('--played',time/90*100+'%')
      if(now-wakeAt>2.32&&sound.active&&!panel.open)body.classList.add('idle')
    }
    if(mode==='free'){
      navigation(dt)
      const label=time<65?'去许愿':wantFlame?'吹蜡烛':'点亮'
      if($('candleLabel').textContent!==label)$('candleLabel').textContent=label
      for(let i=pending.length-1;i>=0;i--){
        const p=pending[i]
        if(now>=p.at){doBurst(innerWidth*p.x,innerHeight*p.y);pending.splice(i,1)}
      }
    }
    flame=flame+(wantFlame-flame)*(1-Math.exp(-dt*16))
    let pose
    if(mode==='free')pose=pilot.update(dt,world.camera.aspect,!panel.open)
    else if(transition){
      const f=smooth(0,1.07,now-transition.at)
      pose=interpolate(transition.from,filmPose(movieTime(time),world.camera.aspect),f)
      if(f===1)transition=null
    }
    const energy=sound.active?sound.spectrum():mode==='home'?{low:.36+.19*Math.sin(now*2),mid:.39,high:.18}:{low:.15,mid:.23,high:.07}
    world.draw({time:ended?86.1:time,now,mode,pose,energy,flame,elapsedLoops,
      beforeDraw:(cam,t,n)=>play.update(cam,t,n,mode==='free')})
    if(mode==='free')play.draw()
  }
  window.addEventListener('resize',resize)
  window.addEventListener('pagehide',event=>{
    mic.stop()
    if(event.persisted)return
    unload=true
    cancelAnimationFrame(frameId);clearInterval(clockTimer)
    room.dispose();play.clear();card.dispose();sound.dispose();world.dispose()
  })
  $('stage').addEventListener('webglcontextlost',e=>{
    e.preventDefault();sound.pause();mic.stop()
    toast('图形加速已中断，可观看轻量影片',9500)
    window.boot.fallback()
  })
  $('stage').addEventListener('webglcontextrestored',()=>location.reload())
  updateUI();resize();tick(performance.now())
  if(room.secret)wishes()
  return {world,sound,pilot,play,room,mic,start,enterFree,jump,goHome,
    get status(){return {mode,time,now,flame,ended,quality,scale,adapt,estimate,hz:1000/estimate}}}
}
