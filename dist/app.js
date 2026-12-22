import {searchGlossary,forms,sources,sourceUrl,glossaryVersion} from './glossary.mjs'
import {models,languages,glossary,parts,engineGroups,textSegments,time,stamp,differences} from './core.mjs'
import {parseCues,planWindows,clock} from './timing.mjs'
import {confirmed,differencesToReview,listenFor,webVTT} from './fidelity.mjs'
import {detector,routeCues} from './language.mjs'
import {openPreview} from './caption-preview.mjs'
const $=id=>document.getElementById(id)
const icons={
 book:'M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M9 9a3 3 0 1 1 5.1 2.1C13 12 12 12 12 14 M12 17h.01',
 shield:'M12 2 3.8 5.5v6c0 5.5 4.7 9.2 8.2 10.5 3.5-1.3 8.2-5 8.2-10.5v-6L12 2ZM8.5 11.5l2.4 2.4 4.6-4.6',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 play:'M6 4.8a1 1 0 0 1 1.6-.9l12 7.2a1.1 1.1 0 0 1 0 1.8l-12 7.2a1 1 0 0 1-1.6-.9Z',
 pause:'M8 5v14m8-14v14',x:'M6 6l12 12M18 6 6 18',
 audio:'M3 10v4m4.5-8v12M12 3v18m4.5-14v10m4.5-7v4',
 language:'M2 5h12M8 2v3m3 0c-.4 6-3.7 10-9 13M5 9c1.5 2.5 3 4.4 6 6m1 6 5-12 5 12m-8.5-4h7',
 compare:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 4v16M6.5 9h2m7 0h2m-11 4h2m7 0h2',
 download:'M12 3v13m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
 file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 13v3m4-5v7m4-5v3',
 box:'M12 3 3 8v9l9 5 9-5V8l-9-5Zm0 19v-9L3 8m9 5 9-5m-4.5 2.5-9-5',
 copy:'M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1',
 stop:'M6 6h12v12H6Z',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2'
}
const icon=(name,s=18)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
for(const i of document.querySelectorAll('[data-i]'))i.outerHTML=icon(i.dataset.i)
function make(tag,cls='',text=''){const el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
function btn(label,cls,fn){const b=make('button',cls,label);b.onclick=fn;return b}
function option(value,label){return new Option(label,value)}
function svgWave(){
 const width=$('drop').clientWidth
 const edge=Math.max(22,(width-345)*.5)
 let bars=''
 for(let side=0;side<2;side++){
  for(let i=0;i<edge;i+=6){
   const x=i/edge
   const amp=(.18+.52*Math.sin(x*9+side+.3)**2+.26*Math.cos(x*21)**2)*(.48+.55*Math.sin(21*i+side)**2)
   const h=(6+amp*144)*(width<525?.45:1)
   const o=(.36+.5*amp)*(1-x**2.6)
   bars+='<rect x="'+(side?width-i-3:i)+'" y="'+(115-h/2)+'" width="3" rx="1.5" height="'+h+'" opacity="'+o+'" fill="'+(side?'#28b6bc':'#7962eb')+'"/>'
  }
 }
 $('waves').innerHTML='<svg viewBox="0 0 '+width+' 230" preserveAspectRatio="none">'+bars+'</svg>'
}
svgWave()
const letters=['A','B']
let mode='asr',track=null,task=null,loading=false,toastTimer
const audio=$('audio')
const activeKeys={asr:['tiny','base'],mt:['m2m','nllb']}
let runs=[],drafts={asr:['',''],mt:['','']},sourceTiming=null,sourceName='Manual',reviewOrigin=null
const sampleText='What does it mean to make a home for God in this world? Think of the dollar you set aside this morning for charity. You took something physical, and used it to help someone else.'
let selected=()=>activeKeys[mode]
const language=()=>$('lang').value
function announce(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3400)}
function warn(message=''){$('alert').textContent=message;$('alert').hidden=!message;if(message)$('alert').scrollIntoView({block:'nearest'})}
function modal(title){$('dialogTitle').textContent=title;$('inside').replaceChildren();if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;return $('inside')}
$('close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.clientX<$('dialog').getBoundingClientRect().left)$('dialog').close()}
function openGlossary(focusTerm){
 const area=modal('Chassidus glossary')
 const panel=make('div','lexicon')
 const controls=make('div','dictionary-controls')
 const field=make('input')
 field.type='text';field.dir='auto';field.placeholder='Search in English, Hebrew or Yiddish'
 field.autocomplete='off';field.setAttribute('aria-label','Search glossary')
 const filter=make('select');filter.setAttribute('aria-label','Filter by source')
 filter.append(option('','All sources'))
 for(const [key,source] of Object.entries(sources))filter.append(option(key,source.name))
 controls.append(field,filter)
 const meta=make('div','dictionary-meta flex')
 const count=make('span');count.setAttribute('role','status')
 const link=make('a','','Download JSON');link.href='./glossary.json';link.download='770-glossary.json'
 meta.append(count,link)
 const list=make('div','dictionary-list')
 list.tabIndex=0;list.setAttribute('aria-label','Glossary entries');list.setAttribute('role','region')
 panel.append(controls,meta,list);area.append(panel)
 function render(){
  const matches=searchGlossary(field.value,filter.value)
  count.textContent=matches.length+' of '+glossary.length+' terms · Draft for review'
  list.replaceChildren()
  list.scrollTop=0
  for(const entry of matches){
   const row=make('article','entry')
   const title=make('div','flex term-title')
   const badge=entry.isolated?'Only on its own':entry.protect?(entry.reviewForms?'Some forms protected':'Protected'):'Check context'
   title.append(make('strong','',entry.en),make('span','term-status'+(entry.protect?' fixed':''),badge))
   row.append(title,make('p','',entry.sense.en))
   for(const lang of ['he','yi']){
    const line=make('div','translation-line')
    const head=make('bdi','',entry[lang]),gloss=make('bdi','',entry.sense[lang])
    head.lang=gloss.lang=lang;head.dir=gloss.dir='rtl'
    line.append(make('span','',languages[lang]),head,gloss)
    row.append(line)
   }
   if(entry.note)row.append(make('p','usage',entry.note))
   const more=make('details')
   more.append(make('summary','','Spellings and sources'))
   const spellings=make('div','spellings')
   const variants=forms(entry)
   for(const name of variants.slice(0,10))spellings.append(make('bdi','',name))
   if(variants.length>10){
    const expand=btn('Show all '+variants.length,'link',()=>{
     expand.remove()
     for(const name of variants.slice(10))spellings.append(make('bdi','',name))
    })
    spellings.append(expand)
   }
   more.append(spellings)
   if(entry.reviewForms)more.append(make('p','','Check in context · '+entry.reviewForms.join(' · ')))
   if(entry.lookupOnly)more.append(make('p','','Search only · '+entry.lookupOnly.join(' · ')))
   for(const [key,term] of Object.entries(entry.sources)){
    const ref=make('a','reference',sources[key].name+' · '+term)
    ref.href=sourceUrl(entry,key);ref.target='_blank';ref.rel='noopener noreferrer'
    more.append(ref)
   }
   more.open=entry===focusTerm
   row.append(more);list.append(row)
  }
  if(!matches.length)list.append(make('p','','No matches. Try another spelling or choose All sources.'))
 }
 field.value=focusTerm?.en||''
 field.oninput=filter.onchange=render
 render()
 if(!focusTerm)field.focus()
}
$('terms').onclick=()=>openGlossary()
$('help').onclick=()=>{
 const area=modal('How it works')
 area.innerHTML='<h3>Compare a short passage</h3><p>Choose a recording or try the 10-second synthetic English sample. Set the dominant spoken language. Use Detect switches to scan on this device. A sustained switch updates the language cues. Base + Yiddish uses the specialist on Yiddish passages and Whisper Base on English and Hebrew. Existing pasted columns stay in place. Check estimates by ear, especially Hebrew quotations with Ashkenazi pronunciation. The detector can mistake them for Yiddish. Short changes keep the existing route until you select an override. For a manual switch, pause and mark the start and return under <b>Mark language switches</b>.</p><p>Choose a model for each side. Run both, or select Paste result to compare with an outside engine or a human draft. Click a timestamp to replay that passage. Highlights show wording differences. Review prompts can miss errors or flag correct wording. Listen for names, numbers, quotations and changes of meaning. Start from A or B, or type your own correction. Confirm only what you can verify. Hold anything uncertain.</p><h3>Compare translations fairly</h3><p>Choose Translation, then select a transcript or paste your own. Correct any misheard words in the shared text. Translate confirmed passages to leave out held and unchecked drafts. Each marked language travels with its line. Text already in the target language is copied unchanged. Both models translate the same version. Switch the target to compare another language.</p><p>Glossary protection uses fixed captions for selected terms. Matches marked Check context stay in the sentence for the model to translate. Select a match to read its meanings and references. The lab translates pieces around protected terms separately. This can affect grammar. Turn it off to compare raw engines. It cannot repair misheard phrases.</p><h3>Downloads and privacy</h3><p>First runs fetch model files from Hugging Face and the browser runtime from jsDelivr. Use desktop Chrome or Edge on Wi-Fi, especially for translations. The models run one at a time to reduce memory use. Some phones may run out of memory.</p><p>Preview captions replays only your confirmed lines on a dark screen. Stop sharing your screen before closing the preview. Audio and results stay in the current tab. This app does not save them on a server. Export your review before closing or replacing the recording. JSON includes the review decisions for comparisons in this tab. WebVTT contains only confirmed timed lines from the selected comparison. The browser may cache downloaded models.</p><h3>Evaluation only</h3><p>Review AI output with a knowledgeable speaker, especially quotations, names and niggunim. NLLB-200 is for noncommercial research. This prototype does not identify speakers or reliably detect language switches.</p>'
 const ref=make('a','','SpeechBrain VoxLingua107 · ONNX by krut42')
 ref.href='https://huggingface.co/'+detector.id;ref.target='_blank';ref.rel='noopener noreferrer'
 area.append(ref,make('br'))
 for(const m of Object.values(models).filter(m=>m.id)){const a=make('a','',m.name);a.href='https://huggingface.co/'+m.id;a.target='_blank';a.rel='noopener noreferrer';area.append(a,'  ')}
}
function requestRemove(then){
 if(!runs.length&&!$('sourceText').value.trim()&&!Object.values(drafts).flat().some(Boolean))return then()
 const area=modal('Clear this comparison?')
 area.append(make('p','','Removing the recording also clears your drafts, results and notes in this tab. Export anything you want to keep first.'))
 const tools=make('div','actions')
 tools.append(btn('Cancel','outline',()=>$('dialog').close()),btn('Clear comparison','primary',()=>{$('dialog').close();then()}))
 area.append(tools)
}
function clean(){
 forgetScan()
 stopReplay();audio.pause();audio.removeAttribute('src');audio.load()
 $('cues').value='';$('cuePanel').open=false
 if(track)URL.revokeObjectURL(track.url)
 track=null;reviewOrigin=null;runs=[];drafts={asr:['',''],mt:['','']};$('sourceText').value='';sourceName='Manual';sourceTiming=null
 $('start').value='0:00';$('clip').value='60';$('drop').hidden=false;$('player').hidden=true;$('speed').textContent='1×'
 $('wave').getContext('2d').clearRect(0,0,$('wave').width,$('wave').height)
 warn();svgWave()
}
$('remove').onclick=()=>requestRemove(()=>{clean();switchMode('asr')})
function pick(){if(!loading&&!task&&!scanWorker)$('file').click()}
$('drop').onclick=e=>{if(!e.target.closest('button'))pick()}
$('browse').onclick=pick
$('file').onchange=e=>{const f=e.target.files[0];if(f)requestRemove(()=>loadFile(f));e.target.value=''}
$('sample').onclick=()=>requestRemove(()=>loadFile(null))
for(const name of ['dragenter','dragover','dragleave','drop'])$('drop').addEventListener(name,e=>{
 e.preventDefault();$('drop').classList.toggle('drag',name==='dragenter'||name==='dragover')
 if(name==='drop'&&e.dataTransfer.files[0]&&!loading&&!task){const f=e.dataTransfer.files[0];requestRemove(()=>loadFile(f))}
})
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>e.preventDefault())
async function loadFile(file){
 if(loading||task||scanWorker)return
 if(file&&file.size>100*1024*1024)return warn('Choose a recording under 100 MB. A short excerpt is ideal for this test.')
 loading=true;warn();lock();$('browse').textContent='Reading audio…'
 try{
  if(!file){const r=await fetch('example.mp3');if(!r.ok)throw Error('Could not load sample');file=await r.blob()}
  const example=!file.name
  const ctx=new OfflineAudioContext(1,1,16000)
  const decoded=await ctx.decodeAudioData(await file.arrayBuffer())
  if(!decoded.duration||decoded.duration<.2)throw Error('Too short')
  const pcm=new Float32Array(decoded.length)
  for(let ch=0;ch<decoded.numberOfChannels;ch++){
   const data=decoded.getChannelData(ch)
   for(let i=0;i<pcm.length;i++)pcm[i]+=data[i]/decoded.numberOfChannels
  }
  clean()
  track={url:URL.createObjectURL(file),pcm,duration:decoded.duration,name:example?'Making a home for Hashem':file.name,example}
  audio.src=track.url;audio.playbackRate=1
  $('seek').max=track.duration;$('seek').value=0;$('clock').textContent='0:00';$('length').textContent=stamp(track.duration)
  $('filename').textContent=track.name;$('detail').textContent=example?'Synthetic English sample · 10 seconds':'Local recording · '+(file.size/1048576).toFixed(1)+' MB'
  if(example){$('lang').value='en';$('sourceText').value=sampleText;sourceName='Sample script';sourceTiming=[{text:sampleText,start:0,end:track.duration}]}
  $('player').hidden=false;$('drop').hidden=true;peakData();draw();targets();switchMode('asr')
 }catch(e){warn('This file could not be decoded. Try a shorter clip in MP3, WAV or M4A format that plays in your browser.')}
 finally{loading=false;$('browse').innerHTML=icon('upload')+'Choose file';lock()}
}
function peakData(){
 const arr=track.pcm
 track.peaks=Array.from({length:850},(_,idx)=>{
  let max=0
  for(let j=Math.floor(idx*arr.length/850);j<Math.floor((idx+1)*arr.length/850);j+=4)max=Math.max(max,Math.abs(arr[j]))
  return max
 })
}
function interval(){
 if(!track)return null
 const start=time($('start').value),len=Number($('clip').value)
 if(!(start>=0&&start<track.duration))return null
 return {start,end:len?Math.min(start+len,track.duration):track.duration}
}
function draw(){
 if(!track)return
 const canvas=$('wave'),w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1)
 canvas.width=w*dpr;canvas.height=h*dpr
 const c=canvas.getContext('2d');c.scale(dpr,dpr)
 const clip=interval(),s=w/track.duration
 if(clip){c.fillStyle='#f4f1ff';c.fillRect(clip.start*s,0,(clip.end-clip.start)*s,h)}
 const scale=Math.max(...track.peaks,.01)
 for(let i=0;i<w;i+=4){
  const extent=Math.max(1,Math.sqrt(track.peaks[Math.floor(i/w*850)]/scale)*(h/2-3))
  c.fillStyle=i<audio.currentTime*s?'#533ad9':clip&&i>=clip.start*s&&i<=clip.end*s?'#9992e3':'#c6ccdb'
  c.fillRect(i,h/2-extent,2.5,extent*2)
 }
 c.fillStyle='#4531bc';c.fillRect(audio.currentTime*s,0,1.5,h)
}
window.addEventListener('resize',()=>track?draw():svgWave())
let replayFrame
function stopReplay(){cancelAnimationFrame(replayFrame)}
function replay(seg){
 stopReplay()
 audio.currentTime=seg.start
 const untilEnd=()=>{
  if(audio.currentTime>=seg.end){audio.pause();return}
  if(!audio.paused)replayFrame=requestAnimationFrame(untilEnd)
 }
 play()
 replayFrame=requestAnimationFrame(untilEnd)
}
async function play(){try{await audio.play()}catch{warn('Playback was blocked. Use the play control or try another format.')}}
$('play').onclick=()=>{stopReplay();audio.paused?play():audio.pause()}
audio.onplay=()=>{$('play').innerHTML=icon('pause');$('play').ariaLabel='Pause'}
audio.onpause=()=>{$('play').innerHTML=icon('play');$('play').ariaLabel='Play'}
$('speed').onclick=()=>{const all=[1,1.25,1.5,2,.75,.5];audio.playbackRate=all[(all.indexOf(audio.playbackRate)+1)%all.length];$('speed').textContent=audio.playbackRate+'×'}
$('seek').oninput=()=>{stopReplay();audio.currentTime=+$('seek').value;draw()}
audio.ontimeupdate=()=>{
 if(!track)return
 $('clock').textContent=stamp(audio.currentTime);$('seek').value=audio.currentTime;draw()
 for(const el of $('results').children)el.classList.toggle('active',audio.currentTime>=Number(el.dataset.start)&&audio.currentTime<Number(el.dataset.end))
}
$('here').onclick=()=>{$('start').value=clock(audio.currentTime);changeRange()}
function changeRange(){forgetScan();warn();update();draw()}
$('start').onchange=()=>{const t=time($('start').value);if(Number.isFinite(t))$('start').value=clock(t);changeRange()}
$('clip').onchange=changeRange
$('cues').oninput=()=>{forgetScan(true);changeRange()}
$('addCue').onclick=()=>{
 try{
  const cues=parseCues($('cues').value),start=Number(audio.currentTime.toFixed(3))
  const rows=cues.filter(c=>c.start!==start).concat({start,lang:$('cueLang').value}).sort((a,b)=>a.start-b.start)
  forgetScan(true)
  $('cues').value=rows.map(c=>clock(c.start)+' '+c.lang).join('\n')
  changeRange()
 }catch(e){warn(e.message)}
}
// Scanning is optional. A manual edit takes ownership of the generated cue list.
let scan=null,scanWorker=null,scanTimer,beforeScan
function scanKey(plan){
 if(!plan)return ''
 return JSON.stringify([plan.detector?.revision||detector.revision,plan.switches,plan.reviews])
}
function forgetScan(keepCues=false){
 if(scan&&!keepCues){
  $('cues').value=''
  if(beforeScan){
   activeKeys.asr=beforeScan
   if(mode==='asr')renderSlots()
  }
 }
 beforeScan=null
 scan=null
 $('scanList').replaceChildren()
 $('scanStatus').textContent=''
 $('resetScan').hidden=true
 $('detect').hidden=false
}
function endScan(message){
 clearTimeout(scanTimer)
 scanWorker?.terminate()
 scanWorker=null
 $('scanStatus').textContent=message
 $('detect').textContent='Detect switches'
 lock();renderReview()
}
function showScan(){
 const {switches,reviews,total,elapsed,voiced}=scan
 const cues=routeCues(scan,scan.initial)
 $('cues').value=cues.map(c=>clock(c.start)+' '+c.lang).join('\n')
 $('detect').hidden=true
 $('resetScan').hidden=false
 const list=$('scanList')
 list.replaceChildren()
 const status=!voiced?'No clear sound.':switches.length+' automatic changes · '+reviews.length+' to check'
 $('scanStatus').textContent=status+' · '+total+' windows in '+(elapsed/1000).toFixed(1)+' s after setup'
 const route=make('div','route')
 route.append(make('strong','','Passages'))
 const spans=cues[0]?.start===scan.start?cues:[{start:scan.start,lang:scan.initial},...cues]
 for(const {start,lang} of spans){
  const label=make('span')
  label.dataset.lang=lang
  label.dataset.time=clock(start)
  route.append(label)
 }
 list.append(route)
 if(switches.length){
  const timing=make('details')
  timing.append(make('summary','','When could the detector tell?'))
  timing.append(make('p','','The estimated start uses buffered speech. The decision time shows how much audio was needed, before processing and translation.'))
  for(const s of switches)timing.append(make('p','',languages[s.lang]+' · estimated start '+clock(s.start)+' · decision at '+clock(s.decided)))
  list.append(timing)
 }
 if(reviews.length){
  const d=make('details','uncertain')
  d.open=reviews.length<=8
  d.append(make('summary','','Short or uncertain passages ('+reviews.length+')'))
  d.append(make('p','','Replay each estimate. The current language continues unless you choose a different one. You can refine the times below.'))
  for(const r of reviews){
   const row=make('div','cueReview')
   const listen=btn('','link',()=>replay({start:Math.max(scan.start,r.start-.35),end:Math.min(scan.end,r.end+.35)}))
   listen.innerHTML=icon('play',13)+clock(r.start)+' – '+clock(r.end)
   const select=make('select')
   select.ariaLabel='Language override at '+clock(r.start)
   select.append(option('','Keep current'),...Object.keys(languages).map(k=>option(k,languages[k])))
   select.value=r.override||''
   select.onchange=()=>{
    r.override=select.value
    const open=d.open
    showScan()
    list.querySelector('.uncertain').open=open
    list.querySelectorAll('select')[reviews.indexOf(r)].focus({preventScroll:true})
   }
   row.append(listen,make('small','','Check '+r.choices.map(k=>languages[k]).join(' / ')),select)
   d.append(row)
  }
  list.append(d)
 }
 update()
}
$('resetScan').onclick=()=>{forgetScan();update()}
$('detect').onclick=()=>{
 if(scanWorker){endScan('Scan stopped.');return}
 if(!track||loading||task)return
 const clip=interval()
 if(!clip||clip.end-clip.start<2)return warn('Choose a passage of at least two seconds.')
 if($('cues').value.trim()){
  $('cuePanel').open=true
  return warn('Your cues are still in place. Clear the cue field to run automatic detection.')
 }
 warn()
 const initial=language()
 const fail=()=>endScan('Detection could not finish. Check model downloads or mark the switches manually.')
 try{
  const w=scanWorker=new Worker(new URL('./detect.js',import.meta.url),{type:'module'})
  const arm=()=>{clearTimeout(scanTimer);scanTimer=setTimeout(fail,120000)}
  w.onerror=e=>{e.preventDefault();if(scanWorker===w)fail()}
  w.onmessage=({data})=>{
   if(scanWorker!==w)return
   if(data.type==='progress'){
    arm()
    $('scanStatus').textContent='Checking speech · '+data.done+' of '+data.total+' windows'
    return
   }
   if(data.type!=='complete')return fail()
   endScan('')
   scan={...clip,initial,...data.plan}
   beforeScan=[...activeKeys.asr]
   // Keep pasted results in their own columns, including their drafts.
   const [a,b]=beforeScan
   if(b==='import')activeKeys.asr=[a==='import'?a:'mixed',b]
   else activeKeys.asr=[a==='import'?a:'tiny','mixed']
   renderSlots();showScan()
  }
  const pcm=track.pcm.slice(Math.round(clip.start*16000),Math.round(clip.end*16000))
  $('scanStatus').textContent='Loading detector on this device…'
  $('detect').textContent='Stop scan'
  lock();arm()
  $('review').hidden=true
  w.postMessage({pcm,initial,from:clip.start},[pcm.buffer])
 }catch{fail()}
}
function targets(){
 const keep=$('target').value
 const mixed=sourceTiming?.some(s=>s.lang&&s.lang!==language())
 const choices=['en','he','yi'].filter(k=>mixed||k!==language())
 $('target').replaceChildren(...choices.map(k=>option(k,languages[k])))
 if(choices.includes(keep))$('target').value=keep
 if(language()!=='yi')activeKeys.asr=activeKeys.asr.map((k,i)=>k==='ivrit'?(activeKeys.asr[1-i]==='base'?'tiny':'base'):k)
}
function switchMode(key){
 if(task||scanWorker)return
 mode=key;warn();targets()
 for(const k of ['asr','mt'])$(k).setAttribute('aria-pressed',String(k===key))
 $('source').hidden=$('to').hidden=mode!=='mt'
 $('fromlabel').textContent=mode==='asr'?'Spoken language':'From'
 $('lang').ariaLabel=mode==='asr'?'Spoken language':'Source language'
 renderSlots();update();lock()
}
$('asr').onclick=()=>switchMode('asr')
$('mt').onclick=()=>switchMode('mt')
$('lang').onchange=()=>{
 if(scan)forgetScan()
 if(mode==='mt'&&sourceTiming){
  reviewOrigin=null;sourceTiming=sourceTiming.map(({lang,...s})=>s)
  sourceName='Language override'
 }
 targets();switchMode(mode)
}
$('target').onchange=()=>update()
$('protect').onchange=()=>update()
$('sourceText').oninput=()=>{
 const original=reviewOrigin?.filter(r=>r.state==='confirmed').map(r=>r.text.trim().replace(/[\r\n]+/g,' ')).join('\n')
 sourceName=original&&original===$('sourceText').value?'Confirmed transcript':'Edited text'
 targets();refreshSource();renderReview()
}
function renderSlots(){
 $('slots').replaceChildren()
 selected().forEach((key,i)=>{
  const model=models[key]
  const slot=make('section','slot panel'),head=make('div','head'),label=make('label'),sel=make('select')
  sel.setAttribute('aria-label','Engine '+letters[i])
  for(const [k,m] of Object.entries(models))if((!m.kind||m.kind===mode)&&(!m.only||m.only===language()))sel.add(option(k,m.name))
  sel.value=key
  sel.onchange=()=>{
   if(mode==='asr')beforeScan=null
   if(sel.value!=='import'&&sel.value===selected()[1-i])selected()[1-i]=key
   selected()[i]=sel.value;renderSlots();update()
  }
  label.append(sel);head.append(make('span','badge '+(i?'b':'a'),letters[i]),label)
  slot.append(head,make('p','',model.detail))
  if(key==='import'){
   const t=make('textarea');t.rows=3;t.dir='auto';t.value=drafts[mode][i];t.maxLength=30000;t.placeholder='Paste text here. Use a new line for each segment.';t.ariaLabel='Imported result '+letters[i]
   t.oninput=()=>{drafts[mode][i]=t.value;renderReview()};slot.append(t)
  }else{
   const meta=make('div','meta')
   meta.innerHTML=icon('box',16)+'~'+model.mb+' MB<span class="sep"></span><span class="extra">'+(key==='mixed'?'Language cues':model.only?'Yiddish only':mode==='mt'?'Translation':'Multilingual')+'</span>'
   slot.append(meta)
  }
  $('slots').append(slot)
 })
}
function setSource(run,i){
 if(scanWorker||task)return
 const arr=i==null?confirmed(run):run.segments.map((seg,k)=>({...seg,text:run.outputs[i].lines[k]||''})).filter(seg=>seg.text)
 if(!arr.length)return announce('There is no recognized speech to use yet.')
 reviewOrigin=i==null?run.reviews:null
 sourceTiming=arr.every(s=>s.start!=null)?arr:null;sourceName=i==null?'Confirmed transcript':models[run.keys[i]].name+' · '+letters[i]+' · unreviewed'
 $('lang').value=run.lang;targets()
 $('sourceText').value=arr.map(seg=>seg.text.replace(/[\r\n]+/g,' ')).join('\n')
 switchMode('mt');$('work').scrollIntoView({block:'start',behavior:'smooth'})
}
function refreshSource(){
 const hits=new Map(),lines=$('sourceText').value.split(/\r?\n/)
 const timed=sourceTiming?.every(s=>s.start!=null)
 const info=$('sourceInfo')
 info.hidden=!$('sourceText').value
 info.textContent=sourceName+(timed?' · '+sourceTiming.length+' timed lines. Keep one passage per line.':' · No audio timing')
 if(sourceTiming?.some(s=>s.lang&&s.lang!==language()))
  info.textContent+=' Language cues apply. Lines already in '+languages[$('target').value]+' stay as spoken.'
 for(const {term,protect} of lines.flatMap(parts)){
  if(term)hits.set(term,(hits.get(term)??true)&&protect)
 }
 $('matches').textContent=hits.size?hits.size+' glossary '+(hits.size===1?'match':'matches'):''
 $('hints').replaceChildren()
 for(const [entry,protect] of hits){
  const active=protect&&$('protect').checked
  const chip=btn('','chip'+(active?'':' check-context'),()=>openGlossary(entry))
  chip.append(make('bdi','',entry[$('target').value]))
  if(!active)chip.append(make('span','',protect?'Hint':'Check context'))
  chip.title=entry.sense.en
  $('hints').append(chip)
 }
 $('use').replaceChildren()
 if(timed){
  if(lines.length!==sourceTiming.length||lines.some(l=>!l.trim()))info.textContent='Restore '+sourceTiming.length+' nonempty lines to keep timing, or detach timing to translate as plain text.'
  $('use').append(btn('Detach timing','smallbtn',()=>{sourceTiming=null;reviewOrigin=null;sourceName='Edited text';targets();update()}))
 }
 const latest=runs.find(r=>r.mode==='asr'&&r.lang===language()&&r.cues===$('cues').value.trim()&&scanKey(r.detection)===scanKey(scan)&&r.segments[0].start===interval()?.start&&r.segments.at(-1).end===interval()?.end)
 if(latest&&confirmed(latest).length)$('use').append(btn('Use confirmed','smallbtn',()=>setSource(latest)))
 if(latest)latest.outputs.forEach((out,i)=>{if(out.lines.some(Boolean))$('use').append(btn('Use '+letters[i],'smallbtn',()=>setSource(latest,i)))})
 if(track?.example&&language()==='en')$('use').append(btn('Use sample text','smallbtn',()=>{reviewOrigin=null;$('sourceText').value=sampleText;sourceTiming=[{text:sampleText,start:0,end:track.duration}];sourceName='Sample script';targets();update()}))
}
function update(){
 const c=interval()
 $('bounds').textContent=c?clock(c.start)+' – '+clock(c.end):'Enter a valid start time'
 $('scanPanel').hidden=$('cuePanel').hidden=mode!=='asr'
 const cues=$('cues').value.trim()
 $('cueCount').textContent=cues?' · '+cues.split(/\n/).filter(row=>row.trim()).length+' marked':''
 if(mode==='asr'&&scan){
  const slot=selected().indexOf('mixed')
  for(const label of $('scanList').querySelectorAll('.route span')){
   const {lang,time}=label.dataset
   label.textContent=time+'  '+languages[lang]+(slot<0?'':' · '+letters[slot]+' uses '+(lang==='yi'?'Yiddish Whisper':'Base'))
  }
 }
 let routed=['ivrit','base']
 if(mode==='asr'&&track&&c&&selected().includes('mixed')){
  try{routed=[...engineGroups('mixed',readSegments()).keys()]}catch{/* A manual cue may be incomplete. */}
 }
 const downloads=new Set(selected().flatMap(k=>k==='mixed'?routed:[k]))
 const mb=[...downloads].reduce((sum,k)=>sum+models[k].mb,0)
 $('size').textContent=mb?'First download · about '+(mb>=1000?(mb/1000).toFixed(2)+' GB':mb+' MB')+' of models':'Compare pasted results'
 $('note').textContent=mb?mb>=600?'Use a desktop on Wi-Fi. Models run one at a time.':'Plus browser runtime. Downloaded files can be cached.':'No model download needed.'
 if(selected().includes('mixed')&&routed.length===1&&selected().includes(routed[0]))
  $('note').textContent='Both columns use '+models[routed[0]].name+' throughout this clip. Pick a different engine to compare.'
 $('run').innerHTML=icon('compare',19)+(mb?'Run comparison':'Compare text')
 refreshSource();renderReview()
}
function lock(){
 for(const el of document.querySelectorAll('#slots select,#slots textarea,#lang,#target,#sourceText,#protect,#use button,#start,#clip,#here,#cueLang,#cues,#addCue,#remove,#asr,#mt,#file,#browse,#sample'))el.disabled=!!task||loading||!!scanWorker
 for(const el of document.querySelectorAll('#detect,#resetScan,#scanList select'))el.disabled=!!task||loading
 $('run').disabled=loading||!!scanWorker
}
function runId(){
 const range=interval()
 return JSON.stringify([mode,language(),mode==='mt'?[$('target').value,$('sourceText').value,$('protect').checked,sourceTiming?.map(s=>[s.start,s.end,s.lang]),sourceName]:[range,$('cues').value.trim(),scanKey(scan)],selected(),selected().map((k,i)=>k==='import'?drafts[mode][i]:null)])
}
const current=()=>runs.find(r=>r.id===runId())
function combined(out){return out.lines.filter(t=>t?.trim()).join('\n')}
function readSegments(){
 if(mode==='mt'){
  const s=$('sourceText').value.trim()
  if(!s)throw Error('Choose a transcript under Transcription or paste the text both engines should translate.')
  if(!sourceTiming)return textSegments(s)
  const lines=$('sourceText').value.split(/\r?\n/).map(t=>t.trim())
  if(lines.length!==sourceTiming.length||lines.some(line=>!line))
   throw Error('Keep one nonempty line per timed passage or choose Detach timing.')
  return sourceTiming.map((seg,i)=>({...seg,text:lines[i]}))
 }
 if(!track){
  if(selected().every(k=>k==='import'))return [{text:''}]
  throw Error('Choose an audio file or try the English sample first.')
 }
 const clip=interval()
 if(!clip)throw Error('Set the clip start to a time inside your recording, such as 0:00.')
 return planWindows(track.pcm,clip.start,clip.end,language(),parseCues($('cues').value))
}
function importedLines(input,n){
 if(!input.trim())throw Error('Paste text in each imported result box, or select a model instead.')
 if(n===1)return [input.trim()]
 const lines=input.split(/\r?\n/)
 if(lines.length===n+1&&!lines.at(-1).trim())lines.pop()
 if(lines.length!==n)throw Error('The clip has '+n+' segments. Provide one line per segment for each pasted result. For a single audio segment choose a shorter clip.')
 return lines
}
function errorText(msg){
 const more=' Try again in desktop Chrome or Edge, or use Paste result.'
 if(/429|too many requests/i.test(msg.info||''))return 'The model host temporarily limited downloads. Wait a few minutes and retry, or choose Paste result.'
 if(msg.stage==='runtime')return 'The model runtime could not load. Check your connection to jsDelivr.'+more
 if(msg.stage==='weights')return 'The model download or setup failed. Check access to Hugging Face and available memory.'+more
 return 'Model processing stopped. Try a shorter passage or a smaller model.'+more
}
function processOne(run,i,job,key,indices){
 const out=run.outputs[i],segments=indices.map(j=>run.segments[j])
 out.state='Loading runtime';renderReview()
 return new Promise(resolve=>{
  let worker,timeout,finished=false
  const finish=(state,error='')=>{
   if(finished)return
   finished=true;clearTimeout(timeout);worker?.terminate()
   out.state=state;out.error=error;out.seconds=+((out.seconds||0)+(performance.now()-start)/1000).toFixed(1)
   job.cancel=null;renderReview();resolve()
  }
  const start=performance.now()
  const arm=()=>{clearTimeout(timeout);timeout=setTimeout(()=>finish('Failed','No response for 5 minutes. Try a smaller model or inspect your connection.'),300000)}
  job.cancel=()=>finish('Stopped')
  try{
   worker=new Worker(new URL('./engine.js',import.meta.url),{type:'module'})
   arm()
   worker.onerror=event=>{event.preventDefault();finish('Failed','The model worker could not start. Try a current desktop browser.')}
   worker.onmessage=({data:m})=>{
    if(finished)return
    arm()
    if(m.type==='failure'){out.detail=m.info;finish('Failed',errorText(m));return}
    if(m.type==='complete'){finish('Complete');return}
    if(m.type==='download')out.state='Loading model · '+m.mb+' MB'
    if(m.type==='progress')out.state=models[key].name+' · '+(m.i+1)+' of '+segments.length
    if(m.type==='line'){out.lines[indices[m.i]]=m.text;renderLines(run)}
    showStatus(run,i)
   }
   const payload={segments,key,lang:run.lang,target:run.target,protect:run.protect}
   if(run.mode==='asr'){
    payload.offset=segments[0].start
    payload.pcm=track.pcm.slice(Math.round(payload.offset*16000),Math.round(segments.at(-1).end*16000))
   }
   worker.postMessage(payload,payload.pcm?[payload.pcm.buffer]:[])
  }catch{finish('Failed','Cannot start this model. Try another browser or a smaller clip.')}
 })
}
async function compare(){
 if(scanWorker)return
 if(task){task.stopped=true;task.cancel?.();return}
 warn()
 let segments,outputs,groups
 try{
  segments=readSegments()
  groups=selected().map(key=>engineGroups(key,segments))
  outputs=selected().map((k,i)=>k==='import'?{state:'Pasted',lines:importedLines(drafts[mode][i],segments.length)}:{state:'Waiting',lines:[]})
 }catch(e){warn(e.message);return}
 const id=runId(),existing=current()
 if(existing&&existing.outputs.every(o=>['Complete','Pasted'].includes(o.state))){
  const area=modal('Run this comparison again?')
  area.append(make('p','','The previous results and notes will remain in the review exports. The new run starts with no confirmed passages.'))
  area.append(btn('Run again','primary',()=>{$('dialog').close();begin()}));return
 }
 await begin()
 async function begin(){
  const run={id,mode,lang:language(),keys:[...selected()],target:mode==='mt'?$('target').value:null,protect:mode==='mt'&&$('protect').checked,
    source:mode==='mt'?sourceName:null,cues:mode==='asr'?$('cues').value.trim():undefined,
    detection:mode==='asr'&&scan?{...structuredClone(scan),detector}:undefined,
    segments,outputs,reviews:segments.map(()=>({state:'pending',text:''})),vote:'',notes:'',created:new Date().toISOString()}
  runs.unshift(run)
  const job={stopped:false};task=job;lock()
  $('run').classList.add('stop');$('run').innerHTML=icon('stop')+'Stop'
  renderReview()
  $('run').scrollIntoView({block:'nearest'})
  try{
   for(let i=0;i<2;i++){
    if(run.keys[i]==='import')continue
    if(job.stopped){outputs[i].state='Stopped';continue}
    if(existing?.outputs[i].state==='Complete'&&existing.outputs.some(o=>o.state==='Failed'||o.state==='Stopped')){outputs[i]=existing.outputs[i];continue}
    for(const [key,indices] of groups[i]){
     if(job.stopped)break
     await processOne(run,i,job,key,indices)
     if(outputs[i].error)break
    }
   }
  }finally{
   task=null;$('run').classList.remove('stop');update();lock()
   if(!job.stopped&&!outputs.some(o=>o.error))announce('Comparison ready')
   $('review').scrollIntoView({block:'nearest',behavior:'smooth'})
  }
 }
}
$('run').onclick=compare
function showStatus(run,i){
 const box=$('summary').children[i];if(!box)return
 const out=run.outputs[i],model=models[run.keys[i]],status=box.querySelector('.state')
 status.classList.toggle('error',!!out.error)
 status.textContent=out.error||out.state+(out.seconds!=null?' · '+out.seconds+' s including setup':'')
 const progress=box.querySelector('progress')
 progress.hidden=!!out.error||['Waiting','Complete','Stopped','Pasted'].includes(out.state)
 if(out.lines.length)progress.value=out.lines.filter(t=>t!=null).length/run.segments.length
 else progress.removeAttribute('value')
 if(out.error&&out.detail){
  const more=make('details');more.append(make('summary','','Technical details'),make('small','',out.detail));status.append(more)
 }
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);announce('Copied to clipboard')}
 catch{const a=modal('Copy text');const t=make('textarea');t.value=text;t.rows=8;t.dir='auto';a.append(t);t.select()}
}
function renderReview(){
 const run=current()
 $('review').hidden=!run
 if(!run)return
 $('summary').replaceChildren()
 run.outputs.forEach((out,i)=>{
  const box=make('div','panel status'),top=make('div','head')
  top.append(make('span','badge '+(i?'b':'a'),letters[i]),make('strong','',models[run.keys[i]].name))
  if(combined(out)){
   const cp=btn('','mini',()=>copy(combined(out)));cp.ariaLabel='Copy result '+letters[i];cp.title=cp.ariaLabel;cp.innerHTML=icon('copy',17);top.append(cp)
  }
  const progress=make('progress');progress.ariaLabel='Progress '+letters[i]
  const msg=make('div','state');msg.setAttribute('role','status')
  box.append(top,msg,progress)
  if(mode==='asr'&&combined(out)&&!task)box.append(btn('Translate raw '+letters[i],'link',()=>setSource(run,i)))
  $('summary').append(box);showStatus(run,i)
 })
 renderLines(run)
 updateReviewActions(run)
 $('verdict').hidden=!!task||!run.outputs.some(out=>combined(out))
 $('notes').value=run.notes
 $('notes').oninput=()=>{run.notes=$('notes').value}
 $('voting').replaceChildren()
 for(const choice of ['A','B','Tie','Neither']){
  const b=btn(choice,'',()=>{
   run.vote=run.vote===choice?'':choice
   for(const el of $('voting').children)el.setAttribute('aria-pressed',String(el.textContent===run.vote))
  })
  b.setAttribute('aria-pressed',String(choice===run.vote));$('voting').append(b)
 }
 $('export').disabled=!!task
}
function updateReviewActions(run){
 $('reviewActions').hidden=!!task
 const n=confirmed(run).length,held=run.reviews.filter(r=>r.state==='held').length
 $('reviewCount').textContent=n+' of '+run.segments.length+' confirmed · '+held+' held'
 $('preview').hidden=!track||!confirmed(run).some(s=>s.start!=null)
 $('preview').onclick=()=>{stopReplay();openPreview(audio,confirmed(run),run.target)}
 $('useReviewed').hidden=run.mode!=='asr'
 $('useReviewed').disabled=!n
 $('useReviewed').onclick=()=>setSource(run)
}
function reviewPassage(run,j){
 const box=make('section','passageReview'),r=run.reviews[j],source=run.segments[j].text
 const [a,b]=run.outputs.map(out=>out.lines[j]||'')
 const notes=new Set([a,b,source||''].flatMap(line=>listenFor(line)))
 const seg=run.segments[j]
 if(run.detection?.switches.some(s=>s.start>=seg.start&&s.start<seg.end))
  notes.add('Automatic change to '+languages[seg.lang]+'. Replay to verify the language and start time.')
 if(run.detection?.reviews.some(r=>!r.override&&r.start<seg.end&&seg.start<r.end))
  notes.add('Possible language switch. Check the marked passage before confirming.')
 if(run.mode==='asr'){
  const lang=run.segments[j].lang||run.lang
  const script=lang==='en'?/[a-z]/i:/[א-ת]/
  for(const [i,text] of [a,b].entries())if(text&&!script.test(text))notes.add('Check '+letters[i]+' for an unexpected language or writing system.')
 }
 const check=(prefix,x,y)=>{
  const changes=differencesToReview(x,y)
  if(changes.length)notes.add(prefix+' · '+changes.join(' · '))
 }
 if(run.mode==='asr')check('A and B differ',a,b)
 else{check('Check A',source,a);check('Check B',source,b)}
 if(notes.size){
  const aside=make('aside','listen')
  aside.append(make('strong','','Check the wording'))
  for(const note of notes)aside.append(make('div','',note))
  box.append(aside)
 }
 const editor=make('details','editor'),summary=make('summary')
 const field=make('textarea')
 field.rows=2;field.dir='auto';field.value=r.text
 field.ariaLabel='Review passage '+(j+1)
 field.placeholder=run.mode==='asr'?'Type only what you heard, or start from A or B.':'Enter the faithful caption. Keep explanations in the notes.'
 const controls=make('div','flex'),choices=make('div','choices'),decide=make('div','choices')
 function change(state){
  if(editor.isConnected&&run.mode==='asr'&&r.state==='confirmed'&&sourceName==='Confirmed transcript'&&reviewOrigin===run.reviews){
   sourceTiming=null;reviewOrigin=null;sourceName='Manual';$('sourceText').value=''
  }
  r.text=field.value;r.state=state
  summary.textContent=({pending:r.text?'Draft':'Review',held:'Held',confirmed:'Confirmed'})[state]+
    (run.mode==='asr'?' transcript':' translation')
  editor.dataset.state=state
  approve.disabled=!r.text.trim()||state==='confirmed'
  hold.disabled=state==='held'
  if(editor.isConnected)updateReviewActions(run)
 }
 field.oninput=()=>change('pending')
 for(const [i,line] of [a,b].entries())if(line)choices.append(btn('Start from '+letters[i],'smallbtn',()=>{
  field.value=line;change('pending');field.focus()
 }))
 const hold=btn('Hold','smallbtn',()=>change('held'))
 const approve=btn('Confirm','smallbtn confirm',()=>change('confirmed'))
 decide.append(hold,approve);controls.append(choices,decide)
 editor.append(summary,field,controls)
 editor.open=!!r.text||r.state==='held'
 box.append(editor)
 change(r.state)
 return box
}
function renderLines(run){
 $('results').replaceChildren()
 const [a,b]=run.outputs
 run.segments.forEach((seg,j)=>{
  const x=a.lines[j],y=b.lines[j]
  if(task&&x===undefined&&y===undefined)return
  const row=make('div','panel row'),timebar=make('div','time')
  if(seg.start!==undefined&&track){
   row.dataset.start=seg.start;row.dataset.end=seg.end
   const listen=btn('','',()=>replay(seg));listen.innerHTML=icon('play',12)+clock(seg.start)+' – '+clock(seg.end)
   listen.title='Replay this passage'
   timebar.append(listen)
  }else timebar.append(make('small','','Passage '+(j+1)))
  if(seg.lang)timebar.append(make('small','',languages[seg.lang]+(seg.lang===run.target?' · already in target language':'')))
  row.append(timebar)
  if(run.mode==='mt'){const original=make('p','original',seg.text);original.dir='auto';row.append(original)}
  const grid=make('div','columns'),diff=x&&y&&$('diff').checked?differences(x,y):null
  for(let i=0;i<2;i++){
   const cell=make('div','cell'),line=make('div')
   cell.append(make('span','badge '+(i?'b':'a'),letters[i]))
   const value=run.outputs[i].lines[j]
   if(value){
    line.dir='auto';line.lang=run.target||seg.lang||run.lang
    if(!diff)line.textContent=value
    else{
     let ix=0
     for(const w of value.trim().split(/(\s+)/u))line.append(/^\s+$/u.test(w)||!diff[i].has(ix++)?w:make('mark','',w))
    }
   }else line.append(make('small','',value===''?'No speech or text returned':run.outputs[i].state))
   cell.append(line);grid.append(cell)
  }
  row.append(grid)
  if(!task)row.append(reviewPassage(run,j))
  $('results').append(row)
 })
}
$('diff').onchange=()=>{if(current())renderLines(current())}
function save(data,type,ext){
 const a=make('a'),url=URL.createObjectURL(new Blob([data],{type}))
 a.href=url;a.download='farbrengen-review.'+ext;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
$('export').onclick=()=>{
 const area=modal('Export comparisons')
 area.append(make('p','',runs.length+' comparison'+(runs.length===1?'':'s')+' from this session. JSON, CSV and text include raw results, corrections and held drafts. Audio stays on this device. Reviews are private and grant no training permission.'))
 const actions=make('div','actions')
 const data=runs.map(({id,...run})=>({...run,engines:run.keys.map(k=>k==='mixed'?{yi:models.ivrit.id,he:models.base.id,en:models.base.id}:models[k].id||'manual')}))
 const vtt=webVTT(current())
 if(vtt){
  area.append(make('p','','WebVTT includes only the confirmed lines from this comparison, timed to the original recording.'))
  actions.append(btn('Confirmed WebVTT','outline',()=>save(vtt,'text/vtt;charset=utf-8','vtt')))
 }
 actions.append(btn('JSON','outline',()=>save(JSON.stringify({recording:track?.name||null,glossaryVersion,runtime:'Transformers.js 3.8.1',trainingPermission:'not granted',runs:data},null,2),'application/json','json')))
 actions.append(btn('CSV','outline',()=>{
  const table=[['Mode','Language','Target','Glossary','Start seconds','End seconds','Source text','Engine A','Status A','Output A','Engine B','Status B','Output B','Preference','Notes','Passage language','Review status','Reviewer text']]
  for(const r of data)r.segments.forEach((s,i)=>table.push([r.mode,r.lang,r.target,r.protect,s.start,s.end,s.text,...r.keys.flatMap((k,j)=>[models[k].name,r.outputs[j].state,r.outputs[j].lines[i]]),r.vote,r.notes,s.lang||r.lang,r.reviews[i].state,r.reviews[i].text]))
  const safe=v=>'"'+String(v??'').replace(/^\s*[=+@-]/,x=>"'"+x).replaceAll('"','""')+'"'
  save('\uFEFF'+table.map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8','csv')
 }))
 actions.append(btn('Readable text','primary',()=>{
  const text=data.map(r=>[r.mode.toUpperCase()+' · '+languages[r.lang]+(r.target?' / '+languages[r.target]+' · Glossary '+(r.protect?'on':'off'):''),
   ...r.segments.map((s,i)=>[s.start==null?'Passage '+(i+1):clock(s.start)+' – '+clock(s.end),languages[s.lang||r.lang],s.text,...r.keys.map((k,j)=>letters[j]+' · '+models[k].name+'\n'+(r.outputs[j].lines[i]??r.outputs[j].state)),'Review · '+r.reviews[i].state,r.reviews[i].text].filter(Boolean).join('\n\n')),
   'Preference  '+(r.vote||'Unrated'),r.notes].join('\n\n')).join('\n\n————————\n\n')
  save(text,'text/plain;charset=utf-8','txt')
 }))
 area.append(actions)
}
targets();switchMode('asr')

if(location.hash==='#glossary')openGlossary()
