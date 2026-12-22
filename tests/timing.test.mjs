import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clock,parseCues,planWindows} from '../dist/timing.mjs'
import {windows} from '../dist/core.mjs'

const pcm=new Float32Array(16000*65+3)
const end=pcm.length/16000

test('cue times use the recording clock and include milliseconds',()=>{
 assert.deepEqual(parseCues('  0:05.50 HE \r\n\n8 en\n1:02.125 yi'),[
  {start:5.5,lang:'he'},{start:8,lang:'en'},{start:62.125,lang:'yi'}
 ])
 assert.equal(clock(59.9999),'1:00')
 assert.equal(clock(5.5),'0:05.5')
 assert.equal(clock(60.005),'1:00.005')
 assert.equal(parseCues('1:01.029 yi')[0].start,61.029)
 for(const row of ['0:60 he','-1 yi','1.2.3 en','3 yi en','3','4 fr','0.0001 he'])
  assert.throws(()=>parseCues('\n'+row),/Line 2/)
})

test('language switches retain exact bounds and leave automatic cuts inside each span',()=>{
 assert.deepEqual(planWindows(pcm,3,9,'en',parseCues('5.5 he\n8 en')),[
  {start:3,end:5.5,lang:'en'},{start:5.5,end:8,lang:'he'},{start:8,end:9,lang:'en'}
 ])
 const rows=planWindows(pcm,3,end,'en',[{start:3,lang:'yi'},{start:31.00004,lang:'he'}])
 assert.ok(rows.length>2)
 assert.equal(rows[0].start,3)
 assert.equal(rows.at(-1).end,end)
 assert.equal(rows.find(w=>w.lang==='he').start*16000,31*16000+1)
 for(const [i,row] of rows.entries()){
  assert.equal(row.lang,row.start<31?'yi':'he')
  if(i)assert.equal(row.start,rows[i-1].end)
 }
 assert.deepEqual(planWindows(pcm,0,end,'yi'),windows(pcm,0,end).map(w=>({...w,lang:'yi'})))
})

test('invalid ranges, languages, duplicate or out-of-order switches and tiny clips are rejected',()=>{
 for(const [from,to] of [[-1,5],[1,1],[2,1],[NaN,5],[1,end+1],[1,1.01]])
  assert.throws(()=>planWindows(pcm,from,to,'en'))
 assert.throws(()=>planWindows(pcm,1,5,'fr'))
 assert.throws(()=>planWindows(pcm,1,5,'en',[{start:2,lang:'toString'}]))
 for(const text of ['0 he','5 he','3 yi\n2 he','1 en\n1 he','1.1 yi','4.999 he','2 en\n2.01 yi'])
  assert.throws(()=>planWindows(pcm,1,5,'en',parseCues(text)))
})
