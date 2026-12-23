import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { existsSync, createReadStream } from 'node:fs'
import { stat, readdir } from 'node:fs/promises'
import { resolve, extname, sep, join } from 'node:path'
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'

const browserPaths=[
  process.env.CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',chromium.executablePath()
]
export async function launch({software=process.env.SOFTWARE_GL==='1',extra=[]}={}){
  const executablePath=browserPaths.find(p=>p&&existsSync(p))
  if(!executablePath)throw Error('Set CHROME_BIN to Chrome, Chromium or Edge.')
  const gpu=software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:
    ['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu',
     ...(process.platform==='win32'?['--use-angle=d3d11']:[])]
  return chromium.launch({executablePath,headless:true,args:[...gpu,
    '--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows','--disk-cache-size=1048576','--disable-dev-shm-usage',...extra]})
}
const types={'.js':'text/javascript;charset=utf-8','.woff2':'font/woff2','.html':'text/html;charset=utf-8',
  '.webp':'image/webp','.mp4':'video/mp4','.png':'image/png','.txt':'text/plain;charset=utf-8','.css':'text/css'}
export async function serve(){
  const prefix='/genesis-2027/'
  const root=resolve('dist')
  if(!existsSync(join(root,'index.html')))throw Error('Run npm run build first')
  const server=createServer(async(req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      if(!pathname.startsWith(prefix)||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end()
      const path=resolve(root,pathname.slice(prefix.length)||'index.html')
      if(!path.startsWith(root+sep))return res.writeHead(403).end()
      const s=await stat(path)
      if(!s.isFile())return res.writeHead(404).end()
      let start=0,end=s.size-1
      const headers={'Content-Type':types[extname(path)]||'application/octet-stream',
        'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      if(range){
        start=Number(range[1])
        if(range[2])end=Math.min(end,Number(range[2]))
        if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+s.size}).end()
        headers['Content-Range']=`bytes ${start}-${end}/${s.size}`
      }
      res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1})
      if(req.method==='HEAD')return res.end()
      await pipeline(createReadStream(path,{start,end}),res)
    }catch{
      if(!res.headersSent)res.writeHead(404)
      res.end()
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  return {server,url:origin+prefix,origin,close(){server.closeAllConnections();server.close()}}
}
export function monitor(page,issues=[]){
  const add=(kind,message)=>issues.push(kind+' '+String(message).slice(0,500))
  page.on('pageerror',error=>add('exception',error.message))
  page.on('console',msg=>{if(msg.type()==='error')add('console',msg.text())})
  page.on('response',r=>{if(r.status()>=400)add(r.status(),r.url())})
  page.on('requestfailed',r=>{
    if(r.resourceType()==='media'&&r.failure()?.errorText==='net::ERR_ABORTED')return
    add(r.failure()?.errorText,r.url())
  })
  return issues
}
export async function filmPage(browser,url,cues){
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  const errors=monitor(page)
  await page.goto(url+'?capture=1',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__capture||window.__initError,null,{timeout:120000})
  const renderer=await page.evaluate(cues=>{
    if(window.__initError)throw Error(window.__initError)
    const {gl,renderer}=window.__capture
    if(gl.drawingBufferWidth!==1920||gl.drawingBufferHeight!==1080)throw Error('Canvas mismatch')
    window.cues=cues
    return {gpu:renderer,hdr:__capture.world.state.hdr,gl:gl.getParameter(gl.VERSION),
      maxSamples:gl.getParameter(gl.MAX_SAMPLES),font:document.fonts.check('36px Song','星阙')}
  },cues)
  if(errors.length)throw Error(errors.join('\n'))
  return {page,renderer,errors}
}
export async function bytes(root){
  let total=0
  for(const e of await readdir(root,{withFileTypes:true})){
    if(e.isSymbolicLink())continue
    try{
      const p=join(root,e.name)
      total+=e.isDirectory()?await bytes(p):e.isFile()?(await stat(p)).size:0
    }catch(error){if(!['ENOENT','EBUSY','EPERM'].includes(error.code))throw error}
  }
  return total
}
export async function run(exe,args,opts={}){
  const proc=spawn(exe,args,{stdio:['ignore','ignore','inherit'],windowsHide:true,...opts})
  const [code,signal]=await once(proc,'exit')
  if(code!==0)throw Error(exe+' failed ('+(signal||code)+')')
}
