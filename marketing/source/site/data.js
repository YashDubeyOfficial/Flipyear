// Placeholder pictures until the stock photos arrive.
const PAL=[['#f6b26b','#a64d79'],['#76a5af','#0c343d'],['#ffd966','#cc4125'],['#93c47d','#274e13'],['#8e7cc3','#20124d'],['#6fa8dc','#073763'],['#e06666','#660000'],['#d5a6bd','#4c1130']];
const N=window.PHOTO_LIST?PHOTO_LIST.length:48;
const P=window.PHOTO_LIST?PHOTO_LIST.map(p=>p.src):Array.from({length:N},(_,i)=>{const[a,b]=PAL[i%8];return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x2=".6" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="${200+i*37%300}" cy="${200+i*53%200}" r="70" fill="#fff" opacity=".55"/><path d="M0 800L0 ${520+i*31%90}L180 430L330 560L460 470L600 600V800Z" fill="${b}"/></svg>`)});
const p=i=>P[((i%N)+N)%N];
