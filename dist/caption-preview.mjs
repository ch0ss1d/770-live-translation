const timed=c=>Number.isFinite(c.start)&&c.start>=0&&Number.isFinite(c.end)&&c.end>c.start&&
 typeof c.text==='string'&&c.text.trim().length>0

// Use the same half-open intervals during play, pause and backward seeks.
export function cueAt(cues,time){
 if(!Number.isFinite(time))return null
 return cues.find(c=>c.start<=time&&time<c.end&&timed(c))??null
}

export function openPreview(audio,cues,lang){
 const lines=cues.filter(timed)
 if(!lines.length)return
 const dialog=document.createElement('dialog'),stage=document.createElement('div')
 const caption=document.createElement('p'),controls=document.createElement('div')
 dialog.className='captionPreview'
 dialog.setAttribute('aria-label','Caption preview')
 stage.className='projector'
 caption.setAttribute('aria-live','polite')
 function button(label,action){
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.onclick=action
  controls.append(b)
  return b
 }
 const first=lines[0].start,end=lines.at(-1).end
 const play=button('Play',async()=>{
  if(!audio.paused)return audio.pause()
  if(audio.ended||audio.currentTime>=end||audio.currentTime<first)audio.currentTime=first
  try{await audio.play()}catch{play.textContent='Retry playback'}
 })
 if(document.fullscreenEnabled&&stage.requestFullscreen){
  const full=button('Full screen',async()=>{
   try{
    if(document.fullscreenElement===stage)await document.exitFullscreen()
    else await stage.requestFullscreen()
   }catch{full.hidden=true}
  })
  stage.onfullscreenchange=()=>{full.textContent=document.fullscreenElement===stage?'Exit full screen':'Full screen'}
 }
 button('Close',()=>dialog.close())
 stage.append(caption,controls);dialog.append(stage)
 let frame,timer,current
 function showControls(){
  clearTimeout(timer)
  stage.classList.remove('quiet')
  if(!audio.paused)timer=setTimeout(()=>stage.classList.add('quiet'),1800)
 }
 function draw(){
  cancelAnimationFrame(frame)
  if(!dialog.open)return
  if(audio.currentTime>=end&&!audio.paused)audio.pause()
  const cue=audio.ended?null:cueAt(lines,audio.currentTime)
  if(cue!==current){
   current=cue
   caption.lang=lang||cue?.lang||''
   caption.dir=['yi','he'].includes(caption.lang)?'rtl':'auto'
   caption.textContent=cue?.text??''
   caption.scrollTop=0
   caption.className=''
   for(const size of ['medium','small','compact']){
    if(caption.scrollHeight<=caption.clientHeight)break
    caption.className=size
   }
  }
  if(!audio.paused)frame=requestAnimationFrame(draw)
 }
 function sync(){
  play.textContent=audio.paused?'Play':'Pause'
  showControls();draw()
 }
 const listeners=new AbortController(),opts={signal:listeners.signal}
 for(const e of ['play','pause','ended','seeked'])audio.addEventListener(e,sync,opts)
 for(const e of ['pointermove','pointerdown','keydown','focusin'])stage.addEventListener(e,showControls)
 window.addEventListener('resize',()=>{current=undefined;draw()},opts)
 dialog.onclose=()=>{
  listeners.abort();clearTimeout(timer);cancelAnimationFrame(frame)
  audio.pause()
  if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{})
  dialog.remove()
 }
 audio.pause();audio.currentTime=first
 document.body.append(dialog);dialog.showModal();sync()
}
