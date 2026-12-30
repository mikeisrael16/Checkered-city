/* Время, расписание и движение. Всё вычисляется из часов города:
   одинаковое время = одинаковая картина у каждого зрителя. */
(function(){
const C=window.CITY, N=80;
const hash=(...a)=>{let h=2166136261;const s=a.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return (h>>>0)/4294967296;};
const DAY=86400;
/* «секунды города»: местное время, записанное как UTC */
const parse=s=>{const[d,t='00:00']=s.split(' ');return Date.parse(d+'T'+t+':00Z')/1000;};
const fmtTZ=new Intl.DateTimeFormat('en-GB',{timeZone:C.timezone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
let tzOff=0,tzAt=-1e9,skew=0;
function cityNow(){
  const ms=Date.now()+skew;
  if(Math.abs(ms-tzAt)>30000){const p={};for(const x of fmtTZ.formatToParts(new Date(ms)))p[x.type]=x.value;
    tzOff=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ms/1000)*1000;tzAt=ms;}
  return (ms+tzOff)/1000;
}
const wd=d=>new Date(d*DAY*1000).getUTCDay();
const founded=Math.floor(parse(C.founded)/DAY);

/* ---- места и стройка ---- */
const places={};
for(const p of C.places){p.t0=p.start?parse(p.start):-Infinity;p.t1=p.end?parse(p.end):-Infinity;p.gone=p.until?parse(p.until):Infinity;p.enclosed=['house','dorm','pvz','dance','sauna','music','library','psy','sawmill','wagon','mini','cabin','studio','shop','cafe'].includes(p.type);places[p.id]=p;}
for(const r of C.roads){r.t0=parse(r.start);r.t1=parse(r.end);}
const SHIFT=[[8,12],[13,17]];
function workSecs(a,b,any){let s=0;for(let d=Math.floor(a/DAY);d<=Math.floor(b/DAY);d++){if(wd(d)===C.restDay&&!any)continue;
  for(const[x,y]of SHIFT)s+=Math.max(0,Math.min(b,d*DAY+y*3600)-Math.max(a,d*DAY+x*3600));}return s;}
function progress(p,T){if(T>=p.gone)return -1;if(p.work&&T>=p.t0&&T<p.t1){p.wk??=p.work.map(w=>[parse(w[0]),Math.min(parse(w[1]),p.t1)]);let a=0,b=0;for(const[x,y]of p.wk){if(y<=x)continue;b+=y-x;a+=Math.max(0,Math.min(T,y)-x);}return Math.min(.999,a/(b||1));}if(T>=p.t1)return 1;if(T<p.t0)return -1;p.total??=workSecs(p.t0,p.t1,p.anyDay)||1;return Math.min(.999,workSecs(p.t0,T,p.anyDay)/p.total);}
const ready=(p,T)=>T>=p.t1;
function activeSites(T){const L=C.places.filter(p=>T>=p.t0&&T<p.t1),u=L.filter(p=>p.urgent);return u.length?u:L;}

/* ---- карта проходимости ---- */
const riverY=x=>15+2.6*Math.sin(x/8.5)+1.2*Math.sin(x/3.7+1);
const cost=new Float32Array(N*N).fill(2.1);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(Math.abs(y+.5-riverY(x+.5))<2.6)cost[y*N+x]=0;}
for(const r of C.roads)for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(cost[y*N+x])cost[y*N+x]=1;
for(const p of C.places){const s=p.size;for(let y=p.y;y<p.y+s;y++)for(let x=p.x;x<p.x+s;x++)cost[y*N+x]=p.enclosed?0:p.type==='nature'?2.1:6;}
function door(p){return [p.x+p.size*(p.type==='studio'?.5:.5),p.y+p.size+.5];}
const pathCache=new Map();
function route(a,b){ /* A* по клеткам */
  const k=a.map(v=>Math.floor(v)).join()+'>'+b.map(v=>Math.floor(v)).join();
  if(pathCache.has(k))return pathCache.get(k);
  const S=Math.floor(a[1])*N+Math.floor(a[0]),E=Math.floor(b[1])*N+Math.floor(b[0]);
  const g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),done=new Uint8Array(N*N);
  const ex=E%N,ey=(E/N)|0,h=i=>Math.hypot(i%N-ex,((i/N)|0)-ey);
  const open=[[h(S),S]];g[S]=0;
  while(open.length){let m=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[m][0])m=i;
    const i=open[m][1];open[m]=open[open.length-1];open.pop();if(done[i])continue;done[i]=1;if(i===E)break;
    const x=i%N,y=(i/N)|0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;
      const j=Y*N+X;if(done[j]||(!cost[j]&&j!==E))continue;if(dx&&dy&&(!cost[y*N+X]||!cost[Y*N+x]))continue;
      const c=g[i]+Math.hypot(dx,dy)*(cost[j]||2);if(c<g[j]){g[j]=c;from[j]=i;open.push([c+h(j),j]);}}}
  const out=[];let i=E;while(i!==-1&&i!==S){out.push([i%N+.5,((i/N)|0)+.5]);i=from[i];}
  out.reverse();pathCache.set(k,out);return out;
}

