// Only the owner-only sign-in service holds the private key. The app verifies its signature.
const host='https://770translation.com'
const ttl=4*60*60
const cookieName='__Host-lab'
const common={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
const denied=()=>new Response('Private session required.',{status:403,headers:common})
async function verified(ticket,publicKey,maxAge){
 if(!/^v1\.[0-9]{10}\.[a-f0-9-]{36}\.[a-f0-9]{128}$/.test(ticket||''))return false
 const age=Math.floor(Date.now()/1000)-Number(ticket.split('.')[1])
 if(age< -10||age>maxAge)return false
 try{
  const [payload,sig]=[ticket.slice(0,-129),ticket.slice(-128)]
  const key=await crypto.subtle.importKey('spki',Uint8Array.from(atob(publicKey),c=>c.charCodeAt(0)),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Uint8Array.from(sig.match(/../g),s=>parseInt(s,16)),new TextEncoder().encode(host+' '+payload))
 }catch{return false}
}
export function createWorker(assets,{publicKey,entry}){
 return {async fetch(request){
  const url=new URL(request.url)
  if(url.origin!==host)return denied()
  if(url.pathname==='/session'&&request.method==='POST'){
   if(request.headers.get('Origin')!==entry||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return denied()
   const len=Number(request.headers.get('Content-Length'))
   if(!Number.isInteger(len)||len<1||len>512)return denied()
   const ticket=new URLSearchParams(await request.text()).get('ticket')
   if(!await verified(ticket,publicKey,120))return denied()
   return new Response(null,{status:303,headers:{...common,Location:host+'/',
    'Set-Cookie':cookieName+'='+ticket+'; Max-Age='+ttl+'; HttpOnly; Secure; SameSite=Lax; Path=/'}})
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers:common})
  const token=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)
  if(!await verified(token,publicKey,ttl)){
   if(url.pathname==='/'&&/^https:\/\/[a-z0-9.-]+\.chatgpt\.site$/.test(entry))return new Response(null,{status:302,headers:{...common,Location:entry+'/'}})
   return denied()
  }
  if(!Object.hasOwn(assets,url.pathname))return new Response('Not found',{status:404,headers:common})
  const [type,content]=assets[url.pathname]
  const data=type==='audio/mpeg'?Uint8Array.from(atob(content),c=>c.charCodeAt(0)):content
  const headers={...common,'Content-Type':type}
  if(url.pathname==='/')headers['Content-Security-Policy']="default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'"
  return new Response(request.method==='HEAD'?null:data,{headers})
 }}
}
