// Flipsy's screens rebuilt in the DOM from the app's own measurements, so every state can be posed frame by frame.
const css=`
@font-face{font-family:Rob;font-weight:500;src:url(Roboto-500.woff2)}
@font-face{font-family:Rob;font-weight:600;src:url(Roboto-600.woff2)}
@font-face{font-family:Rob;font-weight:700;src:url(Roboto-700.woff2)}
@font-face{font-family:UI;font-weight:500;src:url(Inter-Medium.otf)}
@font-face{font-family:UI;font-weight:600;src:url(Inter-SemiBold.otf)}
@font-face{font-family:UI;font-weight:700;src:url(Inter-Bold.otf)}
@font-face{font-family:Disp;font-weight:500;src:url(InterDisplay-Medium.otf)}
@font-face{font-family:Disp;font-weight:600;src:url(InterDisplay-SemiBold.otf)}
@font-face{font-family:Disp;font-weight:700;src:url(InterDisplay-Bold.otf)}
*{box-sizing:border-box;margin:0;padding:0}
.a{position:absolute}.f{position:absolute;inset:0}
.ph{background-size:cover;background-position:center;background-color:#2c2c2e}
.t{font-family:Disp;white-space:nowrap;line-height:1.2}
.u{font-family:UI;white-space:nowrap;line-height:1.25}
.gl{position:absolute;display:flex;align-items:center;justify-content:center;gap:7px;height:48px;min-width:48px;border-radius:24px;font:600 16px/1 UI;white-space:nowrap}
body.android .t,body.android .u,body.android .gl{font-family:Rob}
`;
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
const E=(cls,st={},html)=>{const e=document.createElement('div');if(cls)e.className=cls;S(e,st);if(html!=null)e.innerHTML=html;return e};
const S=(e,st)=>{for(const k in st){let v=st[k];if(typeof v==='number'&&!/opacity|zIndex|fontWeight|flex|lineHeight/.test(k))v=v+'px';e.style[k]=v}return e};
const add=(p,...c)=>{p.append(...c.flat().filter(Boolean));return p};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const RAD=Math.PI/180;
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTHN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MC=['#B9555A','#C79A3B','#3F8F74','#C8687C','#5A8FBD','#3C9A7C','#8D6AAB','#DB7A49','#4F8FA8','#C9636A','#9484B6','#3B8C96'];
const YC=y=>['#AF52DE','#0A84FF','#FF9500','#30B8C8','#FFCC00','#FF4336','#34C759'][((y-2020)%7+7)%7];
const TH={dark:{bg:'#000',desk:'#1C1C21',shade:'linear-gradient(180deg,rgba(12,12,16,.18),rgba(12,12,16,.42) 55%,rgba(12,12,16,.72))',panel:'#1C1C1E',text:'#fff',muted:'rgba(255,255,255,.55)',faint:'rgba(255,255,255,.14)',glass:'rgba(58,58,62,.78)',edge:'rgba(255,255,255,.2)',bs:'rgba(0,0,0,.8)',action:'#fff',on:'#000'},
 light:{bg:'#F2F2F7',desk:'#E9E9EF',shade:'linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,.5) 55%,rgba(255,255,255,.72))',panel:'#fff',text:'#000',muted:'rgba(0,0,0,.55)',faint:'rgba(0,0,0,.09)',glass:'rgba(255,255,255,.86)',edge:'rgba(0,0,0,.12)',bs:'rgba(40,40,60,.38)',action:'#000',on:'#fff'}};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mixc=(a,b,t)=>{a=hex(a);b=hex(b);return`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],t)))})`};
const ph=(src,st={},cls='')=>S(E('a ph '+cls),{backgroundImage:src?`url("${src}")`:'none',...st});
const icon=(n,size,color='#fff')=>{const e=E('',{width:size,height:size,color,flex:'none'});e.innerHTML=((document.body.classList.contains('android')&&window.ICONS_A[n])||window.ICONS[n]||'');const s=e.firstElementChild;if(s){s.setAttribute('width',size);s.setAttribute('height',size);s.style.display='block'}return e};
const glass=(c,st,...kids)=>add(E('gl',{background:c.glass,border:`.6px solid ${c.edge}`,color:c.text,...st}),...kids);
const span=(txt,st={})=>S(Object.assign(document.createElement('span'),{textContent:txt}),st);

function stageOf(w,h,ins){const box={x:ins.left,y:ins.top,w:w-ins.left-ins.right,h:h-ins.top-ins.bottom};
 const wh=(x,ww)=>{const unit=Math.min(ww,h/1.42,680);return{unit,ox:x+(ww-unit)/2,cy:h*.515}};
 return{w,h,ins,box,...wh(box.x,box.w),pane:pw=>wh(box.x,pw),edge:{left:ins.left+22,right:ins.right+22,top:Math.max(ins.top+8,22),bottom:Math.max(ins.bottom+12,26)}}}

