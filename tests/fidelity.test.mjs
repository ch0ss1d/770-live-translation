import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parts,translateLine,translateSegment,textSegments,engineGroups,time} from '../dist/core.mjs'
import {chapters,confirmed,webVTT,listenFor,differencesToReview} from '../dist/fidelity.mjs'
import {parseCues,planWindows} from '../dist/timing.mjs'

const unchanged=t=>t
const fixed=(s,target='en')=>translateLine(s,target,true,()=>assert.fail('Unexpected model call for '+s))
const review=(s,t,reason)=>assert.ok(differencesToReview(s,t).includes(reason),s+' / '+t+' · '+reason)

// Phrase checks derived from the four pilot recordings. No audio or full transcript fixtures.
test('Zeira · leadership is retained only where the Rebbe is explicit',async()=>{
 for(const input of ['והרבי בראשנו','וְהָרַבִּי בְּרֹאשֵׁנוּ']){
  assert.equal(await fixed(input),'With the Rebbe leading us')
  assert.equal(await fixed(input,'yi'),'מיטן רבי׳ן אין שפּיץ')
 }
 for(const input of ['בראשנו','בענני שמיא','ברבר כרושנו','נורא בראשנו','והרבי, בראשנו']){
  assert.equal(await translateLine(input,'en',true,unchanged),input)
 }
 review('והרבי בראשנו','And the Rabbi is in our head.','Rebbe reference')
 review('בראשנו','With the Rebbe leading us','Rebbe reference')
 assert.deepEqual(differencesToReview('והרבי בראשנו','מיטן רבי׳ן אין שפּיץ'),[])
 assert.ok(listenFor('בראשנו').length)
})

test('Braun · preserve chapter numbers in explicit context without predicting the answer',async()=>{
 for(const [word,value] of [['קי״ט','119'],['קי"ט','119'],['קי׳׳ט','119'],['קפ״ט','189'],['1190','1190'],['ט״ו','15'],['ט״ז','16'],['י״ט','19'],['ג׳','3']]){
  const text='דעם רבי׳נס קאַפּיטל '+word
  assert.equal(await fixed(text),'The Rebbe’s kapitel '+value)
  assert.equal(await fixed(text,'he'),'הפרק של הרבי '+word)
  assert.equal(await translateLine(text,'en',false,unchanged),text)
  assert.deepEqual(differencesToReview(text,'The Rebbe’s kapitel '+value),[])
 }
 for(const input of ['קיט','קאפיטל קיט','קי״ט','קאפיטל קי״טא','קאפיטל קו״י','ה׳ טבת','אדמו״ר']){
  assert.equal(await translateLine(input,'en',true,unchanged),input)
 }
 assert.equal(await fixed('דעם רבי\'נס קאפיטל'),'The Rebbe’s kapitel')
 assert.deepEqual(chapters('קאפיטל קיט'),[])
 assert.ok(listenFor('קאפיטל קו״י').some(s=>s.includes('notation')))
 review('קאפיטל קי״ט','קאפיטל קפ״ט','Numbers or abbreviations')
 review('דעם רבי׳נס קאפיטל קי״ט','The Rebbe’s kapitel','Numbers or abbreviations')
 review('זיך מקשר זיין מיטן רבי׳ן','the Rebbe','Connection to the Rebbe')
 const long='word '.repeat(59)+'פרק קי״ט. Continue.'
 assert.ok(textSegments(long)[1].text.startsWith('פרק קי״ט'))
})

test('Paltiel · preserve the subject and polarity across language switches',async()=>{
 assert.equal(await fixed('שפילט זיך נישט ארום!'),'Doesn’t fool around!')
 assert.equal(await fixed('שפילט זיך נישט א רום...'),'Doesn’t fool around...')
 assert.match(listenFor('שפילט זיך נישט א רום...').join(' '),/split word/)
 assert.equal(await fixed('שפּילט זיך ניט אַרום','he'),'לא משחק משחקים')
 assert.equal(await fixed('ער שפילט זיך נישט ארום','he'),'הוא לא משחק משחקים')
 assert.equal(await fixed('דער רבי שפילט זיך נישט ארום'),'The Rebbe doesn’t fool around')
 assert.equal(await fixed('The Rebbe doesn’t fool around','yi'),'דער רבי שפילט זיך נישט אַרום')
 for(const text of ['ער שפילט זיך ארום','איר שפילט זיך נישט ארום','שפילט זיך נישט ארום מיט דעם']){
  assert.equal(await translateLine(text,'en',true,unchanged),text)
 }
 review('שפילט זיך נישט ארום','He plays his own game','Negation')
 review('Every Monday and Thursday','Every month','Thursday')
 assert.equal(await fixed('every Monday and Thursday','yi'),'יעדן מאָנטיק און דאָנערשטיק')
 assert.equal(await fixed('Hei Teves','he'),'ה׳ טבת')
 assert.equal(parts('ה׳ טבת')[0].term.en,'Hei Teves')
})

