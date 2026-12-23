#!/usr/bin/env node
// All frame indices in this audit are zero-based presentation timestamps.
import { execFileSync,spawn } from 'node:child_process'
import { readFile,writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { Score, RATE } from '../src/score.js'

const path='_release_media/2027_Genesis_Birthday.mp4'
const read=(bin,...args)=>execFileSync(bin,['-v','error',...args],{maxBuffer:40_000_000,windowsHide:true})
const probe=f=>JSON.parse(read('ffprobe','-print_format','json','-show_streams','-show_format',f))
const master=probe(path),preview=probe('public/preview_web.mp4')
const render=JSON.parse(await readFile('_release_media/render.json','utf8'))
const packets=JSON.parse(read('ffprobe','-select_streams','v:0','-show_packets','-show_entries',
  'packet=pts_time,dts_time,size,duration_time','-of','json',path)).packets
const W=1920,H=1080,FPS=60,N=5400,size=W*H
const seconds=[3,60,65]
const compact=p=>{
  const v=p.streams.find(s=>s.codec_type==='video'),a=p.streams.find(s=>s.codec_type==='audio')
  return {width:v.width,height:v.height,duration:+p.format.duration,videoTime:+v.duration,audioTime:+a.duration,
    videoStart:+v.start_time,audioStart:+a.start_time,video:v.codec_name,profile:v.profile,level:v.level,
    color:v.color_space,range:v.color_range,pixelFormat:v.pix_fmt,frames:+v.nb_frames,fps:v.avg_frame_rate,
    bitrate:+v.bit_rate,audio:a.codec_name,rate:+a.sample_rate,channels:a.channels,audioBitrate:+a.bit_rate,bytes:+p.format.size}
}
const summary={master:compact(master),preview:compact(preview)}
for(const clip of Object.values(summary)){
  assert.equal(clip.duration,90);assert.equal(clip.audioTime,90);assert.equal(clip.videoTime,90)
  assert.equal(clip.videoStart,0);assert.equal(clip.audioStart,0)
  assert.equal(clip.video,'h264');assert.equal(clip.audio,'aac')
  assert.equal(clip.channels,2);assert.equal(clip.rate,RATE)
}
assert.equal(summary.master.frames,N);assert.equal(summary.master.fps,'60/1')
assert.equal(summary.master.width,W);assert.equal(summary.master.height,H)
assert.equal(summary.preview.frames,2700);assert(summary.preview.bytes<15_000_000)
assert.equal(packets.length,N)
const pts=packets.map(p=>+p.pts_time).sort((a,b)=>a-b)
const maxError=Math.max(...pts.map((t,i)=>Math.abs(t-i/FPS)))
assert(maxError<.000001)
let peakSecond=0,windowBits=0,buffered=0,peakBuffered=0
for(let i=0;i<packets.length;i++){
  const bits=+packets[i].size*8
  buffered=Math.max(0,buffered-62500000/FPS)+bits
  peakBuffered=Math.max(peakBuffered,buffered)
  windowBits+=bits-(i<FPS?0:+packets[i-FPS].size*8)
  peakSecond=Math.max(peakSecond,windowBits)
}
summary.packets={maxPresentationErrorUs:+(maxError*1e6).toFixed(4),peakSecond,peakBuffered:Math.ceil(peakBuffered)}
console.log('Timing and bitrate',summary.packets)

// Decode only the original limited-range BT.709 luma plane. Analyze every
// 1920×1080 pixel; no JPEG, resized preview or temporal subsampling.
const proc=spawn('ffmpeg',['-v','error','-nostdin','-threads','6','-i',path,
  '-map','0:v:0','-vf','extractplanes=y','-pix_fmt','gray','-f','rawvideo','pipe:1'],
  {stdio:['ignore','pipe','inherit'],windowsHide:true})
const exit=once(proc,'exit')
let prev=Buffer.alloc(size),current=Buffer.allocUnsafe(size),fill=0
const measures=[]
function measure(next,last,n){
  let sum=0,paper=0,blown=0,delta=0
  for(let i=0;i<size;i++){
    const value=next[i]
    sum+=value
    paper+=+(value>=232)
    blown+=+(value>=235)
    delta+=Math.abs(value-last[i])
  }
  return {n,y:sum/size,high:paper/size,white:blown/size,diff:n?delta/size:0}
}
for await(const block of proc.stdout){
  let start=0
  while(start<block.length){
    const amount=Math.min(block.length-start,size-fill)
    block.copy(current,fill,start,start+amount)
    fill+=amount;start+=amount
    if(fill===size){
      measures.push(measure(current,prev,measures.length))
      const t=prev;prev=current;current=t;fill=0
      if(measures.length%900===0)console.log('Decoded',measures.length)
    }
  }
}
assert.equal((await exit)[0],0)
assert.equal(measures.length,N);assert.equal(fill,0)
const maxBy=(list,key)=>list.reduce((a,b)=>a[key]>b[key]?a:b)
const main=measures.slice(0,5346)
summary.frameAnalysis={frames:measures.length,pixels:measures.length*size,peakLuma:maxBy(measures,'y'),
  peakNearWhite:maxBy(measures,'high'),peakWhite:maxBy(measures,'white'),
  minMeanBeforeFade:Math.min(...main.map(s=>s.y)),maxMeanBeforeFade:Math.max(...main.map(s=>s.y)),
  duplicates:measures.filter(m=>m.n&&m.diff===0).map(s=>s.n),
  nearStillBeforeFade:main.filter(m=>m.n&&m.diff<.025).map(s=>s.n),
  largestChanges:measures.slice().sort((a,b)=>b.diff-a.diff).slice(0,18).map(s=>[s.n,+s.diff.toFixed(3)])}
console.log('Luma:',JSON.stringify(summary.frameAnalysis))

// Compare decoded stereo AAC against a fresh, continuous synthesis. Locate
// the audible leading edge and compare its PTS to the biggest *measured*
// adjacent-picture change in the local nine-frame search window.
const audio=read('ffmpeg','-i',path,'-map','0:a:0','-c:a','pcm_s16le','-f','s16le','pipe:1')
const wave=new Int16Array(audio.buffer,audio.byteOffset,audio.byteLength/2)
const score=new Score(),refs={}
for(let second=0;second<=65;second++){
  const block=score.render(second*RATE)
  if(seconds.includes(second))refs[second]=block
}
let peak=0
for(const sample of wave)peak=Math.max(peak,Math.abs(sample))
summary.audio={peakDBFS:+(20*Math.log10(peak/32768)).toFixed(3),decodedSamples:wave.length/2,validSamples:RATE*90}
summary.sync=seconds.map(second=>{
  const n=second*FPS,idx=second*RATE
  const band=measures.slice(n-4,n+5)
  const impact=maxBy(band,'diff')
  let offset=-Math.round(RATE*.005)
  while(offset<2400&&Math.max(Math.abs(wave[2*(idx+offset)]),Math.abs(wave[2*(idx+offset)+1]))<32768*.24)offset++
  let bestLag=null,best=-Infinity
  const ref=refs[second]
  for(let lag=-192;lag<=192;lag++){
    let aa=0,bb=0,ab=0
    for(let i=0;i<14400;i++){
      const a=ref[i],b=wave[(idx+lag)*2+i]
      aa+=a*a;bb+=b*b;ab+=a*b
    }
    const r=ab/Math.sqrt(aa*bb)
    if(r>best){best=r;bestLag=lag}
  }
  const delta=offset/RATE*FPS+n-impact.n
  return {second,referenceFrame:n,visualFrame:impact.n,audioOffsetSamples:offset,audioOffsetMs:+(offset*1000/RATE).toFixed(4),
    correlation:+best.toFixed(6),correlationLag:bestLag,deltaFrames:+delta.toFixed(6),withinTolerance:Math.abs(delta)<=2&&Math.abs(bestLag)<=1600&&best>.95,
    window:band.map(s=>({frame:s.n,luma:+s.y.toFixed(3),change:+s.diff.toFixed(3)}))}
})
summary.scene={peakParticles:render.maxPoints,zero:render.events['3600'],formed:render.events['3900'],errors:render.errors}
summary.pass=summary.sync.every(s=>s.withinTolerance)&&summary.scene.errors.length===0&&
  summary.packets.peakBuffered<=78_125_000&&summary.master.level===42&&
  summary.frameAnalysis.peakWhite.white<.06&&summary.frameAnalysis.nearStillBeforeFade.length===0&&
  render.maxPoints>=1048576&&render.events['3600'].year&&render.events['3900'].formation===1
console.log('A/V:',summary.sync.map(({window,...row})=>row))
await writeFile('_release_media/audit-film.json',JSON.stringify(summary,null,2))
assert(summary.pass,'Check the measured outliers in audit-film.json')
console.log('Validated master, web teaser and cue alignment.')
