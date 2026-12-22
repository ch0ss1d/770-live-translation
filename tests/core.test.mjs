import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parts,translateLine,windows,time,stamp,textSegments,differences} from '../dist/core.mjs'
import {createWorker} from '../cloudflare/worker.mjs'
import gateway from '../cloudflare/private-gateway.mjs'
test('glossary recognizes exact Hebrew and common English variants',async()=>{
 for(const alias of ['דירה בתחתונים','Dira b’Tachtonim','Diro b\'Tachtoinim','Dirah Betachtonim']){
  assert.equal(parts(alias)[0].term.he,'דירה בתחתונים')
  assert.equal(await translateLine(alias,'en',true,()=>assert.fail()),'Dirah b’Tachtonim')
 }
 assert.equal(parts('Bittulized')[0].term,undefined)
 assert.equal(await translateLine('Our bittul.','he',true,async()=> 'שלנו'),'שלנו ביטול.')
 assert.equal(await translateLine('Our bittul.','he',false,async s=>s),'Our bittul.')
})
test('pairwise segments have identical bounds without gaps',()=>{
 const rows=windows(new Float32Array(16000*90),2,83.25)
 assert.equal(rows[0].start,2);assert.equal(rows.at(-1).end,83.25)
 for(let i=1;i<rows.length;i++)assert.equal(rows[i-1].end,rows[i].start)
 assert.equal(time('1:04'),64);assert.equal(stamp(64),'1:04');assert.ok(Number.isNaN(time('0:91')))
 assert.equal(textSegments('א\nב\n\nג').length,3)
})
test('aligns Hebrew words, disregarding punctuation and vowel marks',()=>{
 const [a,b]=differences('אנחנו עושים דירה בתחתונים.','אנו עושים דירה בתחתונים!')
 assert.deepEqual([...a],[0]);assert.deepEqual([...b],[0])
})
test('long terms take precedence over a shorter mention of Hashem',async()=>{
 const input='A home for Hashem. Avodas Hashem. Hashem.'
 assert.equal(await translateLine(input,'he',true,()=>assert.fail()),'דירה להשם. עבודת השם. השם.')
 assert.equal(await translateLine('A home for God','yi',true,()=>assert.fail()),'אַ דירה פֿאַרן אייבערשטן')
})
const origin='https://770translation.com',entry='https://owner.chatgpt.site'
const get=(path,cookie='')=>new Request(origin+path,{headers:{cookie}})
test('unauthenticated pages redirect to the owner gate, and other assets are blocked',async()=>{
 const app=createWorker({'/':['text/html','OK']},{publicKey:'',entry})
 for(const cookie of ['','__Host-lab=bogus']){
  const res=await app.fetch(get('/',cookie))
  assert.equal(res.status,302)
  assert.equal(res.headers.get('location'),entry+'/')
  for(const path of ['/app.js','/language.mjs','/detect.js','/caption-preview.mjs','/glossary.json','/glossary.mjs','/fidelity.mjs','/timing.mjs','/example.mp3','/session','/absent'])assert.equal((await app.fetch(get(path,cookie))).status,403)
 }
 assert.equal((await app.fetch(new Request('https://test.workers.dev/'))).status,403)
 assert.equal((await gateway.fetch(new Request(entry),{})).status,503)
 assert.equal((await gateway.fetch(new Request(entry+'/other'),{})).status,404)
 assert.equal((await gateway.fetch(new Request(entry,{method:'POST'}),{})).status,405)
})
test('owner entry, session and asset access respect the signature, origin, host and time limits',async t=>{
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 const exportKey=async(fmt,key)=>Buffer.from(await crypto.subtle.exportKey(fmt,key)).toString('base64')
 const env={LAB_SIGNING_KEY:await exportKey('pkcs8',keys.privateKey)}
 const publicKey=await exportKey('spki',keys.publicKey)
 const app=createWorker({'/':['text/html','OK'],'/app.js':['text/javascript','ok']},{publicKey,entry})
 const sign=await gateway.fetch(new Request(entry),env)
 assert.equal(sign.headers.get('Referrer-Policy'),'origin')
 const ticket=(await sign.text()).match(/name="ticket" value="([^"]+)"/)[1]
 const session=(value=ticket,from=entry)=>{
  const body='ticket='+value
  return app.fetch(new Request(origin+'/session',{method:'POST',headers:{Origin:from,'Content-Type':'application/x-www-form-urlencoded','Content-Length':String(body.length)},body}))
 }
 assert.equal((await session(ticket,'https://example.com')).status,403)
 assert.equal((await session(ticket.slice(0,-2)+(ticket.endsWith('00')?'ff':'00'))).status,403)
 const result=await session()
 assert.equal(result.status,303)
 const cookie=result.headers.get('set-cookie')
 for(const flag of ['Secure','HttpOnly','SameSite=Lax','Path=/'])assert.ok(cookie.includes(flag))
 const short=cookie.split(';')[0]
 assert.equal(await (await app.fetch(get('/',short))).text(),'OK')
 assert.equal((await app.fetch(get('/app.js',short))).status,200)
 assert.equal((await app.fetch(get('/unknown',short))).status,404)
 const now=Date.now()
 t.mock.method(Date,'now',()=>now+150000)
 assert.equal((await session()).status,403)
 assert.equal((await app.fetch(get('/app.js',short))).status,200)
 Date.now.mock.mockImplementation(()=>now+14500000)
 assert.equal((await app.fetch(get('/app.js',short))).status,403)
})
