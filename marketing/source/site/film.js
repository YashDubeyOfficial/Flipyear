const q=new URLSearchParams(location.search);const OS=q.get('os')||'ios',W=+q.get('w')||1920,H=+q.get('h')||1080,LS=W>H;const D=DATA;
const PHONE=OS==='ios'?'iphone':'s24',INN=OS==='ios'?'duoIn':'foldIn',OUT=OS==='ios'?'duoOut':'foldOut';
const io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,out=x=>1-Math.pow(1-x,4),inn=x=>x*x*x,soft=x=>-(Math.cos(Math.PI*x)-1)/2,lin=x=>x;
const sg=(t,a,b,e=io)=>e(cl((t-a)/(b-a)));
const spring=(t,z=.78,w=11)=>{if(t<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))};
export const LEN=36;if(OS==='android')document.body.classList.add('android');
const root=E('a',{left:0,top:0,width:W,height:H,overflow:'hidden',background:'#000'});document.body.append(root);
const layer=(bg)=>{const e=E('f',{overflow:'hidden',background:bg||'transparent'});add(root,e);return e};
const show=(e,v)=>{e.style.display=v?'':'none';return v};
const FS=LS?118:104;
// Headline: words rise into place one after another, then leave together.
function head(html,st,parent){const e=E('a t',{fontFamily:'Disp',fontWeight:600,letterSpacing:'-.035em',lineHeight:1.06,fontSize:FS,color:'#fff',...st});const ws=[];html.forEach((ln,i)=>{const L=E('',{});ln.t.split(' ').forEach((w,j,a)=>{const s=span(w,{display:'inline-block',color:ln.c||'',marginRight:j<a.length-1?'.24em':0});ws.push(s);add(L,s)});add(e,L)});add(parent,e);
 return(t,a,b)=>{if(!show(e,t>a&&t<b+.5))return;ws.forEach((s,i)=>{const k=sg(t,a+i*.075,a+i*.075+.75,out),o=sg(t,b,b+.4,inn);s.style.opacity=k*(1-o);s.style.transform=`translateY(${(1-k)*FS*.42-o*FS*.18}px)`;s.style.filter=k<1||o>0?`blur(${((1-k)*10+o*6).toFixed(2)}px)`:'none'})}}
const INK='#1D1D1F',GR='#86868B';
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);

// ---- phone rig: one device, posed by centre, scale and tilt ----
function rig(parent,kind,make,theme){const e=device(kind,make,theme);const h=E('a',{left:0,top:0,width:0,height:0});add(h,e);S(e,{left:-e.W/2,top:-e.H/2});add(parent,h);const rim=[...e.children].filter(x=>x!==e.scr);
 const shadow=E('a',{left:-e.W/2+10,top:-e.H/2+10,width:e.W-20,height:e.H-20,borderRadius:DEV[kind].br,boxShadow:'0 40px 90px rgba(0,0,0,.28)'});h.prepend(shadow);
 return{e,s:e.screen,W:e.W,H:e.H,rim:v=>rim.forEach(x=>x.style.opacity=v),pose:(x,y,k,rx=0,ry=0,sh=1)=>{h.style.transform=`translate(${x}px,${y}px) perspective(${2400}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})`;shadow.style.opacity=sh},h}}

