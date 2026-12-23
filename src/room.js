import {clean} from './math.js'

// A room is an optional, ephemeral MQTT 3.1.1 subscription. No backend
// credentials are shipped. A guest has to accept an invite before connecting.
// Photos, microphone data and the room key never enter a broker packet.
const endpoint='wss://broker.emqx.io:8084/mqtt'
const cdn='https://chaoyuzhang001.github.io/genesis-2027/'
const encoder=new TextEncoder(),decoder=new TextDecoder()
const bytes=s=>encoder.encode(s)
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const encode=a=>btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')
const string=s=>{const a=bytes(s);return [a.length>>8,a.length&255,...a]}
const frame=(flag,body)=>{
  let n=body.length
  const len=[]
  do{let b=n%128;n=Math.floor(n/128);len.push(b+(n?128:0))}while(n)
  return new Uint8Array([flag,...len,...body])
}
export function canonical(){
  const u=new URL(location.href)
  if(u.protocol!=='https:'||/^(127\.0\.0\.1|localhost)$/.test(u.hostname))return cdn
  u.search='';u.hash=''
  u.pathname=u.pathname.replace(/(?:index|offline)\.html$/,'')
  return u.href
}
const newId=()=>hex(random(10))
export class Room{
  constructor(onMessage,onStatus){
    this.receive=onMessage
    this.status=onStatus
    const room=new URLSearchParams(location.hash.slice(1)).get('room')
    this.secret=/^[\w-]{43}$/.test(room||'')?room:null
    this.active=false
    this.online=false
    this.messages=[]
    this.received=new Set()
    this.queue=[]
    this.retry=0
    this.listenLocal()
    this.notify()
  }
  get url(){return canonical()+(this.secret?'#room='+this.secret:'')}
  notify(){
    this.status(this.online?'同游已连接':this.active?(this.retry?'离线 · 等待重连':'正在连接…'):this.secret?'收到同游邀请':'本机同屏')
  }
  listenLocal(){
    this.local?.close()
    try{
      this.local=new BroadcastChannel('genesis-2027:'+location.pathname+':'+(this.secret||'local'))
      this.local.onmessage=e=>this.accept(e.data)
    }catch{this.local=null}
  }
  accept(item,own=false){
    if(!item||typeof item.name!=='string'||typeof item.text!=='string'||!/^[0-9a-f]{20}$/.test(item.id))return
    if(!Number.isFinite(item.when)||Math.abs(Date.now()-item.when)>180000||this.received.has(item.id))return
    const entry={name:clean(item.name),text:clean(item.text,60),when:item.when,id:item.id}
    if(!entry.text||!entry.name)return
    this.received.add(entry.id)
    if(this.received.size>192)this.received.delete(this.received.values().next().value)
    this.messages.unshift(entry)
    this.messages.length=Math.min(12,this.messages.length)
    this.receive(entry,own)
  }
  async join(){
    if(this.active)return this.url
    if(!window.crypto?.subtle||!window.WebSocket)return null
    this.active=true
    if(!this.secret){
      this.secret=encode(random(32))
      this.listenLocal()
      if(location.protocol!=='file:')history.replaceState(null,'','#room='+this.secret)
    }
    this.notify()
    const keyBytes=decode(this.secret)
    this.key=await crypto.subtle.importKey('raw',keyBytes,'AES-GCM',false,['encrypt','decrypt'])
    const topicBytes=await crypto.subtle.digest('SHA-256',keyBytes)
    this.topic='genesis27/v1/'+hex(new Uint8Array(topicBytes,0,16))
    this.connect()
    return this.url
  }
  connect(){
    if(!this.active||this.socket||!this.topic)return
    let socket
    try{socket=new WebSocket(endpoint,'mqtt')}catch{this.reconnect();return}
    this.socket=socket
    socket.binaryType='arraybuffer'
    const watchdog=setTimeout(()=>socket.close(),9500)
    let last=Date.now(),buf=new Uint8Array(0)
    socket.onopen=()=>socket.send(frame(16,[...string('MQTT'),4,2,0,48,...string('g27'+newId())]))
    socket.onerror=()=>socket.close()
    socket.onclose=()=>{
      clearTimeout(watchdog)
      if(this.socket!==socket)return
      clearInterval(this.keepalive)
      this.socket=null
      this.online=false
      this.reconnect()
    }
    socket.onmessage=e=>{
      if(socket!==this.socket||!(e.data instanceof ArrayBuffer))return
      last=Date.now()
      if(e.data.byteLength+buf.length>32768){socket.close();return}
      buf=new Uint8Array([...buf,...new Uint8Array(e.data)])
      // A WebSocket message may carry multiple packets, or just a fragment.
      while(buf.length>=2){
        let pos=1,n=0,scale=1,b
        do{
          if(pos>=buf.length)return
          if(pos>4){socket.close();return}
          b=buf[pos++];n+=(b&127)*scale;scale*=128
        }while(b&128)
        if(pos+n>buf.length)return
        const cmd=buf[0]>>4,body=buf.subarray(pos,pos+n)
        buf=buf.slice(pos+n)
        if(cmd===2){
          if(body[1]!==0){socket.close();return}
          socket.send(frame(130,[0,1,...string(this.topic),0]))
        }else if(cmd===9){
          if(body[2]!==0){socket.close();return}
          clearTimeout(watchdog)
          this.online=true;this.retry=0;this.notify()
          for(const item of this.queue.splice(0))this.publish(item)
          clearInterval(this.keepalive)
          this.keepalive=setInterval(()=>{
            if(Date.now()-last>67000){socket.close();return}
            if(socket.readyState===1)socket.send(Uint8Array.of(192,0))
          },24000)
        }else if(cmd===3&&body.length<1700){
          const start=2+body[0]*256+body[1]
          if(decoder.decode(body.subarray(2,start))===this.topic)this.read(body.slice(start))
        }
      }
    }
  }
  reconnect(){
    if(!this.active)return
    this.retry++
    this.notify()
    this.timer=setTimeout(()=>this.connect(),Math.min(30000,1500*2**Math.min(5,this.retry-1)))
  }
  async read(payload){
    if(!this.active||!this.key||payload.length<28)return
    try{
      const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},this.key,payload.slice(12))
      this.accept(JSON.parse(decoder.decode(clear)))
    }catch{/* Ignore packets that do not authenticate in this room. */}
  }
  async publish(item){
    if(!this.active||Date.now()-item.when>90000)return
    if(this.online&&this.key){
      const iv=random(12)
      try{
        const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,bytes(JSON.stringify(item)))
        if(this.socket?.readyState===1){
          this.socket.send(frame(48,[...string(this.topic),...iv,...new Uint8Array(ciphertext)]))
          return
        }
      }catch{/* The locally displayed wish remains available. */}
    }
    this.queue.push(item)
    this.queue=this.queue.slice(-8)
  }
  send(name,text){
    const item={name:clean(name),text:clean(text,60),when:Date.now(),id:newId()}
    if(!item.name||!item.text)return false
    this.accept(item,true)
    this.local?.postMessage(item)
    this.publish(item)
    return true
  }
  leave(){
    this.dispose()
    this.secret=null;this.key=null;this.topic=null;this.retry=0
    if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search)
    this.listenLocal()
    this.notify()
  }
  dispose(){
    clearTimeout(this.timer);clearInterval(this.keepalive)
    this.active=this.online=false
    this.queue=[]
    this.socket?.close();this.socket=null;this.local?.close()
  }
}
