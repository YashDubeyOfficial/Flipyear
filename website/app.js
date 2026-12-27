// The page's own scroll engine and demos. No libraries.
import{E,S,add,cl,mix,MONTHN,arcWheel,book,bookColor,swipeStack}from'./kit.js';
import{YEARS,DAYS,SWIPE,SIMILAR,QUERIES,GRID,WALL}from'./data.js';

const $=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const part=(t,a,b)=>cl((t-a)/(b-a));
const DARK={text:'#fff',bs:'rgba(0,0,0,.6)'};

// ---- headlines: words rise out of a blur when they come into view ----
document.querySelectorAll('[data-words]').forEach(h=>{let i=0;
 const wrap=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===1)return wrap(c);const f=document.createDocumentFragment();
  c.textContent.split(/(\s+)/).forEach(w=>{if(!w.trim())return f.append(w);const s=document.createElement('span');s.className='w';s.textContent=w;s.style.setProperty('--i',i++);f.append(s)});c.replaceWith(f)});
 wrap(h)});
document.documentElement.classList.add('js');
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{threshold:.3});
document.querySelectorAll('[data-words]').forEach(h=>seen.observe(h));

// ---- scroll engine: every scene gets its own eased 0..1 progress, and only runs while it is near the screen ----
const scenes=[];
// from/to: where the section's top sits, in screen heights, at progress 0 and 1 (pinned scenes: pin start to pin end)
function scene(el,draw,o={}){const s={el,draw,o,p:null,near:false};scenes.push(s);watch.observe(el);return s}
const watch=new IntersectionObserver(es=>{es.forEach(e=>{const s=scenes.find(s=>s.el===e.target);s.near=e.isIntersecting;if(s.near&&s.o.load){s.o.load();s.o.load=null}});kick()},{rootMargin:'60% 0px'});
const target=s=>{const r=s.el.getBoundingClientRect(),H=innerHeight;return s.o.pin?cl(-r.top/Math.max(1,r.height-H)):cl((H-r.top)/(H+r.height))};
let raf=0;const kick=()=>{raf||=requestAnimationFrame(tick)};
function tick(){raf=0;let busy=false;for(const s of scenes){if(!s.near)continue;const t=still?(s.o.rest??.5):target(s);if(s.p===null)s.p=t;const d=t-s.p;
  if(Math.abs(d)>.0004){s.p+=d*.16;busy=true}else s.p=t;s.draw(s.p)}if(busy)kick()}
addEventListener('scroll',kick,{passive:true});
const sizers=[];let lastW=0,lastH=0;
const resize=()=>{const w=innerWidth,h=innerHeight;if(w===lastW&&Math.abs(h-lastH)<120)return;lastW=w;lastH=h;sizers.forEach(f=>f());scenes.forEach(s=>s.p=null);kick()};
addEventListener('resize',resize);
const goTo=(el,p)=>{const r=el.getBoundingClientRect();scrollTo({top:scrollY+r.top+p*(r.height-innerHeight),behavior:still?'auto':'smooth'})};

// ---- hero: the wheel of years ----
{let wheel,intro=still?1:0,last=0;const box=$('wheel'),copy=document.querySelector('.hero .copy');
 const draw=p=>{last=p;const k=ease(intro),y=p*(YEARS.length-.6),n=Math.floor(y);wheel.update(mix(4.2,Math.min(YEARS.length-1,n+ease(part(y-n,.2,1))),k));box.style.opacity=cl(intro*2.5);
  if(narrow())copy.style.opacity=1-part(p,.03,.14);else copy.style.opacity=1};
 const narrow=()=>innerWidth<=820||innerWidth<innerHeight;
 sizers.push(()=>{const W=innerWidth,H=$('wheel').clientHeight;const n=narrow();const u=n?Math.min(W*.98,H*.66):Math.min(W*.56,H*.98);
  wheel=arcWheel(YEARS,u,n?(W-u)/2:W-u*1.02,H*(n?.72:.52),DARK);box.replaceChildren(wheel)});
 scene($('top'),p=>draw(p),{pin:1,rest:0});
 if(!still){const t0=performance.now();const spin=t=>{intro=cl((t-t0)/1700);if(wheel)draw(last);if(intro<1)requestAnimationFrame(spin)};requestAnimationFrame(spin)}
}

