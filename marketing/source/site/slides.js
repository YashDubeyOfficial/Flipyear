// One entry per store slot. Captures, when present, replace the rebuilt screens.
const LIGHT='#F5F5F7',INK='#1D1D1F',GREY='#86868B';
const D=DATA,CAP=window.CAPTURES||{};
const mk={wheel:(d,c)=>{const s=wheelScreen(d,c,D);s.update(1);return s},
 calendar:(d,c)=>{const s=calendarScreen(d,c,D);s.update(d.fold?D.flip||6.33:D.month||6);return s},
 swipe:(d,c)=>{const s=swipeScreen(d,c,D);s.update(0,-s.roomw*.24);return s},
 similar:(d,c)=>swipeScreen(d,c,{...D,swipe:D.similarDeck||D.swipe},{similar:1}),
 search:(d,c)=>gridScreen(d,c,D,D.query||'“sunset at the beach”',d.fold?D.resultsWide:D.results),
 albums:(d,c)=>albumsScreen(d,c,D),wall:(d,c)=>{const s=wallScreen(d,c,D);s.update(0,0);return s}};
const copy={wheel:['Your photos,','as books.'],calendar:['Every month,','a page.'],swipe:['Swipe left to keep.','Right to delete.'],similar:['Similar shots?','Keep the best one.'],search:['Describe it.','There it is.'],albums:['Albums that','sort themselves.'],wall:['Every album,','on one wall.'],theme:['Light or dark.','You choose.'],bin:['Deleted by mistake?','Open the bin.']};
const PHONE=['wheel','calendar','swipe','similar','wall','albums','theme'];
const IPH=['wheel','calendar','search','swipe','similar','wall','albums','theme','bin'];
const FOLD=['wheel','calendar','swipe','similar','wall','albums'];
const COVER=['wheel','calendar','swipe','similar','wall'];
export const SETS={
 'ios-6.9':{w:1320,h:2868,dev:'iphone',s:2.56,y:600,fs:132,ty:196,list:IPH},
 'ios-6.3':{w:1206,h:2622,dev:'iphone',s:2.34,y:548,fs:120,ty:180,list:IPH},
 'duo-inner':{w:2853,h:2007,dev:'duoIn',s:2.3,y:392,fs:142,ty:120,list:FOLD,one:1},
 'duo-outer':{w:1398,h:2034,dev:'duoOut',s:2.02,y:506,fs:122,ty:134,list:COVER},
 'play-phone':{w:1440,h:2560,dev:'s24',s:2.36,y:528,fs:132,ty:150,list:PHONE},
 'fold-inner-4x3':{w:2560,h:1920,dev:'foldIn',s:2.02,y:348,fs:128,ty:106,list:FOLD,one:1},
 'fold-inner-1x1':{w:2160,h:2160,dev:'foldIn',s:1.96,y:520,fs:140,ty:130,list:['wheel','calendar']},
 'fold-cover-10x16':{w:1500,h:2400,dev:'foldOut',s:2.34,y:520,fs:132,ty:150,list:COVER}};
export function slide(set,i){const c=SETS[set],k=c.list[i],dark=k==='wall';const el=E('a',{left:0,top:0,width:c.w,height:c.h,background:dark?'#000':LIGHT,overflow:'hidden'});
 const [a,b]=copy[k];const T=E('a t',{left:0,right:0,top:c.ty,textAlign:'center',fontSize:c.fs*(!c.one&&k==='swipe'?.86:k==='bin'?.88:1),fontWeight:600,letterSpacing:'-.035em',lineHeight:1.06,color:dark?'#F5F5F7':INK});
 if(c.one)T.innerHTML=`${a} <span style="color:${GREY}">${b}</span>`;else T.innerHTML=`${a}<br><span style="color:${GREY}">${b}</span>`;add(el,T);
 const put=(e,clip)=>{const box=E('a',{left:c.w/2-e.W*c.s/2,top:c.y,width:e.W,height:e.H,transformOrigin:'0 0',transform:`scale(${c.s})`});const sh=E('f',{borderRadius:DEV[c.dev].br,boxShadow:dark?'none':'0 30px 60px rgba(0,0,0,.16),0 8px 18px rgba(0,0,0,.10)'});add(box,sh,e);if(clip)e.style.clipPath=clip;add(el,box);return box};
 const cap=n=>CAP[c.dev]?.[n];
 if(k==='theme'){put(device(c.dev,mk.wheel,'dark',cap('wheel-dark')));const b2=put(device(c.dev,mk.wheel,'light',cap('wheel-light')),'polygon(50% -2%,103% -2%,103% 103%,50% 103%)');b2.children[0].remove()}
 else{put(device(c.dev,mk[k],'dark',cap(k)));
  // The open book, enlarged over the same spot on narrow screens.
  if(k==='calendar'&&!cap(k)&&!DEV[c.dev].fold){const d=DEV[c.dev],m=mk.calendar(d,TH.dark);const b=book(2026,m.b*1.24*c.s,D.months,TH.dark);b.update(D.flip||6.33);const e=device(c.dev,mk[k],'dark');S(b,{left:c.w/2-e.W*c.s/2+(d.bz+m.cx)*c.s,top:c.y+(d.by+m.cy)*c.s});add(el,b)}}
 return el}