// ========== 1 flood of photos into a book, then the wheel ==========
const A=layer('#000');const Abg=E('f',{background:'#F5F5F7'});add(A,Abg);
const wheelR=rig(A,PHONE,(d,c)=>wheelScreen(d,c,D),'dark');
const pd=DEV[PHONE],pg=wheelR.s.g;const cardPt={x:pd.bz+pg.ox+.677*pg.unit-wheelR.W/2,y:pd.by+pg.cy-wheelR.H/2};
const K0=LS?H*.70/(pg.unit*.545):W*.66/(pg.unit*.455); // scale at which one book fills the view
const flood=E('f',{isolation:'isolate'});add(A,flood);const NF=54;
const fl=Array.from({length:NF},(_,i)=>{const w=(LS?250:230)*(0.8+rnd()*.5);const e=ph(D.flood[i%D.flood.length],{width:w,height:w*1.25,left:-w/2,top:-w*.625,borderRadius:14});const box=E('a',{left:W/2,top:H/2});add(box,e);add(flood,box);const ang=i*2.399,rad=(.2+.95*Math.sqrt((i+1)/NF));return{box,x:Math.cos(ang)*rad*W*.72,y:Math.sin(ang)*rad*H*.78,z:-1500+rnd()*1700,r:(rnd()-.5)*24,d:rnd()*.45,w}});
const h1=head([{t:'Thousands of photos.'}],{left:0,right:0,top:H/2-FS*.6,textAlign:'center',textShadow:'0 4px 40px rgba(0,0,0,.7)',fontSize:LS?132:100},A);
const PH=LS?{x:W*.70,y:H*.5+0,k:H*.90/wheelR.H}:{x:W/2,y:H*.615,k:H*.68/wheelR.H};
const TX=LS?{left:W*.095,top:H/2-FS*1.06}:{left:0,right:0,top:H*.085,textAlign:'center'};
const h2=head([{t:'Your photos,',c:INK},{t:'as books.',c:GR}],TX,A);

// ========== 2 the calendar ==========
const C=layer();const Ccol=E('f'),Csh=E('f',{background:TH.dark.shade});const Cin=E('f',{overflow:'hidden'});add(C,Cin);add(Cin,Ccol,Csh);
const bb=LS?Math.min(W*.66,H*1.12):W*1.04;const BK=book(2026,bb,D.months,TH.dark,0,12);const Bh=E('a',{left:0,top:0});add(Bh,BK);add(Cin,Bh);
const h3=head([{t:LS?'Every month, a page.':'Every month,'},...(LS?[]:[{t:'a page.',c:'rgba(255,255,255,.62)'}])],{left:0,right:0,top:LS?H*.075:H*.12,textAlign:'center'},Cin);
const calPt={b:null};{const s=calendarScreen(pd,TH.dark,D,2026,0,1);calPt.b=s.b;calPt.x=pd.bz+s.cx-wheelR.W/2;calPt.y=pd.by+s.cy-wheelR.H/2}

// ========== 3 swipe ==========
const Z=layer('#000');const Zbg=E('f',{background:'#F5F5F7'});add(Z,Zbg);
const swR=rig(Z,PHONE,(d,c)=>swipeScreen(d,c,D),'dark');const fly=ph('',{overflow:'hidden'});add(root,fly);S(fly,{zIndex:5});
const SW=LS?{x:W/2,y:H*.5,k:H*.93/swR.H}:{x:W/2,y:H*.56,k:H*.70/swR.H};
const h4=head([{t:'Swipe left',c:INK},{t:'to keep.',c:'#1FA34D'}],LS?{left:W*.07,top:H/2-FS*1.06,fontSize:104}:{left:0,right:0,top:H*.075,textAlign:'center'},Z);
const h5=head([{t:'Right',c:INK},{t:'to delete.',c:'#E0352B'}],LS?{left:W*.695,top:H/2-FS*1.06,fontSize:104}:{left:0,right:0,top:H*.075,textAlign:'center'},Z);

