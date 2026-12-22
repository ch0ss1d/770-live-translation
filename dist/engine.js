import {models, codes, translateSegment} from './core.mjs'
const send=(type,fields={})=>postMessage({type,...fields})
// One worker per engine. Its memory is released before starting the next one.
self.onmessage=async ({data})=>{
 let stage='runtime'
 try{
  const {key,lang,target,protect,segments}=data,model=models[key]
  const {env,pipeline}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  stage='weights'
  let last=0
  const sizes=new Map()
  const progress_callback=event=>{
   if(event.status!=='progress')return
   sizes.set(event.file,event.loaded||0)
   const now=Date.now()
   if(now-last>240){
    send('download',{mb:Math.round([...sizes.values()].reduce((s,v)=>s+v,0)/1e6)})
    last=now
   }
  }
  const instance=await pipeline(model.kind==='asr'?'automatic-speech-recognition':'translation',model.id,
    {device:'wasm',dtype:model.dtype||'q8',progress_callback})
  stage='inference'
  for(let i=0;i<segments.length;i++){
   send('progress',{i})
   const seg=segments[i]
   let text=''
   if(model.kind==='asr'){
    const pcm=data.pcm.subarray(Math.round((seg.start-data.offset)*16000),Math.round((seg.end-data.offset)*16000))
    if(pcm.some(x=>Math.abs(x)>0.0002)){
     const res=await instance(pcm,{language:seg.lang||lang,task:'transcribe',max_new_tokens:224,do_sample:false})
     text=res.text.trim()
    }
   }else{
    const code=l=>key==='nllb'?codes[l]:l
    text=await translateSegment(seg,lang,target,protect,async (source,from)=>{
     const result=await instance(source,{src_lang:code(from),tgt_lang:code(target),max_new_tokens:210,do_sample:false})
     return result[0].translation_text.trim()
    })
   }
   send('line',{i,text})
  }
  await instance.dispose()
  send('complete')
 }catch(error){
  send('failure',{stage,info:String(error?.message||error).slice(0,250)})
 }
}
