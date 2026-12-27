const q=new URLSearchParams(location.search);const OS=q.get('os')||'ios',W=+q.get('w')||1080,H=+q.get('h')||1920,LS=W>H,A=OS==='android';if(A)document.body.classList.add('android');const D=DATA,c=TH.dark;window.HOWTO=1;await Promise.all([500,600,700].flatMap(w=>['UI','Disp',...(A?['Rob']:[])].map(f=>document.fonts.load(`${w} 20px ${f}`))));
const io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,out=x=>1-Math.pow(1-x,4),inn=x=>x*x*x,soft=x=>-(Math.cos(Math.PI*x)-1)/2,lin=x=>x;
const sg=(t,a,b,e=io)=>e(cl((t-a)/(b-a)));
const spring=(t,z=.86,w=13)=>{if(t<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))};
export const LEN=66;
const INK='#1D1D1F',GR='#86868B',BG='#F5F5F7';
const root=E('a',{left:0,top:0,width:W,height:H,overflow:'hidden',background:BG});document.body.append(root);
const show=(e,v)=>{e.style.display=v?'':'none';return v};
const back=E('f',{background:BG});add(root,back);
// ---------- phone ----------
const KIND=A?'s24':'iphone',d=DEV[KIND],st=stageOf(d.w,d.h,d.ins);const body=E('f',{background:'#000',overflow:'hidden'});
const wrap=E('f');add(wrap,body);const stat=statusBar(d,'#fff');add(wrap,stat);const dev=deviceShell(d,wrap);const PW=dev.W,PH=dev.H;
const hold=E('a',{left:0,top:0,width:0,height:0});const shadow=E('a',{left:-PW/2+10,top:-PH/2+10,width:PW-20,height:PH-20,borderRadius:d.br,boxShadow:'0 40px 90px rgba(0,0,0,.30)'});S(dev,{left:-PW/2,top:-PH/2});add(hold,shadow,dev);add(root,hold);
const scr=(el,o={})=>{const w=E('f',{overflow:'hidden',boxShadow:'-14px 0 40px rgba(0,0,0,.5)'});add(w,el);add(body,w);el.w=w;w.style.display='none';return el};
const F=window.PHOTO_FILES,ph1=k=>'photos/'+F.find(f=>f.startsWith(k)),day9=F.filter(f=>f.startsWith('20260809')).map(f=>'photos/'+f),dogs=D.similar;
const home=scr(wheelScreen(d,c,D)),cal=scr(calendarScreen(d,c,D,2026,5,9)),day=scr(gridScreen(d,c,D,'August 9',day9));
const items=[{label:'8.2',sub:'3.1 MB',src:ph1('20260802')},{label:'8.6',sub:'2.4 MB',src:ph1('20260806_10')},{label:'8.7',sub:'2.9 MB',src:ph1('20260807_12')},{label:'8.9',sub:'4 similar',stack:dogs},{label:'8.14',sub:'1.9 MB',src:ph1('20260814')},{label:'8.18',sub:'2.2 MB',src:ph1('20260818')}];
const cle=scr(cleanupScreen(d,c,items));const gonePics=[items[0].src,items[2].src,...dogs.filter((_,i)=>i!==1)];
const done=scr(cleanedScreen(d,c,D,8,'13.6',['20260806_10','20260809_1412','20260814','20260818','20260822'].map(ph1)));
const ask=askBox(d,A?'Allow Flipsy to move 5 photos to the bin?':'Allow “Flipsy” to delete 5 photos?',A?'':'They stay in Recently Deleted for 30 days.',A?'Deny':'Don’t Allow',A?'Allow':'Delete',gonePics);add(wrap,ask);
const lock=scr(lockScreen(d,c,'The bin is locked','Only you can see what you deleted.')),bin=scr(binScreen(d,c,[items[0].src,items[2].src,...dogs.filter((_,i)=>i!==1),...['202605150','20260419','20260628'].map(k=>'photos/'+(F.find(f=>f.startsWith(k))||F[90]))]));
const set=scr(settingsScreen(d,c)),swp=scr(swipeScreen(d,c,D)),wall=scr(wallScreen(d,c,D)),top_=scr(albumsScreen(d,c,D));
const QT='sunset by the sea';const sea=D.results.slice(0,15);const res=scr(albumsScreen(d,c,D,{query:QT,rows:[{title:'Results',list:[{src:sea[0],title:'“'+QT+'”',sub:'15 items'}]}]})),grid=scr(gridScreen(d,c,D,'“'+QT+'”',sea));
const all=[home,cal,day,cle,done,lock,bin,set,swp,wall,top_,res,grid];
const lightW=E('f',{zIndex:51,overflow:'hidden'});const light=wheelScreen(d,TH.light,D);add(lightW,light,statusBar(d,'#000'));add(wrap,lightW);const glow=E('a',{borderRadius:'50%',zIndex:50,boxShadow:'0 0 0 5px #FFE27A,0 0 26px 14px rgba(255,204,60,.75),0 0 70px 30px rgba(255,190,40,.35)'});add(wrap,glow);
const dot=E('a',{width:52,height:52,left:-26,top:-26,borderRadius:26,background:'rgba(255,255,255,.42)',border:'2px solid rgba(255,255,255,.95)',boxSizing:'border-box',boxShadow:'0 4px 16px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.18)',zIndex:90});const dotW=E('a',{left:0,top:0,zIndex:90});add(dotW,dot);add(wrap,dotW);
// ---------- places on the screen ----------
const R=d.w-st.edge.right,T0=st.edge.top+24;const at={card:{x:st.ox+.677*st.unit,y:st.cy},wheel:{x:st.ox+.5*st.unit,y:st.cy+140},sun:{x:R-24,y:T0},bin:{x:R-24-116,y:T0},clean:{x:st.box.x+st.box.w/2+39,y:d.h-st.edge.bottom-24-24},ccard:{x:st.ox+.662*st.unit,y:st.cy},del:{x:R-56,y:d.h-st.edge.bottom-27}};
// Aug 9 is a Sunday: the last column of its row.
at.day=(()=>{const b=cal.b,pad=(new Date(2026,7,1).getDay()+6)%7,i=pad+8,col=(b*.854-2*b*.052)/7;return{x:cal.cx+ .33*b,y:cal.cy-b*.29+b*.2+b*.078*(Math.floor(i/7)+.5)-b*.036}})();
// ---------- words ----------
const T1=LS?98:92,T2=LS?40:42,LX=W*.075,LW=W*.47;
function say(a,b,parent=root){const e=E('a t',{fontFamily:'Disp',whiteSpace:'normal',textAlign:LS?'left':'center',left:LS?LX:60,width:LS?LW:W-120});const l=E('',{fontSize:T1,fontWeight:600,letterSpacing:'-.035em',lineHeight:1.05,textWrap:'balance'}),s=E('',{fontSize:T2,fontWeight:500,letterSpacing:'-.015em',lineHeight:1.28,marginTop:LS?26:20,textWrap:'balance'});const ws=[];a.split(' ').forEach((w,i,z)=>{const x=span(w,{display:'inline-block',marginRight:i<z.length-1?'.24em':0});ws.push(x);add(l,x);if(i<z.length-1)l.append(document.createTextNode('\u200b'))});s.innerHTML=b;add(e,l,s);add(parent,e);
 return(t,t0,t1,low,dark)=>{if(!show(e,t>t0&&t<t1+.4))return;const hh=e.offsetHeight;e.style.top=(LS?H/2-hh/2:low?H*.885-hh/2:H*.125-hh/2)+'px';l.style.color=dark?'#fff':INK;s.style.color=dark?'rgba(255,255,255,.66)':GR;const o=sg(t,t1,t1+.35,inn);ws.forEach((x,i)=>{const k=sg(t,t0+i*.06,t0+i*.06+.65,out);x.style.opacity=k*(1-o);x.style.transform=`translateY(${(1-k)*T1*.4-o*16}px)`;x.style.filter=k<1||o>0?`blur(${(1-k)*9+o*5}px)`:'none'});const k=sg(t,t0+.3,t0+.95,out);s.style.opacity=k*(1-o);s.style.transform=`translateY(${(1-k)*18-o*16}px)`}}
