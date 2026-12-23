#!/usr/bin/env node
import { mkdir,stat,rename,rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { run } from './browser.mjs'
const input='_release_media/2027_Genesis_Birthday.mp4'
const output='public/preview_web.mp4'
const stage='.capture/preview.pending.mp4'
const prefix='.capture/preview-pass'
const files=[prefix+'-0.log',prefix+'-0.log.mbtree',stage]
async function clear(){
  for(const path of files)await rm(path,{force:true})
}
await mkdir('.capture',{recursive:true})
await clear()
try{
  const args=['-y','-v','error','-hide_banner','-i',input,'-map','0:v:0',
    '-vf','fps=30,scale=960:540:flags=lanczos','-c:v','libx264','-preset','slow','-threads:v','10',
    '-pix_fmt','yuv420p','-profile:v','high','-level:v','3.1','-b:v','1140k','-g','90',
    '-force_key_frames','3,12,20,28,35,42,49,50,60,63,65,70,76,83','-passlogfile',prefix]
  console.log('Web preview / analysing complexity')
  await run('ffmpeg',[...args,'-pass','1','-an','-f','null','-'])
  console.log('Web preview / allocating bitrate')
  await run('ffmpeg',[...args,'-pass','2','-map','0:a:0','-af','atrim=end_sample=4320000,asetpts=N/SR/TB','-t','90','-c:a','aac','-b:a','112k','-ar','48000',
    '-movflags','+faststart','-metadata','title=GENESIS · ChaoYuZhang · 2027',stage])
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',stage],
    {encoding:'utf8',windowsHide:true}))
  const [v,a]=probe.streams
  const {size}=await stat(stage)
  console.log({size,frames:v.nb_frames,fps:v.avg_frame_rate,video:v.duration,audio:a.duration,channels:a.channels})
  if(size>=15_000_000||+v.nb_frames!==2700||v.avg_frame_rate!=='30/1'||+v.duration!==90||
       +a.duration!==90||a.channels!==2)throw Error('Web preview out of spec')
  await rename(stage,output)
  console.log(output,'960×540 30p 90s',size,'bytes')
}finally{await clear()}
