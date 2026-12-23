import {readFile,writeFile,copyFile,cp,rm,stat} from 'node:fs/promises'
import {resolve,basename} from 'node:path'

const root=resolve('dist')
const content=async file=>readFile(resolve(root,file),'utf8')
const as64=async file=>(await readFile(resolve(root,file))).toString('base64')
let html=await content('index.html')
const hashedPoster=html.match(/\.\/assets\/poster_2027[-\w]+\.png/)?.[0]
if(hashedPoster){
  html=html.replaceAll(hashedPoster,'./poster_2027.png')
  await rm(resolve(root,hashedPoster))
}
const cssTag=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const jsTag=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
if(!cssTag||!jsTag)throw Error('Unexpected Vite output')
const js=await content(jsTag[1])
const css=await content(cssTag[1])
const fonts=[...css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)]
let embedded=css,siteCss=css
for(const [whole,file] of fonts){
  const local='./assets/'+basename(file)
  siteCss=siteCss.replace(whole,'url('+local+')')
  embedded=embedded.replace(whole,'url(data:font/woff2;base64,'+await as64(local)+')')
}
if(fonts.length!==2)throw Error('Missing local typefaces')
const tag=s=>'<style>'+s+'</style>'
const inlined=Object.fromEntries(await Promise.all(['nebula','filigree'].map(async name=>[name,'data:image/webp;base64,'+await as64(name+'.webp')])))
const art='<script>window.__localAssets='+JSON.stringify(inlined)+'</script>'
// Serving over HTTP keeps WebP decoding progressive. A separate portable
// document has no fetch, CORS, server or CDN requirement for core play.
const file=html.replace(cssTag[0],()=>tag(embedded)).replace(jsTag[0],()=>art)
  .replace('</body>',()=>'<script type="module">'+js.replace(/<\/script/ig,'<\\/script')+'</script></body>')
html=html.replace(cssTag[0],()=>tag(siteCss))
const redirect="<script>if(location.protocol==='file:')location.replace('./offline.html'+location.search+location.hash)</script>"
// The preload scanner can otherwise start a module request before the
// file: navigation. Only attach the network module to a served document.
const load=`<script>if(location.protocol!=='file:'){const s=document.createElement('script');s.type='module';s.src='${jsTag[1]}';document.head.append(s)}</script>`
html=html.replace(jsTag[0],()=>redirect).replace('</body>',()=>load+'</body>')
await writeFile(resolve(root,'offline.html'),file)
await writeFile(resolve(root,'index.html'),html)
await rm(resolve(root,cssTag[1]))
await copyFile('poster_2027.png',resolve(root,'poster_2027.png'))
await cp('licenses',resolve(root,'licenses'),{recursive:true})
const sizes=await Promise.all(['index.html',jsTag[1],'offline.html'].map(async f=>(await stat(resolve(root,f))).size))
console.log('Shell, module, portable HTML (bytes):',sizes.join(' / '))
