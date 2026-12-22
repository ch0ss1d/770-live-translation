import {audible,detector,languageTracker,scores} from './language.mjs'

// The only network requests are for an inference runtime and fixed public weights.
// The worker receives local mono samples and emits metadata, never the recording.
const runtime='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
const weights='https://huggingface.co/'+detector.id+'/resolve/'+detector.revision+'/lid-ecapa-voxlingua107.int8.onnx'
const rate=16000,width=rate*detector.width,hop=rate*detector.step
self.onmessage=async({data:{pcm,initial,from}})=>{
 let session
 try{
  const ort=await import(runtime+'ort.wasm.min.mjs')
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths=runtime
  const res=await fetch(weights,{credentials:'omit',referrerPolicy:'no-referrer',cache:'force-cache'})
  if(!res.ok)throw Error('Could not download language weights.')
  const bytes=await res.arrayBuffer()
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==detector.sha256)
   throw Error('Language weights failed verification.')
  session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']})
  const tracker=languageTracker(initial,from)
  const total=Math.floor((pcm.length-width)/hop)+1
  let last=0,voiced=0
  const began=performance.now()
  for(let i=0;i<total;i++){
   const samples=pcm.subarray(i*hop,i*hop+width)
   let p=null
   if(audible(samples)){
    const {logp}=await session.run({wav:new ort.Tensor('float32',samples,[1,width])})
    p=scores(logp.data)
    logp.dispose()
    voiced++
   }
   tracker.push(from+i*detector.step,p)
   if(!i||performance.now()-last>250){
    last=performance.now()
    postMessage({type:'progress',done:i+1,total})
   }
  }
  const plan=tracker.finish()
  postMessage({type:'complete',plan:{...plan,voiced,total,elapsed:Math.round(performance.now()-began)}})
 }catch{
  postMessage({type:'error'})
 }finally{await session?.release()}
}