function yearCard(y,u){const H=u*.545,r=`0 ${u*.075}px ${u*.075}px 0`,cov=u*.354;const el=E('a',{width:u*.455,height:H,left:0,top:0});
 const sheet=(src,w,h,s)=>add(E('a',{left:0,top:(H-h)/2,width:w,height:h,borderRadius:r,boxShadow:'1px 0 6px rgba(0,0,0,.4)',overflow:'hidden'}),ph(src,{inset:0}),E('f',{background:`rgba(0,0,0,${s})`}));
 const tilt=E('a',{left:-cov,top:(H-u*.508)/2,width:cov*2,height:u*.508,transform:`perspective(${u*1.2}px) rotateY(-12.5deg)`});
 add(tilt,add(E('a',{left:cov,width:cov,top:0,bottom:0,overflow:'hidden',borderRadius:r}),ph(y.cover,{inset:0}),E('f',{background:'linear-gradient(90deg,rgba(0,0,0,.22),rgba(255,255,255,.08) 5%,rgba(0,0,0,0) 12%)'}),
  E('a t',{left:0,right:0,top:u*.02,textAlign:'center',fontSize:u*.128,fontWeight:700,color:'rgba(255,255,255,.86)',textShadow:'0 1px 6px rgba(0,0,0,.25)'},y.year)));
 return add(el,sheet(y.pages[1],u*.455,u*.482,.34),sheet(y.pages[0],u*.41,u*.51,.14),tilt)}

function arcWheel(items,u,ox,cy,c,cardX=.677){const el=E('f');const ents=items.map(it=>{const w=u*.455,h=u*.545;const card=S(yearCard(it,u),{});const lab=E('a',{left:0,top:0,width:u*.4,height:u*.2,display:'flex',alignItems:'center',justifyContent:'center'});
  const tx=E('t',{fontSize:u*.094,fontWeight:700,color:c.text},it.year);add(lab,tx);add(el,lab,card);return{card,lab,tx,w,h}});
 const mark=E('a',{left:ox+u*.012,top:cy-u*.031,width:0,height:0,borderTop:`${u*.021}px solid transparent`,borderBottom:`${u*.021}px solid transparent`,borderLeft:`${u*.036}px solid ${c.text}`});add(el,mark);
 el.update=(scroll,o={})=>{ents.forEach((e,i)=>{const d=i-scroll,a=d*20.6*RAD,vis=Math.abs(d)<3.4;e.card.style.display=e.lab.style.display=vis?'':'none';if(!vis)return;
  const hide=o.hideSide?o.hideSide*cl(Math.abs(d)*2):0;
  e.card.style.opacity=(1-hide);e.card.style.transform=`translate(${ox+(cardX-1.95+1.95*Math.cos(a))*u-e.w/2}px,${cy+1.95*Math.sin(a)*u-e.h/2}px) rotate(${d*20.6}deg)`;
  const b=d*16.1*RAD,f=Math.abs(d);e.lab.style.opacity=Math.max(.12,1-f*.42)*(1-hide)*(o.labels??1);e.lab.style.transform=`translate(${ox+(.283-1.515+1.515*Math.cos(b))*u-u*.2}px,${cy+1.515*Math.sin(b)*u-u*.1}px) rotate(${d*16.1}deg) scale(${1-Math.min(.16,f*.1)})`;e.tx.style.filter=f>.05?`blur(${Math.min(1,f)*u*.0045}px)`:'none'});mark.style.opacity=(o.labels??1)};
 el.update(0);return el}