const FACE=A?'your fingerprint':'Face ID';
const L=[
 [say('Pick a year','Scroll the books, then tap one.'),3.1,7.5,0],
 [say('Turn the pages','Swipe to change the month.'),7.9,11.1,0,1],
 [say('Tap a day','See every photo from it.'),11.4,14.9,0,1],
 [say('Clean up a month','Tap Clean Up at the bottom.'),15.4,17.1,1,1],
 [say('Drag right to delete','Scroll past what you want to keep.'),17.9,22.6,0],
 [say('Similar shots?','Tap the stack, star the best, drag the rest away.'),22.9,28.0,0],
 [say('You have the last word','Nothing is deleted until you tap '+(A?'Allow':'Delete')+'.'),29.0,31.9,1],
 [say('See what you freed','Every finished month gets its stamp.'),32.9,35.4,0],
 [say('Deleted by mistake?','Open the bin. Only you can unlock it.'),35.8,39.4,0],
 [say('Get it back',A?'Tick a photo and tap Recover, for up to 30 days.':'Recover it in Photos, for up to 30 days.'),39.7,42.7,A?0:1],
 [say('Prefer cards?','Turn on Swipe card cleanup in Settings.'),43.1,45.7,0],
 [say('Left keeps, right deletes','Swipe through the month.'),46.0,48.8,0],
 [say('Albums make themselves','Trips, people, subjects and duplicates.'),49.2,52.2,0,1],
 [say('Search in your own words','Runs on your phone, after one download of about 162 MB.'),52.6,57.3,0,1],
 [say('Keep it private','Lock Flipsy with '+FACE+'.'),57.7,60.1,0],
 [say('Light or dark','Tap the sun or the moon.'),60.4,62.8,0]];