/* ---- точки внутри мест (локальные координаты). d: 0 к нам-влево, 1 к нам-вправо, 2 от нас-влево, 3 от нас-вправо ---- */
const ring=(cx,cy,r,n,o=0)=>Array.from({length:n},(_,i)=>{const a=o+i/n*6.283;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;return{x,y,d:face(cx-x,cy-y)};});
function face(dx,dy){const sx=dx-dy,sy=dx+dy;return sy>=-.01?(sx<0?0:1):(sx<0?2:3);}
const SPOTS={
  house:{sleep:[{x:.8,y:.75,bed:1},{x:1.35,y:.75,bed:1},{x:2.25,y:.65,bed:1}],
    eat:[{x:2.35,y:2.1,d:1,sit:1},{x:3.0,y:1.95,d:0,sit:1},{x:2.3,y:2.75,d:1,sit:1},{x:3.45,y:2.45,d:0,sit:1}],
    work:[{x:3.3,y:.75,d:0,sit:1}],rest:[{x:.75,y:2.55,d:1,sit:1},{x:.75,y:3.05,d:1,sit:1}],read:[{x:.75,y:2.8,d:1,sit:1},{x:1.6,y:1.9,d:1}],
    cook:[{x:3.35,y:1.5,d:3},{x:2.9,y:1.4,d:3},{x:1.7,y:2,d:0}],toys:[{x:1.6,y:3.2,d:1,floor:1},{x:1.8,y:2.5,d:0,floor:1}],
    any:[{x:1.8,y:1.8,d:0},{x:1.6,y:3.3,d:1},{x:1.9,y:2.6,d:1},{x:2.9,y:3.4,d:0},{x:2,y:3.4,d:3}]},
  dorm:{sleep:[{x:.8,y:.75,bed:1},{x:1.3,y:.75,bed:1},{x:2.3,y:.75,bed:1},{x:2.8,y:.75,bed:1}],
    eat:[{x:2.35,y:2.1,d:1,sit:1},{x:3.0,y:1.95,d:0,sit:1},{x:2.3,y:2.75,d:1,sit:1},{x:3.45,y:2.45,d:0,sit:1}],
    work:[{x:2.35,y:2.1,d:1,sit:1},{x:3.0,y:1.95,d:0,sit:1},{x:2.3,y:2.75,d:1,sit:1},{x:3.45,y:2.45,d:0,sit:1}],rest:[{x:.75,y:2.55,d:1,sit:1},{x:.75,y:3.05,d:1,sit:1},{x:1.7,y:2.0,d:1},{x:1.6,y:3.3,d:1}],
    read:[{x:.75,y:2.55,d:1,sit:1},{x:.75,y:3.05,d:1,sit:1},{x:2.35,y:2.1,d:1,sit:1},{x:3.0,y:1.95,d:0,sit:1}],cook:[{x:3.35,y:1.5,d:3},{x:2.9,y:1.4,d:3},{x:1.7,y:2,d:0},{x:1.9,y:3.2,d:0}],
    any:[{x:1.8,y:1.8,d:0},{x:1.6,y:3.3,d:1},{x:1.9,y:2.6,d:1},{x:2.9,y:3.4,d:0},{x:2,y:3.4,d:3},{x:3.3,y:3.2,d:0}]},
  wagon:{sleep:[{x:.65,y:.8,bed:1},{x:1.1,y:.8,bed:1},{x:1.75,y:.75,bed:1},{x:2.35,y:.75,bed:1}],
    eat:[{x:1.45,y:1.75,d:1,sit:1},{x:2.0,y:1.5,d:0,sit:1},{x:1.4,y:2.25,d:1,sit:1}],work:[{x:2.0,y:1.5,d:0,sit:1}],
    rest:[{x:1.45,y:1.75,d:1,sit:1},{x:2.0,y:1.5,d:0,sit:1},{x:1.4,y:2.25,d:1,sit:1}],read:[{x:1.45,y:1.75,d:1,sit:1},{x:2.0,y:1.5,d:0,sit:1},{x:1.4,y:2.25,d:1,sit:1}],cook:[{x:.8,y:2.2,d:0},{x:.7,y:1.8,d:2}],toys:[{x:1.0,y:2.35,d:1,floor:1}],
    any:[{x:.8,y:1.9,d:1},{x:1.1,y:2.4,d:1},{x:2.3,y:2.4,d:0},{x:1.5,y:2.5,d:0},{x:2.4,y:2,d:0}]},
  studio:{work:[{x:1.3,y:1.0,d:0,sit:1},{x:2.9,y:1.0,d:0,sit:1},{x:1.3,y:2.7,d:0,sit:1}],rest:[{x:4.1,y:1.2,d:0}],
    any:[{x:4.1,y:1.2,d:3},{x:3.4,y:2.9,d:1},{x:2.4,y:4.0,d:0},{x:3.5,y:4.1,d:0},{x:1.2,y:4.1,d:1},{x:4.2,y:3.4,d:0},{x:2.3,y:3.2,d:1},{x:4.3,y:2.3,d:2}]},
  shop:{sell:[{x:2.0,y:.95,d:0}],buy:[{x:1.6,y:2.2,d:3},{x:2.4,y:2.3,d:3},{x:3.2,y:2.4,d:3},{x:.9,y:2.6,d:2},{x:1.2,y:3.2,d:3},{x:2.1,y:3.1,d:1},{x:3.1,y:3.2,d:0}],any:[{x:2,y:3,d:0},{x:3.2,y:2.8,d:3}]},
  cafe:{sell:[{x:1.5,y:.95,d:0}],eat:[{x:.85,y:2.45,d:1,sit:1},{x:1.75,y:2.2,d:0,sit:1},{x:.9,y:2.95,d:1,sit:1},{x:2.45,y:2.95,d:1,sit:1},{x:3.4,y:2.7,d:0,sit:1}],any:[{x:2,y:1.9,d:3},{x:2.1,y:3.4,d:0}]},
  camp:{eat:[...ring(3,3,1.35,7,.4).map(s=>({...s,sit:1})),...ring(3,3,2.35,9,.2),...ring(3,3,3.25,12,.45),...ring(3,3,4.1,16,.2)],warm:[...ring(3,3,1.95,13,.1),...ring(3,3,3.0,14,.35),...ring(3,3,4.0,16,.1)],guitar:[...ring(3,3,1.35,7,.4).map(s=>({...s,sit:1})),...ring(3,3,2.35,9,.2),...ring(3,3,3.25,12,.45),...ring(3,3,4.1,16,.2)],party:[...ring(3,3,1.9,12,.1),...ring(3,3,2.9,15,.4),...ring(3,3,3.9,17,.15)],any:[...ring(3,3,2.1,13,.3),...ring(3,3,3.1,14,.05)]},
  playground:{play:[{x:2.6,y:3.6,d:0},{x:3.6,y:2.6,d:2},{x:1.6,y:3.9,d:1},{x:4.1,y:4.1,d:2}],ball:[{x:2.4,y:4.2,d:1},{x:3.5,y:3.5,d:2},{x:4.2,y:4.3,d:2},{x:3,y:2.7,d:0},{x:1.6,y:3.3,d:1}],any:[{x:3,y:3,d:0},{x:2.2,y:4,d:1}]},
  square:{warm:ring(3,3,1.95,13,.2),party:ring(3,3,2,13,.5),decorate:ring(3,3,1.5,13,.3),any:ring(3,3,2.3,13,.1)},
  well:{buy:[{x:.2,y:1.4,d:1},{x:.4,y:2,d:3},{x:1.6,y:1.9,d:3}],any:[{x:.3,y:1.7,d:1},{x:1.7,y:1.8,d:2}]},
  nature:{fish:[{x:.6,y:-.35,d:3},{x:1.7,y:-.35,d:3},{x:2.8,y:-.25,d:3},{x:3.9,y:-.1,d:3}],play:[{x:1,y:3,d:1},{x:3.4,y:1.6,d:0},{x:4,y:3.4,d:2}],ball:[{x:1.6,y:2.6,d:1},{x:3.2,y:2.2,d:0},{x:2.6,y:3.6,d:3},{x:3.8,y:3,d:2}],
    any:[{x:1,y:1.2,d:3},{x:2.2,y:.7,d:3},{x:3.3,y:1.4,d:0},{x:2.6,y:2.6,d:1},{x:1.2,y:2.8,d:1},{x:3.9,y:2.6,d:2}]},
  mini:{sleep:[{x:.53,y:.68,bed:1}],eat:[{x:1.35,y:.8,d:0,sit:1}],read:[{x:1.35,y:.8,d:0,sit:1}],work:[{x:1.35,y:.8,d:0,sit:1}],rest:[{x:1.35,y:.8,d:0,sit:1}],any:[{x:1.0,y:1.55,d:0},{x:.75,y:1.5,d:1}]},
  cabin:{sleep:[{x:.71,y:.76,bed:1}],eat:[{x:1.45,y:1.75,d:1,sit:1}],read:[{x:1.45,y:1.75,d:1,sit:1}],work:[{x:1.95,y:1.15,d:0,sit:1}],rest:[{x:1.95,y:1.15,d:0,sit:1}],any:[{x:1.2,y:2.3,d:1},{x:2.2,y:2.3,d:0},{x:1.4,y:1.2,d:1},{x:.9,y:2.1,d:1}]},
  pool:{warm:[...[0,1,2,3,4,5,6].map(i=>({x:.5+i*.8,y:.45,d:0})),...[0,1,2,3,4,5].map(i=>({x:.45,y:1.2+i*.8,d:1})),...[0,1,2,3,4,5].map(i=>({x:1.2+i*.8,y:5.6,d:2}))],party:[...[0,1,2,3,4,5,6].map(i=>({x:.5+i*.8,y:.45,d:0})),...[0,1,2,3,4,5].map(i=>({x:.45,y:1.2+i*.8,d:1})),...[0,1,2,3,4,5].map(i=>({x:1.2+i*.8,y:5.6,d:2})),...[0,1,2,3,4,5].map(i=>({x:5.6,y:1.2+i*.8,d:0})),...[0,1,2,3,4,5,6,7].map(i=>({x:-.4+i*.9,y:-.45,d:0})),...[0,1,2,3,4,5,6].map(i=>({x:-.5,y:.4+i*.9,d:1}))],any:[{x:.5,y:.5,d:1},{x:5.5,y:5.5,d:2},{x:.5,y:5.5,d:1},{x:3,y:.45,d:0}]},
  sauna:{rest:[{x:.6,y:.55,d:1,sit:1},{x:1.1,y:.55,d:1,sit:1},{x:1.6,y:.55,d:1,sit:1},{x:2.1,y:.55,d:1,sit:1},{x:.8,y:1.0,d:1,sit:1},{x:1.4,y:1.0,d:1,sit:1}],any:[{x:1.2,y:2.2,d:1},{x:1.8,y:2.3,d:0},{x:1.0,y:1.6,d:1}]},
  pvz:{sell:[{x:2.0,y:.95,d:0}],buy:[{x:1.6,y:2.2,d:3},{x:2.4,y:2.3,d:3},{x:1.2,y:2.6,d:2},{x:2.0,y:3.1,d:3},{x:1.4,y:3.4,d:1}],any:[{x:2,y:3,d:0},{x:3.2,y:2.4,d:3}]},
  music:{sing:[{x:1.4,y:1.6,d:0},{x:2.9,y:2.2,d:3},{x:3.7,y:2.5,d:2},{x:2.6,y:3.3,d:3},{x:3.5,y:3.6,d:2}],guitar:[{x:2.7,y:1.9,d:0,sit:1},{x:3.5,y:2.2,d:0,sit:1},{x:2.4,y:2.9,d:0,sit:1}],any:[{x:1.6,y:3.6,d:1},{x:3,y:4.1,d:0},{x:4.1,y:2.5,d:3}]},
  library:{read:[{x:1.6,y:1.8,d:0,sit:1},{x:2.3,y:1.8,d:0,sit:1},{x:1.6,y:2.85,d:3,sit:1},{x:2.3,y:2.85,d:3,sit:1},{x:3.2,y:2.8,d:0,sit:1},{x:3.2,y:3.85,d:3,sit:1}],any:[{x:1.2,y:.9,d:3},{x:2.6,y:.9,d:3},{x:3.9,y:1.2,d:3},{x:4.1,y:2.6,d:2}]},
  psy:{rest:[{x:1.1,y:1.45,d:0,sit:1},{x:2.7,y:2.3,d:2,sit:1}],any:[{x:1.6,y:2.9,d:1},{x:2.4,y:1.2,d:0}]},
  sawmill:{saw:[{x:2.6,y:2.9,d:3},{x:1.4,y:2.9,d:3},{x:3.6,y:2.6,d:2},{x:4.5,y:1.4,d:3}],any:[{x:2.9,y:4.6,d:0},{x:1.2,y:1.4,d:1},{x:5.0,y:3.0,d:2}]},
  dance:{dance:[1,2,3,4].flatMap(i=>[1.3,2.5,3.7].map(j=>({x:j,y:1+i*.82,d:i%2}))),any:[{x:4.1,y:1.4,d:3},{x:3.4,y:4.1,d:0},{x:1.2,y:4.1,d:1}]},
  stop:{arrive:[{x:-2.3,y:.75,d:1},{x:-1.1,y:1.15,d:0},{x:.1,y:1.6,d:1},{x:1.3,y:.9,d:0},{x:2.4,y:1.4,d:0},{x:-3.3,y:1.7,d:1},{x:-1.9,y:2.3,d:1},{x:-.6,y:2.6,d:0},{x:.9,y:2.4,d:1},{x:2.1,y:2.9,d:0},{x:-4.3,y:.9,d:1},{x:3.4,y:2.1,d:0},{x:-3.0,y:3.2,d:1},{x:1.2,y:3.4,d:0}],any:[{x:3.4,y:.7,d:0},{x:3.9,y:1.5,d:0},{x:3.0,y:1.9,d:0},{x:-3.6,y:1.2,d:1},{x:-4.2,y:.6,d:1},{x:-3.1,y:1.9,d:1},{x:4.8,y:1,d:0},{x:-4.9,y:1.5,d:1},{x:5.4,y:1.8,d:0},{x:-2.2,y:2.5,d:1},{x:2.2,y:2.6,d:0},{x:4.4,y:2.2,d:0},{x:-5.6,y:.7,d:1},{x:6,y:1,d:0},{x:-3.8,y:2.8,d:1},{x:3.6,y:3,d:0},{x:-6.4,y:1.6,d:1},{x:6.8,y:1.8,d:0},{x:-5,y:3.4,d:1},{x:5,y:3.5,d:0},{x:-1,y:3.8,d:1},{x:7.4,y:.6,d:0},{x:-7.2,y:.5,d:1},{x:0.4,y:4.2,d:0},{x:2.8,y:4.1,d:0},{x:-2.6,y:4.3,d:1}]},
};
/* как ведут себя во время занятия: поза, как часто бродят, чем заняты на прогулке */
const ACT={craft:{pose:'cook',roam:.15,side:['cook','think','clap']},dance:{pose:'dance',roam:.35,side:['dance','clap','jump','dance']},film:{pose:'phone',roam:.6,side:['phone','point','phone','think']},sing:{pose:'wave',roam:.3,side:['clap','wave','dance','wave']},yoga:{pose:'yoga',roam:.12,side:['yoga','stretch']},arrive:{pose:'stand',roam:.35,side:['wave','stand','phone','point']},greet:{pose:'wave',roam:.3,side:['wave','clap','wave']},sleep:{pose:'sleep',roam:0},eat:{pose:'eat',roam:.04},work:{pose:'type',roam:.16,side:['cup','think','stretch']},inspect:{pose:'point',roam:.75,side:['point','think','stand']},
  warm:{pose:'warm',roam:.3,side:['warm','stand','cup']},play:{pose:'wave',roam:.55,side:['wave','clap','stand']},ball:{pose:'kick',roam:.85,side:['kick','jump','kick']},walk:{pose:'stand',roam:.7,side:['stand','point','wave','phone']},
  rest:{pose:'sit',roam:.12,side:['cup','stretch']},read:{pose:'read',roam:.08,side:['stretch','cup']},cook:{pose:'cook',roam:.4,side:['cook','cup','stand']},toys:{pose:'toys',roam:.3,side:['jump','toys']},
  buy:{pose:'shop',roam:.6,side:['shop','think','point']},sell:{pose:'stand',roam:0},build:{pose:'hammer',roam:.6,side:['hammer','saw','hammer','shovel','point']},guitar:{pose:'clap',roam:.04},saw:{pose:'hammer',roam:.3,side:['saw','hammer','point']},
  fish:{pose:'fish',roam:.05},party:{pose:'dance',roam:.35,side:['dance','wave','clap','jump','cup']},decorate:{pose:'reach',roam:.6,side:['reach','point','clap']}};