function page(side,year,m,b,days){const half=b*.427,inset=b*.054,col=(half*2-inset*2)/7,pad=(new Date(year,m-1,1).getDay()+6)%7,n=new Date(year,m,0).getDate(),rows=Math.max(5,Math.ceil((pad+n)/7)),gt=b*.191,row=b*.366/rows,H=b*.58,r=b*.068,L=side==='left',color=MC[m-1];
 const inH=(x,w)=>L?x<half:x+w>half;
 const el=E('a',{width:half,height:H,background:'#fff',overflow:'hidden',borderRadius:L?`${r}px 0 0 ${r}px`:`0 ${r}px ${r}px 0`});const inn=E('a',{left:L?0:-half,top:0,width:half*2,height:H});
 if(L){add(inn,add(E('a',{left:inset-b*.004,top:b*.052,height:b*.09,display:'flex',alignItems:'baseline',gap:b*.012,color}),E('t',{fontSize:b*.077,fontWeight:700},MON[m-1]),E('t',{fontSize:b*.029,fontWeight:700,opacity:.6},year)))}
 else add(inn,E('a t',{right:inset,top:b*.062,fontSize:b*.062,fontWeight:700,color},String(m).padStart(2,'0')));
 MON.forEach((k,i)=>{const w=b*.036,x=b*(.304+i*.0337);if(inH(x,w))add(inn,E('a u',{left:x,top:b*.1,width:w,textAlign:'center',fontSize:b*.0115,fontWeight:700,color:i===m-1?color:'#8E8A92',opacity:i===m-1?1:.75},k))});
 ['M','Tu','W','Th','F','Sa','Su'].forEach((d,i)=>{const x=inset+i*col;if(inH(x,col))add(inn,E('a u',{left:x+b*.002,top:b*.155,width:col-b*.004,height:b*.031,borderRadius:b*.008,background:color+'2B',color,fontSize:b*.0195,fontWeight:600,display:'flex',alignItems:'center',justifyContent:'center'},d))});
 for(let i=0;i<rows*7;i++){const c=i%7,x=inset+c*col;if(!inH(x,col))continue;const day=i-pad+1,ok=day>=1&&day<=n,p=ok&&days[day];
  add(inn,add(E('a',{left:x,top:gt+Math.floor(i/7)*row,width:col,height:row,overflow:'hidden',border:'.5px solid rgba(70,50,60,.16)'}),p&&ph(p,{inset:0}),ok&&E('a u',{right:b*.008,top:b*.004,fontSize:b*.0235,fontWeight:600,color:p?'#fff':c>=5?'#D8595C':'#4A464C',textShadow:p?'0 0 3px rgba(0,0,0,.6)':'none'},day)))}
 return add(el,inn,E('f',{background:L?'linear-gradient(270deg,rgba(0,0,0,.09),rgba(0,0,0,.03) 4%,rgba(0,0,0,0) 14%)':'linear-gradient(90deg,rgba(0,0,0,.05),rgba(0,0,0,.015) 4%,rgba(0,0,0,0) 10%)'}))}
function cover(side,year,b,color){const half=b*.427,r=b*.068,L=side==='left';return add(E('a',{width:half,height:b*.58,background:color,overflow:'hidden',borderRadius:L?`${r}px 0 0 ${r}px`:`0 ${r}px ${r}px 0`}),E('a t',{left:L?0:-half,width:half*2,top:0,bottom:0,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:b*.2,color:'rgba(255,255,255,.86)'},year),E('f',{background:L?'linear-gradient(270deg,rgba(0,0,0,.09),rgba(0,0,0,0) 14%)':'linear-gradient(90deg,rgba(0,0,0,.05),rgba(0,0,0,0) 10%)'}))}
const bookColor=(year,p)=>{const f=i=>i<=0?YC(year):MC[i-1];const i=cl(Math.floor(p),0,12);return mixc(f(i),f(Math.min(12,i+1)),cl(p-i))};
// Every spread is two half pages hinged at the spine; only the turning leaf moves.
function book(year,b,months,c,from=0,to=12){const REST=23.7,SW=180-47.4,half=b*.427,H=b*.58,bw=b*.448+2,bh=b*.594+4;const el=E('a',{width:0,height:0});
 add(el,E('a',{width:b*.66,height:b*.2,left:-b*.33,top:b*.04,borderRadius:b*.08,boxShadow:`0 ${b*.2}px ${b*.13}px ${c.bs}`}));
 const hinge=(z)=>E('a',{left:-bw,top:-bh/2,width:bw*2,height:bh,zIndex:z,backfaceVisibility:'visible'});
 const boards=[];['left','right'].forEach(side=>{const R=side==='right',h=hinge(0);const lay=(reach,ex,fill)=>{const hh=b*(.58+ex),r=b*(.068+reach/2);return E('a',{top:(bh-hh)/2,height:hh,width:half+b*reach,background:fill||'',[R?'left':'right']:bw,borderRadius:R?`0 ${r}px ${r}px 0`:`${r}px 0 0 ${r}px`})};
  const bd=lay(.021,.014);h.style.transform=`perspective(${2.36*b}px) rotateY(${R?-REST:REST}deg)`;add(h,bd,lay(.0135,0,'#D9D6D2'),lay(.009,0,'#F1EFEC'),lay(.0045,0,'#DEDBD7'));add(el,h);boards.push({bd,h,R})});
 const halves=[];for(let s=from;s<=to;s++)['left','right'].forEach(side=>{const R=side==='right';const h=hinge(R?13-s:s+1);const pg=s===0?cover(side,year,b,YC(year)):page(side,year,s,b,months[s]||{});S(pg,{top:(bh-H)/2,left:R?bw:bw-half});const sh=E('f',{background:'#000',opacity:0});add(pg,sh);add(h,pg);add(el,h);halves.push({h,sh,R,s})});
 el.update=p=>{const col=bookColor(year,p);boards.forEach(o=>{o.bd.style.background=col;o.h.style.opacity=o.R?cl((12-p)*12):cl((p-from-.9)*12)});
  halves.forEach(o=>{const ah=o.R?p-o.s:o.s-p,ang=REST+cl(ah)*SW,vis=ang<90&&ah>-.999;o.h.style.display=vis?'':'none';if(!vis)return;o.h.style.transform=`perspective(${2.36*b}px) rotateY(${o.R?-ang:ang}deg)`;o.sh.style.opacity=Math.sin(cl(ah)*Math.PI)*.18+cl(-ah)*.2})};
 el.update(from);return el}

