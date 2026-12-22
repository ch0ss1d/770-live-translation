// Keep the original probabilities across all 107 classes. Other languages can win.
export const detector={
 id:'krut42/voice-lid-ecapa-voxlingua107',
 revision:'f050aac33e6908a2da7a74f6dde9790b79b69673',
 sha256:'3f1504000353f1da5015ae0df0bdae8d1fd7064680e45a8c9cb02740d78c4fa9',
 width:2,step:0.5,minFrames:7
}
const langs=['en','he','yi']
// Each hop represents the half-second region around its window center.
const leading=(detector.width-detector.step)/2
const trailing=leading+detector.step
export function scores(logp){
 if(logp.length!==107)throw Error('Unexpected language model output.')
 // VoxLingua107 labels en, iw (Hebrew), yi in the pinned model.
 return {en:Math.exp(logp[20]),he:Math.exp(logp[44]),yi:Math.exp(logp[104])}
}

export function audible(samples){
 let energy=0
 for(let i=0;i<samples.length;i+=4)energy+=samples[i]*samples[i]
 return energy>samples.length/4*0.002**2
}

// No lookahead in the decision. The boundary is an estimate inside buffered audio,
// and "decided" records when enough speech had actually arrived to choose it.
export function languageTracker(initial,from){
 let current=initial,pending=[],streak=0,last,previous
 const switches=[],reviews=[]
 function flag(){
  if(pending.length>=2){
   const first=pending[0],final=pending.at(-1)
   const choices=[...new Set(pending.map(x=>x.lang))]
   const start=first.start===from?from:first.start+leading
   reviews.push({start,end:final.start+trailing,choices})
  }
  pending=[];streak=0;last=null
 }
 function push(start,p){
  if(previous!=null&&Math.abs(start-previous-detector.step)>0.001)flag()
  previous=start
  if(!p){flag();return}
  const lang=langs.reduce((a,b)=>p[a]>=p[b]?a:b)
  const supported=p[lang]>=.8
  // A strong dip in English with competing he/yi scores can locate a quotation
  // even when the model can't tell which language the person is speaking.
  if(lang===current||(!supported&&!(current==='en'&&p.he+p.yi>=.8))){flag();return}
  pending.push({start,lang})
  streak=supported?(lang===last?streak+1:1):0
  last=lang
  if(streak<detector.minFrames)return
  const first=pending.at(-detector.minFrames).start
  const boundary=first===from?from:first+leading
  pending.splice(-detector.minFrames)
  flag()
  current=lang
  const change={start:boundary,lang,decided:start+detector.width}
  switches.push(change)
  return change
 }
 return {push,finish(){flag();return {switches,reviews}}}
}

// Apply explicit operator corrections as bounded overrides. Restore the detected
// language at each end, including when there are several automatic transitions.
export function routeCues(plan,initial){
 const overrides=plan.reviews.filter(r=>r.override)
 const times=new Set(plan.switches.map(s=>s.start))
 for(const r of overrides){times.add(r.start);times.add(r.end)}
 const cues=[]
 let prior=initial
 for(const start of [...times].sort((a,b)=>a-b)){
  const manual=overrides.find(r=>r.start<=start&&r.end>start)
  const lang=manual?.override||plan.switches.findLast(s=>s.start<=start)?.lang||initial
  if(lang!==prior)cues.push({start,lang})
  prior=lang
 }
 return cues
}
