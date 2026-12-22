import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cueAt} from '../dist/caption-preview.mjs'

test('the new line owns a shared boundary, including after a backward seek',()=>{
 const lines=[{start:6.66,end:8.3,text:'שפילט זיך נישט ארום'},{start:8.3,end:10,text:'Hello'}]
 assert.equal(cueAt(lines,6.659),null)
 assert.equal(cueAt(lines,6.66),lines[0])
 assert.equal(cueAt(lines,8.3),lines[1])
 assert.equal(cueAt(lines,10),null)
 assert.equal(cueAt(lines,8.299),lines[0])
})

test('gaps, missing times and invalid cues never display text',()=>{
 const lines=[{start:0,end:1,text:'<i>Literal</i>'},{start:2,end:4,text:'והרבי בראשנו'}]
 assert.equal(cueAt(lines,0).text,'<i>Literal</i>')
 for(const time of [-1,1,1.5,4,Infinity,NaN,null])assert.equal(cueAt(lines,time),null)
 assert.equal(cueAt([],0),null)
 for(const start of [undefined,null,-1,'0',0.5,1])
  assert.equal(cueAt([{start,end:0.5,text:'Skip'}],0),null)
 assert.equal(cueAt([{start:0,end:2,text:'  '}],0),null)
})
