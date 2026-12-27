// Sample content. Files are in img/. Photo credits: CREDITS.txt
const l=k=>`img/l/${k}.webp`,p=k=>`img/p/${k}.webp`;
const year=(year,cover,a,b)=>({year,cover:l(cover),pages:[l(a),l(b)]});
export const YEARS=[
 year(2026,'261224','260809_1412','260609'),year(2025,'250614','251009_0928','250502'),year(2024,'241114_0901','241116_1216','240812'),
 year(2023,'230720','231012','230208'),year(2022,'221002','220215','220508'),year(2021,'210511','210814','210221')];
// All calendar photos sit in one picture, img/calendar.webp, 12 across and 8 down. month: {day: place in it}
const CAL={1:{2:0,3:1,12:2,15:3},2:{4:4,6:5,7:6,14:7,17:8,18:9},3:{7:10,9:11,11:12,14:13,19:14},4:{3:15,6:16,12:17,19:18,20:19,21:20},5:{14:21,15:22,16:23,17:24},6:{1:25,3:26,5:27,6:28,7:29,9:30,12:31,13:32,14:33,16:34,18:35,20:36,21:37,23:38,26:39,28:40},7:{1:41,2:42,3:43,4:44,5:45,8:46,9:47,11:48,12:49,14:50,16:51,17:52,18:53,19:54,21:55,22:56,24:57,25:58,28:59,30:60},8:{2:61,6:62,7:63,8:64,9:65,10:66,12:67,14:68,16:69,18:70,19:71,21:72,22:73,25:74,29:75},9:{4:76,6:77,14:78,17:79,19:80},10:{2:81,8:82,9:83,10:84,17:85},11:{12:86,18:87,20:88,21:89},12:{18:90,21:91,22:92,24:93}};
const at=i=>({backgroundImage:'url(img/calendar.webp)',backgroundSize:'1200% 800%',backgroundPosition:`${i%12/11*100}% ${Math.floor(i/12)/7*100}%`});
export const DAYS=Object.fromEntries(Object.entries(CAL).map(([m,d])=>[m,Object.fromEntries(Object.entries(d).map(([k,i])=>[k,at(i)]))]));
export const SWIPE=[['260701','July 1'],['260708','July 8'],['260816','August 16'],['260621','June 21'],['260904','September 4'],['260730','July 30'],['260420_1206','April 20'],['260806_0925','August 6']].map(([k,day])=>({src:l(k),day}));
export const SIMILAR=['260809_114113','260809_114116','260809_114119','260809_114122'].map(l);
// tag: which sample search finds the photo
const T={b:'260616 260607 260708 260728 260626 261222_1452',d:'260628 260618 260711 260906_103601',m:'260115 260714 260806_1004 260818 260809_1505',f:'260311 260319 260420_1206 261002'};
export const QUERIES=[['b','sunset at the beach'],['d','a dog outdoors'],['m','mountains with snow'],['f','spring flowers']];
const tag=k=>Object.keys(T).find(t=>T[t].split(' ').includes(k))||'';
export const GRID='260616 260115 260628 260311 260607 260218 260714 260708 260906_103601 260319 260806_1004 260603 260728 260618 260420_1206 260825 260818 260626 260711 260103 260809_1505 261002 261120 261222_1452 260609 260904 260421_1401 260514_1010'.split(' ').map(k=>({src:p(k),tag:tag(k)}));
export const WALL=[['260708','Beach','83 photos'],['260809_1505','Mountains','71 photos'],['260703','Dogs','46 photos'],['260514_1010','May 14 – 17','2026'],['260102_1151','Cats','31 photos'],['260420_1206','Flowers','38 photos'],['260616','Sunset','54 photos'],['251009_0928','Oct 9 – 12','2025'],['260218','Coffee','29 photos'],['260603','Night sky','12 photos'],['260904','Autumn','26 photos'],['241114_0901','Nov 14 – 17','2024'],['260609','Balloons','9 photos'],['260701','Canyon','22 photos']].map(([k,title,sub])=>({src:p('w'+k),title,sub}));