function swipeStack(photos,w,h,area){const LE=[{x:.035,y:-.035,t:7},{x:-.03,y:-.02,t:-5}];const el=E('a',{width:w,height:h});const cards=photos.map((p,i)=>{const e=E('a',{width:w,height:h,left:0,top:0,borderRadius:w*.07,boxShadow:'0 6px 22px rgba(0,0,0,.28)'});const im=add(E('f',{borderRadius:'inherit',overflow:'hidden'}),ph(p,{inset:0}));const sh=E('f',{background:'#000'});add(im,sh,E('f',{borderRadius:'inherit',border:'1px solid rgba(255,255,255,.16)'}));
  const k=w/360;const st=(txt,col,side,rot)=>E('a t',{top:30*k,[side]:24*k,border:`${4*k}px solid ${col}`,borderRadius:12*k,padding:`${3*k}px ${13*k}px`,background:'rgba(0,0,0,.25)',color:col,fontSize:30*k,fontWeight:700,letterSpacing:k,transform:`rotate(${rot}deg)`},txt);const K=st('KEEP','#30D96B','right',13),D=st('DELETE','#FF453A','left',-13);add(e,im,K,D);add(el,e);return{e,sh,K,D,i}});
 // front: index of front card (fractional while the next steps up); x: drag of the front card in px
 el.update=(front,x,idx)=>{const cur=idx??Math.floor(front);cards.forEach(c=>{const depth=c.i-cur;const pl=Math.max(0,c.i-front);const show=depth>=0&&pl<3.01;c.e.style.display=show?'':'none';if(!show)return;const l=LE[c.i%2],b=Math.min(1,pl),dx=depth===0?x:0;c.e.style.zIndex=20-depth;c.e.style.opacity=cl(3-pl);c.sh.style.opacity=Math.min(.4,pl*.18);c.e.style.transform=`translate(${dx+l.x*w*b}px,${l.y*w*b}px) rotate(${dx/area*13+l.t*b}deg)`;c.K.style.opacity=depth===0?cl(-x/(area*.3)):0;c.D.style.opacity=depth===0?cl(x/(area*.3)):0})};
 el.update(0,0);return el}

// ---------- whole screens ----------
function wheelScreen(d,c,D){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.bg,overflow:'hidden'});const wide=st.box.w>=700&&st.box.w>st.box.h*1.1;const pw=Math.min(st.box.w*.48,560);const g=wide?st.pane(pw):st;
 const wh=arcWheel(D.years,g.unit,g.ox,g.cy,c);add(el,wh);const bg0=c.bg==='#000'?'0,0,0':'242,242,247';
 add(el,E('a',{left:0,right:0,top:0,height:wide?st.ins.top+26:st.edge.top+72,background:`linear-gradient(180deg,rgb(${bg0}),rgba(${bg0},.85) 45%,rgba(${bg0},0))`}));
 if(!wide)add(el,E('a',{left:0,right:0,bottom:0,height:st.edge.bottom+130,background:`linear-gradient(0deg,rgb(${bg0}),rgba(${bg0},.85) 40%,rgba(${bg0},0))`}));
 let panes=[];
 if(wide){D.years.forEach((y,yi)=>{const p=E('a',{left:st.box.x+pw+12,right:st.edge.right,top:st.edge.top-6,bottom:st.edge.bottom,display:'flex',flexDirection:'column',gap:14});
   add(p,add(E('',{display:'flex',flexDirection:'column',gap:12}),E('t',{fontSize:38,fontWeight:700,lineHeight:'48px',color:c.text},y.year),E('u',{fontSize:14,fontWeight:500,color:c.muted},y.facts)));
   const gr=E('',{flex:1,display:'grid',gridTemplateColumns:'repeat(4,1fr)',gridTemplateRows:'repeat(3,1fr)',gap:10});MON.forEach((m,i)=>{const src=y.monthCover[i];const t=E('',{position:'relative',borderRadius:14,overflow:'hidden',background:YC(y.year)+'24'});if(src)add(t,ph(src,{inset:0}),E('f',{background:'linear-gradient(0deg,rgba(0,0,0,.6),rgba(0,0,0,0) 50%)'}));
    add(t,add(E('a u',{left:9,right:9,bottom:7,display:'flex',justifyContent:'space-between',alignItems:'baseline'}),E('u',{fontSize:13,fontWeight:700,letterSpacing:.4,color:src?'#fff':c.muted},m),E('u',{fontSize:12,fontWeight:600,color:'rgba(255,255,255,.8)'},src?y.counts[i]:'')));add(gr,t)});add(p,gr);
   const act=(ic,t)=>S(glass(c,{position:'relative',height:52,borderRadius:26,padding:'0 20px'},icon(ic,18,c.text),span(t)),{});add(p,add(E('',{display:'flex',gap:12}),act('book','Open Calendar'),act('sparkles','Clean Up '+(y.clean||'December'))));add(el,p);panes.push(p)})}
 else add(el,glass(c,{right:st.edge.right,bottom:st.edge.bottom,height:54,borderRadius:27,padding:'0 21px'},icon('sparkles',19,c.text),span('Clean Up')));
 const top=E('a',{right:st.edge.right,top:st.edge.top,display:'flex',gap:10});['photos','trash','person',c.bg==='#000'?'sun':'moon'].forEach(n=>add(top,S(glass(c,{},icon(n,n==='trash'?21:22,n==='sun'?'#FFD60A':n==='moon'?'#F5A623':c.text)),{position:'relative'})));add(el,top);
 el.g=g;el.wheel=wh;el.top=top;el.update=(s,o)=>{wh.update(s,o);panes.forEach((p,i)=>{p.style.opacity=cl(1-Math.abs(i-s)*2.2)})};el.update(D.start||0);return el}

