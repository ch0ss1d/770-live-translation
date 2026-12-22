import data from './glossary.json' with {type:'json'}

export const {entries:glossary,sources,version:glossaryVersion}=data
export function sourceUrl(entry,id){
 const {url}=sources[id]
 if(id==='knowledge'&&entry.letter!=='A')return url.replace('glossary.htm','glossary_cdo/char/'+entry.letter+'/scope/')
 return url
}

// Retain original offsets. Neighbouring punctuation and line breaks must survive translation.
const quotes=/['’‘"“”׳״ʼ`]/gu
const word=/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’‘"“”׳״ʼ`]+[\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu
function normalize(raw){
 return raw.normalize('NFKD').replace(/\p{M}/gu,'').replace(quotes,'').toLowerCase()
  .replaceAll('װ','וו').replaceAll('ױ','וי').replaceAll('ײ','יי')
}
function tokens(text){
 const out=[]
 for(const m of text.matchAll(word)){
  const start=m.index
  let end=start+m[0].length,key=normalize(m[0])
  // Keep ה׳ distinct from the article ה, including in dates. Don't consume closing quotes.
  if(/^(?:ל?ה|ר|י|כ|ג|ו|הוי|.+ץ)$/u.test(key)&&/^[׳’']/u.test(text.slice(end,end+1))){
   key+='׳'
   end++
  }
  out.push({start,end,key})
 }
 return out
}
export const searchKey=text=>tokens(text).map(t=>t.key).join(' ')
export function forms(entry){
 return [...new Set([entry.en,entry.he,entry.yi,entry.ashkenazi,...entry.aliases])]
}
const index=new Map()
const searchable=new Map()
for(const entry of glossary){
 const variants=forms(entry)
 searchable.set(entry,[...variants,...Object.values(entry.sense),...Object.values(entry.sources)].map(searchKey))
 const excluded=new Set((entry.lookupOnly||[]).map(searchKey))
 const review=new Set((entry.reviewForms||[]).map(searchKey))
 for(const alias of variants){
  const key=searchKey(alias)
  if(!key||excluded.has(key))continue
  let branch=index, node
  for(const part of key.split(' ')){
   if(!branch.has(part))branch.set(part,{children:new Map()})
   node=branch.get(part)
   branch=node.children
  }
  if(node.term&&node.term!==entry)throw Error('Conflicting glossary form '+alias)
  node.term=entry
  node.protect=entry.protect&&!review.has(key)
 }
}

export function searchGlossary(query='',source=''){
 const q=searchKey(query)
 const exact=[],partial=[]
 for(const entry of glossary){
  if(source&&!Object.hasOwn(entry.sources,source))continue
  const keys=searchable.get(entry)
  if(q&&keys.includes(q))exact.push(entry)
  else if(!q||keys.some(k=>k.includes(q)))partial.push(entry)
 }
 return exact.concat(partial)
}

export function parts(text){
 const words=tokens(text),result=[]
 let offset=0
 for(let i=0;i<words.length;i++){
  let branch=index,match
  for(let j=i;j<words.length;j++){
   if(j>i&&!/^[\p{Zs}\t־‑–‐-]+$/u.test(text.slice(words[j-1].end,words[j].start)))break
   const node=branch.get(words[j].key)
   if(!node)break
   if(node.term)match={last:j,term:node.term,protect:node.protect}
   branch=node.children
  }
  if(!match)continue
  const start=words[i].start,end=words[match.last].end
  // בכל יום ראשון means every Sunday. Do not protect בכל יום as a daily frequency here.
  if(match.term.en==='Every day'&&words[match.last].key==='יום'&&
     /^[ \t־-]+(?:ראשון|שני|שלישי|רביעי|חמישי|שישי|ששי|שבת|[א-ו][׳’'])(?![א-ת])/u.test(text.slice(end)))continue
  if(start>offset)result.push({text:text.slice(offset,start)})
  const isolated=i===0&&match.last===words.length-1
  result.push({text:text.slice(start,end),term:match.term,protect:match.protect&&(!match.term.isolated||isolated)})
  offset=end
  i=match.last
 }
 if(offset<text.length)result.push({text:text.slice(offset)})
 return result
}