// ---- film: lies back, then stands up as you reach it ----
{const v=$('video'),b=$('sound'),tilt=$('tilt');let muted=true;
 const tall=()=>innerWidth<=820&&innerWidth/innerHeight<.75;
 const load=()=>{const n=tall()?'vertical':'wide';v.poster=`video/poster-${n}.jpg`;v.src=`video/flipsy-film-${n}.mp4`};
 scene($('film'),p=>{const k=still?1:part(p,.12,.5);tilt.style.transform=`rotateX(${(1-k)*34}deg) scale(${mix(.86,1,k)})`},{load});
 const label=()=>b.textContent=v.paused&&still?'Play the film':v.muted?'Play with sound':'Mute';
 v.muted=true;label();
 new IntersectionObserver(([e])=>{if(still)return;if(e.isIntersecting)v.play().catch(()=>{});else{v.pause();v.muted=true;label()}},{threshold:.35}).observe(tilt);
 b.onclick=()=>{if(v.paused||v.muted){if(v.muted)v.currentTime=0;v.muted=false;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{});label()})}else v.muted=true;label()};
 v.onplay=v.onpause=label;
}

// ---- calendar: scroll turns the pages, and each page rests flat before the next one lifts ----
{const el=$('calendar'),desk=$('desk'),host=$('bookbox'),bar=$('months');let bk,cur=-1;
 const PAGES=12,at=m=>m/(PAGES+.35);
 MONTHN.forEach((m,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',m);b.innerHTML=`<span class="l">${m.slice(0,3)}</span><span class="s">${m[0]}</span>`;b.onclick=()=>still?pose(i+1):goTo(el,at(i+1)+.008);bar.append(b)});
 const pose=q=>{if(!bk)return;bk.update(q);desk.style.background=bookColor(2026,q);const m=Math.round(q);if(m!==cur){cur=m;[...bar.children].forEach((b,i)=>b.setAttribute('aria-current',i===m-1))}};
 sizers.push(()=>{const W=innerWidth,H=desk.clientHeight,b=Math.min(W*1.06,H*.98,1080);bk=book(2026,b,DAYS,DARK);host.replaceChildren(bk);if(still)pose(7)});
 scene(el,p=>{const x=p*(PAGES+.35),i=Math.floor(x),f=x-i;pose(Math.min(PAGES,i+ease(part(f,.28,1))))},{pin:1,rest:7.1/(PAGES+.35),
  load:()=>{new Image().src='img/calendar.webp'}});
}

// ---- swipe deck ----
{const deck=$('deck'),count=$('count'),day=$('day'),undo=$('undo');let st,w,area,i=0,x=0,anim=0,log=[];
 const empty=add(E('empty'),document.createTextNode('All done.'));const again=Object.assign(document.createElement('button'),{type:'button',className:'btn dark',textContent:'Start again'});again.style.fontSize='17px';again.onclick=()=>{i=0;log=[];paint();say();deck.focus({preventScroll:true})};empty.append(again);
 const paint=(front=i)=>{st.update(front,x,i);empty.style.display=i>=SWIPE.length?'flex':'none';deck.style.cursor=i>=SWIPE.length?'default':''};
 const say=()=>{const k=log.filter(v=>v<0).length,d=log.length-k;count.textContent=log.length?`${k} kept, ${d} deleted`:'Try it. These are sample photos.';day.textContent=SWIPE[i]?.day||'8 photos sorted';undo.disabled=!log.length};
 const run=(from,to,ms,fn,done)=>{cancelAnimationFrame(anim);if(still)ms=1;const t0=performance.now();const f=t=>{const k=cl((t-t0)/ms),e=1-Math.pow(1-k,3);fn(mix(from,to,e),e);k<1?anim=requestAnimationFrame(f):done&&done()};anim=requestAnimationFrame(f)};
 let busy=false;
 const go=dir=>{if(busy||i>=SWIPE.length)return;busy=true;run(x,dir*area*1.9,340,(v,e)=>{x=v;paint(i+e)},()=>{log.push(dir);i++;x=0;busy=false;paint();say()})};
 const back=()=>{if(busy||!log.length)return;const d=log.pop();i--;busy=true;run(d*area*1.9,0,340,v=>{x=v;paint(i+Math.min(1,Math.abs(v)/area/1.9))},()=>{busy=false;x=0;paint();say()});say()};
 $('keep').onclick=()=>go(-1);$('del').onclick=()=>go(1);undo.onclick=back;
 deck.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(d)}};
 let sx=null,sy,vx=0,lx,lt,touched=false;
 deck.onpointerdown=e=>{if(busy||i>=SWIPE.length||e.button)return;touched=true;cancelAnimationFrame(anim);sx=e.clientX-x;lx=e.clientX;lt=e.timeStamp;vx=0;deck.setPointerCapture(e.pointerId)};
 deck.onpointermove=e=>{if(sx===null)return;x=e.clientX-sx;const dt=e.timeStamp-lt;if(dt>0)vx=mix(vx,(e.clientX-lx)/dt,.5);lx=e.clientX;lt=e.timeStamp;paint(i+Math.min(1,Math.abs(x)/area)*.6)};
 const up=e=>{if(sx===null)return;sx=null;if(e.type==='pointerup'&&(Math.abs(x)>area*.28||Math.abs(vx)>.5&&vx*x>0))go(Math.sign(x));else run(x,0,300,v=>{x=v;paint()})};
 deck.onpointerup=deck.onpointercancel=up;
 sizers.push(()=>{w=deck.clientWidth;area=w*1.1;st=swipeStack(SWIPE.map(p=>p.src),w,w/.75,area);deck.replaceChildren(empty,st);if(w){x=0;paint()}});
 // one small nudge each way, so people see that it moves
 const hint=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;hint.disconnect();if(still)return;setTimeout(()=>{if(touched||log.length||busy)return;run(0,1,1900,(v)=>{x=Math.sin(v*Math.PI*2)*-area*.24;paint()},()=>{x=0;paint()})},700)},{threshold:.7});hint.observe(deck);
}

