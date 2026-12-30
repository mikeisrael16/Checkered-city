/* Показ города: камера, рисование, карточки */
(function(){
const S=window.SIM,A=window.ART,{P,Rec,rng,INK,PAPER,WASH,WASH2}=A,{N,DAY,hash}=S,C=S.C;
const $=q=>document.querySelector(q),cv=$('#city'),g=cv.getContext('2d');
const night=document.createElement('canvas'),ng=night.getContext('2d');
let W=0,H=0,dpr=1,cam={x:0,y:0,z:1},follow=null,sel=null,offset=0,rate=1,base=0,baseReal=0,frozen=null;
const params=new URLSearchParams(location.search);
const now=()=>{if(frozen!==null)return frozen;const t=S.cityNow();return rate===1?t+offset:base+(t-baseReal)*rate;};

/* ---------- земля ---------- */
const CH=10,chunks=[];
const lotAt=(x,y,m=.6)=>C.places.find(p=>x>p.x-m&&x<p.x+p.size+m&&y>p.y-m&&y<p.y+p.size+m);
const roadAt=(x,y,m=.4)=>C.roads.some(r=>x>r.x-m&&x<r.x+r.w+m&&y>r.y-m&&y<r.y+r.h+m);
const inRiver=(x,y,m=0)=>Math.abs(y-S.riverY(x))<2.5+m;
for(let cy=0;cy<N;cy+=CH)for(let cx=0;cx<N;cx+=CH){const r=new Rec('ch'+cx+'_'+cy);
  for(let i=0;i<62;i++){const x=cx+r.r()*CH,y=cy+r.r()*CH,q=r.r();if(inRiver(x,y,.3)||roadAt(x,y,0)||lotAt(x,y,0))continue;const c=P(x,y);
    if(q<.66){for(let k=-1;k<2;k++)r.ln([c[0]+k*2.4,c[1]],[c[0]+k*4.4+r.r(),c[1]-5-r.r()*4],.75,'#7d828c',0);}
    else if(q<.8)r.el(c[0],c[1],2.6,1.6,PAPER,.8);
    else if(q<.9){r.ln(c,[c[0],c[1]-8],.8);for(let k=0;k<5;k++){const a=k*1.256;r.el(c[0]+Math.cos(a)*2.6,c[1]-9+Math.sin(a)*2.2,1.5,1.4,PAPER,.6);}}
    else r.path([c,[c[0]+7,c[1]-1.6],[c[0]+15,c[1]]],.6,WASH2);}
  chunks.push({cx,cy,r,c:P(cx+CH/2,cy+CH/2)});}
const river=new Rec('river');{const up=[],dn=[];for(let x=0;x<=N;x+=1){up.push(P(x,S.riverY(x)-2.4));dn.push(P(x,S.riverY(x)+2.4));}
  river.pl(up.concat(dn.slice().reverse()),'#f0f2f3',0);river.path(up,1.8);river.path(dn,1.8);
  for(let x=0;x<N;x+=.7){const a=P(x,S.riverY(x)+2.4),b=P(x,S.riverY(x)-2.4);river.ln(a,[a[0]+2,a[1]+5],.7);river.ln(b,[b[0]+1,b[1]+5],.7);}
  for(let i=0;i<40;i++){const x=river.r()*N,s=river.r()<.5?-1:1,y=S.riverY(x)+s*2.2,c=P(x,y);for(let k=0;k<4;k++)river.ln([c[0]+k*3,c[1]],[c[0]+k*3+(k-1.5)*1.6,c[1]-13-river.r()*8],.9);}}
const ridge=new Rec('ridge');{/* горы за картой */
  const R=ridge.r,mt=(c,h,w)=>{const t=[c[0]+(R()-.5)*w*.2,c[1]-h],l=[c[0]-w*.5,c[1]],r=[c[0]+w*.5,c[1]],m=[c[0]+w*.1,c[1]-h*.4];ridge.pl([l,[c[0]-w*.22,c[1]-h*.55],t,[c[0]+w*.2,c[1]-h*.62],r],PAPER,1.5);ridge.hatch([t,[c[0]+w*.2,c[1]-h*.62],r,[c[0]+w*.12,c[1]],m],1.15,7,.7);ridge.path([[t[0]-w*.07,t[1]+h*.16],[t[0]-w*.02,t[1]+h*.24],[t[0]+w*.03,t[1]+h*.17],[t[0]+w*.08,t[1]+h*.25]],1);};
  for(let i=0;i<N;i+=3.4){mt(P(i,-3.5-R()*2),110+R()*130,190+R()*90);}for(let i=2;i<N;i+=3.4){mt(P(-3.5-R()*2,i),110+R()*130,190+R()*90);}}
/* деревья */
const trees=[];{const r=rng('forest');for(let i=0;i<2600;i++){const x=r()*N,y=r()*N,dx=(x-41)/27,dy=(y-43)/19,d=Math.sqrt(dx*dx+dy*dy),dens=Math.max(.018,Math.min(.62,(d-.85)*1.1))*(.55+.6*Math.sin(x*.5+2)*Math.sin(y*.43));
  const k=Math.floor(r()*S.N),q=r();if(q>dens||inRiver(x,y,.5)||roadAt(x,y,.7))continue;const l=lotAt(x,y,1.1);if(l&&!(l.t0>-1e11))continue;
  if(trees.some(t=>Math.abs(t.x-x)<.8&&Math.abs(t.y-y)<.8))continue;trees.push({x,y,rec:A.TREES[k%A.TREES.length],key:x+y,cut:l?l.t0:Infinity,ph:r()*6});}}
const lamps=[];for(let x=17;x<65;x+=6)lamps.push({x,y:40.75,r:C.roads[0]});
/* тропинки и мостовая */
const roadCache=new Map();
function roadRec(r,k){const key=r.name+Math.round(k*30);if(roadCache.has(key))return roadCache.get(key);const R=new Rec(r.name),H0=r.w>r.h,L=H0?r.w:r.h,u=H0?r.h:r.w,q=(a,b)=>H0?P(r.x+a,r.y+b):P(r.x+b,r.y+a),pv=k<0?0:Math.round(k*30)/30*L;
  const back=(a)=>H0?L-a:a; if(pv>0){const a0=H0?L-pv:0,a1=H0?L:pv;R.pl([q(a0,0),q(a1,0),q(a1,u),q(a0,u)],WASH,0);R.ln(q(a0,0),q(a1,0),1.8);R.ln(q(a0,u),q(a1,u),1.8);R.ln(q(a0,.14),q(a1,.14),.7);R.ln(q(a0,u-.14),q(a1,u-.14),.7);for(let a=a0+.4;a<a1-.5;a+=1.2)R.pl([q(a,u/2-.05),q(a+.6,u/2-.05),q(a+.6,u/2+.05),q(a,u/2+.05)],PAPER,.8);}
  const s0=H0?0:pv,s1=H0?L-pv:L;for(const b of[u*.28,u*.72])for(let a=s0;a<s1-.4;a+=.5)if(R.r()<.8)R.ln(q(a,b+(R.r()-.5)*.12),q(a+.4,b+(R.r()-.5)*.12),1,'#7d828c');
  for(let i=0;i<(s1-s0)*3;i++){const c=q(s0+R.r()*(s1-s0),R.r()*u);R.ln(c,[c[0]+2,c[1]],1,WASH2);}
  roadCache.set(key,R);return R;}
/* здания */
const bCache=new Map();
function ext(p,k){const b=k>=1?99:Math.floor(k*36),key=p.id+b;if(bCache.has(key))return bCache.get(key);for(const q of bCache.keys())if(q.startsWith(p.id)&&/^\d+$/.test(q.slice(p.id.length)))bCache.delete(q);
  const r=new Rec('b'+p.id);if(b===99)A.EXT[p.type](r,p);else A.construction(r,p,b/36+.001);bCache.set(key,r);return r;}
const inner=new Map(),interior=p=>{if(!inner.has(p.id))inner.set(p.id,A.interior(p));return inner.get(p.id);};
const openC=new Map();
function openObjs(p,k,T){const deco=p.type==='square'&&T>=S.parse(C.treeLights),tree=p.type==='square'&&T>=S.parse(C.treeAt),b=k>=1?20:Math.floor(k*20),key=p.id+b+deco+tree;if(!openC.has(key)){const L=A.OPEN[p.type](p,b/20,{deco,tree});openC.set(key,{L,gr:A.ground(p,b/20),deco});}return openC.get(key);}
let signRec=null,signN=-1;
function sign(n){if(n!==signN){signN=n;const r=signRec=new Rec('sign');for(const x of[-44,44])r.ln([x,4],[x,-58],3.4);r.pl([[-62,-66],[62,-66],[62,-22],[-62,-22]],PAPER,2);r.txt('Город в Клетку',[0,-52],[1,0],[0,1],20,INK,'Caveat');r.txt('жителей: '+n,[0,-33],[1,0],[0,1],13);}return signRec;}

/* ---------- кот Клякса ---------- */
function catAt(T){const q=Math.floor(T/95),pts=[[28.6,54.6],[31.4,52],[33.8,49.6],[26.5,48.9],[35.8,42.6],[30.7,49.2],[38.5,42.7],[27.2,55]],f=i=>pts[Math.floor(hash('cat',i)*pts.length)],a=f(q-1),b=f(q),d=Math.hypot(a[0]-b[0],a[1]-b[1]),t=Math.min(1,(T-q*95)/(d/.9+.01));return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,walk:t<1,fl:(b[0]-a[0])-(b[1]-a[1])<0};}

/* ---------- кадр ---------- */
let hits=[],peopleNow=[],lastUI=0,openA={};
function resize(){dpr=Math.min(3,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';night.width=Math.ceil(W/3);night.height=Math.ceil(H/3);}
const toS=(x,y)=>[(x-cam.x)*cam.z+W/2,(y-cam.y)*cam.z+H/2];
function frame(){
  const T=now(),ph=T%100000,Z=cam.z,SS=Z*dpr,nl=S.night(T),we=S.weather(T);
  peopleNow=S.people.map(p=>({p,s:S.stateOf(p,T)})).filter(o=>o.s);
  if(follow){const o=peopleNow.find(o=>o.p.id===follow);if(o){const c=P(o.s.x,o.s.y),ty=c[1]-20+(sheetH()/2)/Z;cam.x+=(c[0]-cam.x)*.12;cam.y+=(ty-cam.y)*.12;}}
  const vx0=cam.x-W/2/Z,vx1=cam.x+W/2/Z,vy0=cam.y-H/2/Z,vy1=cam.y+H/2/Z,vis=(c,m)=>c[0]>vx0-m&&c[0]<vx1+m&&c[1]>vy0-m*.6&&c[1]<vy1+m;
  g.setTransform(1,0,0,1,0,0);g.fillStyle=PAPER;g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(SS,0,0,SS,cv.width/2-cam.x*SS,cv.height/2-cam.y*SS);g.lineCap=g.lineJoin='round';
  /* клетка */
  const st=Z<.42?32:16;g.beginPath();for(let x=Math.floor(vx0/st)*st;x<vx1;x+=st){g.moveTo(x,vy0);g.lineTo(x,vy1);}for(let y=Math.floor(vy0/st)*st;y<vy1;y+=st){g.moveTo(vx0,y);g.lineTo(vx1,y);}g.strokeStyle='#cfdbe6';g.lineWidth=Math.min(1,.8/Z);g.stroke();
  ridge.put(g,0,0,SS);river.put(g,0,0,9);
  /* рябь */
  g.beginPath();for(let i=0;i<150;i++){const x=(hash('wv',i)*N+T*.12)%N,y=S.riverY(x)+(hash('wy',i)-.5)*3.6,c=P(x,y);if(!vis(c,30))continue;const l=8+hash('wl',i)*10;g.moveTo(c[0]-l,c[1]);g.quadraticCurveTo(c[0]-l/2,c[1]-3-Math.sin(T*2+i),c[0],c[1]);g.quadraticCurveTo(c[0]+l/2,c[1]+3,c[0]+l,c[1]);}g.strokeStyle='#8f95a0';g.lineWidth=.9;g.stroke();
  for(const c of chunks)if(vis(c.c,360))c.r.put(g,0,0,SS>1.05?9:SS);
  for(const r of C.roads)if(T>r.t0-1e9)roadRec(r,S.progress(r,T)).put(g,0,0,9);
  /* предметы */
  const L=[],lights=[];hits=[];
  for(const t of trees)if(T<t.cut){const c=P(t.x,t.y);if(vis(c,60))L.push({key:t.key,f:()=>t.rec.put(g,c[0],c[1],SS)});}
  for(const l of lamps){const k=S.progress(l.r,T);if(k>=1||(k>0&&l.x>l.r.x+l.r.w*(1-k))){const c=P(l.x,l.y);if(vis(c,90)){L.push({key:l.x+l.y,f:()=>A.LAMP.put(g,c[0],c[1],SS)});lights.push([c[0],c[1]-40,120,.95]);}}}
  {const c=P(65.2,44.2);if(vis(c,100))L.push({key:109.4,f:()=>sign(S.people.filter(p=>p.resident&&p.t0<=T).length).put(g,c[0],c[1],SS)});lights.push([c[0],c[1]-40,90,.7]);}
  for(const p of C.places){const k=S.progress(p,T);if(k<0||p.type==='nature')continue;const c0=P(p.x,p.y),cc=P(p.x+p.size/2,p.y+p.size/2);if(!vis(cc,p.size*46+60))continue;
    const top=p.enclosed?(A.MZ[p.type].h+A.MZ[p.type].rh)*34*Math.max(.3,k):20;hits.push({b:p,k,x:cc[0],y:cc[1]-top*.4,w:p.size*25,h:p.size*13+top*.5});
    if(p.enclosed){
      if(k<1){const r=ext(p,k);L.push({key:p.x+p.y+p.size,f:()=>r.put(g,c0[0],c0[1],SS)});continue;}
      const ins=peopleNow.filter(o=>o.s.inb===p),want=ins.length&&(Z>.62||sel===p.id)?1:0;openA[p.id]=(openA[p.id]??want)+(want-(openA[p.id]??want))*.14;const a=openA[p.id];
      const awake=ins.some(o=>o.s.seg.act!=='sleep');if(ins.length){lights.push([cc[0],cc[1]-18,p.size*(awake?42:30),awake?.96:.62]);}
      L.push({key:p.x+p.y+p.size,f:()=>{
        if(a>.02){const I=interior(p);I.back.put(g,c0[0],c0[1],SS);const M=I.items.map(i=>({key:i.key,f:()=>i.rec.put(g,c0[0],c0[1],SS)}));for(const o of ins)M.push({key:o.s.x-p.x+o.s.y-p.y+(o.s.bed?.6:0),f:()=>drawP(o,T,ph)});M.sort((x,y)=>x.key-y.key);for(const m of M)m.f();I.front.put(g,c0[0],c0[1],SS);}
        if(a<.98){g.globalAlpha=1-a;ext(p,1).put(g,c0[0],c0[1],SS);g.globalAlpha=1;
          if(ins.length&&p.type!=='studio'&&p.type!=='shop'&&nl<.98||ins.length)smoke(c0,p,T,1-a);}
      }});
    }else{const o=openObjs(p,k,T);o.gr.put(g,c0[0],c0[1],SS>1.05?9:SS);for(const q of o.L){const c=P(p.x+q.x,p.y+q.y);L.push({key:p.x+p.y+q.key,f:()=>q.rec.put(g,c[0],c[1],SS)});}
      if(p.type==='pool'&&k>=1){const s=p.size;L.push({key:p.x+p.y+s*.5,f:()=>{g.strokeStyle=INK;g.lineWidth=.8;for(let i=0;i<11;i++){const q=(T*.12+i/11)%1,c=P(p.x+.9+hash('st',i)*(s-1.8),p.y+.9+hash('sy',i)*(s-1.8),-.15);g.globalAlpha=(1-q)*.75*(q<.15?q/.15:1);g.fillStyle=PAPER;g.beginPath();g.arc(c[0]+Math.sin(T*.8+i)*4*q,c[1]-q*60,3+q*9,0,6.29);g.fill();g.stroke();}g.globalAlpha=1;}});}
      if(p.type==='camp'){const hr=(T%DAY)/3600,burn=hr>6.4&&hr<22.3;const c=P(p.x+3,p.y+3);L.push({key:p.x+p.y+6.02,f:()=>fire(c,T,burn)});if(burn)lights.push([c[0],c[1]-12,170+Math.sin(T*9)*5+Math.sin(T*23)*3,1]);else lights.push([c[0],c[1],50,.5]);}
      if(o.deco){const c=P(p.x+3,p.y+3);lights.push([c[0],c[1]-70,190,1]);L.push({key:p.x+p.y+6.02,f:()=>{for(let i=0;i<14;i++)if((Math.floor(T*2)+i)%3===0){const a=hash('fl',i)*6.28,y=-30-hash('fy',i)*120,x=Math.cos(a)*(52*(1+(y+30)/150));star(c[0]+x,c[1]+y,5);}}});const age=T-S.parse(C.treeLights),k=Math.min(1,age/5),sy=c[1]-201;lights.push([c[0],sy,60+120*k,1]);L.push({key:p.x+p.y+6.03,f:()=>bigStar(c[0],sy,T,age)});}}
  }
  {const b=S.bus(T);if(b){const c=P(b.x,b.y);if(vis(c,260)){const y=c[1]+(b.moving?Math.sin(T*17)*.8:0);L.push({key:b.x+b.y+1.35,f:()=>{g.globalAlpha=b.fade;A.BUS.put(g,c[0],y,SS);g.globalAlpha=1;}});const m=P(b.x+2.3,b.y+1.4);lights.push([m[0],m[1]-25,150,.95*b.fade]);const f=P(b.x-1.6,b.y+.7);lights.push([f[0],f[1]-6,95,.9*b.fade]);}}}
  for(const o of peopleNow){if(o.s.inb)continue;const c=P(o.s.x,o.s.y);if(vis(c,40))L.push({key:o.s.x+o.s.y,f:()=>drawP(o,T,ph)});if(o.s.moving)lights.push([c[0],c[1]-10,46,.6]);}
  const ct=catAt(T),cc=P(ct.x,ct.y);if(vis(cc,30)){L.push({key:ct.x+ct.y,f:()=>{g.save();g.translate(cc[0],cc[1]);A.cat(g,ph,ct.walk,ct.fl);g.restore();}});hits.push({cat:1,x:cc[0],y:cc[1]-6,w:14,h:12});}
  L.sort((a,b)=>a.key-b.key);for(const o of L)o.f();
  birds(T,nl);
  /* ночь */
  if(nl>.01){const k=1/3;ng.setTransform(1,0,0,1,0,0);ng.globalCompositeOperation='source-over';ng.clearRect(0,0,night.width,night.height);ng.fillStyle='rgba(36,42,68,'+.5*nl+')';ng.fillRect(0,0,night.width,night.height);ng.globalCompositeOperation='destination-out';
    for(const[x,y,r,a]of lights){const s=toS(x,y),R=r*Z*k;if(s[0]*k<-R||s[0]*k>night.width+R||s[1]*k<-R||s[1]*k>night.height+R)continue;const q=ng.createRadialGradient(s[0]*k,s[1]*k,0,s[0]*k,s[1]*k,R);q.addColorStop(0,'rgba(0,0,0,'+a+')');q.addColorStop(.5,'rgba(0,0,0,'+a*.7+')');q.addColorStop(1,'rgba(0,0,0,0)');ng.fillStyle=q;ng.beginPath();ng.arc(s[0]*k,s[1]*k,R,0,6.29);ng.fill();}
    g.setTransform(1,0,0,1,0,0);g.drawImage(night,0,0,cv.width,cv.height);}
  g.setTransform(dpr,0,0,dpr,0,0);sky(T,we,nl);fireworks(T);labels(T);
  if(window.SND){const b=S.bus(T),cp=S.places.camp,hr=(T%DAY)/3600;SND.tick({nl,Z,W,H,ph,cam,P,toS:(x,y)=>toS(x,y),people:peopleNow,openA,riverY:S.riverY,camp:P(cp.x+3,cp.y+3),burn:hr>6.4&&hr<22.3,bus:b&&{...b,sx:P(b.x+2,b.y)[0],sy:P(b.x+2,b.y)[1],key:Math.round(b.x0||0)+'_'+Math.floor(T/3600)}});}
  if(performance.now()-lastUI>500){lastUI=performance.now();ui(T,we);}
}
function drawP(o,T,ph){const{p,s}=o,c=P(s.x,s.y);g.save();
  if(s.pose==='sleep'&&s.bed){const b=P(s.x,s.y-.12,.5);g.translate(b[0],b[1]);A.person(g,p.look,{pose:'sleep',ph,d:1});g.restore();for(let i=0;i<3;i++){const q=(ph*.35+i/3)%1;g.globalAlpha=(1-q)*.9;g.font=(6+q*6)+'px Neucha';g.fillStyle=INK;g.fillText('z',b[0]+7+q*11,b[1]-7-q*20);}g.globalAlpha=1;hits.push({p,x:b[0],y:b[1],w:11,h:11});o.top=[b[0],b[1]-12];return;}
  g.translate(c[0],c[1]+(s.sit?2:0));const h=A.person(g,p.look,{pose:s.pose,ph:ph+p.n*1.7,d:s.d,sit:s.sit,out:!s.inb,talk:!!s.say,bag:s.seg.act==='arrive'});g.restore();o.top=[c[0],c[1]-h-5];hits.push({p,x:c[0],y:c[1]-h/2,w:13,h:h/2+7});}
function bigStar(x,y,T,age){const k=Math.min(1,age/1.5),b=Math.max(0,1-age/4);g.save();g.translate(x,y);g.strokeStyle=INK;g.lineCap='round';
  for(let i=0;i<10;i++){const a=i*.628+T*.15,l=(12+5*Math.sin(T*3+i*1.7))*k+b*40;g.lineWidth=i%2?1:1.6;g.beginPath();g.moveTo(Math.cos(a)*17,Math.sin(a)*17);g.lineTo(Math.cos(a)*(17+l),Math.sin(a)*(17+l));g.stroke();}
  if(b>0){g.globalAlpha=b;g.lineWidth=2;g.beginPath();g.arc(0,0,18+(1-b)*70,0,6.29);g.stroke();g.globalAlpha=1;}
  const R=(8+6*k)*(1+.06*Math.sin(T*4));g.beginPath();for(let i=0;i<10;i++){const a=-1.5708+i*.6283,q=i%2?R*.45:R;g.lineTo(Math.cos(a)*q,Math.sin(a)*q);}g.closePath();g.fillStyle='#fffef2';g.fill();g.lineWidth=1.8;g.stroke();g.restore();}
function star(x,y,r){g.beginPath();for(let i=0;i<4;i++){const a=i*.785;g.moveTo(x-Math.cos(a)*r,y-Math.sin(a)*r);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.strokeStyle=INK;g.lineWidth=1;g.stroke();}
function smoke(c0,p,T,a){const t={house:p.style===1?[2.8,1.1,3.1]:[1.2,1.2,3.3],wagon:[.69,.79,2.1],cafe:[1.2,1.2,2.95],sauna:[.94,.94,2.6],dorm:p.style===1?[2.8,1.1,3.1]:[1.2,1.2,3.3],mini:[.57,.57,1.65],cabin:[.94,.94,2.6]}[p.type];if(!t)return;const c=P(...t);g.strokeStyle=INK;g.lineWidth=.9;for(let i=0;i<5;i++){const q=(T*.12+i/5)%1;g.globalAlpha=a*(1-q)*.8;g.fillStyle=PAPER;g.beginPath();g.arc(c0[0]+c[0]+q*26+Math.sin(T+i*2)*3*q,c0[1]+c[1]-4-q*52,3+q*8,0,6.29);g.fill();g.stroke();}g.globalAlpha=1;}
function fire(c,T,on){if(on){const b=Math.floor(T*9);for(const[w,h,f]of[[10,32,PAPER],[6,20,WASH],[3,11,PAPER]]){const a=hash('f',b,w)*6-3,d=hash('g',b,w)*7;g.beginPath();g.moveTo(c[0]-w,c[1]-2);g.bezierCurveTo(c[0]-w*1.3,c[1]-h*.5,c[0]-w*.2+a,c[1]-h*.5,c[0]+a,c[1]-h-d);g.bezierCurveTo(c[0]+w*.3+a,c[1]-h*.6,c[0]+w*1.4,c[1]-h*.45,c[0]+w,c[1]-2);g.closePath();g.fillStyle=f;g.fill();g.strokeStyle=INK;g.lineWidth=1.3;g.stroke();}
    g.fillStyle=INK;for(let i=0;i<6;i++){const q=(T*.5+i/6)%1;g.globalAlpha=1-q;g.fillRect(c[0]+Math.sin(i*9+T*2)*9,c[1]-30-q*45,1.5,1.5);}g.globalAlpha=1;}}
function birds(T,nl){if(nl>.6)return;for(let f=0;f<2;f++){const per=70+f*33,q=(T%per)/per,k=Math.floor(T/per),y0=hash('b',k,f)*1400+400,x=-1900+q*3900;g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();for(let i=0;i<5;i++){const bx=x-Math.abs(i-2)*22,by=y0+(i-2)*20+q*200,w=Math.sin(T*9+i)*4;g.moveTo(bx-8,by-3-w);g.quadraticCurveTo(bx-3,by-4,bx,by);g.quadraticCurveTo(bx+3,by-4,bx+8,by-3-w);}g.stroke();}}
function sky(T,we,nl){if(!we.amt)return;const n=Math.round(W*H/5200*we.amt);const ox=cam.x*cam.z*.6,oy=cam.y*cam.z*.6,m=(a,b)=>((a%b)+b)%b;
  if(we.id==='snow'){g.fillStyle=PAPER;g.strokeStyle=nl>.5?'#dfe3ea':'#8b919c';g.lineWidth=1;g.beginPath();for(let i=0;i<n;i++){const s=1.3+hash('s',i)*2,x=m(hash('sx',i)*W*3+Math.sin(T*.7+i)*14-ox,W),y=m(hash('sy',i)*H*3+T*(22+s*9)-oy,H);g.moveTo(x+s,y);g.arc(x,y,s,0,6.29);}g.fill();g.stroke();}
  else{g.strokeStyle=nl>.5?'#cfd5df':'#7d8490';g.lineWidth=1;g.beginPath();for(let i=0;i<n;i++){const x=m(hash('sx',i)*W*3-T*60-ox,W),y=m(hash('sy',i)*H*3+T*420-oy,H);g.moveTo(x,y);g.lineTo(x-3,y+13);}g.stroke();}}
function fireworks(T){if(!C.events.some(e=>e.fireworks&&T>=e.a+6900&&T<e.b))return;const y=S.parse('2027-01-01 00:00');if(T<y)return;for(let i=0;i<6;i++){const u=T/2.4+i*.37,q=u%1,k=Math.floor(u)*7+i,x=hash('fx',k)*W,yy=70+hash('fz',k)*H*.38,n=14;g.globalAlpha=1-q;g.beginPath();for(let a=0;a<n;a++){const r=24+q*95,c=Math.cos(a/n*6.283),s=Math.sin(a/n*6.283);g.moveTo(x+c*r*.6,yy+s*r*.6+q*q*18);g.lineTo(x+c*r,yy+s*r+q*q*24);}g.strokeStyle=INK;g.lineWidth=5.5;g.stroke();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();}g.globalAlpha=1;}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function labels(T){const Z=cam.z;g.textAlign='center';g.textBaseline='middle';const used=[];
  const list=peopleNow.filter(o=>o.p.resident||Z>1.15||sel===o.p.id||o.s.say).map(o=>{const c=o.top&&(!o.s.inb||openA[o.s.inb.id]>.5)?o.top:P(o.s.x,o.s.y,o.s.inb?2.6:1.2);return{o,s:toS(c[0],c[1])};}).filter(q=>q.s[0]>-60&&q.s[0]<W+60&&q.s[1]>-20&&q.s[1]<H+40).sort((a,b)=>b.s[1]-a.s[1]);
  const sq=S.places.square,tr=sq&&T>=S.parse(C.treeAt);
  for(const{o,s}of list){const{p}=o,me=sel===p.id;let y=s[1]-8;
    const onSq=tr&&!me&&!o.s.inb&&o.s.x>sq.x-.5&&o.s.x<sq.x+sq.size+.5&&o.s.y>sq.y-.5&&o.s.y<sq.y+sq.size+.5; // у ёлки без ников, только реплики
    if(onSq&&!o.s.say)continue;
    if(!onSq&&(p.resident||Z>1.5||me)){const t=p.nick||p.name,fs=me?14:p.resident?12.5:11;g.font=fs+'px Neucha, cursive';const w=g.measureText(t).width+12,h=fs+6;for(let i=0;i<7;i++){const hit=used.find(u=>Math.abs(u[0]-s[0])<(u[2]+w)/2&&Math.abs(u[1]-y)<(u[3]+h)/2);if(!hit)break;y=hit[1]-(hit[3]+h)/2-1;}
      used.push([s[0],y,w,h]);rr(s[0]-w/2,y-h/2,w,h,5);g.fillStyle=me?INK:p.resident?PAPER:'rgba(252,251,246,.82)';g.fill();g.strokeStyle=INK;g.lineWidth=p.resident?1.2:.7;g.stroke();g.fillStyle=me?PAPER:INK;g.fillText(t,s[0],y+.5);y-=h/2+4;}
    if(o.s.say&&Z>.6){g.font='13px Neucha, cursive';const t=o.s.say,w=g.measureText(t).width+18,h=23;let yy=y-h/2-5,skip=0;for(let i=0;i<7;i++){const hit=used.find(u=>Math.abs(u[0]-s[0])<(u[2]+w)/2&&Math.abs(u[1]-yy)<(u[3]+h)/2);if(!hit)break;if(onSq){skip=1;break;}yy=hit[1]-(hit[3]+h)/2-2;}if(skip)continue;used.push([s[0],yy,w,h]);
      rr(s[0]-w/2,yy-h/2,w,h,10);g.fillStyle='#fff';g.fill();g.strokeStyle=INK;g.lineWidth=1.5;g.stroke();g.beginPath();g.moveTo(s[0]-4,yy+h/2-.8);g.lineTo(s[0],yy+h/2+6);g.lineTo(s[0]+5,yy+h/2-.8);g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(s[0]-3.4,yy+h/2-2.4,7.6,2.4);g.fillStyle=INK;g.fillText(t,s[0],yy+.5);}}}

/* ---------- интерфейс ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'],MN=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const hm=t=>new Date(t*1000).toISOString().slice(11,16),dm=t=>{const d=new Date(t*1000);return d.getUTCDate()+' '+MN[d.getUTCMonth()];};
const sheet=$('#sheet'),body=$('#body');let mode=null,lastHTML='';
const sheetH=()=>sheet.classList.contains('on')&&W<720?sheet.offsetHeight:0;
function ui(T,we){$('#clock').textContent=hm(T);const d=Math.floor(T/DAY);$('#date').textContent=WD[S.wd(d)]+', '+dm(T);$('#day').textContent='День '+(d-S.founded+1)+', '+we.name;if(mode)fill(T);}
function face(p,s=52){return`<canvas class="face" data-f="${p.id}" width="${s*2}" height="${s*2}" style="width:${s}px;height:${s}px"></canvas>`;}
function paintFaces(){body.querySelectorAll('canvas.face').forEach(c=>{const p=S.byId[c.dataset.f],q=c.getContext('2d'),k=c.width/104;q.clearRect(0,0,c.width,c.height);q.save();q.scale(k,k);q.translate(50,p.look.child?150:p.look.height?196:204);q.scale(4.6,4.6);q.beginPath();q.rect(-11,-60,23,60);q.clip();A.person(q,p.look,{pose:'stand',ph:1,d:1,out:p.crew});q.restore();});}
function setBody(h){if(h===lastHTML)return;lastHTML=h;const f=document.activeElement&&document.activeElement.id==='find',st=sheet.scrollTop;body.innerHTML=h;paintFaces();sheet.scrollTop=st;if(f){const i=$('#find');i.focus();i.setSelectionRange(i.value.length,i.value.length);}}
let query='';
function fill(T){
  if(mode==='people'){const row=o=>`<button class="row" data-p="${o.p.id}">${face(o.p,44)}<span><b>${esc(o.p.nick||o.p.name)}</b><i>${esc(o.s.text)}</i></span></button>`;
    const q=query.toLowerCase().replace('@',''),m=o=>!q||((o.p.nick||'')+' '+o.p.name).toLowerCase().includes(q),R=peopleNow.filter(o=>o.p.resident&&m(o)),K=peopleNow.filter(o=>o.p.crew&&m(o));
    setBody(`<h2>Жители</h2><input id="find" placeholder="Найди себя по нику" value="${esc(query)}" autocomplete="off" autocapitalize="off">${R.map(row).join('')||'<p>Такого жителя пока нет.</p>'}${K.length?'<h3>Строительная бригада</h3>'+K.map(row).join(''):''}`);}
  else if(mode==='news'){let h='<h2>Новости города</h2>',last='';for(const n of S.news(T).slice(0,60)){const d=dm(n.t);if(d!==last){h+=`<h3>${d}</h3>`;last=d;}h+=`<p class="n"><time>${hm(n.t)}</time><span>${esc(n.x)}</span></p>`;}setBody(h);}
  else if(mode==='p'){const o=peopleNow.find(o=>o.p.id===sel);if(!o)return close();const{p,s}=o,D=Math.floor(T/DAY),L=S.segs(p,D).filter(x=>x.t0<=T);
    setBody(`<div class="top">${face(p,72)}<div><h2>${esc(p.name)}</h2>${p.nick&&p.nick.replace('@','')!==p.name?`<span class="mut">${esc(p.nick)}</span>`:''}<p class="mut">${esc(p.role||'')}</p></div></div>
    <p class="now">Сейчас: ${esc(s.text)}</p>${p.resident?`<div class="acts">${!p.noInsta&&p.nick?`<a class="btn insta" href="https://www.instagram.com/${encodeURIComponent(p.nick.replace('@',''))}/" target="_blank" rel="noopener">Перейти в Instagram</a>`:''}<button class="btn" id="share">Ссылка на жителя</button></div>`:''}<h3>Сегодня</h3>${L.slice().reverse().map(x=>`<p class="n"><time>${hm(Math.max(x.t0,D*DAY))}</time><span>${esc(x.text)}</span></p>`).join('')}`);}
  else if(mode==='b'){const p=S.places[sel],k=S.progress(p,T),I=peopleNow.filter(o=>o.s.place===p&&!o.s.moving||o.s.inb===p);
    setBody(`<h2>${esc(p.name)}</h2>${k<1?`<p>Идёт стройка, готово ${Math.floor(k*100)}%</p><div class="bar"><i style="width:${k*100}%"></i></div>`:p.free?'<p>Дом построен и ждёт новых жильцов.</p>':''}${p.idea?`<p>Идея подписчика: <b>${esc(p.idea)}</b></p><div class="acts"><a class="btn insta" href="https://www.instagram.com/${encodeURIComponent(p.idea.replace('@',''))}/" target="_blank" rel="noopener">${esc(p.idea)} в Instagram</a>${(p.links||[]).map(n=>`<a class="btn" href="https://www.instagram.com/${encodeURIComponent(n.replace('@',''))}/" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</div>`:''}${k>=1&&p.vacancy?`<p>Вакансия: <b>${esc(p.vacancy)}</b>. Место свободно.</p>`:''}${I.length?'<h3>'+(k<1?'На стройке':'Сейчас здесь')+'</h3>'+I.map(o=>`<button class="row" data-p="${o.p.id}">${face(o.p,44)}<span><b>${esc(o.p.nick||o.p.name)}</b><i>${esc(o.s.text)}</i></span></button>`).join(''):'<p class="mut">Сейчас здесь никого.</p>'}`);}
  else if(mode==='cat')setBody('<h2>Клякса</h2><p>Городской кот. Пришёл сам, в списке жителей не значится и делает вид, что всё тут построили для него.</p>');
}
function open(m,s){const T=now();peopleNow=S.people.map(p=>({p,s:S.stateOf(p,T)})).filter(o=>o.s);mode=m;if(s!==undefined)sel=s;lastHTML='';sheet.classList.add('on');sheet.scrollTop=0;fill(now());}
function close(){mode=null;sel=null;follow=null;lastHTML='';sheet.classList.remove('on');document.activeElement&&document.activeElement.blur();}
function focusP(id){follow=id;open('p',id);cam.z=Math.max(cam.z,W<720?1.7:1.9);}
function home(){close();const m=S.stateOf(S.people[0],now()),c=m?P(m.x,m.y):P(31,47);cam.x=c[0];cam.y=c[1]-10;cam.z=W<720?.95:1.25;}
function whole(){close();const c=P(40,42);cam.x=c[0];cam.y=c[1];cam.z=Math.max(.16,Math.min(W/2700,H/1350));}
sheet.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)return focusP(b.dataset.p);if(e.target.id==='share'){const u=location.href.split(/[?#]/)[0]+'#'+encodeURIComponent((S.byId[sel].nick||sel).replace('@',''));const ok=()=>e.target.textContent='Ссылка скопирована';navigator.clipboard?navigator.clipboard.writeText(u).then(ok,()=>prompt('Ссылка',u)):prompt('Ссылка',u);}});
sheet.addEventListener('input',e=>{if(e.target.id==='find'){query=e.target.value;fill(now());}});
$('#x').onclick=close;document.addEventListener('click',e=>{if(e.target.closest('button,a')&&window.SND)SND.pop();});
const sb=$('#bS'),sl=()=>{sb.textContent=window.SND&&SND.isOn()?'Звук вкл':'Звук выкл';sb.setAttribute('aria-pressed',window.SND&&SND.isOn()?'true':'false');};sb.onclick=e=>{e.stopPropagation();SND.setOn(!SND.isOn());};addEventListener('soundchange',sl);sl();$('#bP').onclick=()=>mode==='people'?close():(close(),open('people'));$('#bN').onclick=()=>mode==='news'?close():(close(),open('news'));
let big=false;$('#bM').onclick=()=>{big=!big;big?whole():home();$('#bM').textContent=big?'Ближе':'Весь город';};

/* ---------- касания ---------- */
const pt=new Map();let moved=0,pd=0;
const zoomAt=(x,y,k)=>{const z=Math.max(.16,Math.min(5,cam.z*k)),wx=(x-W/2)/cam.z+cam.x,wy=(y-H/2)/cam.z+cam.y;cam.z=z;if(!follow){cam.x=wx-(x-W/2)/z;cam.y=wy-(y-H/2)/z;}};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)moved=0;else{moved=99;const[a,b]=[...pt.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
cv.addEventListener('pointermove',e=>{const q=pt.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];pt.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
  if(moved>7){if(pt.size===1)follow=null;if(!follow){cam.x-=dx/cam.z/pt.size;cam.y-=dy/cam.z/pt.size;cam.x=Math.max(-2700,Math.min(2700,cam.x));cam.y=Math.max(-250,Math.min(2700,cam.y));}}
  if(pt.size===2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pd);pd=d;}});
const up=e=>{if(!pt.delete(e.pointerId))return;pd=0;if(e.type==='pointerup'&&moved<=7)tap(e.clientX,e.clientY);};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0014));},{passive:false});
function tap(x,y){const wx=(x-W/2)/cam.z+cam.x,wy=(y-H/2)/cam.z+cam.y,m=10/cam.z,D=h=>Math.abs(h.x-wx)<h.w+m&&Math.abs(h.y-wy)<h.h+m;
  const near=hits.filter(h=>(h.p||h.cat)&&D(h)&&!(h.p&&peopleNow.find(o=>o.p===h.p)?.s.inb&&openA[peopleNow.find(o=>o.p===h.p).s.inb.id]<.5)).sort((a,b)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(b.x-wx,b.y-wy))[0];
  if(near){if(window.SND){near.p?SND.babbleFor(near.p):SND.meow();}return near.p?focusP(near.p.id):(close(),open('cat'));}
  const b=hits.filter(h=>h.b&&((wx-h.x)/h.w)**2+((wy-h.y)/h.h)**2<1).sort((a,b)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(b.x-wx,b.y-wy))[0];if(b){close();open('b',b.b.id);}else close();}

