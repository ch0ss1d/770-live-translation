// Run with Node 22+. Embed the small, explicit asset allowlist behind the auth check.
// There is no separate public bucket, static route, proxy target or upload endpoint.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const base=new URL('../',import.meta.url)
const assetTypes={'index.html':'text/html; charset=utf-8','app.js':'text/javascript','core.mjs':'text/javascript',
 'detect.js':'text/javascript','language.mjs':'text/javascript','caption-preview.mjs':'text/javascript',
 'timing.mjs':'text/javascript','fidelity.mjs':'text/javascript','glossary.mjs':'text/javascript','glossary.json':'application/json; charset=utf-8','engine.js':'text/javascript','style.css':'text/css','example.mp3':'audio/mpeg','mark.svg':'image/svg+xml'}
const files={}
for (const [name,type] of Object.entries(assetTypes)) {
 const rel=name==='index.html'?'/':'/'+name
 const bytes=await readFile(new URL('dist/'+name,base))
 files[rel]=[type,bytes.toString(type==='audio/mpeg'?'base64':'utf8')]
}
const worker=await readFile(new URL('cloudflare/worker.mjs',base),'utf8')
const verification=await readFile(new URL("cloudflare/verification.json",base),"utf8")
const source=worker+'\nexport default createWorker('+JSON.stringify(files)+","+verification+')\n'
await mkdir(new URL('build/',base),{recursive:true})
await writeFile(new URL('build/origin.mjs',base),source)