test('A loop near a language change is flagged without deleting spoken repetition',()=>{
 const phrase='אין דער וועלט'
 const loop=(phrase+' ').repeat(5).trim()
 assert.ok(listenFor(loop).some(s=>s.includes('loop')))
 assert.ok(!listenFor(phrase+' '+phrase).some(s=>s.includes('loop')))
 const run={segments:[{start:0,end:8,lang:'yi'}],reviews:[{state:'held',text:loop}]}
 assert.equal(webVTT(run),'')
 run.reviews[0].state='confirmed'
 assert.ok(webVTT(run).includes(loop))
})

test('Frequency · protect every day but leave specific weekdays in context',async()=>{
 assert.equal(await fixed('מדי יום ביומו'),'Every day')
 assert.equal(await fixed('Every day','yi'),'יעדן טאָג')
 review('מדי יום ביומו','every Sunday','Daily frequency')
 for(const text of ['נפגשים בכל יום ראשון','בכל יום שבת','מדי יום שני']){
  assert.equal(await translateLine(text,'en',true,unchanged),text)
  assert.equal(parts(text).map(p=>p.text).join(''),text)
 }
 assert.equal(await fixed('בכל יום שני וחמישי'),'Every Monday and Thursday')
})

test('Tanya · distinguish the words, their meaning and guesses about the quotation',async()=>{
 assert.equal(await fixed('“דירה בתחתונים”'),'“Dirah b’Tachtonim”')
 assert.equal(await fixed('דירה בתחתונים','yi'),'דירה בתחתונים')
 assert.equal(await fixed('Hisgalus','he'),'התגלות')
 for(const s of ['לאדירה בתחתנים','דירה בתחתנים','לדירה בתחתונים']){
  assert.equal(await translateLine(s,'en',true,unchanged),s)
  assert.ok(listenFor(s).length)
 }
 review('hisgalus','these Galus','Revelation or exile')
 review('“דירה בתחתונים”','a basement','Quotation boundaries')
 review('The Alter Rebbe','Al-Tareb','Rebbe reference')
 assert.ok(listenFor('I think I think I think I think').length)
 assert.equal(await translateLine('דירה בתחתונים','en',false,()=> 'raw model result'),'raw model result')
})

test('The same marked samples reach each comparison, with per-passage language selection',async()=>{
 const rows=planWindows(new Float32Array(160000),0,10,'en',parseCues('0:06.66 yi\n0:08.30 en'))
 assert.deepEqual([...engineGroups('mixed',rows)],[['base',[0,2]],['ivrit',[1]]])
 assert.deepEqual([...engineGroups('base',rows)],[['base',[0,1,2]]])
 assert.throws(()=>engineGroups('ivrit',rows),/all-Yiddish/)
 assert.deepEqual([...engineGroups('mixed',[rows[0]])],[['base',[0]]])
 assert.deepEqual([...engineGroups('mixed',[rows[1]])],[['ivrit',[0]]])
 assert.equal(time('1:06.66'),66.66)
 const texts=['The Rebbe is a serious man.','שפילט זיך נישט ארום!','And…']
 const seen=[],mock=(s,source,target)=>{seen.push([source,target]);return s}
 for(const [i,row] of rows.entries())await translateSegment({...row,text:texts[i]},'en','he',false,mock)
 assert.deepEqual(seen,[['en','he'],['yi','he'],['en','he']])
 assert.equal(await translateSegment({lang:'yi',text:texts[1]},'en','en',true,assert.fail),'Doesn’t fool around!')
 assert.equal(await translateSegment({lang:'en',text:texts[0]},'yi','en',true,assert.fail),texts[0])
})

test('Confirmed exports retain timing and exclude drafts, commentary, held lines and raw hypotheses',()=>{
 const run={segments:[{start:0,end:6.66},{start:6.66,end:8.3},{start:8.3,end:10}],notes:'Explanation',
  reviews:[{state:'held',text:'Hold'},{state:'confirmed',text:'<Words> & only\nthese'},{state:'pending',text:'Uncertain'}],
  outputs:[{lines:['Raw']}]}
 assert.equal(confirmed(run).length,1)
 assert.equal(webVTT(run),'WEBVTT\n\n00:00:06.660 --> 00:00:08.300\n&lt;Words&gt; &amp; only these\n')
 run.reviews[1].state='pending'
 assert.equal(webVTT(run),'')
})

import cases from './pilot-cases.json' with {type:'json'}
test('The pilot list covers six directions and distinguishes fixed phrases from prose and controls',async()=>{
 const directions=new Set()
 let fixedCount=0,otherCount=0
 for(const [lang,source,targets] of cases){
  for(const [target,expected] of Object.entries(targets)){
   directions.add(lang+'-'+target)
   const text=await translateSegment({text:source,lang},lang,target,true,unchanged)
   if(expected){
    assert.equal(text,expected)
    fixedCount++
   }else{
    if(lang==='en'){
     assert.ok(text.includes('יום טוב'))
     assert.ok(text.startsWith(target==='he'?'בכל יום שני וחמישי':'יעדן מאָנטיק און דאָנערשטיק'))
    }else assert.equal(text,source)
    otherCount++
   }
  }
 }
 assert.equal(fixedCount,19)
 assert.equal(otherCount,5)
 assert.equal(directions.size,6)
})
