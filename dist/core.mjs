// Every adapter returns one string per shared segment. Keep model IDs separate from review data.
export const languages = {yi:'Yiddish',he:'Hebrew',en:'English'}
export const models = {
 tiny:{name:'Whisper Tiny',kind:'asr',id:'onnx-community/whisper-tiny',mb:41,detail:'A small multilingual model for a quick first pass.'},
 base:{name:'Whisper Base',kind:'asr',id:'onnx-community/whisper-base',mb:77,detail:'A larger multilingual model for a second reading.'},
 ivrit:{name:'Yiddish Whisper',kind:'asr',id:'YiddishTools/yi-whisper-large-v3-turbo-ONNX',mb:759,dtype:'q4',only:'yi',detail:'ivrit.ai’s Yiddish specialist. Best for a single-language clip.'},
 m2m:{name:'M2M-100',kind:'mt',id:'Xenova/m2m100_418M',mb:632,detail:'Direct translation between all three languages.'},
 nllb:{name:'NLLB-200',kind:'mt',id:'Xenova/nllb-200-distilled-600M',mb:895,detail:'Multilingual research model for noncommercial testing.'},
 import:{name:'Paste result',mb:0,detail:'Compare output from another engine or a human reviewer.'}
}
export const codes = {yi:'ydd_Hebr',en:'eng_Latn',he:'heb_Hebr'}
export const glossary=[
 {en:'Dirah b’Tachtonim',he:'דירה בתחתונים',yi:'דירה בתחתונים',extra:['דירה בתחתונים','דירה בתחתונין'],meaning:'A home for Hashem here in this physical world. See Tanya, chapter 36.'},
 {en:'A home for Hashem',he:'דירה להשם',yi:'אַ דירה פֿאַרן אייבערשטן',extra:['a home for God','דירה לה׳'],meaning:'A dwelling for Hashem.'},
 {en:'For Hashem',he:'להשם',yi:'פֿאַרן אייבערשטן',extra:['לה׳'],meaning:'For the sake of Hashem.'},
 {en:'Hashem',he:'השם',yi:'דער אייבערשטער',extra:['HaShem','ה׳','דער אויבערשטער'],meaning:'A respectful way to refer to G‑d.'},
 {en:'Bittul',he:'ביטול',yi:'ביטול',extra:['bitul'],meaning:'In avodas Hashem, setting one’s own ego aside before Hashem.'},
 {en:'Hiskashrus',he:'התקשרות',yi:'התקשרות',extra:['hitkashrut','hiskashrus'],meaning:'In this context, the bond of a Chassid with the Rebbe.'},
 {en:'The Alter Rebbe',he:'אדמו״ר הזקן',yi:'דער אלטער רבי',extra:['Alter Rebbe','אדמו"ר הזקן','אדמו׳׳ר הזקן','אלטער רבי'],meaning:'Rabbi Shneur Zalman of Liadi, author of Tanya.'},
 {en:'Farbrengen',he:'התוועדות',yi:'פארברענגען',extra:['פאַרברענגען','farbrengen'],meaning:'A Chassidic gathering for learning, reflection and mutual encouragement.'},
 {en:'Maamar',he:'מאמר',yi:'מאמר',extra:['ma’amar',"ma'amar"],meaning:'In this setting, a formal Chassidic discourse.'},
 {en:'Chassidus',he:'חסידות',yi:'חסידות',extra:['Chassidut','Chasidus','Chassiduss'],meaning:'Chassidic teachings and the way of life they inspire.'},
 {en:'Niggun',he:'ניגון',yi:'ניגון',extra:['Nigun'],meaning:'A melody, often sung without words.'},
 {en:'Tzedakah',he:'צדקה',yi:'צדקה',extra:['Tzedaka'],meaning:'The mitzvah of giving to those in need.'},
 {en:'Avodas Hashem',he:'עבודת השם',yi:'עבודת השם',extra:['עבודת ה׳',"עבודת ה'",'avodat Hashem'],meaning:'Serving Hashem.'}
]
const quote=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const matches=[]
for(const entry of glossary)for(const form of new Set([entry.en,entry.he,entry.yi,...entry.extra]))matches.push([quote(form),entry])
matches.unshift(["dir[ao]h?[- ]+b[’'ei -]?tach(?:t|ṭ)(?:o|oi|oy)nim",glossary[0]])
matches.sort((a,b)=>b[0].length-a[0].length)
const rules=matches.map(([pat,v])=>[new RegExp('^(?:'+pat+')$','iu'),v])
const matcher = new RegExp('(?<![\\p{L}\\p{M}])(?:'+matches.map(([pat])=>pat).join('|')+')(?![\\p{L}\\p{M}])','giu')
export function parts(line) {
 const result=[]; let offset=0
 for(const m of line.matchAll(matcher)){
  if(m.index>offset)result.push({text:line.slice(offset,m.index)})
  result.push({text:m[0],term:rules.find(([r])=>r.test(m[0]))[1]})
  offset=m.index+m[0].length
 }
 if(offset<line.length)result.push({text:line.slice(offset)})
 return result
}
export function textSegments(input) {
 const out=[]
 for(let line of input.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)){
  while(line.length>300){
   let i=line.lastIndexOf(' ',300)
   if(i<130)i=300
   out.push({text:line.slice(0,i).trim()});line=line.slice(i).trim()
  }
  if(line)out.push({text:line})
 }
 return out
}
export async function translateLine(line,target,protect,translate){
 if(!protect)return translate(line)
 let result=''
 for(const {text,term} of parts(line)){
  if(term)result+=term[target]
  else if(!/[\p{L}\p{N}]/u.test(text))result+=text
  else result+=text.match(/^\s*/)[0]+(await translate(text.trim())).trim()+text.match(/\s*$/)[0]
 }
 return result
}
export const stamp=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
export function time(s) {
 const m=s.trim().match(/^(?:(\d+):([0-5]?\d)|(\d+))$/)
 if(!m)return NaN
 return m[3]!==undefined?+m[3]:+m[1]*60+(+m[2])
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