// ========== 4 search ==========
const Q=layer('#000');const Qg=E('f',{});add(Q,Qg);const cols=LS?7:4,rows=LS?4:7,gs=(LS?W/6.4:W/3.7),gp=10;const QT=[];const QN=cols*rows;
for(let i=0;i<QN;i++){const c=i%cols,r=Math.floor(i/cols);const e=ph(D.results[i%D.results.length],{width:gs-gp,height:gs-gp,left:-gs/2,top:-gs/2,borderRadius:18});const b=E('a',{left:0,top:0});add(b,e);add(Qg,b);const x=(c-(cols-1)/2)*gs,y=(r-(rows-1)/2)*gs;QT.push({b,x,y,d:Math.hypot(x,y)})}
const Qdim=E('f',{background:'#000'});add(Q,Qdim);
const pw=LS?980:920,phh=LS?128:122;const pill=E('a u',{width:pw,height:phh,left:W/2-pw/2,top:H/2-phh/2,borderRadius:phh/2,background:'rgba(44,44,48,.92)',border:'1px solid rgba(255,255,255,.16)',display:'flex',alignItems:'center',gap:26,padding:'0 44px',fontSize:50,fontWeight:500,letterSpacing:'-.02em',color:'#fff',boxShadow:'0 30px 80px rgba(0,0,0,.6)'});const qt=span(''),car=E('',{width:4,height:58,background:'#0A84FF',marginLeft:-18,borderRadius:2});add(pill,icon('search',46,'rgba(255,255,255,.6)'),qt,car);add(Q,pill);
const h6=head([{t:'Describe it.'}],{left:0,right:0,top:H/2-phh/2-FS*1.75,textAlign:'center'},Q);
const h7=head([{t:'There it is.'}],{left:0,right:0,top:H/2-FS*.62,textAlign:'center',fontSize:LS?150:128,textShadow:'0 4px 50px rgba(0,0,0,.8)'},Q);

// ========== 5 wall ==========
const V=layer('#000');const Vp=E('a',{left:W/2,top:H/2,transformStyle:'preserve-3d'});add(V,Vp);const tw=LS?330:340,th=tw*1.25,vg=30;const VC=[];const L_=D.wall,n=L_.length,rs=n>12?Math.round(n*.382):Math.floor(n/2)+1,mod=(a,b)=>((a%b)+b)%b;
for(let k=-6;k<=6;k++)for(let r=-5;r<=5;r++){const a=L_[mod(k+r*rs,n)];const e=add(E('a',{width:tw,height:th,borderRadius:22,overflow:'hidden',left:k*(tw+vg)-tw/2,top:r*(th+vg)-th/2+(mod(k,2)?(th+vg)/2:0)}),ph(a.src,{inset:0}),E('f',{background:'linear-gradient(0deg,rgba(0,0,0,.72),rgba(0,0,0,0) 48%)'}),E('a u',{left:22,bottom:48,fontSize:28,fontWeight:700,color:'#fff'},a.title),E('a u',{left:22,bottom:22,fontSize:19,fontWeight:500,color:'rgba(255,255,255,.75)'},a.sub));add(Vp,e)}
const Vd=E('f',{background:LS?'linear-gradient(90deg,rgba(0,0,0,.86) 0%,rgba(0,0,0,.66) 34%,rgba(0,0,0,0) 66%)':'linear-gradient(180deg,rgba(0,0,0,.88) 0%,rgba(0,0,0,.66) 24%,rgba(0,0,0,0) 48%)'});add(V,Vd);
const h8=head([{t:'Albums that'},{t:'sort themselves.',c:'rgba(255,255,255,.62)'}],LS?{left:W*.07,top:H/2-FS*1.06}:TX,V);

