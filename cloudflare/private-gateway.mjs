// Deploy exclusively behind the owner's private sign-in. The signing key only exists here.
// No browser request headers, media, or return destinations are forwarded.
const origin='https://770translation.com'
export default {
 async fetch(request,env){
  const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Referrer-Policy':'origin'}
  if(new URL(request.url).pathname!=='/')return new Response('Not found',{status:404,headers})
  if(request.method!=='GET')return new Response(null,{status:405,headers})
  if(!env.LAB_SIGNING_KEY)return new Response('Sign-in configuration unavailable',{status:503,headers})
  const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(env.LAB_SIGNING_KEY),c=>c.charCodeAt(0)),{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
  const payload='v1.'+Math.floor(Date.now()/1000)+'.'+crypto.randomUUID()
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(origin+' '+payload))
  const ticket=payload+'.'+Array.from(new Uint8Array(sig),v=>v.toString(16).padStart(2,'0')).join('')
  const nonce=crypto.randomUUID()
  headers['Content-Type']='text/html; charset=utf-8'
  headers['Content-Security-Policy']="default-src 'none'; form-action "+origin+"; base-uri 'none'; frame-ancestors 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'"
  return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Opening 770 Translation</title><body style="background:#f7f8fc;color:#191d35;font:16px system-ui;text-align:center;padding:15vh 5vw"><h1>770 Translation</h1><p>Opening your private comparison…</p><form method="post" action="'+origin+'/session"><input type="hidden" name="ticket" value="'+ticket+'"><button style="background:#5945d9;color:white;border:0;border-radius:10px;padding:14px;font:inherit">Open Farbrengen Lab</button></form><script nonce="'+nonce+'">document.forms[0].submit()</script>',{headers})
 }
}
