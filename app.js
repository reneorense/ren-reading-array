import {loadLabEdition} from './feed.mjs?v=2.3.1';
const $=id=>document.getElementById(id);const array=$('array'),status=$('status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const safeURL=(value,article=false)=>{try{const u=new URL(value);return u.protocol==='https:'&&(!article||u.hostname==='reneorense.wordpress.com')?u.href:''}catch{return ''}};
function plain(html){const d=new DOMParser().parseFromString(String(html??''),'text/html');return d.body.textContent.trim()||'Untitled article'}
function normalize(rows){
  return rows.map(({post:p,media:m,lab})=>{
    const images=[m?.media_details?.sizes?.medium_large?.source_url,m?.source_url]
      .map(value=>safeURL(value)).filter(Boolean).map(value=>{
        const revision=m?.modified_gmt||p.modified_gmt;
        if(!revision)return value;
        const u=new URL(value);u.searchParams.set('ren_media',revision);return u.href;
      });
    return {id:p.id,lab:plain(lab.name),title:plain(p.title?.rendered??p.title),
      date:String(p.date??p.date_gmt??'').slice(0,10),link:safeURL(p.link,true),images:[...new Set(images)]};
  }).filter(p=>p.link);
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function render(posts){array.replaceChildren();posts.forEach((p,i)=>{const a=el('a','monitor');a.href=p.link;a.dataset.id=p.id;const ch=el('div','channel','REN / 0'+(i+1));ch.append(el('b','',p.lab||'REN LAB'));const screen=el('div','screen');screen.append(el('span','placeholder','REN AFTERHOURS / ARTICLE SIGNAL'));if(p.images.length){const img=el('img');img.alt='';img.decoding='async';img.loading=i===0?'eager':'lazy';let source=0;img.addEventListener('error',()=>{if(++source<p.images.length)img.src=p.images[source];else img.remove()});img.src=p.images[0];screen.append(img)}const label=el('div','label');label.append(el('h2','',p.title));const time=el('time','',p.date);time.dateTime=p.date;label.append(time,el('span','read','Open article ↗'));const bezel=el('div','bezel');bezel.setAttribute('aria-hidden','true');bezel.append(el('span'),el('i'));a.append(ch,screen,label,bezel);a.addEventListener('click',e=>{if(!document.body.classList.contains('flat')&&i!==active&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();select(i,true);return}if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0||reduce.matches||document.body.classList.contains('flat'))return;e.preventDefault();if(array.classList.contains('departing'))return;array.classList.add('departing');a.classList.add('selected');setTimeout(()=>location.assign(a.href),260)});array.append(a)});rebuildDots()}
const REFRESH_MS=120000;
let pending=false,lastResults='',lastAttempt=0;
async function refresh({background=false}={}){
  if(pending||array.classList.contains('departing'))return;
  pending=true;lastAttempt=Date.now();$('refresh').disabled=true;
  if(!background)status.textContent='Finding the latest stories…';
  const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),15000);
  try{
    const posts=normalize(await loadLabEdition({signal:abort.signal}));
    if(!posts.length)throw Error('No stories');
    const results=JSON.stringify(posts);
    if(results!==lastResults&&!array.classList.contains('departing')){
      const focused=document.activeElement;
      const focusedId=focused?.closest('.monitor')?.dataset.id;
      const currentId=cards()[active]?.dataset.id;
      const next=posts.findIndex(p=>String(p.id)===currentId);
      active=next<0?0:next;
      render(posts);lastResults=results;
      if(focusedId){
        const retained=cards().find(a=>a.dataset.id===focusedId);
        (retained||cards()[active])?.focus({preventScroll:true});
      }
    }
    status.textContent='Latest five published articles';
  }catch{
    status.textContent=lastResults?'Showing the last loaded stories.':'Live stories unavailable. Please refresh to try again.';
  }finally{clearTimeout(timer);pending=false;$('refresh').disabled=false}
}
let active=0,gesture=null,blockClickUntil=0;
const cards=()=>Array.from(array.querySelectorAll('.monitor'));
const wrap=(n,len)=>((n%len)+len)%len;
function layout(){const all=cards(),n=all.length;if(!n)return;active=wrap(active,n);const flat=document.body.classList.contains('flat');array.style.setProperty('--step',Math.round(array.clientWidth*(innerWidth<=620?.65:.34))+'px');all.forEach((a,i)=>{let d=wrap(i-active,n);if(d>n/2)d-=n;const dist=Math.abs(d);a.style.setProperty('--offset',d);a.style.setProperty('--scale',dist===0?1:dist===1?.83:.68);a.style.setProperty('--opacity',dist===0?1:dist===1?.72:0);a.style.setProperty('--layer',5-dist);a.dataset.distance=dist;a.tabIndex=flat||dist===0?0:-1;if(dist===0)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');if(!flat&&dist>1)a.setAttribute('aria-hidden','true');else a.removeAttribute('aria-hidden');});$('position').textContent=(active+1)+' / '+n;$('previous').disabled=$('next').disabled=n<2;Array.from($('dots').children).forEach((b,i)=>{if(i===active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});}
function select(index,focus=false){const all=cards();if(!all.length||array.classList.contains('departing'))return;active=wrap(index,all.length);layout();if(focus)all[active].focus({preventScroll:true})}
function rebuildDots(){const old=active;active=Math.min(old,Math.max(0,cards().length-1));$('dots').replaceChildren();cards().forEach((a,i)=>{const b=el('button','','');b.type='button';b.setAttribute('aria-label','Select article '+(i+1)+': '+a.querySelector('h2').textContent);b.addEventListener('click',()=>select(i));$('dots').append(b)});layout()}
function finishGesture(e,cancel=false){if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;array.classList.remove('dragging');array.style.setProperty('--drag','0px');if(g.drag){blockClickUntil=performance.now()+350;if(!cancel&&Math.abs(g.dx)>Math.min(55,array.clientWidth*.12))select(active+(g.dx<0?1:-1))}if(array.hasPointerCapture(e.pointerId))array.releasePointerCapture(e.pointerId)}
array.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||document.body.classList.contains('flat')||array.classList.contains('departing'))return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,drag:false}});
array.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(!gesture.drag){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}if(Math.abs(dx)<9)return;gesture.drag=true;array.classList.add('dragging');array.setPointerCapture(e.pointerId)}gesture.dx=dx;array.style.setProperty('--drag',(Math.max(-160,Math.min(160,dx*.55)))+'px')});
array.addEventListener('pointerup',e=>finishGesture(e));array.addEventListener('pointercancel',e=>finishGesture(e,true));array.addEventListener('lostpointercapture',e=>{if(e.target===array)finishGesture(e,true)});array.addEventListener('dragstart',e=>{if(!document.body.classList.contains('flat'))e.preventDefault()});array.addEventListener('click',e=>{if(performance.now()<blockClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
$('previous').addEventListener('click',()=>select(active-1));$('next').addEventListener('click',()=>select(active+1));$('stage').addEventListener('keydown',e=>{if(document.body.classList.contains('flat')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=cards().length;select(e.key==='Home'?0:e.key==='End'?n-1:active+(e.key==='ArrowRight'?1:-1),e.target.closest('.monitor')!==null)});new ResizeObserver(layout).observe(array);
render([]);
$('refresh').addEventListener('click',()=>refresh());
function refreshIfDue(){
  if(document.visibilityState==='visible'&&Date.now()-lastAttempt>=REFRESH_MS)refresh({background:true});
}
setInterval(refreshIfDue,REFRESH_MS);
document.addEventListener('visibilitychange',refreshIfDue);
window.addEventListener('pageshow',e=>{
  array.classList.remove('departing');array.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));
  if(e.persisted)refresh({background:true});
});
refresh();
if(!reduce.matches)import('./scene.js').then(m=>m.startScene($('scene'))).catch(()=>{$('scene').hidden=true});