// ========== 6 the foldable opens like a book ==========
const F=layer('#F5F5F7');const fd=DEV[INN];const mkI=(d,c)=>wheelScreen(d,c,D);const Lf=device(INN,mkI,'dark'),Rf=device(INN,mkI,'dark'),LfL=device(INN,mkI,'light'),RfL=device(INN,mkI,'light'),Of=device(OUT,mkI,'dark');
const FW=Lf.W,FH=Lf.H;const Fh=E('a',{left:0,top:0,transformStyle:'preserve-3d'});add(F,Fh);
const FSh=E('a',{left:0,top:-FH/2+34,width:FW/2-14,height:FH-20,borderRadius:fd.br,background:'rgba(0,0,0,.30)',filter:'blur(34px)'});add(Fh,FSh);
const half=(inner,right)=>{const b=E('a',{left:right?0:-FW/2,top:-FH/2,width:FW/2,height:FH,overflow:'hidden',backfaceVisibility:'hidden'});inner.forEach(e=>{S(e,{left:right?-FW/2:0,top:0});add(b,e)});return b};
const RR=half([Rf,RfL],true);add(Fh,RR);
const leaf=E('a',{left:0,top:0,transformStyle:'preserve-3d'});add(Fh,leaf);
const metal=getComputedStyle?'linear-gradient(135deg,#a9a7a2,#6f6d69 40%,#b9b7b2)':'';
for(let i=1;i<6;i++)add(leaf,E('a',{left:-FW/2,top:-FH/2,width:FW/2,height:FH,borderRadius:`${fd.br}px 12px 12px ${fd.br}px`,background:metal,transform:`translateZ(${-i*2.6}px)`}));
const LL=half([Lf,LfL],false);S(LL,{transform:'translateZ(.5px)'});add(leaf,LL);
const Ob=E('a',{left:-FW/2,top:-FH/2,width:FW/2,height:FH,transform:'translateZ(-15px) rotateY(180deg)',backfaceVisibility:'hidden'});S(Of,{transformOrigin:'0 0',transform:`scale(${FW/2/Of.W},${FH/Of.H})`});{const R=`12px ${fd.br}px ${fd.br}px 12px`;[...Of.children].slice(-3,-1).forEach(x=>x.style.borderRadius=R);S(Of,{borderRadius:R,overflow:'hidden'})}add(Ob,Of);add(leaf,Ob);
const rings=[Lf,Rf].map(e=>{const r=E('a',{borderRadius:'50%',zIndex:70,boxShadow:'0 0 0 5px #FFE27A,0 0 26px 14px rgba(255,204,60,.75),0 0 70px 30px rgba(255,190,40,.35)'});add(e.scr,r);return r});
const FK=LS?H*.70/FH:W*.93/FW,FY=LS?H*.60:H*.56;
const h9=head([{t:LS?'Opens up with you.':'Opens up',c:INK},...(LS?[]:[{t:'with you.',c:GR}])],{left:0,right:0,top:LS?H*.075:H*.13,textAlign:'center'},F);
const h10=head([{t:LS?'Light or dark. You choose.':'Light or dark.',c:INK},...(LS?[]:[{t:'You choose.',c:GR}])],{left:0,right:0,top:LS?H*.075:H*.13,textAlign:'center'},F);

// ========== 7 end: the app icon turns in like a page ==========
const G=layer('#F5F5F7');const IS=LS?330:380,IY=H/2-(LS?150:190);const Gb=E('a',{left:W/2-IS/2,top:IY-IS/2,width:IS,height:IS});add(G,Gb);
const IR=IS*(OS==='ios'?.2237:.27);const Gs=E('f',{borderRadius:IR,boxShadow:'0 40px 80px rgba(0,0,0,.24),0 12px 26px rgba(0,0,0,.16)'});const Gi=ph(`icon/${OS}.png`,{inset:0,borderRadius:IR,overflow:'hidden'});const Gl=E('f',{background:'linear-gradient(105deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.38) 50%,rgba(255,255,255,0) 65%)'});add(Gi,Gl);add(Gb,Gs,Gi);
const h11=head([{t:'Flipsy',c:INK}],{left:0,right:0,top:IY+IS/2+(LS?48:60),textAlign:'center',fontSize:150},G);const h12=head([{t:'Your photos, as books.',c:GR}],{left:0,right:0,top:IY+IS/2+(LS?228:245),textAlign:'center',fontSize:LS?46:48,letterSpacing:'-.02em'},G);

