import assert from 'node:assert/strict'
import {readFile,readdir,stat} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {gzipSync} from 'node:zlib'
import {filmPose,movieTime} from '../src/director.js'
import {DURATION,RATE,Score,FIREWORKS} from '../src/score.js'
import {NAME,CAKE} from '../src/math.js'
const base=resolve('dist')
const file=async path=>{
  const target=resolve(base,path)
  assert(target.startsWith(base+sep),'Unexpected absolute asset path')
  return readFile(target)
}
const html=(await file('index.html')).toString()
const offline=(await file('offline.html')).toString()
assert(html.includes(NAME)&&html.includes('2027'))
assert(!/\/src\/|="\/(?!\/)|https?:\/\/[^/\s]+\/assets\//.test(html),'Non-portable paths')
assert(offline.includes('window.__localAssets=')&&!/<script[^>]+src=/.test(offline))
assert.equal((offline.match(/data:image\/webp;base64,/g)||[]).length,2)
assert.equal((offline.match(/data:font\/woff2;base64,/g)||[]).length,2)
assert(!html.includes('data:image/webp;base64,'))
assert(html.includes("v.src='./preview_web.mp4'"))
assert(html.includes('preload="none"'))
const assets=new Set()
for(const [,url] of html.matchAll(/(?:href=|src=|url\()["']?(\.\/[^"')> ]+)/g)){
  assets.add(url)
  await file(url)
}
const keys=[...assets].filter(url=>url.endsWith('.woff2')||url.endsWith('.js'))
assert.equal(keys.length,3,'Missing font or bundle')
let transfer=gzipSync(html).length
for(const url of keys){
  const content=await file(url)
  transfer+=url.endsWith('.js')?gzipSync(content).length:content.length
}
for(const name of ['nebula.webp','filigree.webp']){
  const webp=await file(name)
  assert.equal(webp.toString('ascii',8,12),'WEBP')
  assert(webp.length<800_000)
  const size=webp.toString('ascii',12,16)==='VP8 '?[webp.readUInt16LE(26)&16383,webp.readUInt16LE(28)&16383]:null
  assert.deepEqual(size,[2048,name==='nebula.webp'?1024:2048])
  transfer+=webp.length
}
const poster=await file('poster_2027.png')
assert.equal(poster.toString('ascii',1,4),'PNG')
assert.equal(poster.readUInt32BE(16)*16,poster.readUInt32BE(20)*9)
assert((await readFile('poster_2027.png')).equals(poster))
const clip=await file('preview_web.mp4')
assert(clip.length<15_000_000&&clip.length>1_000_000)
assert.equal(clip.toString('ascii',4,8),'ftyp')
assert(clip.indexOf('moov')>0&&clip.indexOf('moov')<clip.indexOf('mdat'),'MP4 not fast-start')
assert(clip.equals(await readFile('public/preview_web.mp4')))
for(const item of await readdir(base,{recursive:true,withFileTypes:true})){
  assert(!item.isSymbolicLink())
  if(item.isFile()){
    assert(!/2027_Genesis_Birthday|\.wav$|\.log$|\.map$|\.pem$/.test(item.name))
    assert((await stat(resolve(item.parentPath,item.name))).size<15_000_000)
  }
}
assert.equal(movieTime(0),63.75)
assert.equal(movieTime(1.25),65)
assert.equal(movieTime(3),3)
assert.equal(RATE*DURATION,4320000)
assert([60,65].every(t=>FIREWORKS.includes(t)))
for(const aspect of [16/9,390/844,844/390]){
  for(let i=0;i<5400;i++){
    const t=movieTime(i/60)
    const p=filmPose(t,aspect)
    assert([...p.eye,...p.look,p.fov,p.roll].every(Number.isFinite))
    assert(p.fov>25&&p.fov<90&&p.eye.y>1.2)
    assert(p.eye.distanceTo(p.look)>4.9)
    if(t>=62)assert(p.eye.distanceTo(CAKE)>10)
  }
}
const score=new Score()
for(const s of [3,60,65]){
  const samples=score.render(s*RATE)
  assert(samples.length===2*RATE)
  assert(samples.slice(0,3200).some(x=>Math.abs(x)>.24*32768))
}
console.log('Passed 16,200 pose checks · 3 score attacks · paths, fonts, WebP, poster and fast-start teaser')
console.log('Estimated compressed bootstrap',transfer,'bytes. Optional video',clip.length,'bytes.')
