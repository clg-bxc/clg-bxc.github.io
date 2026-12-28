
;(()=>{
'use strict'
const params=new URLSearchParams(location.search)
if(!params.has('motion'))params.set('motion','cinema')
const cinema=['cinema','timed','scrub'].includes(params.get('motion'))&&!params.has('draft')
const glide=cinema&&params.get('motion')==='cinema'
const timed=cinema&&params.get('motion')!=='scrub'
if(params.has('museum')||params.has('universe')||params.get('motion')==='off')return
const mq=matchMedia('(prefers-reduced-motion: reduce)')
const one=(s,root=document)=>root?.querySelector(s)
const all=(s,root=document)=>[...root.querySelectorAll(s)]
const clamp=x=>Math.min(1,Math.max(x,0))
const ease=(a,b,x)=>{const p=clamp((x-a)/(b-a));return p*p*(3-2*p)}
const mix=(a,b,k)=>a+(b-a)*k
const px=v=>v.toFixed(2)+'px'
const tau=Math.PI*2
const smooth=(k)=>Math.sin(Math.PI*clamp(k))
let release
function mount(){
 if(release||mq.matches||!one('main #top .pin'))return
 const root=document.documentElement
 const canvas=document.createElement('canvas')
 canvas.id='bxc-thread';canvas.setAttribute('aria-hidden','true')
 const g=canvas.getContext('2d')
 if(!g)return
 document.body.append(canvas)
 root.classList.add('bxc-flow')
 let raf=0,layout=true,wasDrawn=false,w,h,ratio,mobile,years,oldYear,prevImage
 let parts={},items=[],shots=[],entries=[],marks=[],titleWidth=1,titleHeight=1,hold,position,film,side
 const changed=new Map()
 const warmed=new WeakSet()
 function set(el,name,value){
  if(!el)return
  let m=changed.get(el)
  if(!m){m=new Map;changed.set(el,m)}
  if(!m.has(name))m.set(name,[el.style.getPropertyValue(name),el.style.getPropertyPriority(name)])
  const v=typeof value==='number'?String(+value.toFixed(4)):value
  if(el.style.getPropertyValue(name)!==v)el.style.setProperty(name,v)
 }
 function alpha(el,v){set(el,'opacity',clamp(v))}
 function slide(el,x,y,k=1){
  set(el,'translate',Math.abs(x)+Math.abs(y)<.04?'none':px(x)+' '+px(y))
  set(el,'scale',Math.abs(1-k)<.0005?'none':k)
 }
 function show(el,p,x=0,y=0,k=1){
  alpha(el,p);slide(el,x*(1-p),y*(1-p),mix(k,1,p))
 }
 function top(el){
  let n=0
  for(let p=el;p;p=p.offsetParent)n+=p.offsetTop
  return n
 }
 const measure=el=>({el,t:top(el),height:el.offsetHeight})
 function schedule(){if(!raf)raf=requestAnimationFrame(paint)}
 function invalidate(){layout=true;schedule()}
 function updateYear(){
  const career=one('#career')
  if(!career)return
  const y=one('.tabs [aria-pressed=true]',career)?.textContent.trim()
  if(!years?.isConnected){
   years=document.createElement('div');years.className='bxc-years';years.setAttribute('aria-hidden','true');career.prepend(years)
   oldYear=null
  }
  if(y&&y!==oldYear){
   const last=years.lastElementChild,up=y>oldYear?-1:1
   const cur=document.createElement('span');cur.textContent=y
   years.append(cur)
   if(last){
    last.animate([{translate:'0 0',opacity:1},{translate:'0 '+up*60+'%',opacity:0}],{duration:430,easing:'ease-in',fill:'forwards'}).onfinish=()=>last.remove()
    cur.animate([{translate:'0 '+(-up*68)+'%',opacity:0},{translate:'0 0',opacity:1}],{duration:560,easing:'cubic-bezier(.19,.7,.25,1)'})
   }
   oldYear=y
  }
  const pic=one('.preview-event img:not(.bxc-old)',career)
  if(pic&&prevImage!==pic){
   if(prevImage?.complete&&prevImage.naturalWidth&&career.getBoundingClientRect().top<innerHeight){
    const ghost=prevImage.cloneNode(false)
    ghost.classList.add('bxc-old');ghost.alt='';ghost.setAttribute('aria-hidden','true')
    pic.parentElement.querySelector('.bxc-old')?.remove()
    pic.after(ghost)
    ghost.animate([{opacity:.98,scale:1},{opacity:0,scale:1.08}],{duration:450,fill:'forwards',easing:'ease-out'}).onfinish=()=>ghost.remove()
   }
   prevImage=pic
  }
 }
 const resize=new ResizeObserver(invalidate)
 function scan(){
  layout=false
  w=root.clientWidth;h=innerHeight;mobile=w<=760
  ratio=Math.min(devicePixelRatio||1,1.6)
  const cw=Math.round(w*ratio),ch=Math.round(h*ratio)
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;g.setTransform(ratio,0,0,ratio,0,0)}
  for(const el of changed.keys())if(!el.isConnected)changed.delete(el)
  updateYear()
  parts={}
  for(const key of ['top','matches','arena','life','career','partners','wishes','end']){
   const el=one(key==='end'?'footer.end-scene':'main #'+key)
   if(!el)continue
   parts[key]=measure(el)
   resize.observe(el)
  }
  hold=one('#top .pin')?.offsetHeight||h
  film=one('#arena .cinema-heading h2')
  titleWidth=film?.offsetWidth||w
  titleHeight=film?.offsetHeight||1
  const src=one('#arena .thumb img')?.src
  if(src&&/^(https?:|blob:|data:image)/.test(src))set(film,'--match-photo','url('+JSON.stringify(src)+')')
  items=all('#arena .clips .tile').map(measure)
  shots=all('#life .os-shot').map(measure)
  marks=all('#partners .partner-mark')
  entries=all('#career .entries article').map(measure)
  const axis=one('#life .os-axis')
  position=axis?top(axis)+(mobile?axis.offsetHeight:0):0
  side=one('#career .entries')?.getBoundingClientRect().left+8||w*.5
  if(cinema&&!glide)prepare()
  if(glide){
   // Only warm the first row, which is visible immediately on the cut.
   for(const {el} of items.slice(0,3)){
    const img=one('.thumb img',el)
    if(!img||warmed.has(img))continue
    warmed.add(img)
    img.loading='eager'
    img.decode?.().catch(()=>{})
   }
  }
  controller?.measureStops()
 }
 function spark(x,y,size,strength=1){
  if(strength<.005)return
  g.save();g.translate(x,y);g.globalAlpha=clamp(strength)
  const glow=g.createRadialGradient(0,0,0,0,0,size*3.3)
  glow.addColorStop(0,'#ffdd9c99');glow.addColorStop(1,'#ffc36a00')
  g.fillStyle=glow;g.fillRect(-size*4,-size*4,size*8,size*8)
  g.fillStyle='#fff1c9';g.beginPath();g.moveTo(size,0)
  for(let i=0;i<4;i++){g.quadraticCurveTo(size*.12,size*.12,0,size);g.rotate(tau/4)}
  g.fill();g.restore()
 }
 function line(x,y,dx,dy,power){
  if(power<.01||Math.abs(dx)+Math.abs(dy)<1)return
  g.save();g.globalAlpha=power
  const a=g.createLinearGradient(x-dx,y-dy,x+dx,y+dy)
  a.addColorStop(0,'#90baff00');a.addColorStop(.48,'#ffda8c');a.addColorStop(.52,'#ffebbd');a.addColorStop(1,'#90baff00')
  g.strokeStyle=a;g.lineWidth=1;g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);g.stroke();g.restore()
 }
 // Deterministic particles follow the scroll position even when reversing.
 const dust=Array.from({length:144},(_,i)=>[i*2.39996,(i*73%149)/149,(i*17%53)/53])
 function flight(p,orbit){
  const strength=smooth(p)
  if(strength<.02)return
  g.save()
  const u=w*.5,v=h*(orbit?.39:.48)
  g.translate(u,v)
  for(const [a,d,z] of dust){
   const cos=Math.cos(a),sin=Math.sin(a)
   const radius=orbit?(.27+.66*p)*(1+(d-.5)*p):(.015+d*.3)*(.55+p*2.3)
   const x=w*radius*cos,y=h*radius*sin*(orbit?.42+p*.65:1.15)
   const len=orbit?.004:.018+.08*z*z
   g.globalAlpha=strength*(.2+z*.66)
   g.lineWidth=.65+z*.96;g.strokeStyle=z>.83?'#ffe6ac':'#c1ddff'
   g.beginPath();g.moveTo(x,y);g.lineTo(x*(1+len),y*(1+len));g.stroke()
  }
  g.restore()
 }
 // Move the artwork, never the navigation targets. Preserve the native vertical
 // measurements used by section links, the sticky timeline and the gallery wheel.
 const reel=cinema&&!glide?document.createElement('div'):null
 if(cinema)root.classList.add('bxc-cinema')
 if(glide)root.classList.add('bxc-glide')
 let posterKey=''
 let posters=[]
 if(reel){
  reel.id='bxc-reel'
  reel.setAttribute('aria-hidden','true')
  reel.innerHTML='<div class="bxc-triptych"><i></i><i></i><i></i><strong>ON STAGE</strong></div><div class="bxc-date"></div><div class="bxc-cut"></div>'
  document.body.append(reel)
 }
 function prepare(){
  const stills=all('#arena .thumb img')
  if(timed){
   const urls=stills.slice(0,3).map(img=>img.currentSrc||img.src).filter(Boolean)
   const key=urls.join('\n')
   if(key!==posterKey){
    posterKey=key
    posters=urls.map(src=>{const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=src;return img})
   }
  }
  all('.bxc-triptych i',reel).forEach((el,i)=>{
   const src=stills[i%stills.length]?.src
   if(src)set(el,'background-image','url('+JSON.stringify(src)+')')
  })
  const number=one('.bxc-date',reel)
  if(number.textContent!==oldYear)number.textContent=oldYear||''
  for(const part of Object.values(parts)){
   if(['top','end'].includes(part.el.id)||part===parts.end)continue
   part.layers=Array.from(part.el.children).filter(n=>!n.matches('script,style,dialog,.pop,[role=dialog]')).map(el=>({
    el,dx:w*.5-el.offsetLeft,dy:top(el)-part.t
   }))
  }
 }
 function direct(y){
  const {top:start,matches,arena,life,career,partners,wishes}=parts
  const list=[start,matches,arena,life,career,partners,wishes].filter(Boolean)
  const pos=part=>(part.t-y)/h
  const enter=new Map()
  for(const [i,part] of list.entries()){
   if(i===0){enter.set(part,1);continue}
   const from=Math.min(.985,list[i-1].height/h-.035)
   enter.set(part,clamp((from-pos(part))/Math.max(.18,from-.055)))
  }
  const q=part=>enter.get(part)??0
  const a=q(arena),l=q(life),c=q(career)
  if(timed&&q(matches)>.05&&posters.length){
   for(const img of posters)img.decode().catch(()=>{})
   posters=[]
  }
  const still=one('.bxc-triptych',reel),date=one('.bxc-date',reel)
  const slice=one('.bxc-cut',reel)
  // A brief widescreen frame during the cuts, fully retracted while reading.
  let bars=0
  for(const p of enter.values())bars=Math.max(bars,smooth(p)**2)
  set(reel,'--bars',bars)
  const warm=timed&&q(matches)>.52&&a<1
  set(still,'display',warm||(a>0&&a<1)?'block':'none')
  if(timed)alpha(still,a>0&&a<1?1:0)
  if(a>0&&a<1){
   const open=ease(.02,.33,a),close=ease(.51,.82,a)
   set(still,'--shade',open*(1-close))
   all('i',still).forEach((el,i)=>{
    const d=i===1?-1:1
    const k=ease(.01+i*.024,.33+i*.026,a)
    const depart=ease(.515+i*.025,.76+i*.03,a)
    const z=1.13-.13*k+.09*depart
    set(el,'transform',(w<h*.8?'translateX(':'translateY(')+d*((1-k)*112-depart*112)+'%) scale('+z+')')
    if(!timed)set(el,'background-position',(48+(a-.5)*(i===1?15:-21))+'% 46%')
   })
   const title=one('strong',still)
   alpha(title,ease(.18,.36,a)*(1-ease(.475,.59,a)))
   slide(title,(1-ease(.18,.5,a))*w*.12,0,1.65-.65*open+.12*close)
  }
  set(date,'display',c>0&&c<1?'grid':'none')
  if(c>0&&c<1){
   const arrive=ease(.02,.45,c),lock=ease(.44,.9,c)
   alpha(date,arrive*(1-lock))
   slide(date,w*(.24*lock-.15*(1-arrive)),-h*(mobile?.4:.31)*lock,1+(1-arrive)*1.5-.58*lock)
  }
  // One oblique moving cut, with the two sides travelling at different speeds.
  const pan=ease(.035,.91,l)
  function edge(t,right){
   const x=(1-pan)*(w+.22*h)
   const a=px(x+.044*h)+' '+px((-t-.2)*h),b=px(x-.264*h)+' '+px((1.2-t)*h)
   return right?'polygon('+a+',150% -200%,150% 300%,'+b+')':'polygon(-50% -200%,'+a+','+b+',-50% 300%)'
  }
  alpha(slice,smooth(pan))
  if(pan>0&&pan<1)slide(slice,(.5-pan)*(w+.22*h),0)
  for(const [i,part] of list.entries()){
   if(i===0)continue
   const el=part.el,t=pos(part),p=q(part),next=list[i+1],out=q(next)
   if(p===0||out===1){
    if(el.style.opacity==='0'&&el.style.pointerEvents==='none')continue
    alpha(el,0);set(el,'pointer-events','none')
    for(const {el:layer} of part.layers){set(layer,'transform','');set(layer,'transform-origin','')}
    continue
   }
   const incoming=p<1
   let dx=0,dy=0,z=1,op=1,crop='none',tilt=0
   // Hold outgoing content in the previous frame. Nested views and fixed
   // dialogs retain their own transforms and do not travel with the camera.
   if(incoming)dy=-h*(t-.055)
   else if(out>0)dy=h*(Math.min(.985,part.height/h-.035)-pos(next))
   if(part===matches){
    if(incoming){
     const k=ease(.02,.8,p)
     z=.57+.43*k
     op=ease(.015,.4,p)
     dy+=(h-part.height)*.5*(1-k)
     alpha(one('.race-body',el),ease(.21,.47,p))
     set(one('.race-body',el),'translate',px(-w*.19*(1-ease(.16,.7,p)))+' 0')
     set(one('.race-body h2',el),'--unveil',ease(.13,.66,p))
     set(one('.race-visual',el),'scale',1.54-.54*k)
    }else{
     alpha(one('.race-body',el),1)
     set(one('.race-body',el),'translate','none')
     set(one('.race-body h2',el),'--unveil',1)
     set(one('.race-visual',el),'scale','none')
     const push=ease(0,.44,out)
     op=1-ease(.16,.38,out);z=1+.24*push;dx=-w*.12*push
    }
   }
   if(part===arena){
    const land=ease(.52,.90,p)
    if(incoming){z=1.09-.09*land;op=ease(.445,.63,p)}
    else {dx=-w*.56*pan;z=1-.14*pan;op=1-ease(.49,.99,pan)}
    if(out>0)crop=edge(t,false)
    const heading=one('.cinema-heading h2',el)
    set(heading,'--letter',ease(.47,.91,p))
    set(heading,'--headline',1)
    const stats=one('.honours',el)
    set(stats,'clip-path','inset(0 '+(1-land)*100+'% 0 0)')
    items.forEach(({el,t},idx)=>{
     const k=mobile?ease(1.1,.73,(t-y)/h):ease(.45+.051*(idx%3),.86+.046*(idx%3),p)
     slide(el,((idx%3)-1)*w*.09*(1-k),0,.76+.24*k)
    })
   }
   if(part===life){
    const pull=ease(.015,.48,out)
    if(incoming){dx=(1-pan)*w*.66;op=ease(.025,.51,pan);z=.87+.13*pan;crop=edge(t,true)}
    else{z=1-.39*pull;op=1-pull;tilt=-5*pull}
    const axis=one('.os-axis',el)
    set(axis,'scale',mobile?'none':(.14+.86*pan)+' 1')
    set(one('.os-title',el),'translate',px((1-pan)*w*.36)+' 0')
    shots.forEach(({el,t,height},j)=>{
     const k=mobile&&j>0?ease(1.05,.57,(t-y)/h):ease(.12+.036*(j%4),.8+.04*(j%4),p)
     const dir=j%2===0?1:-1
     const exit=mobile?ease(.22,-.08,(t+height-y)/h):pull
     slide(el,w*.115*(1-k),dir*h*(.1*(1-k)-.12*exit),1-(1-k)*(.22+.05*(j%3))-.12*exit)
     set(el,'rotate',dir*(9*(1-k)-6*exit)+'deg')
    })
   }
   if(part===career){
    if(incoming){
     const land=ease(.4,.89,p)
     op=land;z=.89+.11*land
     slide(one('.look',el),-w*.34*(1-land),0,1.23-.23*land)
     slide(one('.entries',el),w*.25*(1-land),0)
     alpha(years,ease(.81,.95,p))
    }else{
     slide(one('.look',el),0,0);slide(one('.entries',el),0,0);alpha(years,1)
     const shut=ease(.01,.49,out)
     op=1-shut;z=1+shut*.1
     crop=shut?'inset('+px((shut*.48-t)*h)+' 0 '+px(part.height+(t-1+shut*.48)*h)+' 0)':'none'
    }
    if(entries.length){
     const first=entries[0],last=entries.at(-1)
     const travel=clamp((y+h*.69-first.t)/Math.max(last.t+last.height-first.t,1))
     set(one('.entries',el),'--traced',travel)
     set(one('.entries',el),'--nib',Math.min(1,travel*15,(1-travel)*15))
    }
   }
   if(part===partners){
    const land=ease(.255,.84,p),launch=ease(.02,.72,out)
    if(incoming){
     op=ease(.17,.45,p)
     crop='inset('+px(-t*h+h*.49*(1-land))+' -30% '+px(part.height+t*h-h+h*.49*(1-land))+' -30%)'
    }else{op=1-launch;z=1+launch*.54}
    const portrait=one('.partner-portrait',el)
    set(portrait,'translate','0 '+((1-land)*(mobile?62:32))+'%')
    set(portrait,'--bxc-photo',1+1.57*(1-land))
    set(one('h2',el),'--spread',1-ease(.42,.83,p))
    const ring=ease(.53,.93,p)
    set(el,'--build',1-ring);set(el,'--bxc-ring',.26+.74*ring+launch*.96)
    set(el,'--radius',.28+.72*ring+launch)
    for(const logo of marks)set(logo,'--logo-rise',ring*(1-launch))
    for(const sel of ['.partner-top','.partner-bottom'])alpha(one(sel,el),ring)
    if(out>0&&out<1){wasDrawn=true;flight(out,true)}
   }
   if(part===wishes){
    const k=ease(.29,.91,p)
    op=ease(.18,.62,p);z=.55+.45*k
    show(one('.wish-ui',el),ease(.44,.82,p),-w*.13,0)
    show(one('.wish-letter',el),ease(.56,.92,p),w*.14,0,.84)
   }
   alpha(el,op)
   set(el,'pointer-events',op<.55?'none':'')
   set(el,'clip-path',crop)
   const moving=(incoming||out>0)&&op>0
   const cy=h*.5-t*h-dy
   for(const layer of part.layers){
    const child=layer.el
    if(!moving){set(child,'transform','');set(child,'transform-origin','');continue}
    const extra=child.matches('.race-mark')?' rotate(-10deg)':child.matches('.orb-trace')?' rotate(-28deg)':''
    set(child,'transform-origin',px(layer.dx)+' '+px(cy-layer.dy))
    set(child,'transform','translate('+px(dx)+','+px(dy)+') scale('+z+') rotate('+tilt+'deg)'+extra)
   }
  }
 }

 // Each cut moves two composited layers. Set the page to its destination
 // once and compensate the outgoing layer's offset until its fade completes.
 function panel(id){
  if(id==='split')return one('#top .pin')
  if(id==='wishes')return one('#wishes .wish-frame')
  return parts[id]?.el
 }
 function settlePanels(y){
  const center=y+.45*h
  for(const name of ['matches','arena','life','career','partners','wishes']){
   const part=parts[name]
   if(!part)continue
   const visible=center>=part.t&&center<part.t+part.height
   const el=panel(name)
   alpha(el,visible?1:0)
   set(el,'pointer-events',visible?'':'none')
  }
  if(parts.career&&entries.length&&center>=parts.career.t&&center<parts.career.t+parts.career.height){
   const first=entries[0],last=entries.at(-1),group=one('#career .entries')
   const k=clamp((y+h*.69-first.t)/Math.max(1,last.t+last.height-first.t))
   set(group,'--traced',k);set(group,'--nib',Math.min(1,k*15,(1-k)*15))
  }
 }
 function transition(current,destination,cut,back,to,done){
  const outgoing=panel(current),incoming=panel(destination)
  if(!outgoing||!incoming||outgoing===incoming||!incoming.animate)return
  const length=({matches:810,arena:720,life:750,career:780,partners:820,wishes:790})[cut]
  if(!length)return
  const jobs=[]
  const oldTop=outgoing.getBoundingClientRect().top
  const look=current==='career'?one('.look',outgoing):null
  const lookY=look?.getBoundingClientRect().top
  window.scrollTo({top:to,behavior:'instant'})
  const after=outgoing.getBoundingClientRect().top
  const shift=oldTop-after
  const originIn=h*.5-incoming.getBoundingClientRect().top
  const lookDiff=look?lookY-look.getBoundingClientRect().top-shift:0
  settlePanels(to)
  const smoothOut='cubic-bezier(.2,.64,.28,1)'
  const smoothIn='cubic-bezier(.4,0,.75,.62)'
  const tween=(el,frames,easing='linear')=>{
   if(el)jobs.push(el.animate(frames,{duration:length,fill:'both',easing}))
  }
  const side=back?-1:1
  const track=cut==='life',open=cut==='matches',push=cut==='wishes'
  const distance=track?.36:cut==='career'?-.09:cut==='arena'?.105:0
  const slide=distance*w*side
  const scaleOut=track?.985:open?1.035:push?1.14:.962
  const scaleIn=track?.992:open?.94:push?.955:1.045
  const transform=(x,y,k)=>'translate3d('+px(x)+','+px(y)+',0) scale('+k+')'
  const move=(el,origin,from,to,ease)=>tween(el,[
   {transformOrigin:'50% '+px(origin),transform:from},
   {transformOrigin:'50% '+px(origin),transform:to}
  ],ease)
  move(outgoing,h*.5-oldTop,transform(0,shift,1),transform(-slide,shift,scaleOut),smoothIn)
  move(incoming,originIn,transform(slide,0,scaleIn),transform(0,0,1),smoothOut)
  tween(outgoing,[{opacity:1},{opacity:.73,offset:.15},{opacity:0,offset:.41},{opacity:0}])
  tween(incoming,[{opacity:0},{opacity:0,offset:.26},{opacity:.95,offset:.81},{opacity:1}])
  // Separate the two sets of labels while the photographs are dissolving.
  for(const node of all('.race-body,.cinema-heading,.os-head,.heading,.entries,.partner-scene h2,.partner-bottom,.wish-ui',outgoing)){
   tween(node,[{opacity:1},{opacity:0,offset:.29},{opacity:0}])
  }
  if(lookDiff)tween(look,[{translate:'0 '+px(lookDiff)},{translate:'0 '+px(lookDiff)}])
  if(open){
   for(const [i,wing] of all('#top .wing').entries()){
    const frames=[{translate:'0% 0'},{translate:(i?57:-57)+'% 0'}]
    tween(wing,back?frames.reverse():frames,back?smoothOut:'cubic-bezier(.38,0,.22,1)')
   }
  }
  if(destination==='arena'){
   tween(one('.clips',incoming),[{translate:px(w*.065*side)+' 0'},{translate:'0px 0'}],smoothOut)
  }
  if(destination==='life'){
   tween(one('.os-rail',incoming),[{translate:px(w*.105*side)+' 0'},{translate:'0px 0'}],smoothOut)
  }
  if(destination==='career'){
   tween(years,[{scale:1.72,translate:'-14% 22%'},{scale:1,translate:'0% 0%'}],smoothOut)
   tween(one('.look',incoming),[{translate:'-9% 0'},{translate:'0% 0'}],smoothOut)
  }
  if(destination==='partners'){
   tween(one('.partner-portrait',incoming),[{scale:1.34,transformOrigin:'0% 32%'},{scale:1,transformOrigin:'0% 32%'}],smoothOut)
   tween(one('.partner-orbit',incoming),[{scale:.82},{scale:1}],smoothOut)
  }
  if(destination==='wishes'){
   tween(one('.wish-letter',incoming),[{translate:'10% 0'},{translate:'0% 0'}],smoothOut)
  }
  let live=true
  const end=()=>{if(live)done()}
  const timeout=setTimeout(end,length+450)
  jobs[0].finished.then(end,end)
  return ()=>{live=false;clearTimeout(timeout);for(const job of jobs)job.cancel()}
 }
 // One gesture starts a timed take. Only the reading ranges between cuts
 // and the horizontal gallery track continuous input.
 function playback(){
  const listeners=new AbortController()
  const on=(name,fn,passive=true)=>window.addEventListener(name,fn,{signal:listeners.signal,capture:true,passive})
  let stops=[],take=null,tail=false,lastWheel=-Infinity,sum=0,swipe,slideRail,coast,quiet=0
  let rail,limit=0,settling=0
  const instant=y=>window.scrollTo({top:Math.round(y),behavior:'instant'})
  const free=(s,dir,y)=>s&&s.bottom>s.y&&y>=s.y-2&&y<=s.bottom+2&&(dir>0?y<s.bottom-2:y>s.y+2)
  function measureStops(){
   if(!parts.top)return
   const split=parts.top.t+parts.top.height-hold
   const next=[{id:'home',y:0},{id:'ink',y:split*.563},{id:'split',y:split}]
   for(const id of ['matches','arena','life','career','partners']){
    const s=parts[id]
    if(!s)continue
    const extra=s.height-h
    const long=extra>Math.min(100,h*.13)
    next.push({id,y:s.t,bottom:long?s.t+extra:s.t})
   }
   rail=one('#life .os-rail')
   if(parts.wishes){
    const frame=one('.wish-frame',parts.wishes.el)
    const y=parts.wishes.t-(parseFloat(getComputedStyle(frame).top)||0)
    next.push({id:'wishes',y})
    next.push({id:'stars',y:y+.87*(parts.wishes.height-frame.offsetHeight)})
   }
   limit=Math.max(0,root.scrollHeight-h)
   next.push({id:'end',y:limit})
   stops=next.map(s=>({id:s.id,y:Math.round(s.y),bottom:Math.round(s.bottom??s.y)}))
  }
  function target(){
   const s=stops.find(s=>s.id===take.id)
   return s?(take.bottom?s.bottom:s.y):take.to
  }
  function finish(){
   if(take?.cancel)take.cancel()
   else if(take)instant(target())
   take=coast=slideRail=null
   root.classList.remove('bxc-running')
   schedule()
  }
  function start(s,back,from){
   const to=back?s.bottom:s.y
   if(Math.abs(from-to)<2)return
   const id=back?stops[stops.indexOf(s)+1]?.id:s.id
   const duration=({ink:1190,split:860,matches:820,arena:1100,life:780,career:980,partners:960,wishes:890,stars:1280,end:840})[id]||800
   take={from,to,id:s.id,bottom:back,duration,start:null,played:0}
   coast=slideRail=null
   tail=true
   clearTimeout(settling)
   root.classList.add('bxc-running')
   if(glide){
    const prev=stops[stops.indexOf(s)+(back?1:-1)]
    if(prev)take.cancel=transition(prev.id,s.id,id,back,to,finish)
   }
   schedule()
  }
  function excluded(el){
   const msg=el?.closest?.('.wish-text p')
   return document.body.style.overflow==='hidden'||one('dialog[open],header[data-menu-open]')||
    (msg&&msg.scrollHeight>msg.clientHeight+1)||
    el?.closest?.('.pop,[role="dialog"],textarea,select,input,[contenteditable="true"],.backoffice,.return')
  }
  function move(amount,source){
   const dir=Math.sign(amount),y=scrollY
   if(!dir||!stops.length)return
   // Keep horizontal gestures native. A vertical mouse wheel only moves the
   // track while it has photos remaining in the requested direction.
   const life=stops.find(s=>s.id==='life')
   if(!mobile&&rail&&life&&Math.abs(y-life.y)<6&&source==='wheel'){
    const end=rail.scrollWidth-rail.clientWidth
    const at=slideRail?.to??rail.scrollLeft
    if(dir>0?at<end-1:at>1){
     const step=Math.min(w*.39,Math.abs(amount)*(Math.abs(amount)>=80?2.25:1.35))
     const to=Math.max(0,Math.min(end,at+dir*step))
     slideRail={to,at:rail.scrollLeft,start:glide?(slideRail?.frame??slideRail?.start??performance.now()):null}
     if(to===0||to===end)tail=true
     schedule()
     return
    }
    if(slideRail)return
   }
   const rolling=glide&&source==='wheel'&&coast?.wheel
   const ahead=rolling&&dir===Math.sign(coast.to-y)
   if(rolling&&!ahead)coast=null
   const anchor=stops.find(s=>s.y>=y-2&&s.y-y<=Math.min(100,h*.16))
   const approaching=glide&&source==='wheel'&&dir>0&&anchor?.bottom>anchor?.y
   const range=approaching?anchor:stops.find(s=>free(s,dir,y))
   if(range){
    const to=Math.max(range.y,Math.min(range.bottom,(ahead?coast.to:y)+amount))
    if(source==='touch')swipe.range=range
    if(to===range.y||to===range.bottom)tail=true
    if(glide&&source==='wheel'){
     coast={from:y,to,start:coast?.frame??coast?.start??performance.now(),wheel:true}
     schedule()
     return
    }
    instant(to)
    return
   }
   if(ahead)return
   const back=dir<0
   // Account for the native header offset when arriving via a navigation link.
   if(!back&&anchor?.bottom>anchor?.y&&y<anchor.y-2){
    instant(Math.min(anchor.bottom,anchor.y+amount));return
   }
   const at=anchor?anchor.y:y
   const next=back?[...stops].reverse().find(s=>s.bottom<at-2):stops.find(s=>s.y>at+2)
   if(next)start(next,back,y)
  }
  on('wheel',e=>{
   if(!e.cancelable||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
   if(!take&&excluded(e.target))return
   e.preventDefault()
   const time=performance.now(),gap=time-lastWheel
   lastWheel=time
   if(gap>145){tail=false;sum=0;quiet=time}
   if(take||one('.launch')){tail=true;return}
   if(tail)return
   if(!coast?.wheel)coast=null
   const dy=e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?h:1)
   if(Math.sign(dy)!==Math.sign(sum))sum=0
   sum+=dy
   if(Math.abs(sum)<10&&time-quiet<80)return
   move(sum,'wheel');sum=0
  },false)
  on('touchstart',e=>{
   swipe=null;coast=slideRail=null
   if(e.touches.length!==1||excluded(e.target)||one('.launch'))return
   const {clientX:x,clientY:y}=e.touches[0]
   swipe={x,y,last:y,at:performance.now(),v:0,held:!!take}
  })
  on('touchmove',e=>{
   if(!swipe||e.touches.length!==1){swipe=null;return}
   const {clientX:x,clientY:y}=e.touches[0]
   const dx=x-swipe.x,dy=swipe.y-y
   if(!swipe.vertical&&Math.abs(dx)>Math.abs(dy)){swipe=null;return}
   if(!e.cancelable)return
   e.preventDefault()
   if(take||swipe.held)return
   if(!swipe.vertical&&Math.abs(dy)<19)return
   swipe.vertical=true
   const now=performance.now(),delta=swipe.last-y
   swipe.v=.42*swipe.v+.58*delta/Math.max(12,now-swipe.at)
   swipe.last=y;swipe.at=now
   if(swipe.range){
    instant(Math.max(swipe.range.y,Math.min(swipe.range.bottom,scrollY+delta)))
   }else{
    move(delta,'touch')
    if(!swipe.range)swipe.held=true
   }
  },false)
  on('touchend',()=>{
   if(swipe?.range&&performance.now()-swipe.at<85&&Math.abs(swipe.v)>.15){
    const to=Math.min(swipe.range.bottom,Math.max(swipe.range.y,scrollY+swipe.v*170))
    coast={from:scrollY,to,start:null};schedule()
   }
   swipe=null
  })
  on('touchcancel',()=>{swipe=null})
  on('pointerdown',()=>{coast=slideRail=null})
  on('keydown',e=>{
   if(e.key==='Escape'&&take){finish();return}
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||excluded(e.target))return
   if(e.key==='Home'||e.key==='End'||e.key==='Tab'){if(take)finish();return}
   if(e.key===' '&&e.target.closest?.('button,a'))return
   const sign=({ArrowDown:1,ArrowUp:-1,PageDown:1,PageUp:-1,' ':e.shiftKey?-1:1})[e.key]
   if(!sign)return
   e.preventDefault()
   if(!take&&!e.repeat)move(sign*(e.key.startsWith('Arrow')?100:h*.75),'key')
  },false)
  on('click',e=>{
   if(e.target.closest?.('a,button')){if(take)finish();coast=slideRail=null}
  })
  // Settle a partially dragged scrollbar or an interrupted native anchor jump.
  on('scroll',()=>{
   clearTimeout(settling)
   if(take||coast)return
   settling=setTimeout(()=>{
    if(take||swipe||coast||excluded(document.activeElement))return
    const y=scrollY
    for(let i=1;i<stops.length;i++){
     const a=stops[i-1],b=stops[i]
     if(y>a.bottom+(glide?Math.min(102,h*.14):22)&&y<b.y-Math.min(104,h*.17)){
      const back=y-a.bottom<b.y-y
      start(back?a:b,back,y);break
     }
    }
   },200)
  })
  function tick(time){
   if(take?.cancel)return scrollY
   if(take){
    take.start??=time
    // Let a slow frame extend the take slightly instead of dropping a whole
    // beat, but never keep the page locked after tab suspension.
    take.played+=Math.min(34,Math.max(0,time-(take.last??time)))
    take.last=time
    const p=time-take.start>take.duration+650?1:clamp(take.played/take.duration)
    const u=glide?ease(0,1,p):.66*p+.34*ease(0,1,p)
    const y=Math.round(mix(take.from,target(),u))
    instant(y)
    if(p===1){take=null;root.classList.remove('bxc-running')}
    else schedule()
    return y
   }
   if(slideRail&&rail){
    slideRail.frame=time
    slideRail.start??=time
    const p=clamp((time-slideRail.start)/190)
    rail.scrollLeft=mix(slideRail.at,slideRail.to,1-(1-p)**3)
    if(p===1)slideRail=null
    else schedule()
   }
   if(coast){
    coast.frame=time
    if(coast.last!=null&&Math.abs(scrollY-coast.last)>2){coast=null;return scrollY}
    coast.start??=time
    const p=clamp((time-coast.start)/(coast.wheel?215:390))
    const y=mix(coast.from,coast.to,1-(1-p)**3)
    instant(y)
    coast.last=y
    if(p===1)coast=null
    else schedule()
    return y
   }
   return scrollY
  }
  return {tick,measureStops,dispose(){
   take?.cancel?.()
   listeners.abort();clearTimeout(settling);root.classList.remove('bxc-running')
  }}
 }
 const controller=timed?playback():null
 function paint(time){
  raf=0
  if(layout)scan()
  const y=controller?.tick(time)??scrollY,unit=Math.min(h,w*.95)
  const {top:start,matches,arena,life,career,partners,wishes,end}=parts
  const near=part=>part&&part.t-y<1.25*h&&part.t+part.height-y>-.45*h
  const view=t=>(t-y)/h
  const seen=(t,a=.98,b=.57)=>ease(a,b,view(t))
  if(wasDrawn)g.clearRect(0,0,w,h)
  wasDrawn=false
  if(start&&view(start.t+start.height)>-1){
   const p=clamp((y-start.t)/(start.height-hold)),out=glide?0:clamp((y+hold-start.t-start.height)/hold)
   const divide=ease(.015,.66,out)
   const pin=one('#top .pin')
   set(pin,'--glide',px(out*hold*(cinema?1:.75)))
   set(pin,'--pin-alpha',1-ease(.45,.68,out))
   set(pin,'--backdrop',1-ease(.89,.98,p))
   set(pin,'--panels',1-ease(.04,.64,out))
   set(pin,'--divide',divide);set(pin,'--seam-fade',1-ease(.01,.24,out))
   set(pin,'pointer-events',out>.42?'none':'')
   const flash=ease(.535,.74,p)
   if(flash>0&&flash<1){
    wasDrawn=true
    const x=w*mix(.53,.5,flash),v=h*mix(.69,.5,flash)
    line(x,v,flash*w*.74,-flash*h*.075,smooth(flash)*.94)
    for(const sign of [-1,1])spark(x+sign*w*.52*flash,v-sign*h*.052*flash,5+7*smooth(flash),smooth(flash))
   }
   if(out>0&&out<.84){wasDrawn=true;flight(out/.84,false);spark(w*.5,h*(.5-out*.28),11*(1+out),smooth(out/.84))}
  }
  if(glide)settlePanels(y)
  else if(cinema)direct(y)
  else if(near(matches)){
   const t=matches.t,enter=seen(t,.99,.29)
   const leave=arena?seen(arena.t,.66,.26)*ease(.035,.35,-view(t)):0
   const visual=one('.race-visual',matches.el),head=one('.race-body h2',matches.el)
   show(visual,enter,0,-.1*h,.53)
   set(visual,'clip-path',enter>.999?'none':'inset('+21*(1-enter)+'% '+33*(1-enter)+'% round '+unit*.19*(1-enter)+'px)')
   set(head,'--unveil',seen(t,.84,.34))
   const body=one('.race-body',matches.el)
   all('.race-body>*',matches.el).forEach((el,i)=>{
    const delay=Math.min(.24,i*.049)
    show(el,seen(t,.95-delay,.56-delay),i<2?-w*.098:0,i<2?0:.06*h)
   })
   alpha(body,1-leave*.99)
   slide(body,0,-leave*unit*.08,1-.09*leave)
   const bar=one('.race-strip',matches.el)
   set(bar,'clip-path','inset(0 '+100*(1-seen(t,.72,.11))+'% 0 0)')
   show(one('.race-mark',matches.el),seen(t,.68,.21),0,h*.06,.7)
   set(one('.orb-trace',matches.el),'scale',1.7-.7*enter)
  }
  if(!cinema&&near(arena)&&film){
   const p=seen(arena.t,.73,.24),a=1-p
   const zoom=Math.max(1,Math.min(w*.81/titleWidth,h*.325/titleHeight))
   const scale=mix(zoom,1,p)
   set(film,'--headline',seen(arena.t,1,.79));set(film,'--letter',ease(.25,.95,p))
   set(film,'--shine',smooth(p)*.9)
   slide(film,a*(w*.447-titleWidth*zoom*.5),-a*h*(mobile?.085:.11),scale)
   for(const sel of ['.cinema-heading>span','.kicker'])show(one(sel,arena.el),ease(.48,1,p),0,12)
   all('.honours button',arena.el).forEach((el,i)=>show(el,seen(arena.t,.675-i*.04,.405-i*.04),0,45,.93))
   alpha(one('.honours',arena.el),seen(arena.t,.68,.49))
   for(const [i,{el,t,height}] of items.entries()){
    const delay=mobile?0:(i%3)*.046
    const arrived=seen(t,1.08-delay,.72-delay)
    const gone=1-seen(t+height,-.19,.27)
    const q=1-arrived,dir=(i%3)-1
    slide(el,unit*dir*(.1*q-.11*gone),unit*(.09*q-.05*gone),1-q*.27-gone*.28)
    set(el,'rotate',(-dir*(q*6+gone*8))+'deg')
   }
  }
  if(!cinema&&near(life)){
   const p=seen(life.t,1,.25)
   const out=career?seen(career.t,1,.49):0
   const rail=one('.os-rail',life.el)
   show(one('.os-title',life.el),seen(life.t,.95,.52),w*.14,0,.83)
   show(one('.tabs',life.el),seen(life.t,.88,.5),w*.045,0)
   slide(rail,0,mobile?0:-h*(.16*(1-p)+.09*out))
   const axis=one('.os-axis',life.el)
   alpha(axis,ease(.23,.95,p)*(1-out))
   set(axis,'scale',mobile?'none':(.12+.88*p)+' 1')
   shots.forEach(({el,t,height},i)=>{
    const dir=i%2===0?1:-1
    const a=mobile?1-seen(t,1.03,.57):1-seen(life.t,.97-(i%4)*.062,.26-(i%4)*.061)
    const b=mobile?1-seen(t+height,-.1,.19):out
    const depth=(.23+.069*(i%4))
    slide(el,unit*dir*(.15*a-.08*b),unit*(.06*a+.06*b)*Math.sin(i*4),1-depth*a-.18*b)
    set(el,'rotate',dir*(a*11-b*7)+'deg')
   })
  }
  if(!cinema&&near(career)){
   const t=career.t
   show(years,seen(t,1,.43),w*.18,0,.92)
   show(one('.heading h2',career.el),seen(t,.96,.46),-.09*w,0)
   show(one('.look',career.el),seen(t,.82,.21),-w*.12,unit*.04,.91)
   const group=one('.entries',career.el)
   if(group&&entries.length){
    const first=entries[0],last=entries.at(-1)
    const travel=clamp((y+h*.69-first.t)/Math.max(last.t+last.height-first.t,1))
    set(group,'--traced',travel);set(group,'--nib',Math.min(1,travel*15,(1-travel)*15))
    entries.forEach(({el,t})=>slide(el,unit*.08*(1-seen(t,1,.66)),0))
    const cross=seen(t,1.09,.08)
    if(cross>0&&cross<1&&life){
     wasDrawn=true
     const x=mix(w*.5,side,cross)
     const v=mix(position-y,first.t-y,cross)
     const angle=mobile?Math.PI*.5:cross*Math.PI*.5
     const r=mix(.57*w,.24*h,cross)
     line(x,v,r*Math.cos(angle),r*Math.sin(angle),smooth(cross)*.84)
     spark(x,v,13,smooth(cross))
    }
   }
  }
  if(!cinema&&near(partners)){
   const t=partners.t,arrival=seen(t,.98,.26)
   const out=wishes?seen(wishes.t,1,.24)*ease(.06,.48,-view(t)):0
   const portrait=one('.partner-portrait',partners.el)
   const text=one('h2',partners.el)
   const reveal=seen(t,.81,.26)
   set(text,'--spread',1-reveal);alpha(text,ease(0,.58,reveal))
   set(portrait,'--bxc-photo',.5+.5*arrival-.18*out);alpha(portrait,arrival*(1-out))
   const ring=seen(t,.81,.19)
   set(partners.el,'--build',1-ring)
   set(partners.el,'--bxc-ring',.3+.7*ring+out*.85)
   set(partners.el,'--radius',.43+.57*ring+out*.7)
   for(const s of ['.partner-arc','.partner-orbit'])alpha(one(s,partners.el),ring*(1-out))
   marks.forEach((el,i)=>{
    const a=ease(.12+.32*i/marks.length,.7+.3*i/marks.length,ring)
    // The carousel owns each mark's opacity as it travels behind the portrait.
    set(el,'--logo-rise',a*(1-out))
   })
   if(out>0&&out<1){wasDrawn=true;flight(out,true)}
  }
  if(!cinema&&near(wishes)){
   const p=seen(wishes.t,1,.05)
   set(one('.wish-front',wishes.el),'scale',1+.31*(1-p))
   show(one('.wish-ui',wishes.el),seen(wishes.t,.87,.39),0,48)
   show(one('.wish-letter',wishes.el),seen(wishes.t,.75,.27),unit*.09,20,.87)
  }
  if(near(end)){
   const t=end.t
   show(one('.last-photo',end.el),seen(t,1,.22),unit*.07,0,1.12)
   all('.farewell p,.farewell .signoff',end.el).forEach((el,i)=>{
    show(el,seen(t,.86-i*.096,.46-i*.096),0,52,.94)
   })
  }
 }
 const observer=new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(el=>el.nodeType===1&&!el.matches('.bxc-years,.bxc-years span,.bxc-old'))))invalidate()
 })
 observer.observe(one('main'),{childList:true,subtree:true,attributes:true,attributeFilter:['src','aria-pressed']})
 resize.observe(one('main'))
 addEventListener('scroll',schedule,{passive:true})
 addEventListener('resize',invalidate)
 addEventListener('pageshow',invalidate)
 release=()=>{
  controller?.dispose()
  cancelAnimationFrame(raf);resize.disconnect();observer.disconnect()
  removeEventListener('scroll',schedule);removeEventListener('resize',invalidate);removeEventListener('pageshow',invalidate)
  changed.forEach((styles,el)=>styles.forEach(([v,prio],name)=>v?el.style.setProperty(name,v,prio):el.style.removeProperty(name)))
  root.classList.remove('bxc-flow');canvas.remove();years?.remove();release=null
  reel?.remove();root.classList.remove('bxc-cinema','bxc-glide')
 }
 schedule()
}
const ready=new MutationObserver(()=>{if(one('main #top .pin')){ready.disconnect();mount()}})
if(one('main #top .pin'))mount();else ready.observe(document.getElementById('app'),{subtree:true,childList:true})
mq.addEventListener('change',()=>mq.matches?release?.():mount())
})()