function calendarScreen(d,c,D,year=2026,from=0,to=12){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.desk,overflow:'hidden'});const col=E('f');add(el,col,E('f',{background:c.shade}));
 const compact=st.box.h<700,head=st.edge.top+62,foot=st.edge.bottom+(compact?0:24)+62,room=d.h-head-foot-(compact?0:64);const b=Math.min((st.box.w-16)/.9,room/.66,1100);
 const cx=st.box.x+st.box.w/2,cy=compact?head+(d.h-head-foot)/2:d.h*.525;const bk=book(year,b,D.months,c,from,to);S(bk,{left:cx,top:cy});add(el,bk);
 const chrome=E('f');add(el,chrome);
 add(chrome,E('a t',{left:st.box.x,width:st.box.w,textAlign:'center',top:compact?st.edge.top+9:d.h*.525-b*.29-Math.min(110,d.h*.115),fontSize:25,fontWeight:700,color:c.text},'My '+year),
  glass(c,{left:st.edge.left,top:st.edge.top},icon('back',21,c.text)),glass(c,{right:st.edge.right,top:st.edge.top},icon('rotate',20,c.text)));
 const f=E('a',{left:st.box.x,width:st.box.w,bottom:st.edge.bottom+(compact?0:24),display:'flex',justifyContent:'center',gap:12});const lab=span('');add(f,S(glass(c,{width:66},icon('more',20,c.text)),{position:'relative'}),S(glass(c,{width:226},icon('sparkles',18,c.text),lab),{position:'relative'}));add(chrome,f);
 el.book=bk;el.b=b;el.cx=cx;el.cy=cy;el.chrome=chrome;el.update=p=>{bk.update(p);col.style.background=bookColor(year,p);lab.textContent='Clean Up '+MONTHN[cl(Math.round(p),1,12)-1]};el.update(from);return el}

