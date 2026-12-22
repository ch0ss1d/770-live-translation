import {parts} from './glossary.mjs'
import {captionParts,chapters} from './fidelity.mjs'
export {parts,glossary} from './glossary.mjs'
// Every adapter returns one string per shared segment. Keep model IDs separate from review data.
export const languages = {yi:'Yiddish',he:'Hebrew',en:'English'}
export const models = {
 tiny:{name:'Whisper Tiny',kind:'asr',id:'onnx-community/whisper-tiny',mb:41,detail:'A small multilingual model for a quick first pass.'},
 base:{name:'Whisper Base',kind:'asr',id:'onnx-community/whisper-base',mb:77,detail:'A larger multilingual model for a second reading.'},
 ivrit:{name:'Yiddish Whisper',kind:'asr',id:'YiddishTools/yi-whisper-large-v3-turbo-ONNX',mb:759,dtype:'q4',only:'yi',detail:'ivrit.ai’s Yiddish specialist. Best for a single-language clip.'},
 mixed:{name:'Base + Yiddish',kind:'asr',mb:836,detail:'Mark a Yiddish passage below the player. Use Yiddish Whisper there and Whisper Base elsewhere.'},
 m2m:{name:'M2M-100',kind:'mt',id:'Xenova/m2m100_418M',mb:632,detail:'Direct translation between all three languages.'},
 nllb:{name:'NLLB-200',kind:'mt',id:'Xenova/nllb-200-distilled-600M',mb:895,detail:'Multilingual research model for noncommercial testing.'},
 import:{name:'Paste result',mb:0,detail:'Compare output from another engine or a human reviewer.'}
}
export const codes = {yi:'ydd_Hebr',en:'eng_Latn',he:'heb_Hebr'}
// A specialist must only receive segments the reviewer marked as Yiddish.
export function engineGroups(key,segments){
 const groups=new Map()
 for(const [i,s] of segments.entries()){
  const engine=key==='mixed'?(s.lang==='yi'?'ivrit':'base'):key
  if(models[engine].only&&s.lang!==models[engine].only)
   throw Error('Yiddish Whisper requires an all-Yiddish clip. Choose Base + Yiddish for language switches.')
  if(!groups.has(engine))groups.set(engine,[])
  groups.get(engine).push(i)
 }
 if(key==='mixed'&&groups.size!==2)throw Error('Base + Yiddish needs both Yiddish and another language. Add a language switch below the player or select a single model.')
 return groups
}
export function textSegments(input) {
 const out=[]
 for(let line of input.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)){
  while(line.length>300){
   let i=line.lastIndexOf(' ',300)
   if(i<130)i=300
   // Keep a complete expression together when a segment hits the length limit.
   for(const c of chapters(line.slice(0,400)))
    if(c.context>0&&c.context<i&&c.end>i)i=c.context
   let offset=0
   for(const chunk of parts(line.slice(0,400))){
    if(offset+chunk.text.length>i){
     if(chunk.term&&offset>0)i=offset
     break
    }
    offset+=chunk.text.length
   }
   out.push({text:line.slice(0,i).trim()});line=line.slice(i).trim()
  }
  if(line)out.push({text:line})
 }
 return out
}
export async function translateLine(line,target,protect,translate){
 if(!protect)return translate(line)
 let result='',pending=''
 async function flush(){
  if(!/[\p{L}\p{N}]/u.test(pending))result+=pending
  else result+=pending.match(/^\s*/)[0]+(await translate(pending.trim())).trim()+pending.match(/\s*$/)[0]
  pending=''
 }
 for(const part of captionParts(line,target)){
  // Keep context-sensitive matches inside the surrounding sentence for the model.
  if(!part.protect)pending+=part.text
  else{
   await flush()
   result+=part.term[target]
  }
 }
 await flush()
 return result
}
export async function translateSegment(seg,lang,target,protect,translate){
 const from=seg.lang||lang
 if(from===target)return seg.text
 const lines=[]
 for(const {text} of textSegments(seg.text))
  lines.push(await translateLine(text,target,protect,source=>translate(source,from,target)))
 return lines.join(' ')
}
export const stamp=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
export function time(s) {
 const m=s.trim().match(/^(?:(\d+):([0-5]?\d)|(\d+))(\.\d{1,3})?$/)
 if(!m)return NaN
 return Number((m[3]!==undefined?+m[3]:+m[1]*60+(+m[2]))+(m[4]||''))
}
// Seek a low-energy boundary near 20 seconds. Each pair of models sees identical samples.
export function windows(pcm,from,to) {
 let start=Math.round(from*16000),end=Math.min(pcm.length,Math.round(to*16000)),out=[]
 while(start<end){
  let cut=end
  if(end-start>25*16000){
   let energy=Infinity
   for(let i=start+17*16000;i<=start+23*16000;i+=800){
    let power=0
    for(let k=i-1200;k<i+1200;k+=5)power+=pcm[k]*pcm[k]
    power+=Math.abs(i-start-20*16000)*1e-12
    if(power<energy){cut=i;energy=power}
   }
  }
  out.push({start:start/16000,end:cut/16000});start=cut
 }
 return out
}
export function differences(a,b){
 const left=a.trim().split(/\s+/),right=b.trim().split(/\s+/)
 const key=w=>w.toLowerCase().replace(/[\p{P}\p{M}]/gu,'')
 const x=left.map(key),y=right.map(key),n=x.length,m=y.length
 const sets=[new Set(),new Set()]
 if(n*m>500000)return sets
 const mat=Array.from({length:n+1},()=>new Uint16Array(m+1))
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)mat[i][j]=x[i]===y[j]?mat[i+1][j+1]+1:Math.max(mat[i][j+1],mat[i+1][j])
 let i=0,j=0
 while(i<n||j<m){
  if(i<n&&j<m&&x[i]===y[j]){i++;j++}
  else if(j===m||(i<n&&mat[i+1][j]>=mat[i][j+1]))sets[0].add(i++)
  else sets[1].add(j++)
 }
 return sets
}
