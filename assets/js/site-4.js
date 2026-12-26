/* Shared by every page : theme, menu, system panel, scramble, particles */
{
const $=id=>document.getElementById(id),root=document.documentElement;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
/* theme */
root.dataset.ka=get('ka-theme')||'dark';
$('theme').onclick=()=>{root.dataset.ka=root.dataset.ka==='dark'?'light':'dark';put('ka-theme',root.dataset.ka);colors()};
/* sidebar */
const side=$('side'),burger=$('burger');
const menu=(o,back)=>{side.classList.toggle('active',o);side.inert=!o;burger.setAttribute('aria-expanded',o);if(o)$('close').focus();else if(back)burger.focus()};
burger.onclick=()=>menu(true);$('close').onclick=()=>menu(false,true);side.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>menu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&side.classList.contains('active'))menu(false,true)});
addEventListener('click',e=>{if(side.classList.contains('active')&&!side.contains(e.target)&&!burger.contains(e.target))menu(false)}); /* a click outside closes it */
/* system block */
const clock=$('clock'),time=()=>new Date().toLocaleTimeString('fr-FR',{hour12:false}),tell=()=>{if(!clock.busy)clock.textContent=time()};tell();setInterval(tell,1000);
const sys=$('sys'),drop=$('drop'),panel=o=>{drop.classList.toggle('open',o);drop.inert=!o;sys.setAttribute('aria-expanded',o)};
/* values decode once when the menu opens, one row after the other */
const vals=[...document.querySelectorAll('#info li:not(.set) span')];vals.forEach(v=>v.dataset.value=v.textContent);
const rest=v=>{clearInterval(v.timer);v.busy=false;v.textContent=v===clock?time():v.dataset.value};
const decode=()=>vals.forEach((v,i)=>{rest(v);if(!on)return;v.busy=true;const t0=performance.now(),wait=250+i*170,len=420;
  const tick=()=>{const full=v===clock?time():v.dataset.value,p=(performance.now()-t0-wait)/len;if(p>=1){rest(v);return}
    v.textContent=[...full].map((c,k)=>{const set=k<p*full.length?'':/\d/.test(c)?'0123456789':/[A-Z]/.test(c)?'DOGQ':/[iljt]/.test(c)?'ilj':/[a-z]/.test(c)?'abdeghnopqu':'';return set?set[Math.random()*set.length|0]:c}).join('')};
  tick();v.timer=setInterval(tick,40)});
/* text size : three steps, remembered */
const SIZES=[1,1.15,1.3];let size_=Math.max(0,SIZES.indexOf(+get('ka-text')));
const resize=(i,store)=>{size_=Math.min(2,Math.max(0,i));root.style.setProperty('--text-scale',SIZES[size_]);$('scale').textContent=Math.round(SIZES[size_]*100)+'%';$('less').disabled=size_===0;$('more').disabled=size_===2;if(store)put('ka-text',SIZES[size_]);dispatchEvent(new Event('ka-text-scale'))};
$('less').onclick=()=>resize(size_-1,true);$('more').onclick=()=>resize(size_+1,true);resize(size_);
panel(false);sys.onclick=()=>{const o=!drop.classList.contains('open');panel(o);o?decode():vals.forEach(rest)};
addEventListener('click',e=>{if(!$('dock').contains(e.target))panel(false)});addEventListener('keydown',e=>{if(e.key==='Escape'&&drop.classList.contains('open')){panel(false);sys.focus()}});