function swipeScreen(d,c,D,o={}){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.bg,overflow:'hidden'});const wide=st.box.w>st.box.h*1.05,headH=st.edge.top-st.box.y+74,footH=st.edge.bottom-st.ins.bottom+(wide?0:102);const room={w:Math.min(st.box.w-(wide?340:40),620),h:Math.max(150,st.box.h-headH-30-footH-95-4)};const r=.75;const sz=r>room.w/room.h?{w:room.w,h:room.w/r}:{w:room.h*r,h:room.h};
 const cx=st.box.x+st.box.w/2,top=st.box.y+headH+30;const bar=E('',{height:3,borderRadius:2,background:c.text});add(el,add(E('a',{left:st.edge.left,right:st.edge.right,top:st.edge.top+62,height:3,borderRadius:2,background:c.faint}),bar));
 const del=E('a',{right:st.edge.right+58,top:st.edge.top});
 add(el,glass(c,{left:st.edge.left,top:st.edge.top,padding:'0 17px 0 10px',gap:4},icon('back',19,c.text),span('2026')),glass(c,{right:st.edge.right,top:st.edge.top},icon('sort',19,c.text)));
 const stack=swipeStack(D.swipe.map(p=>p.src),sz.w,sz.h,room.w);S(stack,{left:cx-sz.w/2,top:top+(room.h-sz.h)/2});
 const mk=(ic,col,l,big)=>{const s=big?68:50;const g=S(glass(c,{width:s,height:s,borderRadius:s/2},icon(ic,big?28:20,col)),{position:'relative'});const w=add(E('',{width:84,display:'flex',flexDirection:'column',alignItems:'center',gap:6}),g,E('u',{fontSize:13,fontWeight:600,color:c.muted},l));w.g=g;return w};
 const similar=!!o.similar,n=D.similar.length-1;const keep=mk('check','#30D96B',similar?'Keep all':'Keep',1),undo=mk('undo',c.text,'Undo'),rem=mk('trash','#FF453A',similar?'Delete '+n:'Delete',1);
 if(wide){S(keep,{position:'absolute',left:cx-room.w/2-127,top:top+room.h/2-44});S(rem,{position:'absolute',left:cx+room.w/2+43,top:top+room.h/2-44});S(undo,{position:'absolute',left:cx+room.w/2+43,top:top+room.h/2+62});add(el,keep,rem,undo)}else add(el,add(E('a',{left:st.box.x,width:st.box.w,bottom:st.edge.bottom,height:92,display:'flex',justifyContent:'center',alignItems:'center',gap:22}),keep,undo,rem));
 const info=E('a',{left:st.box.x,width:st.box.w,top:top+room.h,height:95,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'flex-end',gap:5});const t1=E('t',{fontSize:26,fontWeight:700,color:c.text,lineHeight:1.15}),t2=E('u',{fontSize:14,fontWeight:500,color:c.muted});
 if(similar){S(info,{justifyContent:'flex-start',paddingTop:11,gap:7});const h=E('u',{fontSize:15,fontWeight:700,color:c.text},`${n+1} similar shots<span style="color:${c.muted}">  ·  Tap the one to keep</span>`);const row=E('',{display:'flex',gap:10,paddingTop:6});D.similar.forEach((s,i)=>{const best=i===0;add(row,add(E('',{position:'relative',width:53,height:53}),add(E('f',{borderRadius:14,overflow:'hidden',border:`3px solid ${best?'#30D96B':'transparent'}`,backgroundClip:'padding-box'}),ph(s,{inset:0}),!best&&E('f',{background:'rgba(0,0,0,.45)'})),add(E('a',{right:-5,top:-5,width:21,height:21,borderRadius:11,border:`2px solid ${c.bg}`,background:best?'#30D96B':'#FF453A',display:'flex',alignItems:'center',justifyContent:'center'}),icon(best?'check':'trash',10,'#fff'))))});add(info,h,row)}
 else add(info,t1,t2);
 add(el,info,stack);if(similar){const fr=stack.children[0].children[0];add(fr,add(E('a u',{left:14,bottom:14,height:30,borderRadius:15,padding:'0 12px',display:'flex',alignItems:'center',gap:6,background:'rgba(0,0,0,.62)',color:'#fff',fontSize:12,fontWeight:600}),icon('check',12,'#30D96B'),span('Stays')))}
 el.stack=stack;el.sz=sz;el.pos={x:cx-sz.w/2,y:top+(room.h-sz.h)/2};el.roomw=room.w;el.update=(front,x,idx)=>{stack.update(front,x,idx);const i=idx??Math.floor(front),p=D.swipe[Math.min(D.swipe.length-1,i)];t1.textContent=p.day;t2.textContent=p.meta;bar.style.width=(8+i*7)+'%';const q=cl(x/(room.w*.3),-1,1);keep.g.style.transform=`scale(${1+Math.max(0,-q)*.16})`;rem.g.style.transform=`scale(${1+Math.max(0,q)*.16})`};el.update(0,0);return el}