/* ---- люди ---- */
const people=[];
C.residents.forEach((r,i)=>people.push({...r,n:i,resident:true,t0:parse(r.from)+(r.delay||0)}));
C.crew.forEach((r,i)=>people.push({...r,n:i,crew:true,family:'crew'+i,home:'wagon2',week:C.crewRoutine.week,rest:C.crewRoutine.rest,t0:parse(C.founded+' 08:00')}));
const byId={};for(const p of people){byId[p.id]=p;p.look.child=p.look.child||p.child;p.bedN=people.filter(q=>q.home===p.home).indexOf(p);p.bedB=p.firstHome?people.filter(q=>q.firstHome===p.firstHome).indexOf(p):0;p.lat=((hash(p.id,'lat')-.5)*.5);}
for(const e of C.events){e.a=parse(e.from);e.b=e.to?parse(e.to):e.a;}

function resolve(id,p,T){let q=id;for(let i=0;i<8;i++){
    if(q==='home'){q=p.firstHome&&!ready(places[p.home],T)?p.firstHome:p.home;continue;}
    if(q==='@site'){const s=activeSites(T);if(!s.length)return places.camp;return s[(p.n+Math.floor(T/7200))%s.length];}
    const pl=places[q];if(!pl)return places.camp;if(ready(pl,T))return pl;q=pl.fallback||'camp';}
  return places.camp;}