let on=get('ka-effects')?get('ka-effects')==='on':!matchMedia('(prefers-reduced-motion: reduce)').matches;
/* scramble : same function as website.js */
const DURATION=350,STEPS=10;
function scramble(el){
  if(!el.dataset.label)el.dataset.label=el.textContent.trim();
  const original=el.dataset.label,chars=original.replace(/ /g,'').split('');let frame=0;clearInterval(el.timer);
  if(!el.style.width){el.style.cssText='display:inline-block;white-space:nowrap;overflow:visible;text-align:left';el.style.width=el.getBoundingClientRect().width+'px'}
  el.timer=setInterval(()=>{el.textContent=original.split('').map((c,i)=>c===' '||i<Math.floor(frame/STEPS*original.length)?c:chars[Math.floor(Math.random()*chars.length)]).join('');
    if(++frame>STEPS){clearInterval(el.timer);el.textContent=original;el.style.cssText=''}},DURATION/STEPS);
}
document.querySelectorAll('.ka-button,#sys,.sw,#sc a,.ka-contact__link').forEach(a=>{let sp=a.querySelector('.sc');const t=a.textContent.trim();if(!sp){a.setAttribute('aria-label',t);a.innerHTML='<span class="sc"></span>';sp=a.firstChild;sp.textContent=t}a.addEventListener('mouseenter',()=>{if(on)scramble(sp)})});

/* gravity particles : same settings as website.js */
const cv=$('dots'),cx=cv.getContext('2d'),mouse={x:null,y:null};let dots=[],vw=0,vh=0,fr=0,main='',glow='';
function colors(){const s=getComputedStyle(root);main=s.getPropertyValue('--primary').trim();glow=s.getPropertyValue('--accent').trim();if(!on)paint()}
function size(){const r=Math.min(2,devicePixelRatio||1);vw=innerWidth;vh=innerHeight;cv.width=vw*r;cv.height=vh*r;cx.setTransform(r,0,0,r,0,0);dots=Array.from({length:matchMedia('(hover: none)').matches?110:210},()=>{const a=(Math.random()-.5)*.8,b=(Math.random()-.5)*.8;return{x:Math.random()*vw,y:Math.random()*vh,a,b,u:a,v:b,s:1+Math.random()*2,g:0}});paint()}
function paint(k=1){const calm=new Path2D();cx.clearRect(0,0,vw,vh);cx.fillStyle=main;for(const p of dots){let near=false;
  if(on&&mouse.x!==null){const dx=mouse.x-p.x,dy=mouse.y-p.y,d=Math.hypot(dx,dy);if(d<160&&d>0){near=true;const f=(1-d/160)*.3*k;p.u+=dx/d*f;p.v+=dy/d*f}}
  p.g=near?Math.min(1,p.g+.1*k):Math.max(0,p.g-.03*k);
  if(on){p.u+=(p.a-p.u)*.03*k;p.v+=(p.b-p.v)*.03*k;p.x=(p.x+p.u*k+vw)%vw;p.y=(p.y+p.v*k+vh)%vh}
  if(!p.g){calm.moveTo(p.x+p.s,p.y);calm.arc(p.x,p.y,p.s,0,7);continue}
  cx.beginPath();cx.arc(p.x,p.y,p.s,0,7);cx.globalAlpha=.45+p.g*.55;cx.shadowBlur=14*p.g;cx.shadowColor=glow;cx.fill()}
  /* every calm dot in one single drawing */
  cx.globalAlpha=.45;cx.shadowBlur=0;cx.fill(calm);cx.globalAlpha=1}
addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});root.addEventListener('pointerleave',()=>{mouse.x=mouse.y=null});

let beat=0;
function setFx(v,store){on=v;root.classList.toggle('calm',!v);root.dataset.effects=v?'on':'off';$('fx').setAttribute('aria-checked',v);if(store)put('ka-effects',v?'on':'off');clearTimeout(beat);cancelAnimationFrame(fr);if(v)loop();else paint()}
/* 30 drawings per second are enough for slow dots : the browser rests between two drawings */
function loop(now=0){paint(2);document.dispatchEvent(new CustomEvent('ka-beat',{detail:now}));beat=setTimeout(()=>{fr=requestAnimationFrame(loop)},27)}
$('fx').onclick=()=>setFx(!on,true);
size();addEventListener('resize',size);colors();setFx(on);
}