// ---- similar shots: a pile that deals itself out ----
{const pile=$('pile'),go=$('simgo');let pick=3,gone=false,p=1,out=0;const svg={y:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',n:'<svg viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7"/></svg>'};
 const bs=SIMILAR.map((s,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Keep shot '+(i+1));b.append(document.createElement('span'));b.onclick=()=>{if(gone)return;pick=i;mark()};pile.append(b);return b});
 const mark=()=>bs.forEach((b,i)=>{const on=i===pick;b.setAttribute('aria-pressed',on);b.firstChild.innerHTML=on?svg.y:svg.n});
 const turn=[-9,6,-3,2];
 const draw=()=>{const k=ease(part(p,.02,.5));bs.forEach((b,i)=>{const cx=(i%2?1:-1)*.515,cy=(i>1?1:-1)*.515,o=i===pick?0:out;
   // positions are in tile sizes, measured from the middle of the pile
   const x=mix(turn[i]*.006,cx,k)*(i===pick?1-out:1)+(cx>0?1:-1)*o*1.2,y=mix(0,cy,k)*(i===pick?1-out:1)+o*.5;
   b.style.transform=`translate(${(x-.5)*100}%,${(y-.5)*100}%) rotate(${turn[i]*(1-k)+o*(cx>0?26:-26)}deg) scale(${mix(1.25,1,k)*(i===pick?1+out*.6:1)})`;b.style.opacity=1-o;b.style.zIndex=i===pick?1:0;b.firstChild.style.opacity=part(k,.7,1);b.style.pointerEvents=o?'none':''})};
 bs.forEach((b,i)=>S(b,{left:'50%',top:'50%'}));mark();
 go.onclick=()=>{gone=!gone;go.textContent=gone?'Bring them back':'Delete the other 3';const a=out,b=+gone,t0=performance.now();const f=t=>{const k=still?1:cl((t-t0)/650);out=mix(a,b,1-Math.pow(1-k,4));draw();if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
 scene($('similar'),q=>{p=q;draw()},{pin:1,rest:1,load:()=>bs.forEach((b,i)=>b.style.backgroundImage=`url(${SIMILAR[i]})`)});
}

// ---- search: photos that match stay lit ----
{const el=$('search'),box=$('tiles'),typed=$('typed'),chips=$('chips');let cur=-1,timer=0,held=0;
 // photos that searches find sit around the edge, clear of the text
 const place=()=>{const n=innerWidth<=820||innerWidth<innerHeight?4:7,rows=GRID.length/n;const far=[...GRID.keys()].sort((a,b)=>edge(b)-edge(a));function edge(i){return Math.abs(Math.floor(i/n)-(rows-1)/2)/rows*1.3+Math.abs(i%n-(n-1)/2)/n}
  const list=[...GRID].sort((a,b)=>!!b.tag-!!a.tag),by={};list.forEach(g=>(by[g.tag]??=[]).push(g));const mixed=[];for(let k=0;k<6;k++)QUERIES.forEach((_,j)=>{const t=QUERIES[(j+k)%QUERIES.length][0];by[t][k]&&mixed.push(by[t][k])});mixed.push(...by['']);const out=[];mixed.forEach((g,k)=>out[far[k]]=g);
  box.replaceChildren(...out.map(g=>ts.find(t=>t.g===g).i))};
 const ts=GRID.map(g=>({i:document.createElement('i'),g}));sizers.push(place);
 const set=n=>{if(n===cur)return;cur=n;const[tag,q]=QUERIES[n];[...chips.children].forEach((c,i)=>c.setAttribute('aria-pressed',i===n));clearInterval(timer);
  const light=()=>ts.forEach(t=>{t.i.className=t.g.tag===tag?'on':'off'});if(still){typed.textContent=q;return light()}
  ts.forEach(t=>t.i.className='');let k=0;typed.textContent='';timer=setInterval(()=>{typed.textContent=q.slice(0,++k);if(k>=q.length){clearInterval(timer);light()}},38)};
 QUERIES.forEach(([,q],n)=>{const b=document.createElement('button');b.type='button';b.textContent=q;b.onclick=()=>{held=scrollY;set(n)};chips.append(b)});
 scene(el,p=>{const k=still?1:p;box.style.transform=`translate(-50%,-50%) perspective(1400px) rotateX(${mix(22,0,part(k,0,.4))}deg) rotate(${mix(-7,2,k)}deg) scale(${mix(1.25,1,part(k,0,.5))})`;
  if(held&&Math.abs(scrollY-held)<innerHeight*.35)return;held=0;set(still?0:Math.min(QUERIES.length-1,Math.floor(p*QUERIES.length)))},{pin:1,rest:0,load:()=>ts.forEach(t=>t.i.style.backgroundImage=`url(${t.g.src})`)});
}

// ---- albums: tilted columns that slide past each other ----
{const wall=$('wall');const cols=[0,1,2,3,4].map(c=>{const d=document.createElement('div');for(let r=0;r<7;r++){const a=WALL[(c*3+r)%WALL.length],f=document.createElement('figure'),k=document.createElement('figcaption'),s=document.createElement('small');k.textContent=a.title;s.textContent=a.sub;k.append(s);f.append(k);f.dataset.s=a.src;d.append(f)}wall.append(d);return d});
 scene($('albums'),p=>cols.forEach((d,i)=>{d.style.transform=`translateY(${(i%2?1:-1)*(p-.5)*46+(i%2?6:-6)}%)`}),{load:()=>wall.querySelectorAll('figure').forEach(f=>f.style.backgroundImage=`url(${f.dataset.s})`)});
}

// ---- folding phone: opens like a book, then the light theme spreads from its button ----
{const box=$('phonebox'),head=$('foldhead');let W,H,leaf,lights,parts;
 const METAL='linear-gradient(135deg,#d9d7d2,#9a9893 28%,#eceae6 52%,#94928d 76%,#cfcdc8)';
 const img=s=>Object.assign(new Image(),{src:s,alt:''});
 // the whole open phone; each half shows one side of it
 const body=(inW)=>{const k=W/993,bz=21*k;const e=E('a',{width:W,height:H,borderRadius:68*k,background:METAL});const rim=E('a',{inset:2.6*k,borderRadius:65*k,background:'#050505'});const scr=E('a',{inset:bz,borderRadius:52*k,overflow:'hidden',background:'#000'});
  const l=img('img/duoIn-wheel-light.webp');add(scr,img('img/duoIn-wheel-dark.webp'),l);add(e,rim,scr);return{e,l}};
 sizers.push(()=>{const vw=innerWidth,vh=box.parentElement.clientHeight;W=Math.min(vw*.92,vh*.62*993/711,1080);H=W*711/993;const k=W/993;
  const root=E('a',{left:0,top:0,transformStyle:'preserve-3d'});lights=[];
  const half=right=>{const b=E('a',{left:right?0:-W/2,top:-H/2,width:W/2,height:H,overflow:'hidden',backfaceVisibility:'hidden'});const o=body();o.e.style.left=(right?-W/2:0)+'px';lights.push(o.l);return add(b,o.e)};
  leaf=E('a',{left:0,top:0,transformStyle:'preserve-3d'});
  const slab=E('a',{left:-W/2,top:-H/2,width:W/2,height:H,borderRadius:`${68*k}px ${10*k}px ${10*k}px ${68*k}px`,background:'#8f8d88',transform:`translateZ(${-6*k}px)`});
  const back=E('a',{left:-W/2,top:-H/2,width:W/2,height:H,borderRadius:`${10*k}px ${62*k}px ${62*k}px ${10*k}px`,background:METAL,transform:`translateZ(${-12*k}px) rotateY(180deg)`,backfaceVisibility:'hidden'});
  const rim=E('a',{inset:2.6*k,borderRadius:`${9*k}px ${60*k}px ${60*k}px ${9*k}px`,background:'#050505'}),scr=E('a',{left:17*k,right:18*k,top:17*k,bottom:17*k,borderRadius:`${26*k}px ${48*k}px ${48*k}px ${26*k}px`,overflow:'hidden'});
  const outer=img('img/duoOut-wheel-dark.webp');outer.style.objectFit='cover';add(scr,outer);add(back,rim,scr);
  const L=half(false);add(leaf,slab,back,L);
  // one soft shadow under each half; the left one arrives with the leaf
  const shade=x=>E('a',{left:x,top:-H/2+30,width:W/2-24,height:H-30,borderRadius:60*k,background:'rgba(0,0,0,.3)',filter:'blur(34px)',transform:'translateZ(-30px)'});const shadow=shade(-W/2+20);
  add(root,shade(4),shadow,half(true),leaf);box.replaceChildren(root);parts={root,shadow}});
 scene($('fold'),p=>{const o=still?1:ease(part(p,.08,.52)),t=still?.5:part(p,.66,.92);
  leaf.style.transform=`rotateY(${mix(179.9,0,o)}deg)`;parts.root.style.transform=`translateX(${mix(-W/4,0,o)}px) rotateY(${Math.sin(o*Math.PI)*-16}deg) scale(${mix(.94,1,o)})`;
  parts.shadow.style.opacity=part(o,.6,1);
  lights.forEach(l=>{l.style.clipPath=`circle(${t*150}% at 86.3% 6.9%)`});
  const a=still?0:part(p,.55,.62),b=still?0:part(p,.62,.69);head.children[0].style.cssText=`opacity:${1-a};transform:translateY(${-a*20}px);filter:blur(${a*8}px)`;head.children[1].style.cssText=`opacity:${b};transform:translateY(${(1-b)*24}px);filter:blur(${(1-b)*8}px)`},{pin:1});
}

// ---- privacy line fills in word by word ----
{const r=$('read');const ws=r.textContent.split(' ').map(w=>Object.assign(document.createElement('span'),{textContent:w+' '}));r.replaceChildren(...ws);
 scene(r,p=>{const k=still?1:part(p,.14,.56);ws.forEach((w,i)=>w.style.opacity=mix(.24,1,cl(k*(ws.length+3)-i)))},{rest:1});
}
// ---- icon turns over once ----
{const i=$('icon');scene(i,p=>{const k=still?1:ease(part(p,.08,.42));i.style.transform=`rotateY(${(1-k)*-180}deg) scale(${mix(.7,1,k)})`});i.style.backfaceVisibility='hidden'}

resize();