const segCache=new Map();
function segs(p,day){ /* занятия дня без учёта дороги */
  const k=p.id+day;if(segCache.has(k))return segCache.get(k);
  const list=(wd(day)===C.restDay?p.rest:p.week),D=day*DAY;let out=[];
  list.forEach((r,i)=>{const[h,m]=r[0].split(':').map(Number);let t=D+h*3600+m*60;
    if(i)t+=Math.round((hash(p.family,day,r[0])-.5)*420);
    out.push({t0:t,pid:r[1],act:r[2],text:r[3]});});
  out.forEach((s,i)=>s.t1=i<out.length-1?out[i+1].t0:D+DAY);
  for(const e of C.events){if(!e.place||e.b<=D||e.a>=D+DAY)continue;if(e.who!=='all'&&!e.who.includes(p.id))continue;
    const n=[];for(const s of out){if(s.t1<=e.a||s.t0>=e.b){n.push(s);continue;}if(s.t0<e.a)n.push({...s,t1:e.a});if(s.t1>e.b)n.push({...s,t0:e.b});}
    n.push({t0:Math.max(D,e.a),t1:Math.min(D+DAY,e.b),pid:e.place,act:e.act,text:e.text,event:e});out=n.sort((a,b)=>a.t0-b.t0);}
  out=out.filter(s=>s.t1>p.t0&&s.t1-s.t0>1);if(out.length&&out[0].t0<p.t0)out[0].t0=p.t0;
  for(let i=0;i<out.length;i++){const s=out[i];s.site=s.pid==='@site';s.place=resolve(s.pid,p,s.t0);
    if(s.site&&s.place.t1>s.t0&&s.place.t1<s.t1-1){out.splice(i+1,0,{...s,t0:s.place.t1});s.t1=s.place.t1;} /* достроили: идут на следующую стройку */
    if(s.site&&s.place.id==='camp'&&s.act==='build'){s.act='warm';s.text='Отдыхает у костра';}
    s.text=s.text.replace('{где}',s.place.where||'').replace('{стройка}',s.place.name);}
  segCache.set(k,out);if(segCache.size>600)segCache.delete(segCache.keys().next().value);return out;
}
const SLOT=52;
function spotFor(p,s,k){ /* где стоит человек в k-й отрезок занятия */
  const pl=s.place,A=ACT[s.act]||ACT.walk;
  if(s.site&&pl.id!=='camp'){ /* вокруг стройплощадки */
    const z=pl.size,per=[];for(const o of[.4,1.15])for(let i=0;i<4;i++){const f=(i+.5+(o>1?.5:0))/4.5;per.push([-o,z*f,1],[z*f,z+o,3],[z+o,z*(1-f),2]);}
    const c=per[(p.n*2+(p.resident?1:0)+Math.floor(hash(p.id,s.t0,k)*per.length))%per.length];const a=p.n*1.57;return{x:pl.x+c[0]+Math.cos(a)*.22,y:pl.y+c[1]+Math.sin(a)*.22,d:c[2],pose:A.side?A.side[Math.floor(hash(p.id,s.t0,k,'s')*A.side.length)]:A.pose};}
  const S=SPOTS[pl.type]||SPOTS.nature,own=S[s.act]||S.any,roam=k>0&&hash(p.id,s.t0,k)<A.roam;
  let o,pose=A.pose;
  if(s.act==='sleep')o=(S.sleep||S.any)[(pl.id===p.firstHome?p.bedB:p.bedN)%(S.sleep||S.any).length];
  else if(roam){const L=(s.act==='work'||s.act==='rest'||s.act==='eat'||s.act==='read'||!S[s.act])?S.any:own;o=L[Math.floor(hash(p.id,s.t0,k,'p')*L.length)];pose=A.side?A.side[Math.floor(hash(p.id,s.t0,k,'s')*A.side.length)]:A.pose;}
  else{const base=p.resident?(pl.type==='camp'?p.n+C.crew.length:s.act==='arrive'?p.arriveN||0:p.n):pl.type==='camp'?p.n:p.n+C.residents.length;o=own[base%own.length];}
  if(!o.sit&&!o.bed&&!o.floor){if(pose==='type')pose='think';if(pose==='sit')pose='stand';if(pose==='eat')pose='cup';if(pose==='read')pose='phone';if(pose==='toys')pose='jump';}
  if(o.floor&&pose!=='toys')pose='toys';
  if(s.act==='guitar')pose=p.id==='gena'?'guitar':hash(p.id,k)<.5?'clap':o.sit?'sit':'stand';
  if(o.sit&&!['type','eat','read','guitar','clap','sit','cup'].includes(pose))pose='sit';
  const w=o.bed||o.sit||o.floor?0:.3,a=(p.n+(p.crew?C.residents.length:0))*2.4;
  return{x:pl.x+o.x+Math.cos(a)*w,y:pl.y+o.y+Math.sin(a)*w,d:o.d||0,bed:o.bed,sit:o.sit,floor:o.floor,pose};
}
const inside=(x,y,T=-Infinity)=>{for(const p of C.places)if(p.enclosed&&T<p.gone&&x>=p.x&&x<p.x+p.size&&y>=p.y&&y<p.y+p.size)return p;return null;};
const speedOf=p=>p.family==='sht'?.62:.72+hash(p.id,'sp')*.12;
function poly(p,A,plA,B,plB){
  let pts=[[A.x,A.y]];
  if(plA!==plB||Math.hypot(A.x-B.x,A.y-B.y)>7){const a=plA.enclosed&&inside(A.x,A.y)?door(plA):[A.x,A.y],b=plB.enclosed&&inside(B.x,B.y)?door(plB):[B.x,B.y];
    if(a[0]!==A.x)pts.push(a);
    const mid=route(a,b).slice(0,-1).map(q=>[q[0]+p.lat,q[1]+p.lat*.7]);
    for(const q of mid)pts.push(q);
    if(b[0]!==B.x)pts.push(b);}
  pts.push([B.x,B.y]);
  /* сглаживание */
  if(pts.length>5){const q=pts.map(v=>v.slice());for(let i=2;i<pts.length-2;i++)q[i]=[(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4,(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4];pts=q;}
  const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return{pts,L,len:L[L.length-1]};
}
function along(P,d){let i=1;while(i<P.L.length-1&&P.L[i]<d)i++;const a=P.pts[i-1],b=P.pts[i],w=P.L[i]-P.L[i-1]||1,t=Math.min(1,Math.max(0,(d-P.L[i-1])/w));
  return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,d:face(b[0]-a[0],b[1]-a[1])};}
const travCache=new Map();
const ENTR={id:'entr',x:64,y:42,size:1,enclosed:false};
function prevSeg(p,s,day){const L=segs(p,day),i=L.indexOf(s);if(i>0)return L[i-1];const Y=segs(p,day-1);return Y.length?Y[Y.length-1]:null;}
function travel(p,s,depth=0){
  const k=p.id+'@'+s.t0;let t=travCache.get(k);if(t)return t;
  const pr=prevSeg(p,s,Math.floor((s.t0+1)/DAY));let A,plA;
  if(!pr){A=p.enter?{x:p.enter[0],y:p.enter[1]}:{x:ENTR.x,y:ENTR.y};plA=ENTR;}
  else{plA=pr.place; /* где человек был в последний миг прошлого занятия; сон обрывает цепочку */
    if(pr.act==='sleep'||depth>30)A=spotFor(p,pr,0);else A=posIn(p,pr,pr.t1-.01,depth+1);}
  t=poly(p,A,plA,spotFor(p,s,0),s.place);t.from=plA;t.A=A;travCache.set(k,t);if(travCache.size>900)travCache.delete(travCache.keys().next().value);return t;
}
const SOLID=[['camp',3,3,1.0],['square',3,3,.75],['well',1.1,.95,.8]];
/* состояние человека в момент T */
function stateOf(p,T){
  if(T<p.t0)return null;
  const L=segs(p,Math.floor(T/DAY));let s=null;for(const q of L)if(q.t0<=T&&T<q.t1){s=q;break;}if(!s)s=L[L.length-1];if(!s)return null;
  const r=posIn(p,s,T,0);
  /* огонь, ёлку и колодец обходим, а не проходим насквозь */
  for(const[id,cx,cy,R]of SOLID){const q=places[id];if(!q||T<q.t0)continue;const dx=r.x-q.x-cx,dy=r.y-q.y-cy,d=Math.hypot(dx,dy);if(d<R){const k=R/(d||1);r.x=q.x+cx+(d?dx*k:R);r.y=q.y+cy+dy*k;}}
  r.seg=s;r.place=s.place;r.inb=inside(r.x,r.y,T);
  r.text=r.moving?'Идёт: '+s.place.name:s.text;
  /* реплики */
  const es=s.event&&s.event.say;if(es){const u=T+p.n*29,q=Math.floor(u/19);if(u%19<6.5&&hash(p.id,q,'say')<.6)r.say=es[Math.floor(hash(p.id,q,'w')*es.length)];}else if(s.act!=='sleep'&&p.say){const u=T+p.n*37+(p.crew?19:0),q=Math.floor(u/41);if(u%41<6.5&&hash(p.id,q,'say')<.42)r.say=p.say[Math.floor(hash(p.id,q,'w')*p.say.length)];}
  return r;
}
function posIn(p,s,T,depth){
  const v=speedOf(p),el=T-s.t0,tr=travel(p,s,depth);let r;
  if(el<tr.len/v){r={...along(tr,el*v),pose:'walk',walking:true,moving:tr.len>3&&tr.from!==s.place};}
  else{const k=Math.floor(el/SLOT);
    const firstK=Math.ceil(tr.len/v/SLOT);const cur=k<firstK?0:k,prev=cur-1<firstK?0:cur-1;
    const B=spotFor(p,s,cur),A=spotFor(p,s,cur===0?0:prev);
    const d=Math.hypot(A.x-B.x,A.y-B.y),lt=el-cur*SLOT;
    if(cur&&d>.05&&lt<d/(v*.8)){const f=lt/(d/(v*.8));r={x:A.x+(B.x-A.x)*f,y:A.y+(B.y-A.y)*f,d:face(B.x-A.x,B.y-A.y),pose:'walk',walking:true};}
    else r={...B};}
  return r;
}
/* автобус: подъезжает к назначенному времени, стоит и уезжает на запад */
function bus(T){for(const b of C.buses||[]){const a=parse(b.at),l=parse(b.leave),v=3.2,x0=b.x-2.3;if(T<a-26||T>l+26)continue;
    const q=T<a?a-T:T>l?T-l:0,d=q<4?q*q*v/8:v*(q-2),x=T<a?x0+d:x0-d;if(x>82||x<-7)continue;return{x,y:41.35,moving:q>0,fade:Math.max(0,Math.min(1,(82-x)/4,(x+7)/5)),stop:q===0};}return null;}
/* ---- погода и свет ---- */
function weather(T){const b=Math.floor(T/(3*3600)),h=hash('w',b),m=new Date(T*1000).getUTCMonth();const cold=m===11||m<2;
  if(h<.5)return{id:'clear',name:'ясно',amt:0};if(h<.72)return{id:'cloud',name:'облачно',amt:0};
  const f=(T%(10800))/10800,amt=Math.min(1,f*8,(1-f)*8);return cold?{id:'snow',name:'снег',amt}:{id:'rain',name:'дождь',amt};}
function night(T){const h=(T%DAY)/3600;const sm=x=>x*x*(3-2*x),cl=x=>Math.max(0,Math.min(1,x));return h<12?1-sm(cl((h-5.7)/1.4)):sm(cl((h-16.5)/1.7));}
/* ---- лента ---- */
function news(T){const L=[];for(const e of C.events)if(e.news)L.push({t:e.a,x:e.news});
  for(const p of C.places){if(p.start&&!p.quiet){L.push({t:p.t0,x:'Началась стройка: '+p.name+'.',k:'b'});L.push({t:p.t1,x:'Построено: '+p.name+'.'+(p.vacancy?' Есть вакансия: '+p.vacancy+'.':''),k:'d'});}}
  for(const r of C.roads){L.push({t:r.t0,x:'Начали мостить: '+r.name+'.',k:'b'});L.push({t:r.t1,x:r.name+' готова.',k:'d'});}
  for(const p of people)if(p.resident)L.push({t:p.t0+60,x:'В город приехал новый житель: '+(p.nick||p.name)+'.',k:'p',who:p.id});
  return L.filter(n=>n.t<=T).sort((a,b)=>b.t-a.t);}
function setSkew(ms){skew=ms;tzAt=-1e9;}
window.SIM={bus,C,N,DAY,hash,parse,cityNow,setSkew,founded,places,progress,ready,activeSites,riverY,people,byId,stateOf,segs,weather,night,news,inside,wd,ACT};
})();
