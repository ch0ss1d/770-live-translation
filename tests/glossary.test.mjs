import {test} from 'node:test'
import assert from 'node:assert/strict'
import {glossary,forms,sourceUrl,sources,searchGlossary,searchKey,parts} from '../dist/glossary.mjs'
import {translateLine,textSegments} from '../dist/core.mjs'

test('every entry has a trilingual sense, caption forms and named references',()=>{
 const seen=new Set()
 for(const e of glossary){
  assert.ok(!seen.has(e.en),e.en)
  seen.add(e.en)
  assert.ok(e.ashkenazi.trim())
  for(const lang of ['en','he','yi']){
   const script=lang==='en'?/[a-z]/i:/[א-ת]/
   assert.match(e[lang],script,e.en)
   assert.match(e.sense[lang],script,e.en)
  }
  assert.equal(typeof e.protect,'boolean')
  assert.ok(Object.keys(e.sources).length)
  for(const [key,headword] of Object.entries(e.sources)){
   assert.ok(Object.hasOwn(sources,key)&&headword.trim())
   if(key==='knowledge')assert.match(e.letter,/^[A-Z]$/)
   const url=new URL(sourceUrl(e,key))
   assert.equal(url.protocol,'https:')
   assert.equal(url.hostname,['lab','pilot'].includes(key)?'github.com':'www.chabad.org')
  }
 }
 for(const key of ['dubov','hayom','knowledge'])assert.ok(searchGlossary('',key).length>0)
 assert.deepEqual(searchGlossary('','lab').map(e=>e.en),['A home for Hashem','For Hashem'])
})

test('all aliases resolve to exactly one entry with the specified substitution policy',async()=>{
 for(const e of glossary){
  const variants=forms(e)
  for(const v of [...e.reviewForms||[],...e.lookupOnly||[]])assert.ok(variants.includes(v),e.en+' '+v)
  for(const alias of variants){
   const matches=parts(alias)
   assert.equal(matches.length,1,alias)
   assert.equal(matches[0].text,alias)
   if(e.lookupOnly?.includes(alias)){
    assert.ok(!matches[0].term)
    assert.ok(searchGlossary(alias).includes(e))
    continue
   }
   assert.equal(matches[0].term,e,alias)
   const protect=e.protect&&!e.reviewForms?.map(searchKey).includes(searchKey(alias))
   assert.equal(matches[0].protect,protect,alias)
   for(const target of ['en','he','yi']){
    assert.equal(await translateLine(alias,target,true,t=>'raw '+t),protect?e[target]:'raw '+alias,alias)
   }
  }
 }
})

test('Chassidic vocabulary, Hebrew punctuation and Yiddish marks retain their original spans',()=>{
 for(const input of ['דִּירָה בַּתַּחְתּוֹנִים','דירה־בתחתונים','Diro b’Tachtoinim','Dira-Betachtonim','Dirah  b Tachtonim']){
  const line='“'+input+'!”'
  const chunks=parts(line)
  assert.equal(chunks[1].term.he,'דירה בתחתונים')
  assert.equal(chunks.map(t=>t.text).join(''),line)
  assert.equal(searchGlossary(input)[0],chunks[1].term)
 }
 assert.equal(parts('אדמו"ר הזקן')[0].term.en,'The Alter Rebbe')
 assert.equal(parts('פֿאַרברענגען')[0].term.he,'התוועדות')
 assert.equal(parts('י"ט כסלו')[0].term.en,'Yud Tes Kislev')
 assert.equal(searchGlossary('דירה בתחתונים','knowledge')[0].sources.dubov,'Dirah BeTachtonim')
 assert.equal(searchGlossary('דירה בתחתונים','hayom').length,0)
 assert.equal(searchGlossary('אייבערשטער').some(e=>e.en==='Hashem'),true)
})

test('preserve what was actually said, including ambiguous words, names and numbers',async()=>{
 const cases=['תודה לה׳','ביטול חמץ','ה׳ טבת','בעל שם טוב הקדוש','יש לי עבודה היום',
  'נקבע שיחה מחר','Three or four','ארבע יחידות','התקשרות טלפונית','קבלת עבודה',
  'Rabbi Shneur Zalman of Liadi','שלש סעודות','בענני שמיא','רבי׳נס קאפיטל קיט']
 for(const input of cases){
  const seen=[]
  assert.equal(await translateLine(input,'en',true,t=>{seen.push(t);return t}),input,input)
  assert.deepEqual(seen,[input],input)
 }
 assert.equal(parts('or').some(p=>p.term),false)
 assert.equal(parts('דירה, בתחתונים').some(p=>p.term),false)
 assert.equal(parts('Dira\nb’Tachtonim').some(p=>p.term),false)
 assert.equal(parts('Maamar2 XChassidus Hashemite').some(p=>p.term),false)
 assert.equal(parts('עבודה שבלב')[0].term.en,'Avodah shebalev')
})

test('mixed speech takes longest match, keeps surrounding text together, and honors raw mode',async()=>{
 const original='היום יש עבודה, Dirah b’Tachtonim און א ניגון.'
 const seen=[]
 const result=await translateLine(original,'he',true,s=>{seen.push(s);return s})
 assert.deepEqual(seen,['היום יש עבודה,','און א'])
 assert.equal(result,'היום יש עבודה, דירה בתחתונים און א ניגון.')
 assert.equal(await translateLine(original,'he',false,t=>t),original)
 const segs=textSegments('word '.repeat(58)+'Dirah b’Tachtonim is our subject.')
 assert.equal(segs.length,2)
 assert.ok(segs[1].text.startsWith('Dirah b’Tachtonim'))
})
