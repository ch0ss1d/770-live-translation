import {languages,windows} from './core.mjs'

const rate=16000
const validLang=lang=>typeof lang==='string'&&Object.hasOwn(languages,lang)

export function clock(seconds){
 const ms=Math.round(seconds*1000)
 const fraction=String(ms%1000).padStart(3,'0').replace(/0+$/,'')
 return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+(fraction?'.'+fraction:'')
}

export function parseCues(text){
 const cues=[]
 for(const [i,row] of text.split(/\r?\n/).entries()){
  if(!row.trim())continue
  const match=row.trim().match(/^(?:(\d+):([0-5]?\d)|(\d+))(\.\d{1,3})?\s+(yi|he|en)$/i)
  if(!match)throw Error('Line '+(i+1)+' needs a time followed by yi, he or en. Try “0:05.50 he”.')
  const seconds=Number(match[1]||0)*60+Number(match[2]??match[3])
  const start=Number(seconds+(match[4]||''))
  if(!Number.isFinite(start))throw Error('Check the time on line '+(i+1)+'.')
  cues.push({start,lang:match[5].toLowerCase()})
 }
 return cues
}

// Work in sample indices so a switch can never duplicate or discard a sample.
export function planWindows(pcm,from,to,lang,cues=[]){
 if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||from>=to||to>pcm.length/rate)
  throw Error('Choose a valid time range inside the recording.')
 if(!validLang(lang))throw Error('Choose Yiddish, Hebrew or English.')
 const first=Math.round(from*rate),last=Math.round(to*rate)
 const spans=[{sample:first,lang}]
 for(const [i,cue] of cues.entries()){
  if(!validLang(cue.lang))throw Error('Use yi, he or en for each language cue.')
  const sample=Math.round(cue.start*rate)
  if(!Number.isFinite(cue.start)||cue.start<from||sample>=last)
   throw Error('Place each cue inside the selected clip, from '+clock(from)+' to before '+clock(to)+'.')
  if(i===0&&sample===first)spans[0].lang=cue.lang
  else if(sample<=spans.at(-1).sample)throw Error('List language cues in increasing time order, without duplicate times.')
  else spans.push({sample,lang:cue.lang})
 }
 return spans.flatMap(({sample,lang},i)=>{
  const end=spans[i+1]?.sample??last
  if(end-sample<rate/5)throw Error('Leave at least 0.2 seconds between cues and the clip edges. Check '+clock(sample/rate)+'.')
  return windows(pcm,sample/rate,end/rate).map(w=>({...w,lang}))
 })
}