function albumsScreen(d,c,D,o={}){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.bg,overflow:'hidden'});const side=Math.min(170,Math.max(120,st.box.w*.38)),inset=st.edge.left;const col=E('a',{left:0,right:0,top:st.edge.top,display:'flex',flexDirection:'column',gap:28});
 const q=span(o.query||'Search: dog on a beach at sunset',{color:o.query?c.text:c.muted});const caret=E('',{width:2,height:20,background:'#0A84FF',marginLeft:-8,display:'none'});
 add(col,add(E('',{paddingLeft:inset,paddingRight:st.edge.right,display:'flex',flexDirection:'column',gap:16}),add(E('',{display:'flex',alignItems:'center',gap:14}),S(glass(c,{},icon('back',21,c.text)),{position:'relative'}),E('t',{fontSize:32,fontWeight:700,color:c.text},'Albums')),add(E('u',{display:'flex',alignItems:'center',gap:10,height:48,borderRadius:16,padding:'0 14px',background:c.panel,fontSize:16,fontWeight:500}),icon('search',18,c.muted),q,caret)));
 const row=(title,list,s,round)=>{const r=E('',{display:'flex',gap:14,paddingLeft:inset});list.forEach(a=>add(r,add(E('',{width:s,flex:'none',textAlign:round?'center':'left'}),ph(a.src,{position:'relative',width:s,height:s,borderRadius:round?s/2:18,backgroundPosition:a.pos||'center',backgroundSize:a.size||'cover'}),E('u',{fontSize:17,fontWeight:700,color:c.text,marginTop:9},a.title),E('u',{fontSize:14,fontWeight:400,color:c.muted,lineHeight:'19px',width:s,display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'},a.sub))));return add(E('',{display:'flex',flexDirection:'column',gap:12}),E('t',{fontSize:20,fontWeight:700,color:c.text,paddingLeft:inset},title),r)};
 const rows=E('',{display:'flex',flexDirection:'column',gap:28});(o.rows||D.albums).forEach(r=>add(rows,row(r.title,r.list,r.round?side*.72:side,r.round)));add(col,rows);add(el,col);
 const sw=E('a',{left:inset,bottom:st.edge.bottom,display:'flex',padding:4,borderRadius:26,background:c.panel,boxShadow:'0 4px 18px rgba(0,0,0,.25)'});[['wall',0],['topics',1]].forEach(([n,on])=>add(sw,add(E('',{width:52,height:44,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',background:on?c.action:'transparent'}),icon(n,20,on?c.on:c.text))));if(!o.noSwitch)add(el,sw);
 el.rows=rows;el.type=(t,focus)=>{q.textContent=t||(focus?'':'Search: dog on a beach at sunset');q.style.color=t?c.text:c.muted;caret.style.display=focus?'':'none'};el.update=()=>{};return el}

function gridScreen(d,c,D,title,photos){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.bg,overflow:'hidden'});const cols=Math.max(3,Math.floor((st.box.w+2)/122)),s=(st.box.w-2*(cols-1))/cols;const top=st.edge.top+62;const cells=photos.map((p,i)=>{const e=ph(p,{left:st.box.x+(i%cols)*(s+2),top:top+Math.floor(i/cols)*(s+2),width:s,height:s});add(el,e);return e});
 add(el,E('a',{left:0,right:0,top:0,height:st.edge.top+84,background:'linear-gradient(180deg,rgba(0,0,0,.6),rgba(0,0,0,.35) 55%,rgba(0,0,0,0))'}),glass(c,{left:st.edge.left,top:st.edge.top},icon('back',21,c.text)),glass(c,{right:st.edge.right,top:st.edge.top,padding:'0 18px'},span(title,{fontWeight:700,fontSize:'17px'}),span(String(photos.length),{color:c.muted,fontSize:'13px'})));el.cells=cells;el.cols=cols;el.update=()=>{};return el}

const wallText=(a,f)=>{const sh=`0 ${f*.06}px ${f*.22}px rgba(0,0,0,.7)`;return[E('f',{background:'linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.62) 73%,rgba(0,0,0,.88))'}),E('a u',{left:f*.72,bottom:f*1.42,fontSize:f,fontWeight:700,color:'#fff',textShadow:sh},a.title),E('a u',{left:f*.72,bottom:f*.58,fontSize:f*.76,fontWeight:500,color:'rgba(255,255,255,.88)',textShadow:sh},a.sub)]};
function wallScreen(d,c,D){const st=stageOf(d.w,d.h,d.ins);const el=E('f',{background:c.bg,overflow:'hidden'});const tw=Math.min(240,Math.round(d.w*.53)),th=tw*1.25,px=tw+8,py=th+8,wf=Math.max(18,Math.min(30,tw*.1)),L=D.wall,n=L.length,rs=n>12?Math.round(n*.382):Math.floor(n/2)+1,mod=(a,b)=>((a%b)+b)%b;const pl=E('f');add(el,pl);
 const cards=[];for(let k=-4;k<=4;k++)for(let r=-4;r<=4;r++){const a=L[mod(k+r*rs,n)];const e=add(E('a',{width:tw,height:th,borderRadius:14,overflow:'hidden',left:d.w/2-tw/2+k*px,top:d.h/2-th/2+r*py+(mod(k,2)?py/2:0)}),ph(a.src,{inset:0}),...wallText(a,wf));add(pl,e);cards.push(e)}
 add(el,glass(c,{left:st.edge.left,top:st.edge.top},icon('back',21,c.text)));const sw=E('a',{left:st.edge.left,bottom:st.edge.bottom,display:'flex',padding:4,borderRadius:26,background:c.panel});[['wall',1],['topics',0]].forEach(([n,on])=>add(sw,add(E('',{width:52,height:44,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',background:on?c.action:'transparent'}),icon(n,20,on?c.on:c.text))));add(el,sw);
 el.update=(x=0,y=0)=>{pl.style.transform=`translate(${-x}px,${-y}px)`};return el}

// ---------- devices (points; bezels from the published body and panel sizes) ----------
const DEV={
 iphone:{w:402,h:874,ins:{top:62,bottom:34,left:0,right:0},bz:15,by:15,r:60,br:74,os:'ios',island:1},
 duoIn:{w:951,h:669,ins:{top:0,bottom:21,left:0,right:84},bz:21,by:21,r:52,br:68,os:'duo',fold:1},
 duoOut:{w:466,h:678,ins:{top:0,bottom:21,left:0,right:84},bz:20,by:17,r:52,br:62,os:'duoOut'},
 s24:{w:456,h:988,ins:{top:40,bottom:24,left:0,right:0},bz:15,by:14,r:14,br:24,os:'android',punch:1},
 foldIn:{w:972,h:734,ins:{top:36,bottom:24,left:0,right:0},bz:20,by:21,r:26,br:42,os:'android',fold:1,punch:.75},
 foldOut:{w:466,h:737,ins:{top:44,bottom:24,left:0,right:0},bz:22,by:20,r:24,br:36,os:'android',punch:1}};
function status(d,col){const el=E('f',{pointerEvents:'none',zIndex:50});const t=(st,s='9:41')=>E('a u',{fontWeight:600,color:col,...st},s);
 if(d.os==='ios'){add(el,t({left:52,top:21,fontSize:17}),add(E('a',{right:32,top:24,display:'flex',gap:6,alignItems:'center'}),icon('cell',18,col),icon('wifiF',17,col),icon('batt',27,col)))}
 else if(d.os==='duo'||d.os==='duoOut'){const x=d.w-42,y=d.os==='duo'?30:82;add(el,t({left:x-40,width:80,textAlign:'center',top:y,fontSize:16}),S(icon('ring',42,col),{position:'absolute',left:x-21,top:y+26}))}
 else{add(el,t({left:24,top:11,fontSize:14.5}),add(E('a',{right:22,top:12,display:'flex',gap:5,alignItems:'center'}),icon('wifiF',16,col),icon('batt',25,col)))}
 add(el,E('a',{left:(d.os.startsWith('duo')?(d.w-84)/2:d.w/2)-(d.os==='android'?54:70),width:d.os==='android'?108:140,bottom:d.os==='android'?9:8,height:d.os==='android'?4:5,borderRadius:3,background:col}));
 return el}
function deviceShell(d,inner){const W=d.w+2*d.bz,H=d.h+2*d.by;const el=E('a',{width:W,height:H,left:0,top:0,isolation:'isolate'});
 const metal=d.os==='android'?'linear-gradient(135deg,#8d8c89,#5e5d5b 30%,#a3a19d 52%,#5b5a58 75%,#8b8a86)':'linear-gradient(135deg,#d9d7d2,#9a9893 28%,#eceae6 52%,#94928d 76%,#cfcdc8)';
 const btn=(side,y,h)=>E('a',{[side]:-2.2,top:y,width:4,height:h,borderRadius:2,background:d.os==='android'?'#6d6c69':'#a9a7a2'});
 if(d.os==='ios')add(el,btn('left',H*.19,30),btn('left',H*.255,58),btn('left',H*.335,58),btn('right',H*.285,92));else if(d.os==='android'&&!d.fold)add(el,btn('right',H*.2,120),btn('right',H*.36,66));
 if(d.fold)add(el,E('a',{left:W/2-26,top:-1.4,width:52,height:H+2.8,borderRadius:3,background:d.os==='android'?'#4e4d4b':'#8f8d88'}));
 add(el,E('f',{borderRadius:d.br,background:metal}),E('a',{inset:2.6,borderRadius:d.br-2.6,background:'#050505',boxShadow:'inset 0 0 2px 1px rgba(255,255,255,.12)'}));
 const scr=E('a',{left:d.bz,top:d.by,width:d.w,height:d.h,borderRadius:d.r,overflow:'hidden',background:'#000'});add(el,scr);if(inner)add(scr,inner);
 if(d.island)add(scr,E('a',{left:d.w/2-62,top:14,width:124,height:36.5,borderRadius:19,background:'#000',zIndex:60}));
 if(d.os==='duoOut')add(scr,E('a',{left:d.w-42-18,top:26,width:36,height:36,borderRadius:18,background:'#000',boxShadow:'inset 0 0 0 1px #111',zIndex:60}));
 if(d.punch)add(scr,E('a',{left:d.w*(d.punch===1?.5:d.punch)-9,top:11,width:18,height:18,borderRadius:9,background:'#000',boxShadow:'inset 0 0 0 1px #15151a',zIndex:60}));
 if(d.fold)add(scr,E('a',{left:d.w/2-16,top:0,bottom:0,width:32,zIndex:55,background:'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.012) 40%,rgba(0,0,0,.07) 50%,rgba(255,255,255,.012) 60%,rgba(255,255,255,0))'}));
 el.scr=scr;el.W=W;el.H=H;return el}
function device(kind,make,theme='dark',img){const d=DEV[kind];if(img){const sh=deviceShell(d,ph(img,{inset:0,backgroundSize:'100% 100%'}));return sh}
 const s=make(d,TH[theme]);const w=E('f');add(w,s,status(d,theme==='dark'||s.lightBar?'#fff':'#000'));const sh=deviceShell(d,w);sh.screen=s;return sh}
Object.assign(window,{statusBar:status,wallText,E,S,add,cl,mix,mixc,MC,YC,MON,MONTHN,TH,DEV,ph,icon,glass,span,stageOf,yearCard,arcWheel,book,bookColor,page,swipeStack,wheelScreen,calendarScreen,swipeScreen,albumsScreen,gridScreen,wallScreen,status,deviceShell,device,RAD});
