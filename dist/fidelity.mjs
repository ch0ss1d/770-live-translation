import {parts,searchKey} from './glossary.mjs'

// Only recognize conventional, explicitly punctuated numbers in a chapter context.
// Never infer a number from a speaker, a title, a year or an unmarked Hebrew word.
function numeral(n){
 const tens=n%100
 return 'ת'.repeat(Math.floor(n/400))+['','ק','ר','ש'][Math.floor(n/100)%4]+
  (tens===15?'טו':tens===16?'טז':' יכלמנסעפצ'[Math.floor(tens/10)].trim()+' אבגדהוזחט'[n%10].trim())
}
const values=new Map(Array.from({length:999},(_,i)=>[numeral(i+1),String(i+1)]))
const chapter=/(?<![\p{L}\p{M}\p{N}])(?:ק[ַָ]?א[ַָ]?פ[ּ]?י?טל|פרק|תהי?לים|kapit[e]?l|chapter|tehi[l]{1,2}im|psalm)[\t \u00a0־-]+([א-ת]+(?:״|"|''|׳׳|“|”)[א-ת]|[א-ת][׳’']|[0-9]+)(?![\p{L}\p{M}\p{N}])/giu
export function chapters(text){
 const found=[]
 for(const m of text.matchAll(chapter)){
  const raw=m[1],start=m.index+m[0].length-raw.length
  const value=/^\d+$/.test(raw)?raw:values.get(raw.replace(/[^א-ת]/g,''))
  found.push({context:m.index,start,end:start+raw.length,raw,value})
 }
 return found
}

// Freeze only the number. Commentary, quotation and omitted text never enter a caption.
export function captionParts(line,target){
 const out=[]
 let pos=0
 for(const {start,end,raw,value} of chapters(line)){
  out.push(...parts(line.slice(pos,start)),{text:raw,protect:true,term:{[target]:target==='en'&&value?value:raw}})
  pos=end
 }
 return out.concat(parts(line.slice(pos)))
}

const checks=[
 ['Rebbe reference',/(?:^| )(?:rebbes?|rebe|רבי[נן]?ס?|והרבי|הרבי|לרבי|מהרבי|ברבי|אדמור|אדהז)(?= |$)/gu],
 ['Negation',/(?:^| )(?:no|not|never|cannot|dont|doesnt|didnt|isnt|wasnt|wont|cant|wouldnt|shouldnt|נישט|ניט|קיין|לא|ולא|אין שום|אינו|אינה|בלי)(?= |$)/gu],
 ['Daily frequency',/(?:^| )(?:every day|each day|daily|(?:מדי|ב?כל) יום(?! (?:ראשון|שני|שלישי|רביעי|חמישי|שישי|ששי|שבת)(?= |$))|יום יום|יעדע?ן טאג)(?= |$)/gu],
 ['Monday',/(?:^| )(?:mondays?|(?:ב?יום|בכל יום|כל) שני|מאנטיק|מאנטאג)(?= |$)/gu],
 ['Thursday',/(?:^| )(?:thursdays?|ו?ב?יום חמישי|וחמישי|דאנערשטיק|דאנערשטאג)(?= |$)/gu],
 ['Revelation or exile',/(?:^| )(?:hisgalus|hisgalut|hitgalut|התגלות|revelation)(?= |$)/gu],
 ['Connection to the Rebbe',/(?:^| )(?:hiskashrus|hitkashrut|התקשרות|מקשר|פארבונד|קשר|להתקשר|connect(?:ion|ed|ing)?|bond)(?= |$)/gu]
]
const numberKey=s=>{
 let marked=s
 for(const c of chapters(s).reverse())marked=marked.slice(0,c.start)+' '+(c.value||c.raw)+' '+marked.slice(c.end)
 return (marked.match(/\d+(?:[.,:]\d+)*|[א-ת]+(?:״|"|''|׳׳)[א-ת]+/gu)||[]).map(searchKey).join('|')
}
const idiom=/(?:^| )שפילט זיך ני(?:ש)?ט א ?רום(?= |$)/u
const dirah=/(?:^| )[^ ]*דירה בתח(?:תנים|תונים|תונין)(?= |$)/u
export function listenFor(line){
 const key=searchKey(line),notes=[]
 if(/(?:^| )(.{1,55}?)(?: \1){3}(?= |$)/u.test(key))
  notes.push('Repeated words. Check for a transcription loop.')
 if(/(?:^| )(?:the rabbit|hey davis)(?= |$)/u.test(key))
  notes.push('Possible sound-alike. Replay the title or date before changing it.')
 if(/(?:^| )(?:kapitel|kapitl|קאפיטל)(?= |$)/u.test(key))
  notes.push('Check whether a chapter number was spoken.')
 if(dirah.test(key)&&!parts(line).some(p=>p.protect&&p.term.he==='דירה בתחתונים'))
  notes.push('Possible דירה בתחתונים. Replay the prefix and spelling.')
 if(key.includes('שפילט זיך נישט א רום'))notes.push('Possible split word. Check א רום against the audio.')
 if(idiom.test(key))notes.push('Check the subject and negation in שפילט זיך נישט ארום (“doesn’t fool around”).')
 if(/(?:^| )(?:hisgalus|these galus|galus|התגלות|גלות)(?= |$)/u.test(key))
  notes.push('Distinguish hisgalus (revelation) from galus (exile).')
 if(/(?:^| )(?:בראשנו|בראשינו)(?= |$)/u.test(key)&&!/(?:^| )ו?הרבי בראש(?:י)?נו(?= |$)/u.test(key))
  notes.push('Check who is leading. Do not supply a name from context.')
 if(chapters(line).some(c=>!c.value))notes.push('Unusual chapter notation. Verify each letter.')
 if(/(?:^| )(?:al tareb|al tarebbe)(?= |$)/u.test(key))notes.push('Unclear title. Replay the name.')
 return notes
}

// A mismatch is a prompt for a listener. It cannot establish that either side is correct.
export function differencesToReview(source,result){
 const a=searchKey(source),b=searchKey(result),labels=[]
 if(Boolean(a)!==Boolean(b))labels.push('Missing text')
 if(numberKey(source)!==numberKey(result))labels.push('Numbers or abbreviations')
 const quotes=s=>s.match(/“[^”]+”|«[^»]+»|(?<!\p{L})"[^"\n]+"(?!\p{L})/gu)?.length||0
 if(quotes(source)!==quotes(result))labels.push('Quotation boundaries')
 for(const [label,pattern] of checks)
  if((a.match(pattern)||[]).length!==(b.match(pattern)||[]).length)labels.push(label)
 const terms=s=>parts(s).filter(p=>p.term?.protect).map(p=>p.term)
 const remaining=terms(result)
 for(const term of terms(source)){
  const i=remaining.indexOf(term)
  if(i<0)labels.push(term.en)
  else remaining.splice(i,1)
 }
 for(const term of remaining)labels.push(term.en)
 if(idiom.test(a)&&!idiom.test(b)&&!/(?:doesnt|does not) fool around|לא משחק משחקים/u.test(b))labels.push('Yiddish idiom')
 return [...new Set(labels)]
}

export function confirmed(run){
 return run.segments.flatMap((s,i)=>{
  const r=run.reviews[i]
  return r?.state==='confirmed'&&r.text.trim()?[{...s,text:r.text.trim()}]:[]
 })
}
export function webVTT(run){
 const timestamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23)
 const cues=confirmed(run).filter(s=>s.start!=null&&s.end>s.start).map(s=>{
  const text=s.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\r\n]+/g,' ')
  return timestamp(s.start)+' --> '+timestamp(s.end)+'\n'+text
 })
 return cues.length?'WEBVTT\n\n'+cues.join('\n\n')+'\n':''
}
