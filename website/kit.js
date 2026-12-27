// Flipsy's year wheel, calendar book and swipe stack, rebuilt in the DOM from the app's own measurements.
// Each part returns an element with an update() that poses it for a given position, so scroll or touch can drive it.
const E=(cls,st={},html)=>{const e=document.createElement('div');if(cls)e.className=cls;S(e,st);if(html!=null)e.innerHTML=html;return e};
const S=(e,st)=>{for(const k in st){let v=st[k];if(typeof v==='number'&&!/opacity|zIndex|fontWeight|flex|lineHeight/.test(k))v=v+'px';e.style[k]=v}return e};
const add=(p,...c)=>{p.append(...c.flat().filter(Boolean));return p};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const RAD=Math.PI/180;
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const MONTHN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MC=['#B9555A','#C79A3B','#3F8F74','#C8687C','#5A8FBD','#3C9A7C','#8D6AAB','#DB7A49','#4F8FA8','#C9636A','#9484B6','#3B8C96'];
const YC=y=>['#AF52DE','#0A84FF','#FF9500','#30B8C8','#FFCC00','#FF4336','#34C759'][((y-2020)%7+7)%7];
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mixc=(a,b,t)=>{a=hex(a);b=hex(b);return`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],t)))})`};
const ph=(src,st={},cls='')=>S(E('a ph '+cls),{backgroundImage:src?`url("${src}")`:'none',...st});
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
  add(inn,add(E('a',{left:x,top:gt+Math.floor(i/7)*row,width:col,height:row,overflow:'hidden',border:'.5px solid rgba(70,50,60,.16)'}),p&&ph('',{inset:0,...p}),ok&&E('a u',{right:b*.008,top:b*.004,fontSize:b*.0235,fontWeight:600,color:p?'#fff':c>=5?'#D8595C':'#4A464C',textShadow:p?'0 0 3px rgba(0,0,0,.6)':'none'},day)))}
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


export{E,S,add,cl,mix,MON,MONTHN,arcWheel,book,bookColor,swipeStack};