/* ---------- проверочная перемотка: ?test=1 или 5 быстрых нажатий на часы ---------- */
const test=()=>{$('#test').hidden=false;};if(params.has('test'))test();let taps=[];$('#clock').onclick=()=>{const t=Date.now();taps=taps.filter(x=>t-x<2500);taps.push(t);if(taps.length>=5)test();};
document.querySelectorAll('#test [data-h]').forEach(b=>b.onclick=()=>{if(frozen!==null)frozen+=b.dataset.h*3600;else if(rate===1)offset+=b.dataset.h*3600;else base+=b.dataset.h*3600;});
$('#fast').onclick=()=>{const T=now(),t=S.cityNow();if(rate===1){base=T;baseReal=t;rate=120;}else{offset=T-t;rate=1;}$('#fast').textContent=rate===1?'Ускорить':'Обычная скорость';};
$('#real').onclick=()=>{offset=0;rate=1;frozen=null;$('#fast').textContent='Ускорить';};

/* сверяем часы зрителя с сервером, чтобы все видели одно и то же */
if(location.protocol.startsWith('http'))fetch(location.href.split('#')[0],{method:'HEAD',cache:'no-store'}).then(r=>{const d=Date.parse(r.headers.get('date')||'');if(d&&Math.abs(d-Date.now())>90000)S.setSkew(d-Date.now());}).catch(()=>{});
const born=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-born>6*3600e3)location.reload();});
addEventListener('resize',resize);resize();home();
const who=decodeURIComponent(location.hash.slice(1)).toLowerCase();
if(who){const p=S.people.find(p=>(p.nick||p.id).replace('@','').toLowerCase()===who);if(p){const s=S.stateOf(p,now());if(s){const c=P(s.x,s.y);cam.x=c[0];cam.y=c[1];}focusP(p.id);}}
let lt=0;function loop(t){requestAnimationFrame(loop);if(t-lt<31&&!pt.size)return;lt=t;frame();}
window.CITYVIEW={cam,frame,set:T=>{frozen=typeof T==='string'?S.parse(T):T;},focusP,open,close,openA,P};
(document.fonts?Promise.race([Promise.all([document.fonts.load('16px Neucha','Гg'),document.fonts.load('16px Caveat','Гg')]),new Promise(r=>setTimeout(r,2500))]):Promise.resolve()).catch(()=>{}).then(()=>{if(!window.NOLOOP)requestAnimationFrame(loop);window.READY=true;});
})();
