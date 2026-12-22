import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scores,audible,languageTracker,routeCues} from '../dist/language.mjs'
import {planWindows} from '../dist/timing.mjs'
import {engineGroups} from '../dist/core.mjs'

const en={en:.94,he:.03,yi:.03},he={en:.03,he:.94,yi:.03},yi={en:.03,he:.03,yi:.94}
const run=(tracker,start,frames)=>frames.map((p,i)=>tracker.push(start+i*.5,p))

test('VoxLingua107 keeps original probabilities, including when another language wins',()=>{
 const labels={20:'en',44:'he',104:'yi'}
 for(let i=0;i<107;i++){
  const vector=new Float32Array(107).fill(-Infinity)
  vector[i]=0
  const expected={en:0,he:0,yi:0}
  if(labels[i])expected[labels[i]]=1
  assert.deepEqual(scores(vector),expected)
 }
 for(const size of [106,108])assert.throws(()=>scores(new Float32Array(size)),/output/)
 const logp=new Float64Array(107).fill(-Infinity)
 logp[10]=Math.log(.90)
 logp[104]=Math.log(.10)
 const p=scores(logp)
 assert.ok(Math.abs(p.yi-.10)<1e-6)
 const tracker=languageTracker('en',0)
 run(tracker,0,Array(10).fill(p))
 assert.deepEqual(tracker.finish(),{switches:[],reviews:[]})
})

test('silence and low background energy are skipped',()=>{
 const frame=new Float32Array(32000)
 assert.equal(audible(frame),false)
 assert.equal(audible(frame.fill(.001)),false)
 assert.equal(audible(frame.fill(-.01)),true)
})

test('seven consecutive frames trigger a change and a return, with separate boundary and decision times',()=>{
 const tracker=languageTracker('en',10.125)
 const first=run(tracker,10.125,Array(7).fill(he))
 assert.deepEqual(first.slice(0,6),Array(6).fill(undefined))
 assert.deepEqual(first[6],{lang:'he',start:10.125,decided:15.125})
 const back=run(tracker,13.625,[he,...Array(7).fill(en)])
 assert.deepEqual(back[7],{lang:'en',start:14.875,decided:19.125})
 assert.deepEqual(tracker.finish(),{switches:[first[6],back[7]],reviews:[]})
})

test('silence, missing frames and a return to the main language break a streak',()=>{
 for(const interruption of [null,undefined,en]){
  const tracker=languageTracker('en',2)
  run(tracker,2,[en,yi,yi,yi])
  if(interruption!==undefined)tracker.push(4,interruption)
  run(tracker,4.5,[yi,yi,yi,yi])
  assert.deepEqual(tracker.finish(),{switches:[],reviews:[
   {start:3.25,end:4.75,choices:['yi']},
   {start:5.25,end:7.25,choices:['yi']}
  ]})
 }
})

test('competing Hebrew and Yiddish form a review, never a forced language choice',()=>{
 const tracker=languageTracker('en',0)
 const uncertain={en:.06,he:.52,yi:.42}
 run(tracker,0,[yi,en,he,he,he,uncertain,yi,yi,yi,yi,yi,yi])
 const plan=tracker.finish()
 assert.deepEqual(plan,{switches:[],reviews:[{start:1.75,end:6.75,choices:['he','yi']}]})
 assert.deepEqual(routeCues(plan,'en'),[])
})

test('earlier uncertainty stays separate from a sustained change',()=>{
 const tracker=languageTracker('en',1)
 run(tracker,1,[{en:.1,he:.5,yi:.4},{en:.1,he:.4,yi:.5},...Array(7).fill(yi)])
 assert.deepEqual(tracker.finish(),{
  switches:[{start:2.75,lang:'yi',decided:7}],
  reviews:[{start:1,end:2.75,choices:['he','yi']}]
 })
})

test('bounded overrides mask changes only inside the review and restore the latest language',()=>{
 const plan={
  switches:[{start:3,lang:'he'},{start:5,lang:'en'},{start:7,lang:'he'},{start:10,lang:'yi'}],
  reviews:[{start:2,end:8,override:'yi'},{start:8,end:9,override:'en'},{start:11,end:12}]
 }
 const cues=routeCues(plan,'en')
 assert.deepEqual(cues,[{start:2,lang:'yi'},{start:8,lang:'en'},{start:9,lang:'he'},{start:10,lang:'yi'}])
 const rows=planWindows(new Float32Array(16000*12),1,12,'en',cues)
 assert.deepEqual(rows,[
  {start:1,end:2,lang:'en'},{start:2,end:8,lang:'yi'},{start:8,end:9,lang:'en'},
  {start:9,end:10,lang:'he'},{start:10,end:12,lang:'yi'}
 ])
 assert.deepEqual(engineGroups('mixed',rows),new Map([['base',[0,2,3]],['ivrit',[1,4]]]))
 assert.throws(()=>engineGroups('ivrit',rows),/Yiddish/)
})