const DAY=D.flyDay||{m:12};
let flyFrom=null;
export function draw(t){
 // 1 -------------------------------------------------
 if(show(A,t<8.45)){
  const gather=t0=>sg(t,1.75+t0*.6,2.85+t0*.6,io);
  show(flood,t<3.5);
  if(t<3.5)fl.forEach((f,i)=>{const g=gather(f.d),zz=f.z+t*230;const per=1500/(1500-Math.min(1250,zz));const x=f.x*per,y=f.y*per,s=per;const ts=K0*pg.unit*.40/f.w;const fade=sg(t,f.d*1.1,f.d*1.1+.55,soft);const k=mix(s,ts,g);
   f.box.style.zIndex=Math.round(1000+zz);f.box.style.opacity=fade*cl((1180-zz)/140+g)*(1-sg(t,2.95+f.d*.3,3.3+f.d*.3,lin));f.box.firstChild.style.filter=g<.5&&Math.abs(zz)>620?`blur(${(Math.abs(zz)-620)/160}px)`:'none';
   f.box.style.transform=`translate(${mix(x,0,g)}px,${mix(y,0,g)}px) rotate(${mix(f.r,(i%5-2)*2.2,g)}deg) scale(${k})`});
  h1(t,.35,1.75);
  // The camera starts on one book and pulls back until the phone around it shows.
  const pull=sg(t,4.0,6.0,io),push=sg(t,7.45,8.35,inn);const k=mix(K0,PH.k,pull);const fx=W/2-cardPt.x*K0,fy=H/2-cardPt.y*K0;
  // Keep the card near the middle while scaling, easing over to the final place.
  const px=mix(W/2,PH.x+cardPt.x*PH.k,pull)-cardPt.x*k,py=mix(H/2,PH.y+cardPt.y*PH.k,pull)-cardPt.y*k;
  const pop=sg(t,2.75,3.35,out);wheelR.h.style.opacity=pop;const tilt=(1-sg(t,4.0,6.4,io))*0;
  wheelR.rim(sg(t,4.15,4.5,soft));wheelR.pose(px,py,k*(1+(1-pop)*.06),0,-14*Math.sin(Math.PI*sg(t,4.2,7.0,soft))*(LS?1:.6),pull);
  let sc=0;sc=mix(0,3,sg(t,3.45,4.75,io));sc=mix(sc,1,sg(t,4.9,5.9,io));sc=mix(sc,0,sg(t,6.2,7.0,io));
  wheelR.s.update(sc,{labels:sg(t,3.4,4.0),hideSide:1-sg(t,3.3,3.9)});wheelR.s.top.style.opacity=sg(t,3.6,4.2);
  const bg=sg(t,4.15,4.5,soft);Abg.style.opacity=bg;A.style.background='#000';
  if(t<4.2){wheelR.e.scr.style.background='#000'}
  h2(t,5.0,7.35);
  A.ph={x:px,y:py,k};
 }
 // 2 -------------------------------------------------
 if(show(C,t>7.25&&t<14.9)){
  const o=sg(t,7.35,8.45,io);const R=wheelR,k=PH.k;const x0=PH.x-(R.W/2-pd.bz)*k,y0=PH.y-(R.H/2-pd.by)*k,x1=x0+pd.w*k,y1=y0+pd.h*k;const i=1-o;
  Cin.style.clipPath=o<1?`inset(${y0*i}px ${(W-x1)*i}px ${(H-y1)*i}px ${x0*i}px round ${pd.r*k*i}px)`:'none';C.style.opacity=sg(t,7.25,7.55,soft);
  // Cover opens, January lands, then the year riffles past to December.
  let pr=-.92+.92*sg(t,7.5,8.3,out);pr+=spring(t-8.35,.95,8);const riff=sg(t,9.2,12.1,x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2);pr=pr+(riff*11);
  pr=Math.min(pr,12);BK.update(pr);Ccol.style.background=bookColor(2026,pr);
  const s0=calPt.b*k/bb,zm=1+sg(t,12.2,13.4,io)*(LS?.10:.06);const ks=mix(s0,1,o)*zm*(1+.05*sg(t,8.6,12.2,soft));const cx=mix(PH.x+calPt.x*k,W/2,o),cy=mix(PH.y+calPt.y*k,LS?H*.59:H*.56,o);
  Bh.style.transform=`translate(${cx}px,${cy}px) scale(${ks})`;
  h3(t,8.7,12.3);
 }
 // 3 -------------------------------------------------
 const inZ=t>12.9&&t<20.0;
 if(show(Z,inZ)){Z.style.opacity=sg(t,13.15,13.75,soft);
  const pb=sg(t,14.3,15.5,io);const st=swR.s,kc=LS?H*.86/st.sz.h:W*.80/st.sz.w;const cp={x:pd.bz+st.pos.x+st.sz.w/2-swR.W/2,y:pd.by+st.pos.y+st.sz.h/2-swR.H/2};const outp=sg(t,19.35,19.95,inn);
  const k=mix(kc,SW.k,pb)*(1+outp*.0);const x=mix(W/2,SW.x+cp.x*SW.k,pb)-cp.x*k,y=mix(H/2,SW.y+cp.y*SW.k,pb)-cp.y*k;
  swR.rim(sg(t,14.4,14.75,soft));swR.pose(x,y-outp*H*.0,k,0,0,pb);Zbg.style.opacity=sg(t,14.4,15.0,soft)*(1-outp);swR.h.style.opacity=(t>13.68?1:0)*(1-outp);
  const drags=[[15.75,-1],[16.85,1],[17.75,-1],[18.35,1],[18.85,-1]];let idx=0,fr=0,dx=0;const rw=st.roomw,ex=pd.w/2+rw;
  drags.forEach(([a,dir],j)=>{const dur=j<2?.95:.5;const hold=sg(t,a,a+dur*.62,io)*.34,go=sg(t,a+dur*.62,a+dur,inn);const e=a+dur;if(t>=e){idx=j+1;fr=j+sg(t,e,e+.26,out);dx=0}else if(t>=a){idx=j;fr=j;dx=dir*(rw*hold+go*(ex-rw*.34))}});
  st.update(fr,dx,idx);
  h4(t,15.25,LS?19.2:16.7);h5(t,LS?16.7:17.05,19.2)}
 // The day's photo lifts off the page and becomes the front card.
 if(show(fly,t>12.75&&t<13.72)){const cell=BK.querySelectorAll('.ph');
  if(!flyFrom||t<12.8){const cs=[...cell].map(c=>[c,c.getBoundingClientRect()]).filter(([c,r])=>r.width>20&&c.style.backgroundImage.split('/').pop()===fly.want);const best=cs[0]||[...cell].map(c=>[c,c.getBoundingClientRect()]).filter(([c,r])=>r.width>20)[0];const r=best[1];flyFrom={x:r.x,y:r.y,w:r.width,h:r.height};}
  const st=swR.s,kc=LS?H*.86/st.sz.h:W*.80/st.sz.w,g=sg(t,12.8,13.68,io),w=st.sz.w*kc,h=st.sz.h*kc;const w1=mix(flyFrom.w,w,g),h1_=mix(flyFrom.h,h,g),cx=mix(flyFrom.x+flyFrom.w/2,W/2,g),cy=mix(flyFrom.y+flyFrom.h/2,H/2,g)-Math.sin(g*Math.PI)*H*.05;
  S(fly,{left:cx-w1/2,top:cy-h1_/2,width:w1,height:h1_,borderRadius:mix(2,st.sz.w*.07*kc,g),boxShadow:`0 ${30*g}px ${80*g}px rgba(0,0,0,.45)`,transform:`rotate(${Math.sin(g*Math.PI)*-5}deg)`})}
 // 4 -------------------------------------------------
 if(show(Q,t>19.6&&t<25.35)){Q.style.opacity=sg(t,19.6,20.0,soft);const txt=(D.query||'“sunset at the beach”').replace(/[“”]/g,'');const nT=Math.floor(txt.length*sg(t,20.65,21.95,lin));qt.textContent=txt.slice(0,nT);car.style.opacity=(t>20.65&&t<22)||Math.floor(t*2.2)%2===0?1:0;
  const p1=sg(t,20.0,20.7,out),go=sg(t,22.25,22.75,inn);pill.style.transform=`translateY(${(1-p1)*60}px) scale(${mix(.94,1,p1)*(1-.06*go)})`;pill.style.opacity=p1*(1-go);
  h6(t,20.05,22.1);
  const drift=t-22.3;Qg.style.transform=`translate(${W/2}px,${H/2}px) scale(${1.12-.045*Math.max(0,drift)}) rotate(${-2+drift*.7}deg)`;
  QT.forEach(o=>{const a=22.3+o.d/W*.55,g=spring(t-a,.72,10);const far=1-g;o.b.style.opacity=cl((t-a)*6);o.b.style.transform=`translate(${o.x*(1-far*.75)}px,${o.y*(1-far*.75)}px) scale(${Math.max(0,.15+.85*g)})`});
  Qdim.style.opacity=.44*sg(t,22.9,23.6,soft)*(1-sg(t,24.6,25.1,soft));h7(t,22.95,24.55)}
 // 5 -------------------------------------------------
 if(show(V,t>24.75&&t<28.75)){const a=sg(t,24.75,25.35,soft);V.style.opacity=a;const u=t-24.75;const v=sg(u,0,1.6,out);Vp.style.transform=`perspective(1900px) rotateX(${mix(26,14,v)}deg) rotateZ(${mix(-14,-9,v)}deg) rotateY(${LS?-14:-6}deg) translate(${mix(900,120,v)-u*62}px,${mix(700,80,v)-u*46}px) scale(${mix(1.25,1,v)})`;h8(t,25.35,27.95)}
 // 6 -------------------------------------------------
 if(show(F,t>28.1&&t<33.75)){F.style.opacity=sg(t,28.1,28.55,soft);const op=sg(t,29.0,30.5,io),ap=sg(t,28.15,29.1,out);const ang=180*(1-op);
  leaf.style.transform=`rotateY(${ang}deg)`;const cxs=mix(-FW/4,0,op);const end=sg(t,33.1,33.7,inn);const k=FK*mix(.96,1,ap)*(1+.035*sg(t,30.5,33.2,soft));
  Fh.style.transform=`translate(${W/2}px,${FY+(1-ap)*120}px) scale(${k}) perspective(2600px) rotateX(${mix(5,0,op)}deg) rotateY(${mix(-16,0,op)}deg) translateX(${cxs}px)`;
  S(FSh,{left:mix(14,-FW/2+14,op),width:mix(FW/2-28,FW-28,op)});FSh.style.transform='translateZ(-30px)';
  let sc=mix(0,2,sg(t,30.55,31.55,io));const th_=sg(t,32.0,32.75,x=>1-Math.pow(1-x,2.6));
  const pre=op<.999;[Lf,Rf].forEach(e=>e.screen.update(sc));[LfL,RfL].forEach(e=>{show(e,th_>0);if(th_>0)e.screen.update(sc)});Of.screen.update(0);
  rings.forEach(r=>show(r,0));if(th_>0){const st=stageOf(fd.w,fd.h,fd.ins);const X=fd.bz+fd.w-st.edge.right-24,Y=fd.by+st.edge.top+24,Rr=24+th_*(Math.hypot(X,FH)+60);[LfL,RfL].forEach(e=>{e.style.clipPath=`circle(${Rr}px at ${X}px ${Y}px)`});const rv=1-sg(t,32.55,32.75);rings.forEach(r=>{show(r,1);S(r,{left:X-fd.bz-Rr,top:Y-fd.by-Rr,width:Rr*2,height:Rr*2});r.style.opacity=rv})}
  h9(t,28.75,31.45);h10(t,31.95,33.15)}
 // 7 -------------------------------------------------
 if(show(G,t>33.25)){G.style.opacity=sg(t,33.25,33.75,soft);const f=spring(t-33.6,.72,8.5),o=sg(t,33.6,33.8,lin);Gb.style.opacity=o;Gb.style.transform=`perspective(1400px) rotateY(${-88*(1-f)}deg) scale(${(.82+.18*f)*(1+.02*sg(t,34.4,36,soft))})`;Gl.style.transform=`translateX(${mix(-110,110,sg(t,34.35,35.25,io))}%)`;
  h11(t,34.1,99);h12(t,34.45,99)}
}
fly.want=(()=>{const f=D.swipe[0].src;const e=ph(f);S(fly,{backgroundImage:e.style.backgroundImage});return e.style.backgroundImage.split('/').pop()})();
window.draw=draw;window.LEN=LEN;await document.fonts.ready;
await Promise.all([...new Set([...document.querySelectorAll('.ph')].map(e=>(e.style.backgroundImage.match(/^url\("(.*)"\)$/)||[])[1]).filter(Boolean))].map(u=>{const im=new Image;im.src=u;return im.decode().catch(()=>console.error('missing',u.slice(0,80)))}));
draw(0);window.ready=1;