// ---------- opening and closing cards ----------
const G=E('f',{zIndex:20});add(root,G);const IS=LS?300:380;const mkIcon=()=>{const b=E('a',{width:IS,height:IS,left:-IS/2,top:-IS/2});const r=IS*(A?.27:.2237);add(b,E('f',{borderRadius:r,boxShadow:'0 40px 80px rgba(0,0,0,.24),0 12px 26px rgba(0,0,0,.16)'}),ph(`icon/${OS}.png`,{inset:0,borderRadius:r}));const h=E('a',{left:W/2,top:H/2-(LS?150:190)});add(h,b);add(G,h);return h};
const ic=mkIcon();const big=(a,b)=>{const e=E('a t',{fontFamily:'Disp',left:0,right:0,textAlign:'center',top:H/2-(LS?150:190)+IS/2+(LS?44:60)});add(e,E('',{fontSize:LS?120:132,fontWeight:600,letterSpacing:'-.035em',color:INK,lineHeight:1.1},a),E('',{fontSize:LS?46:48,fontWeight:500,color:GR,letterSpacing:'-.02em',marginTop:14},b));add(G,e);return e};
const o1=big('Flipsy','How to use it'),o2=big('Flipsy','Your photos never leave your phone.');
// ---------- camera: [time, zoom, 't' top | 'b' bottom | 'c' centre] ----------
const K0=LS?H*.88/PH:H*.735/PH;const pose=(z,m)=>{const k=K0*z;if(LS){const x=W*.735;return m==='t'?{k,x,y:H*.08+PH*k/2}:m==='b'?{k,x,y:H*.92-PH*k/2}:{k,x,y:H/2}}const x=W/2;return m==='b'?{k,x,y:H*.785-PH*k/2}:{k,x,y:H*.225+PH*k/2}};
const Zt=LS?1.32:1.3;const CAM=[[0,1,'c'],[7.2,1,'c'],[7.9,Zt,LS?'c':'t'],[11.0,Zt,LS?'c':'t'],[11.7,Zt,LS?'c':'t'],[14.9,Zt,LS?'c':'t'],[15.5,Zt,'b'],[17.3,Zt,'b'],[18.0,1,'c'],[22.6,1,'c'],[23.2,LS?1.15:1.12,LS?'c':'t'],[28.4,LS?1.15:1.12,LS?'c':'t'],[29.1,Zt,'b'],[32.3,Zt,'b'],[33.0,1,'c'],[35.5,1,'c'],[36.2,Zt,'t'],[37.2,Zt,'t'],[37.9,1.0,'c'],[39.3,1.0,'c'],[39.9,A?1:Zt,A?'c':'b'],[42.6,A?1:Zt,A?'c':'b'],[43.2,Zt,'t'],[45.6,Zt,'t'],[46.2,1,'c'],[48.8,1,'c'],[49.5,Zt,LS?'c':'t'],[52.1,Zt,LS?'c':'t'],[52.7,Zt,'t'],[55.6,Zt,'t'],[56.3,1,'c'],[57.4,1,'c'],[58.0,Zt,LS?'c':'t'],[60.0,Zt,LS?'c':'t'],[60.6,1,'c'],[99,1,'c']];
const cam=t=>{let i=0;while(i<CAM.length-2&&CAM[i+1][0]<=t)i++;const[a,z0,m0]=CAM[i],[b,z1,m1]=CAM[i+1],g=sg(t,a,b,io),p=pose(z0,m0),r=pose(z1,m1);return{k:mix(p.k,r.k,g),x:mix(p.x,r.x,g),y:mix(p.y,r.y,g)}};
// Which screen is in front, and when it slides in. dir 1 = opens, -1 = goes back.
const NAV=[[0,home,0],[6.95,cal,1],[12.75,day,1],[14.95,cal,-1],[16.95,cle,1],[31.7,done,0],[35.45,home,-1],[37.0,lock,1],[38.9,bin,0],[42.75,set,1],[45.75,swp,1],[48.95,wall,1],[52.35,top_,0],[55.0,res,0],[55.75,grid,1],[57.4,set,1],[60.15,home,-1]];
// Touches: tap [t,x,y] or drag [t0,t1,x0,y0,x1,y1]
const P=(t,p)=>[t,t+.16,p.x,p.y,p.x,p.y,1];const u=st.unit;
const calY=cal.cy+cal.b*.1,sx=.2*u;
const fanAt=i=>({x:st.ox+cle.spots[i].x*u,y:st.cy+cle.spots[i].y*u});
const sweep=(t0,t1,p,dx)=>[t0,t1,p.x,p.y,p.x+dx,p.y];
const tg={l:st.edge.left+82,y:d.h-st.edge.bottom-26};
const setY=el=>{let y=0,e=el;while(e&&e!==set){y+=e.offsetTop;e=e.offsetParent}return y+el.offsetHeight/2};
[set].forEach(s=>s.w.style.display='');const y1=setY(set.r1),y2=setY(set.r2);const S2=Math.max(0,y2-d.h*.42);set.w.style.display='none';
const swX=d.w-24-18-26;
const TOUCH=[[3.75,4.35,at.wheel.x,at.wheel.y,at.wheel.x,at.wheel.y-190],[4.75,5.4,at.wheel.x,at.wheel.y-160,at.wheel.x,at.wheel.y+120],P(6.7,at.card),
 [8.4,8.95,d.w*.82,calY,d.w*.25,calY],[9.75,10.3,d.w*.82,calY,d.w*.25,calY],P(12.45,at.day),
 P(16.65,at.clean),sweep(18.4,19.05,at.ccard,.42*u),[19.75,20.25,at.ccard.x,at.ccard.y+150,at.ccard.x,at.ccard.y-110],sweep(21.1,21.7,at.ccard,.42*u),
 P(23.75,at.ccard),P(24.95,fanAt(1)),sweep(25.8,26.25,fanAt(0),.5*u),sweep(26.7,27.1,fanAt(2),.5*u),sweep(27.5,27.9,fanAt(3),.4*u),
 P(29.95,at.del),P(31.3,{x:d.w/2+(A?d.w/2-90:68),y:0}),P(36.7,at.bin),
 ...(A?[P(40.4,bin.cell),P(41.4,bin.btn)]:[P(41.2,bin.btn)]),P(44.4,{x:swX,y:y1}),
 sweep(46.7,47.15,{x:d.w*.55,y:st.cy-60},-.36*u),sweep(47.85,48.3,{x:d.w*.45,y:st.cy-60},.36*u),
 [49.9,50.7,d.w*.7,d.h*.62,d.w*.35,d.h*.36],[51.1,51.7,d.w*.35,d.h*.35,d.w*.55,d.h*.58],P(52.1,{x:tg.l,y:tg.y}),P(53.1,{x:d.w*.5,y:st.edge.top+88}),P(55.45,{x:st.edge.left+75,y:st.edge.top+260}),
 P(58.9,{x:swX,y:y2-S2}),P(61.2,at.sun)];
{const b=ask.yes;ask.style.display='';const r=TOUCH.find(x=>x[0]===31.3);let e=b,y=b.offsetHeight/2,x=b.offsetWidth/2;while(e&&e!==ask){y+=e.offsetTop;x+=e.offsetLeft;e=e.offsetParent}const bx=ask.children[1];if(!A)y-=bx.offsetHeight/2;r[2]=r[4]=x;r[3]=r[5]=y;ask.update(0)}
export function draw(t){
 // background follows what is on show
 const calC=sg(t,7.2,7.9,soft)*(1-sg(t,17.2,17.9,soft)),alb=sg(t,49.0,49.6,soft)*(1-sg(t,57.3,57.9,soft));
 let m=6+spring(t-8.75,.95,8)+spring(t-10.1,.95,8);
 back.style.background=calC>0?mixc2(BG,shade(bookColor(2026,m)),calC):mixc2(BG,'#000000',alb);
 // screens
 let n=0;while(n<NAV.length-1&&NAV[n+1][0]<=t)n++;const[a,cur,dir]=NAV[n],prev=n?NAV[n-1][1]:null,g=dir?sg(t,a,a+.42,x=>1-Math.pow(1-x,3.2)):sg(t,a,a+.32,soft);
 all.forEach(s=>show(s.w,s===cur||(s===prev&&g<1)));
 cur.w.style.zIndex=dir<0?1:2;cur.w.style.opacity=dir===0&&n?g:1;cur.w.style.transform=dir>0?`translateX(${(1-g)*100}%)`:dir<0?`translateX(${(g-1)*28}%)`:'none';
 if(prev&&g<1&&prev!==cur){prev.w.style.zIndex=dir<0?2:1;prev.w.style.opacity=1;prev.w.style.transform=dir>0?`translateX(${-g*28}%)`:dir<0?`translateX(${g*100}%)`:'none'}
 // home wheel
 let sc=0;sc=mix(0,2,spring(t-3.85,.95,7));if(t>4.75)sc=mix(sc,0,spring(t-4.85,.95,7));home.update(cl(sc,0,3));light.update(0);
 cal.update(m);
 // cleaning
 const drag=(t0,t1)=>.42*sg(t,t0,t1,soft);const out_=(e)=>sg(t,e,e+.55,x=>x);
 const g0=out_(19.05),g2=out_(21.7);let ds=null,pull=0;if(t>18.4&&t<19.05){ds={i:0,x:drag(18.4,19.05)}}else if(t>21.1&&t<21.7)ds={i:2,x:drag(21.1,21.7)};if(ds)pull=cl(ds.x/.24);if(t>=19.05&&t<19.4)pull=1-sg(t,19.05,19.35,lin);if(t>=21.7&&t<22.1)pull=1-sg(t,21.7,22,lin);
 const goneA=[g0>0?.42/1.1*.5+g0*(1-.19):0,0,g2>0?.19+g2*.81:0];
 const scr_=spring(t-19.85,.95,9);const fan=spring(t-23.95,.9,11)*(1-sg(t,28.35,28.65,io));
 const fg=[0,0,0,0];let fd=null;[[25.8,26.25,0,.5],[26.7,27.1,2,.5],[27.5,27.9,3,.4]].forEach(([p,e,i,x])=>{if(t>p&&t<e){fd={i,x:x*sg(t,p,e,soft)};pull=cl(fd.x/.24)}else if(t>=e){fg[i]=x/1.5+(1-x/1.5)*sg(t,e,e+.3,lin)+ (t>e+.3?1:0);if(t<e+.3)pull=1-sg(t,e,e+.3,lin)}});
 const cnt=(t>19.15)+(t>21.8)+(t>26.35)+(t>27.2)+(t>28);cle.solo(t>28.3);cle.update({scroll:cl(scr_,0,1),gone:goneA,drag:ds,fan,star:t>25.05?1:0,fgone:fg,fdrag:fd,pull,count:cnt,size:[0,3.1,6,8.5,11.1,13.6][cnt]});
 ask.update(sg(t,30.2,30.55,out)*(1-sg(t,31.45,31.7,lin)));
 done.update(sg(t,31.8,32.1,out),spring(t-32.5,.7,15),sg(t,33.1,33.8,io));
 lock.update(sg(t,37.5,37.8,out)*(1-sg(t,38.75,38.95,lin)),sg(t,38.2,38.5,soft));
 bin.update(A?sg(t,40.5,40.75,out)*(1-sg(t,41.6,41.8,lin)):0,A?sg(t,41.55,41.95,io):0);
 set.update(t>50?S2:0,sg(t,44.5,44.75,soft),t>50?sg(t,59.0,59.25,soft):0);
 // swipe cards
 {const s=swp,rw=s.roomw,ex=d.w/2+rw;let fr=0,dx=0,idx=0;[[46.7,-1],[47.85,1]].forEach(([p,s1],j)=>{const e=p+.75;if(t>=e){idx=j+1;fr=j+sg(t,e,e+.26,out);dx=0}else if(t>=p){idx=j;fr=j;dx=s1*(rw*.36*sg(t,p,p+.45,soft)+sg(t,p+.45,e,inn)*(ex-rw*.36))}});s.update(fr,dx,idx)}
 {const p=sg(t,49.9,51.0,out),r=sg(t,51.1,52.1,out);wall.update(190*p-90*r+(t-49)*3,330*p-250*r+(t-49)*4)}
 {const nT=Math.floor(QT.length*sg(t,53.4,54.7,lin));top_.type(QT.slice(0,nT),t>53.2&&(nT>0&&nT<QT.length||Math.floor(t*2.2)%2===0));top_.rows.style.opacity=1-sg(t,53.5,53.8,lin)}
 // light theme
 const th=sg(t,61.3,62.1,x=>1-Math.pow(1-x,2.4));show(lightW,th>0);show(glow,th>0&&th<1);if(th>0){const r=24+th*Math.hypot(d.w,d.h);lightW.style.clipPath=`circle(${r}px at ${at.sun.x}px ${at.sun.y}px)`;S(glow,{left:at.sun.x-r,top:at.sun.y-r,width:r*2,height:r*2})}
 stat.style.zIndex=50;
 // touch
 let td=null;for(const x of TOUCH)if(t>x[0]-.28&&t<x[1]+.26)td=x;if(show(dotW,!!td)){const[t0,t1,x0,y0,x1,y1,tap]=td;const p=sg(t,t0,t1,soft),on=sg(t,t0-.28,t0-.04,out)*(1-sg(t,t1,t1+.24,lin));dotW.style.transform=`translate(${mix(x0,x1,p)}px,${mix(y0,y1,p)}px) scale(${tap?mix(1.25,.82,sg(t,t0-.12,t0+.04,soft))*(1+.35*sg(t,t0+.06,t1+.24,out)):mix(1.25,.95,sg(t,t0-.2,t0,soft))})`;dotW.style.opacity=on}
 // camera
 const inP=spring(t-2.35,.9,6.5),outP=sg(t,62.75,63.35,inn);const k=cam(t);if(show(hold,t>2.3&&t<63.4)){hold.style.transform=`translate(${k.x}px,${k.y+(1-inP)*H*.95+outP*H*1.05}px) perspective(2400px) rotateX(${(1-cl(inP))*14}deg) scale(${k.k})`}
 L.forEach(([f,a0,b0,low,dk])=>f(t,a0,b0,low,dk));
 // cards
 if(show(G,t<2.9||t>63.0)){const e=t>50,z=e?t-63.2:t-.15;const f=spring(z,.72,8.5),lv=e?0:sg(t,2.15,2.7,inn);ic.style.opacity=sg(z,0,.2,lin)*(1-lv);ic.style.transform=`perspective(1400px) translateY(${-lv*H*.18}px) rotateY(${-88*(1-f)}deg) scale(${.82+.18*f})`;[[o1,!e,.65],[o2,e,63.7]].forEach(([el,v,s0])=>{if(!show(el,v))return;const kk=sg(t,s0,s0+.7,out);el.style.opacity=kk*(1-lv);el.style.transform=`translateY(${(1-kk)*40-lv*H*.18}px)`;el.style.filter=kk<1?`blur(${(1-kk)*9}px)`:'none'})}
}
function rgb(s){if(s[0]==='#')return[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));return s.match(/[\d.]+/g).map(Number)}
function mixc2(a,b,t){a=rgb(a);b=rgb(b);return`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],t)))})`}
function shade(s){return`rgb(${rgb(s).map(v=>Math.round(v*.62)).join(',')})`}
window.draw=draw;window.LEN=LEN;await document.fonts.ready;
await Promise.all([...new Set([...document.querySelectorAll('.ph')].map(e=>(e.style.backgroundImage.match(/^url\("(.*)"\)$/)||[])[1]).filter(Boolean))].map(u=>{const im=new Image;im.src=u;return im.decode().catch(()=>console.error('missing',u.slice(0,80)))}));
draw(0);window.ready=1;
