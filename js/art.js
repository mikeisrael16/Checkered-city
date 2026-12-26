/* Рисунок чернилами в 2.5D: записываем штрихи один раз, потом рисуем в любом масштабе */
(function(){
const INK='#22252d',PAPER='#fcfbf6',WASH='#e2e3e4',WASH2='#bcbfc5',DARK='#4b4f59',GLASS='#eef0f1';
const TW=32,TH=16,ZH=34;
const P=(x,y,z=0)=>[(x-y)*TW,(x+y)*TH-z*ZH];
function rng(s){s=(typeof s==='number'?s:[...String(s)].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261))>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
class Rec{
  constructor(seed=1){this.ops=[];this.r=rng(seed);this.x0=this.y0=1e9;this.x1=this.y1=-1e9;this.bm={};this.wob=.8;}
  _b(x,y){if(x<this.x0)this.x0=x;if(x>this.x1)this.x1=x;if(y<this.y0)this.y0=y;if(y>this.y1)this.y1=y;}
  _s(w,c){const l=this.ops[this.ops.length-1];if(l&&l.s===c&&l.w===w&&!l.f)return l.p;const p=new Path2D();this.ops.push({p,s:c,w});return p;}
  _wl(p,a,b,move){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,n=Math.max(1,Math.round(L/34)),r=this.r,W=this.wob;if(move)p.moveTo(a[0],a[1]);
    for(let i=1;i<=n;i++){const t=i/n,m=(i-.5)/n,o=(r()-.5)*2*W,e=i===n?0:(r()-.5)*W;p.quadraticCurveTo(a[0]+dx*m-dy/L*o,a[1]+dy*m+dx/L*o,a[0]+dx*t-dy/L*e,a[1]+dy*t+dx/L*e);}this._b(a[0],a[1]);this._b(b[0],b[1]);}
  ln(a,b,w=1,c=INK,over=1.2){const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,o=this.r()*over/L;this._wl(this._s(w,c),[a[0]-(b[0]-a[0])*o,a[1]-(b[1]-a[1])*o],[b[0]+(b[0]-a[0])*o,b[1]+(b[1]-a[1])*o],true);return this;}
  pl(pts,f=PAPER,w=1.3,c=INK){if(f){const p=new Path2D();pts.forEach((q,i)=>{i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]);this._b(q[0],q[1]);});p.closePath();this.ops.push({p,f});}
    if(w)for(let i=0;i<pts.length;i++)this.ln(pts[i],pts[(i+1)%pts.length],w,c,.9);return this;}
  path(pts,w=1,c=INK){for(let i=1;i<pts.length;i++)this.ln(pts[i-1],pts[i],w,c,0);return this;}
  el(cx,cy,rx,ry,f=PAPER,w=1.2,c=INK){const n=Math.max(8,Math.min(26,Math.round((rx+ry)*.9))),o=this.r()*6,pts=[];for(let i=0;i<n;i++){const a=o+i/n*6.283,k=1+(this.r()-.5)*.05;pts.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}
    const p=new Path2D();for(let i=0;i<=n;i++){const a=pts[i%n],b=pts[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?p.quadraticCurveTo(a[0],a[1],m[0],m[1]):p.moveTo(m[0],m[1]);}this._b(cx-rx,cy-ry);this._b(cx+rx,cy+ry);
    if(f)this.ops.push({p,f});if(w)this._s(w,c).addPath(p);return this;}
  hatch(pts,ang=.9,gap=4,w=.7,c=INK){const ca=Math.cos(ang),sa=Math.sin(ang),u=pts.map(p=>[p[0]*ca+p[1]*sa,-p[0]*sa+p[1]*ca]);let a=1e9,b=-1e9;for(const q of u){a=Math.min(a,q[1]);b=Math.max(b,q[1]);}
    for(let v=a+gap*.5;v<b;v+=gap*(.85+this.r()*.3)){const X=[];for(let i=0;i<u.length;i++){const p=u[i],q=u[(i+1)%u.length];if((p[1]<=v)!==(q[1]<=v))X.push(p[0]+(v-p[1])/(q[1]-p[1])*(q[0]-p[0]));}X.sort((m,n)=>m-n);
      for(let i=0;i+1<X.length;i+=2){const l=X[i+1]-X[i];if(l<1.5)continue;const s=X[i]+Math.min(1,l*.1),e=X[i+1]-Math.min(this.r()*3,l*.3);this._wl(this._s(w,c),[s*ca-v*sa,s*sa+v*ca],[e*ca-v*sa,e*sa+v*ca],true);}}return this;}
  txt(t,o,u,v,size,c=INK,font='Neucha'){this.ops.push({t,o,u,v,size,c,font});return this;}
  draw(g){for(const o of this.ops){if(o.t){g.save();g.transform(o.u[0],o.u[1],o.v[0],o.v[1],o.o[0],o.o[1]);g.font=o.size+'px '+o.font+', cursive';g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.c;g.fillText(o.t,0,0);g.restore();}
    else if(o.f){g.fillStyle=o.f;g.fill(o.p);}else{g.strokeStyle=o.s;g.lineWidth=o.w;g.stroke(o.p);}}}
  /* вдали рисуем готовой картинкой, вблизи штрихами */
  put(g,x,y,S){if(!this.ops.length)return;g.lineCap=g.lineJoin='round';if(S>2.1){g.save();g.translate(x,y);this.draw(g);g.restore();return;}
    const k=S>1.05?2:1;let b=this.bm[k];if(!b){const m=5,w=Math.ceil((this.x1-this.x0+m*2)*k),h=Math.ceil((this.y1-this.y0+m*2)*k);b=document.createElement('canvas');b.width=Math.max(1,w);b.height=Math.max(1,h);const q=b.getContext('2d');q.scale(k,k);q.translate(m-this.x0,m-this.y0);q.lineCap=q.lineJoin='round';this.draw(q);this.bm[k]=b;b.m=m;}
    g.drawImage(b,x+this.x0-b.m,y+this.y0-b.m,b.width/k,b.height/k);}
}
const qY=(x0,x1,y,z0,z1)=>[P(x0,y,z0),P(x1,y,z0),P(x1,y,z1),P(x0,y,z1)];
const qX=(x,y0,y1,z0,z1)=>[P(x,y0,z0),P(x,y1,z0),P(x,y1,z1),P(x,y0,z1)];
const qZ=(x0,x1,y0,y1,z)=>[P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)];
function box(r,x,y,z,w,d,h,o={}){r.pl(qY(x,x+w,y+d,z,z+h),o.l||PAPER,o.w||1.1);r.pl(qX(x+w,y,y+d,z,z+h),o.rr||PAPER,o.w||1.1);if(o.hatch!==0)r.hatch(qX(x+w,y,y+d,z,z+h),o.ang||1.1,o.hatch||3.2,.6);r.pl(qZ(x,x+w,y,y+d,z+h),o.top||PAPER,o.w||1.1);return r;}
const sy=[1,.5],sx=[1,-.5]; /* наклон текста на левой и правой стене */
const textY=(r,t,x,y,z,s,c)=>r.txt(t,P(x,y,z),[1,.5],[0,1],s,c);
const textX=(r,t,x,y,z,s,c)=>r.txt(t,P(x,y,z),[1,-.5],[0,1],s,c);

/* ---------- окна, двери, стены ---------- */
function winY(r,x,y,z,w=.6,h=.62){r.pl(qY(x,x+w,y,z,z+h),GLASS,1.2);r.ln(P(x+w/2,y,z),P(x+w/2,y,z+h),.8);r.ln(P(x,y,z+h*.6),P(x+w,y,z+h*.6),.8);r.ln(P(x+w*.1,y,z+h*.25),P(x+w*.35,y,z+h*.5),.5);r.ln(P(x-.07,y,z-.03),P(x+w+.07,y,z-.03),1.8);}
function winX(r,x,y,z,w=.6,h=.62){r.pl(qX(x,y,y+w,z,z+h),GLASS,1.2);r.ln(P(x,y+w/2,z),P(x,y+w/2,z+h),.8);r.ln(P(x,y,z+h*.6),P(x,y+w,z+h*.6),.8);r.ln(P(x,y-.07,z-.03),P(x,y+w+.07,z-.03),1.8);}
function doorY(r,x,y,w=.55,h=1.12){r.pl(qY(x,x+w,y,0,h),WASH,1.4);r.pl(qY(x+.1,x+w-.1,y,h*.5,h*.88),PAPER,.7);r.pl(qY(x+.1,x+w-.1,y,h*.1,h*.4),PAPER,.7);const k=P(x+w-.07,y,h*.45);r.el(k[0],k[1],1.2,1.4,INK,.5);}
function tex(r,kind,x0,x1,y0,y1,h){
  if(kind==='log'){for(let z=.2;z<h-.05;z+=.2){r.ln(P(x0,y1,z),P(x1,y1,z),.7);r.ln(P(x1,y1,z),P(x1,y0,z),.7);}
    for(let z=.1;z<h;z+=.2){let a=P(x1,y1,z);r.el(a[0],a[1],2.6,3.2,PAPER,.8);a=P(x0,y1,z);r.el(a[0],a[1],2.4,3.1,PAPER,.8);}}
  else if(kind==='brick'){for(let i=0;i<46;i++){const z=.12*Math.floor(r.r()*h/.12)+.06,x=x0+r.r()*(x1-x0-.3);r.ln(P(x,y1,z),P(x+.2,y1,z),.6);const y=y0+r.r()*(y1-y0-.3);r.ln(P(x1,y,z),P(x1,y+.2,z),.6);}}
  else if(kind==='board'){for(let x=x0+.18;x<x1;x+=.18)r.ln(P(x,y1,.02),P(x,y1,h-.04),.5);for(let y=y0+.18;y<y1;y+=.18)r.ln(P(x1,y,.02),P(x1,y,h-.04),.5);}
}
function shadow(r,x0,x1,y0,y1,k=.7){const a=[P(x1,y0),P(x1+k,y0+k*.15),P(x1+k,y1+k*.15),P(x1,y1)];r.pl(a,'rgba(34,37,45,.05)',0);r.hatch(a,.2,3.4,.55,'rgba(34,37,45,.55)');}
function gable(r,x0,x1,y0,y1,h,rh,o={}){const e=.28,m=(y0+y1)/2,X0=x0-e,X1=x1+e,k=rh/((y1-y0)/2),ey=e*k;
  const tri=[P(x1,y0,h),P(x1,y1,h),P(x1,m,h+rh)];r.pl([P(X0,y0-e,h-ey),P(X1,y0-e,h-ey),P(X1,m,h+rh),P(X0,m,h+rh)],WASH,1.2);r.pl(tri,PAPER,1.2);r.hatch(tri,1.1,3.4,.6);
  const c=P(x1+.01,m,h+rh*.42);r.el(c[0],c[1],5,7,GLASS,1.1);r.ln([c[0],c[1]-7],[c[0],c[1]+7],.7);r.ln([c[0]-5,c[1]+2],[c[0]+5,c[1]-2],.7);
  const f=[P(X0,y1+e,h-ey),P(X1,y1+e,h-ey),P(X1,m,h+rh),P(X0,m,h+rh)];r.pl(f,o.roof||PAPER,1.6);
  const n=7;for(let i=1;i<n;i++){const t=i/n,yy=y1+e+(m-y1-e)*t,zz=h-ey+(rh+ey)*t;r.ln(P(X0,yy,zz),P(X1,yy,zz),.6);const t2=(i-1)/n,y2=y1+e+(m-y1-e)*t2,z2=h-ey+(rh+ey)*t2;for(let x=X0+(i%2?.18:.36);x<X1;x+=.36)if(r.r()<.8)r.ln(P(x,yy,zz),P(x,y2,z2),.5);}
  if(o.dark)r.hatch(f,-.5,3.6,.6);
  r.ln(P(X1,y0-e,h-ey-.02),P(X1,m,h+rh),2.2);r.ln(P(X1,m,h+rh),P(X1,y1+e,h-ey),2.2);r.ln(P(X0,m,h+rh),P(X1,m,h+rh),2);}
function awning(r,x0,x1,y,z,d=.7){const n=Math.round((x1-x0)/.28);for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,q=[P(a,y,z),P(b,y,z),P(b,y+d,z-.3),P(a,y+d,z-.3)];r.pl(q,i%2?DARK:PAPER,.8);const c=P((a+b)/2,y+d,z-.34);r.el(c[0],c[1],4.6,3.4,i%2?DARK:PAPER,.8);}}

const MZ={house:{m:.22,h:1.45,rh:1.35},wagon:{m:.2,h:1.25,rh:.2},studio:{m:.2,h:1.85,rh:0},shop:{m:.2,h:1.6,rh:0},cafe:{m:.2,h:1.5,rh:1.1},dance:{m:.2,h:1.85,rh:0},pvz:{m:.2,h:1.6,rh:0},sauna:{m:.2,h:1.2,rh:1.15},dorm:{m:.22,h:1.45,rh:1.35},mini:{m:.16,h:1.12,rh:.2},cabin:{m:.2,h:1.2,rh:1.15},music:{m:.2,h:1.85,rh:0},library:{m:.2,h:1.95,rh:0},psy:{m:.22,h:1.45,rh:1.15},sawmill:{m:.2,h:1.9,rh:1.45}};

/* ---------- здания снаружи ---------- */
function ideaSign(r,x,y,nick){if(!nick)return;r.ln(P(x,y,0),P(x,y,1.05),2.4);r.ln(P(x+.9,y,0),P(x+.9,y,1.05),2.4);const q=qY(x-.35,x+1.25,y+.01,.6,1.14);r.pl(q,PAPER,1.6);textY(r,'ИДЕЯ',x+.45,y+.02,1.0,9);textY(r,nick,x+.45,y+.02,.77,Math.min(8,150/nick.length));}
const EXT={
 mini(r,p){const{m,h}=MZ.mini,a=m,b=2-m,z=.2;shadow(r,a,b,a,b,.45);{const c=P(b,.7,.14);r.el(c[0],c[1],6,7.5,DARK,1.2);}for(const x of[.5,1.5]){const c=P(x,b,.14);r.el(c[0],c[1],6.5,7.5,DARK,1.2);r.el(c[0],c[1],2.4,2.8,PAPER,.8);}
  r.ln(P(a,1.1,.2),P(a-.45,1.1,.12),2.4);r.pl(qY(a,b,b,z,h),PAPER,1.5);r.pl(qX(b,a,b,z,h),PAPER,1.5);r.hatch(qX(b,a,b,z,h),1.1,4,.55);
  const k=p.style%3;if(k===0)r.hatch(qY(a,b,b,z,.48),.1,3,.6);else if(k===1)for(let x=a+.14;x<b;x+=.14)r.ln(P(x,b,z),P(x,b,h),.5);else{r.ln(P(a,b,.45),P(b,b,.45),1);r.ln(P(a,b,.52),P(b,b,.52),1);}
  r.pl(qY(.84,1.22,b,z,.98),WASH,1.2);winY(r,.3,b,.56,.36,.34);winY(r,1.36,b,.56,.34,.34);winX(r,b,.7,.56,.5,.34);box(r,.82,b,0,.42,.26,.13,{hatch:2.4});
  const t=[P(a-.08,b+.08,h),P(b+.08,b+.08,h),P(b+.08,a-.08,h),P(b-.05,a+.05,h+.2),P(a+.05,a+.05,h+.2),P(a+.02,b-.1,h+.18)];r.pl(t,PAPER,1.4);r.ln(P(a+.02,b-.1,h+.18),P(b-.1,b-.1,h+.18),.8);r.ln(P(b-.1,b-.1,h+.18),P(b-.05,a+.05,h+.2),.8);box(r,.5,.5,h+.17,.14,.14,.32);},
 cabin(r,p){const{m,h,rh}=MZ.cabin,a=m,b=3-m,k=(p.style||0)%3;shadow(r,a,b,a,b,.6);r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,['board','log','board'][k],a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,5,.5);
  doorY(r,1.23,b,.52,1.02);winY(r,.5,b,.45,.48,.5);winY(r,2.02,b,.45,.48,.5);winX(r,b,1.1,.45,.6,.5);box(r,.8,.8,1.5,.28,.28,1.0);gable(r,a,b,a,b,h,rh,{dark:k===2});box(r,1.1,b,0,.8,.32,.13,{hatch:2.5});
  const c=P(.35,b+.2);for(let i=0;i<4;i++)r.el(c[0]+i*5-6,c[1]-3-r.r()*4,3.4,3.2,PAPER,.8);},
 house(r,p){const{m,h,rh}=MZ.house,a=m,b=4-m,st=p.style||0,kind=['log','board','brick'][st%3];shadow(r,a,b,a,b,.9);
  r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,kind,a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,5,.5);
  doorY(r,1.75,b);winY(r,.65,b,.5);winY(r,2.75,b,.5);winX(r,b,.8,.5);winX(r,b,2.4,.5);
  if(st===1){box(r,2.6,.9,2.0,.4,.4,1.15);}else box(r,1.0,1.0,1.9,.4,.4,1.3);
  gable(r,a,b,a,b,h,rh,{dark:st===2});
  box(r,1.55,b,0,.95,.35,.14,{hatch:2.5});const q=[P(1.5,b,1.35),P(2.55,b,1.35),P(2.55,b+.5,1.16),P(1.5,b+.5,1.16)];r.pl(q,WASH,1.1);
  for(const x of[.7,3.3]){const c=P(x,b+.18);for(let i=0;i<5;i++)r.el(c[0]+(r.r()-.5)*16,c[1]-4-r.r()*5,4,3.6,PAPER,.8);}
  const no=P(2.45,b,.95);r.pl(qY(2.36,2.6,b,.85,1.05),PAPER,.9);},
 wagon(r,p){const{m,h}=MZ.wagon,a=m,b=3-m,z=.22;shadow(r,a,b,a,b,.6);
  for(const x of[.65,2.35]){let c=P(x,b,.16);r.el(c[0],c[1],8,9,DARK,1.3);r.el(c[0],c[1],3,3.4,PAPER,.9);}{const c=P(b,.8,.16);r.el(c[0],c[1],7,9,DARK,1.2);}
  r.pl(qY(a,b,b,z,h),PAPER,1.5);r.pl(qX(b,a,b,z,h),PAPER,1.5);tex(r,p.bunks?'board':'none',a,b,a,b,h);r.hatch(qX(b,a,b,z,h),1.1,4,.55);
  r.ln(P(a,b,.5),P(b,b,.5),1);if(!p.bunks){r.hatch(qY(a,b,b,z,.5),.1,3,.6);}
  r.pl(qY(1.25,1.75,b,z,1.1),WASH,1.3);winY(r,.5,b,.62,.5,.42);winY(r,2.05,b,.62,.5,.42);winX(r,b,1.1,.62,.6,.42);
  box(r,1.2,b,0,.6,.35,.16,{hatch:2.4});
  const t=[P(a-.12,b+.12,h),P(b+.12,b+.12,h),P(b+.12,a-.12,h),P(b,a,h+.24),P(a,a,h+.24),P(a-.02,b-.05,h+.2)];r.pl(t,PAPER,1.5);r.ln(P(a,b-.02,h+.2),P(b,b-.02,h+.2),.8);r.ln(P(b,b-.02,h+.2),P(b,a,h+.24),.8);
  box(r,.6,.7,h+.2,.18,.18,.5);const c=P(.69,.79,h+.76);r.pl([[c[0]-7,c[1]],[c[0]+7,c[1]],[c[0],c[1]-6]],PAPER,1);
  if(!p.bunks){const q=P(2.4,1,h+.2);r.ln(q,[q[0],q[1]-26],1.2);r.ln([q[0]-8,q[1]-24],[q[0]+8,q[1]-20],1);r.ln([q[0]-6,q[1]-19],[q[0]+6,q[1]-15],1);}},
 studio(r){const{m,h}=MZ.studio,a=m,b=5-m;shadow(r,a,b,a,b,1);r.pl(qY(a,b,b,0,h),PAPER,1.6);r.pl(qX(b,a,b,0,h),PAPER,1.6);r.hatch(qX(b,a,b,0,h),1.1,5,.5);
  for(let i=0;i<3;i++){const x=[.5,3.1,3.95][i];r.pl(qY(x,x+.7,b,.35,1.35),GLASS,1.3);r.ln(P(x+.35,b,.35),P(x+.35,b,1.35),.8);r.ln(P(x+.1,b,.6),P(x+.3,b,1),.5);}
  for(const y of[.6,1.9,3.2]){r.pl(qX(b,y,y+.95,.35,1.35),GLASS,1.3);r.ln(P(b,y+.48,.35),P(b,y+.48,1.35),.8);}
  r.pl(qY(1.55,2.75,b,0,1.3),GLASS,1.6);r.ln(P(2.15,b,0),P(2.15,b,1.3),1.2);r.ln(P(2.08,b,.55),P(2.08,b,.8),1.6);r.ln(P(2.22,b,.55),P(2.22,b,.8),1.6);
  const R=qZ(a,b,a,b,h);r.pl(R,PAPER,1.5);r.pl(qZ(a+.18,b-.18,a+.18,b-.18,h-.03),WASH,.9);box(r,1,1,h,.8,.6,.35);box(r,3.2,.9,h,.5,.5,.5);
  r.pl(qY(.45,4.55,b+.04,h-.12,h+.55),INK,1.4);textY(r,'MIKHAIL GAME STUDIO',2.5,b+.05,h+.2,12.5,PAPER);
  {const c=P(3.9,3.9,h+.95);r.ln(P(3.9,3.9,h),[c[0],c[1]+8],2.2);r.el(c[0],c[1],22,13,PAPER,2);r.ln([c[0]-13,c[1]],[c[0]-5,c[1]],2.4);r.ln([c[0]-9,c[1]-4],[c[0]-9,c[1]+4],2.4);r.el(c[0]+8,c[1]+2,2.2,2.2,INK,1);r.el(c[0]+13,c[1]-3,2.2,2.2,INK,1);}},
 shop(r){const{m,h}=MZ.shop,a=m,b=4-m;shadow(r,a,b,a,b,.9);r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,'brick',a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,4.4,.5);
  r.pl(qY(.45,1.5,b,.35,1.05),GLASS,1.3);r.pl(qY(2.5,3.55,b,.35,1.05),GLASS,1.3);for(const x of[.6,.85,1.1,2.65,2.95,3.25]){const c=P(x+.08,b,.45);r.el(c[0],c[1],4,4.5,PAPER,.8);}doorY(r,1.72,b,.56,1.1);winX(r,b,1.2,.5,.9,.6);
  r.pl(qZ(a,b,a,b,h),PAPER,1.5);r.pl(qZ(a+.15,b-.15,a+.15,b-.15,h-.03),WASH,.8);awning(r,.35,3.65,b,1.32,.55);
  r.pl(qY(.6,3.4,b+.03,h-.02,h+.5),PAPER,1.6);textY(r,'ПРОДУКТЫ',2,b+.04,h+.22,14);
  for(const[x,y]of[[.5,4.05],[3.1,4.05]]){box(r,x,y-.2,0,.45,.35,.25,{hatch:2.4});for(let i=0;i<4;i++){const c=P(x+.1+i*.09,y-.05,.3);r.el(c[0],c[1],3.2,3,PAPER,.8);}}},
 dance(r,p){const{m,h}=MZ.dance,a=m,b=5-m;shadow(r,a,b,a,b,1);r.pl(qY(a,b,b,0,h),PAPER,1.6);r.pl(qX(b,a,b,0,h),PAPER,1.6);r.hatch(qX(b,a,b,0,h),1.1,5,.5);
  for(let i=0;i<3;i++){const x=[.5,3.1,3.95][i];r.pl(qY(x,x+.7,b,.35,1.35),GLASS,1.3);r.ln(P(x+.35,b,.35),P(x+.35,b,1.35),.8);r.ln(P(x+.1,b,.6),P(x+.3,b,1),.5);}
  for(const y of[.6,1.9,3.2]){r.pl(qX(b,y,y+.95,.35,1.35),GLASS,1.3);r.ln(P(b,y+.48,.35),P(b,y+.48,1.35),.8);}
  r.pl(qY(1.55,2.75,b,0,1.3),GLASS,1.6);r.ln(P(2.15,b,0),P(2.15,b,1.3),1.2);r.ln(P(2.08,b,.55),P(2.08,b,.8),1.6);r.ln(P(2.22,b,.55),P(2.22,b,.8),1.6);
  const R=qZ(a,b,a,b,h);r.pl(R,PAPER,1.5);r.pl(qZ(a+.18,b-.18,a+.18,b-.18,h-.03),WASH,.9);box(r,1,1,h,.8,.6,.35);box(r,3.2,.9,h,.5,.5,.5);
  r.pl(qY(.45,4.55,b+.04,h-.12,h+.55),INK,1.4);textY(r,'ТАНЦЕВАЛЬНЫЙ КЛАСС',2.5,b+.05,h+.2,13,PAPER);
  {const c=P(3.9,3.9,h+.95);r.ln(P(3.9,3.9,h),[c[0],c[1]+10],2.2);r.el(c[0]-8,c[1]+4,7,5,INK,1.4);r.el(c[0]+10,c[1]+1,7,5,INK,1.4);r.ln([c[0]-2,c[1]+4],[c[0]-2,c[1]-18],2.4);r.ln([c[0]+16,c[1]+1],[c[0]+16,c[1]-21],2.4);r.ln([c[0]-2,c[1]-18],[c[0]+16,c[1]-21],4);}
  ideaSign(r,-.15,5.25,p.idea);},
 pvz(r,p){const{m,h}=MZ.pvz,a=m,b=4-m;shadow(r,a,b,a,b,.9);r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,'brick',a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,4.4,.5);
  r.pl(qY(.45,1.5,b,.35,1.05),GLASS,1.3);r.pl(qY(2.5,3.55,b,.35,1.05),GLASS,1.3);for(const x of[.6,.85,1.1,2.65,2.95,3.25]){const c=P(x+.08,b,.45);r.el(c[0],c[1],4,4.5,PAPER,.8);}doorY(r,1.72,b,.56,1.1);winX(r,b,1.2,.5,.9,.6);
  r.pl(qZ(a,b,a,b,h),PAPER,1.5);r.pl(qZ(a+.15,b-.15,a+.15,b-.15,h-.03),WASH,.8);awning(r,.35,3.65,b,1.32,.55);
  r.pl(qY(.3,1.95,b+.03,h-.02,h+.5),INK,1.6);textY(r,'WILDBERRIES',1.12,b+.04,h+.22,11,PAPER);r.pl(qY(2.05,3.7,b+.03,h-.02,h+.5),PAPER,1.6);textY(r,'OZON',2.87,b+.04,h+.22,16);r.pl(qY(1.5,2.5,b+.05,1.12,1.3),PAPER,1.1);textY(r,'ПВЗ',2,b+.06,1.21,9);
  for(const[x,y,z]of[[3.15,4.0,0],[3.45,4.0,0],[3.3,4.0,.26]])box(r,x,y-.2,z,.28,.3,.25,{hatch:2.4});ideaSign(r,-.15,4.25,p.idea);},
 sauna(r,p){EXT.cabin(r,{style:1});const b=3-MZ.cabin.m;r.pl(qY(.85,2.15,b+.03,1.27,1.6),INK,1.4);textY(r,'САУНА',1.5,b+.04,1.43,13,PAPER);},
 cafe(r){const{m,h,rh}=MZ.cafe,a=m,b=4-m;shadow(r,a,b,a,b,.9);r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,'board',a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,4.4,.5);
  r.pl(qY(.4,1.55,b,.35,1.05),GLASS,1.3);r.pl(qY(2.5,3.6,b,.35,1.05),GLASS,1.3);doorY(r,1.75,b);winX(r,b,1.3,.5,.9,.6);box(r,1,1,1.9,.35,.35,.95);gable(r,a,b,a,b,h,rh,{dark:true});awning(r,.3,3.7,b,1.28,.5);
  {const c=P(2,b+.1,1.62);r.pl([[c[0]-44,c[1]-32],[c[0]+44,c[1]+12],[c[0]+44,c[1]+32],[c[0]-44,c[1]-12]],PAPER,1.6);r.txt('КЛЯКСА',[c[0],c[1]],[1,.5],[0,1],16);}},
};
/* общий корпус с плоской крышей и вывеской */
function hall(r,s,h,label,fs,dark){const a=.2,b=s-.2,c=s/2;shadow(r,a,b,a,b,1);r.pl(qY(a,b,b,0,h),PAPER,1.6);r.pl(qX(b,a,b,0,h),PAPER,1.6);r.hatch(qX(b,a,b,0,h),1.1,5,.5);
  const xs=[];for(let x=.5;x<c-.75;x+=.9)xs.push(x);for(let x=c+.65;x<b-.6;x+=.9)xs.push(x);
  for(const x of xs){r.pl(qY(x,x+.6,b,.35,1.3),GLASS,1.3);r.ln(P(x+.3,b,.35),P(x+.3,b,1.3),.8);r.ln(P(x+.1,b,.6),P(x+.25,b,.95),.5);}
  for(let y=.6;y<b-.8;y+=1.3){r.pl(qX(b,y,y+.9,.35,1.3),GLASS,1.3);r.ln(P(b,y+.45,.35),P(b,y+.45,1.3),.8);}
  r.pl(qY(c-.55,c+.55,b,0,1.25),GLASS,1.6);r.ln(P(c,b,0),P(c,b,1.25),1.2);r.ln(P(c-.07,b,.5),P(c-.07,b,.75),1.6);r.ln(P(c+.07,b,.5),P(c+.07,b,.75),1.6);
  r.pl(qZ(a,b,a,b,h),PAPER,1.5);r.pl(qZ(a+.18,b-.18,a+.18,b-.18,h-.03),WASH,.9);
  if(label){r.pl(qY(.4,s-.4,b+.04,h-.12,h+.5),dark?INK:PAPER,1.4);textY(r,label,c,b+.05,h+.19,fs,dark?PAPER:INK);}}
Object.assign(EXT,{
 music(r,p){const s=5,{h}=MZ.music,b=s-.2;hall(r,s,h,'МУЗЫКАЛЬНАЯ ШКОЛА',12.5,true);box(r,1,1,h,.6,.5,.35);
  for(let i=0;i<9;i++){const x=.55+i*.12;r.pl(qY(x,x+.1,b+.02,.12,.3),i%3===1?INK:PAPER,.6);}for(let i=0;i<9;i++){const x=3.35+i*.12;r.pl(qY(x,x+.1,b+.02,.12,.3),i%3===1?INK:PAPER,.6);}
  {const c=P(3.7,3.7,h+.1);r.ln(P(3.7,3.7,h),[c[0],c[1]],2.2);r.el(c[0]-9,c[1]-6,8,6,INK,1.4);r.el(c[0]+12,c[1]-10,8,6,INK,1.4);r.ln([c[0]-2,c[1]-6],[c[0]-2,c[1]-36],2.6);r.ln([c[0]+19,c[1]-10],[c[0]+19,c[1]-40],2.6);r.ln([c[0]-2,c[1]-36],[c[0]+19,c[1]-40],5);r.ln([c[0]-2,c[1]-29],[c[0]+19,c[1]-33],3);}
  ideaSign(r,-.15,5.25,p.idea);},
 library(r,p){const s=5,{h}=MZ.library,b=s-.2,y=b+.32;hall(r,s,h,null);
  r.pl(qZ(.3,s-.3,b,y+.1,0),WASH,1.2);r.pl(qY(.3,s-.3,y+.1,-.01,.1),PAPER,1.1);
  for(const x of[.55,1.45,3.55,4.45]){r.pl(qY(x-.09,x+.09,y,.1,h),PAPER,1.3);r.ln(P(x,y,.15),P(x,y,h-.1),.5);}
  r.pl(qY(.3,s-.3,y,h,h+.22),PAPER,1.5);r.pl([P(.3,y,h+.22),P(s-.3,y,h+.22),P(s/2,y,h+.95)],PAPER,1.6);r.pl([P(.75,y,h+.3),P(s-.75,y,h+.3),P(s/2,y,h+.82)],WASH,.8);
  r.pl(qY(.7,s-.7,y+.01,h-.42,h-.08),INK,1.3);textY(r,'БИБЛИОТЕКА',s/2,y+.02,h-.26,13,PAPER);
  {const c=P(s/2,y,h+.5);r.pl([[c[0]-11,c[1]-5],[c[0],c[1]-1],[c[0],c[1]+6],[c[0]-11,c[1]+2]],PAPER,1.1);r.pl([[c[0]+11,c[1]-5],[c[0],c[1]-1],[c[0],c[1]+6],[c[0]+11,c[1]+2]],PAPER,1.1);}
  ideaSign(r,-.15,5.45,p.idea);},
 psy(r,p){const{m,h,rh}=MZ.psy,a=m,b=4-m;shadow(r,a,b,a,b,.9);r.pl(qY(a,b,b,0,h),PAPER,1.5);r.pl(qX(b,a,b,0,h),PAPER,1.5);tex(r,'board',a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,4.4,.5);
  r.pl(qY(.45,1.35,b,.4,1.1),GLASS,1.3);r.ln(P(.9,b,.4),P(.9,b,1.1),.8);r.pl(qY(2.65,3.55,b,.4,1.1),GLASS,1.3);r.ln(P(3.1,b,.4),P(3.1,b,1.1),.8);doorY(r,1.72,b,.56,1.12);winX(r,b,1.3,.45,.9,.6);
  gable(r,a,b,a,b,h,rh,{});r.pl(qY(.55,3.45,b+.03,1.18,1.42),PAPER,1.3);textY(r,'КАБИНЕТ ПСИХОЛОГА',2,b+.04,1.3,9.5);
  for(const x of[.5,3.25]){box(r,x,b+.1,0,.25,.25,.22,{hatch:2.4});const c=P(x+.12,b+.22,.22);for(let i=0;i<6;i++){const q=i/6*3.14+3.14;r.ln(c,[c[0]+Math.cos(q)*8,c[1]+Math.sin(q)*9],1);}}
  box(r,2.35,b+.15,0,.7,.2,.22,{hatch:2.6});ideaSign(r,-.15,4.25,p.idea);},
 sawmill(r,p){const s=6,{m,h,rh}=MZ.sawmill,a=m,b=s-m;shadow(r,a,b,a,b,1.1);r.pl(qY(a,b,b,0,h),PAPER,1.6);r.pl(qX(b,a,b,0,h),PAPER,1.6);tex(r,'board',a,b,a,b,h);r.hatch(qX(b,a,b,0,h),1.1,4.6,.5);
  r.pl(qY(2.2,3.8,b,0,1.45),DARK,1.6);r.ln(P(3,b,0),P(3,b,1.45),1.2);r.ln(P(2.2,b,0),P(3,b,1.45),.8);r.ln(P(3,b,0),P(2.2,b,1.45),.8);r.ln(P(3,b,0),P(3.8,b,1.45),.8);r.ln(P(3.8,b,0),P(3,b,1.45),.8);
  for(const x of[.6,4.5])r.pl(qY(x,x+.8,b,.6,1.2),GLASS,1.3);for(const y of[.8,2.6,4.1])winX(r,b,y,.6,.9,.6);
  box(r,4.4,1.2,h,.45,.45,1.4,{hatch:2.4});gable(r,a,b,a,b,h,rh,{dark:true});
  r.pl(qY(.35,s-.35,b+.04,h-.05,h+.42),PAPER,1.5);textY(r,'ДЕРЕВООБРАБАТЫВАЮЩИЙ ЗАВОД',s/2,b+.05,h+.18,11.5);
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){const y=.7+i*.32+j*.16,z=.15+j*.27;r.pl(qY(b+.15,b+1.6,y+.3,z-.14,z+.14),PAPER,1);const c=P(b+1.6,y+.15,z);r.el(c[0],c[1],5,6.5,PAPER,1.1);r.el(c[0],c[1],2,2.6,PAPER,.6);}
  for(let j=0;j<5;j++)box(r,b+.2,3.6,j*.08,1.3,.6,.08,{hatch:0,w:.8});ideaSign(r,-.15,6.25,p.idea);},
});
EXT.dorm=(r,p)=>EXT.house(r,p);
/* ---------- этапы стройки ---------- */
const DIM={house:4,shop:4,cafe:4,studio:5,wagon:3};
function construction(r,p,k){
  const D=MZ[p.type],s=p.size,a=D.m,b=s-D.m;
  const pile=(x,y)=>{for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)box(r,x+i*.02,y+i*.16+j*.08,j*.12,.95,.14,.11,{hatch:0,w:.8});};
  const bricks=(x,y)=>{for(let z=0;z<3;z++)for(let i=0;i<2;i++)box(r,x+i*.27,y,z*.13,.25,.4,.12,{hatch:2.4,w:.8});};
  const pegs=()=>{for(const[x,y]of[[a,a],[b,a],[b,b],[a,b]])r.ln(P(x,y,0),P(x,y,.45),2.4);for(const[c,d]of[[[a,a],[b,a]],[[b,a],[b,b]],[[b,b],[a,b]],[[a,b],[a,a]]])r.ln(P(c[0],c[1],.36),P(d[0],d[1],.36),.6);};
  const sign=()=>{const c=P(s-.2,s+.15);r.ln(c,[c[0],c[1]-30],1.8);r.pl([[c[0]-27,c[1]-46],[c[0]+27,c[1]-46],[c[0]+27,c[1]-25],[c[0]-27,c[1]-25]],PAPER,1.3);r.txt('СТРОЙКА',[c[0],c[1]-35],[1,0],[0,1],11);};
  if(k<.1){for(let i=0;i<26;i++){const c=P(a+r.r()*(b-a),a+r.r()*(b-a));r.ln(c,[c[0]+3+r.r()*4,c[1]+1],.7);}pegs();pile(.3,s-.9);sign();return;}
  const f=Math.min(1,(k-.1)/.12);shadow(r,a,b,a,b,.35*f+.1);
  const g=qZ(a-.05,b+.05,a-.05,b+.05,0);r.pl(g,WASH,1.2);r.hatch(g,.46,6,.5);
  if(k<.22){pegs();const n=Math.ceil(f*4);for(let i=0;i<n;i++)box(r,a,a+i*(b-a)/4,0,b-a,(b-a)/4,.13,{hatch:3});pile(.1,s+.05);bricks(s+.05,.4);sign();return;}
  box(r,a,a,0,b-a,b-a,.1,{hatch:3});
  const w=Math.min(1,(k-.22)/.5),h=.1+(D.h-.1)*w,flat=D.rh===0;
  /* дальние стены изнутри, потом ближние с проёмами */
  r.pl(qY(a,b,a,.1,h),WASH,1.2);r.pl(qX(a,a,b,.1,h),WASH,1.2);r.hatch(qX(a,a,b,.1,h),1.2,5,.5);
  const holes=p.type==='cabin'||p.type==='sauna'?[[.5,.98],[1.23,1.75],[2.02,2.5]]:p.type==='studio'||p.type==='dance'||p.type==='music'||p.type==='library'?[[.5,1.2],[1.55,2.75],[3.1,3.8],[3.95,4.6]]:[[.65,1.25],[1.75,2.3],[2.75,3.35]];
  const front=(zt)=>{let x=a;for(const[c,d]of holes){r.pl(qY(x,c,b,.1,zt),PAPER,1.2);const door=d-c<.56||d-c>1;const lo=door?.1:Math.min(zt,.5),hi=1.12;if(!door)r.pl(qY(c,d,b,.1,lo),PAPER,1);if(zt>hi)r.pl(qY(c,d,b,hi,zt),PAPER,1);x=d;}r.pl(qY(x,b,b,.1,zt),PAPER,1.2);};
  front(h);r.pl(qX(b,a,b,.1,h),PAPER,1.3);tex(r,'brick',a,b,a,b,h);r.hatch(qX(b,a,b,.1,h),1.1,5,.5);
  if(w<1){for(let x=a;x<b-.2;x+=.3)if(r.r()<.6)box(r,x,b-.14,h,.26,.14,.1,{hatch:0,w:.8});for(let y=a;y<b-.2;y+=.3)if(r.r()<.6)box(r,b-.14,y,h,.14,.26,.1,{hatch:2,w:.8});}
  if(k>.72){const t=(k-.72)/.28;if(!flat){const m=(a+b)/2,n=6,c=Math.ceil(t*n);r.ln(P(a,m,h+D.rh),P(a+(b-a)*Math.min(1,t*1.3),m,h+D.rh),2);for(let i=0;i<=c&&i<=n;i++){const x=a+(b-a)*i/n;r.ln(P(x,a,h),P(x,m,h+D.rh),1.8);r.ln(P(x,b,h),P(x,m,h+D.rh),1.8);}
      const u=Math.max(0,(t-.45)/.55),q=Math.floor(u*7);for(let i=0;i<q;i++){const t0=i/7,t1=(i+1)/7,e=b+.28;r.pl([P(a-.28,e+(m-e)*t0,h-.2+(D.rh+.2)*t0),P(b+.28,e+(m-e)*t0,h-.2+(D.rh+.2)*t0),P(b+.28,e+(m-e)*t1,h-.2+(D.rh+.2)*t1),P(a-.28,e+(m-e)*t1,h-.2+(D.rh+.2)*t1)],PAPER,1);}}
    else{const c=Math.ceil(t*8);for(let i=0;i<c;i++)r.pl(qZ(a,b,a+(b-a)*i/8,a+(b-a)*(i+1)/8,h),PAPER,1);}}
  /* леса */
  if(k>.35){const y=b+.42,H=h+.35;for(let x=a;x<=b+.01;x+=(b-a)/4)r.ln(P(x,y,0),P(x,y,H),1.6);for(let z=.62;z<H;z+=.62){r.pl([P(a-.1,y-.2,z),P(b+.1,y-.2,z),P(b+.1,y+.04,z),P(a-.1,y+.04,z)],PAPER,1);}r.ln(P(a,y,0),P(a+(b-a)/4,y,H),.9);r.ln(P(b-(b-a)/4,y,0),P(b,y,H),.9);
    const lx=b-.5;r.ln(P(lx,y+.35,0),P(lx,y,H*.9),1.5);r.ln(P(lx+.2,y+.35,0),P(lx+.2,y,H*.9),1.5);for(let i=1;i<7;i++){const t=i/7;r.ln(P(lx,y+.35*(1-t),H*.9*t),P(lx+.2,y+.35*(1-t),H*.9*t),1);}}
  if(k<.8){bricks(s+.1,.3);pile(-.9,.6);}sign();
}
/* ---------- интерьеры (здание в разрезе) ---------- */
function item(seed,key,f){const r=new Rec(seed);r.wob=.5;f(r);return{rec:r,key};}
const bed=(x,y,w,d,dbl)=>item('bed'+x,x+y+.35,r=>{box(r,x,y,0,w,.08,.62,{hatch:2.5});box(r,x,y+.08,0,w,d,.3,{hatch:2.8});const n=dbl?2:1;for(let i=0;i<n;i++){const q=w/n;r.pl(qZ(x+i*q+.07,x+(i+1)*q-.07,y+.13,y+.48,.36),PAPER,1);}
  const b=qZ(x-.02,x+w+.02,y+.62,y+d+.1,.36);r.pl(b,WASH,1.1);r.hatch(b,.46,7,.6);r.hatch(b,-.46,7,.6);r.pl([P(x-.02,y+d+.1,.36),P(x+w+.02,y+d+.1,.36),P(x+w+.02,y+d+.1,.12),P(x-.02,y+d+.1,.12)],WASH,1);});
const table=(x,y,w,d,f)=>item('tb'+x+y,x+w/2+y+d/2,r=>{for(const[i,j]of[[.06,d-.06],[w-.06,d-.06],[w-.06,.06]])r.ln(P(x+i,y+j,0),P(x+i,y+j,.5),2);box(r,x,y,.48,w,d,.06,{hatch:0});f&&f(r);});
const stool=(x,y)=>item('st'+x+y,x+y-.12,r=>{const c=P(x,y,.3);for(const i of[-5,0,5])r.ln([c[0]+i,c[1]],[c[0]+i*1.2,c[1]+9],1.4);r.el(c[0],c[1],8,4.4,PAPER,1.1);});
const cup=(r,x,y,z)=>{const c=P(x,y,z);r.pl([[c[0]-2.4,c[1]-5],[c[0]+2.4,c[1]-5],[c[0]+2,c[1]],[c[0]-2,c[1]]],PAPER,.8);};
const plate=(r,x,y,z)=>{const c=P(x,y,z);r.el(c[0],c[1],6,3.2,PAPER,.8);r.el(c[0],c[1]-1,3,1.6,WASH,.6);};
const laptop=(r,x,y,z)=>{r.pl(qZ(x-.2,x+.2,y-.28,y,z),WASH,.8);r.pl([P(x-.2,y,z),P(x+.2,y,z),P(x+.2,y+.1,z+.36),P(x-.2,y+.1,z+.36)],PAPER,1.1);const c=P(x,y+.06,z+.18);r.el(c[0],c[1],2.4,2.6,INK,.5);};
const monitor=(r,x,y,z)=>{r.ln(P(x,y,z),P(x,y,z+.12),2.4);r.pl(qY(x-.3,x+.3,y,z+.1,z+.5),DARK,1.2);const c=P(x,y,z+.3);r.el(c[0],c[1],3,3,PAPER,.8);};
const sofa=(x,y,l)=>item('sf'+x,x+.2+y+.2,r=>{box(r,x,y,0,.18,l,.75,{hatch:2.6});box(r,x+.18,y,0,.5,l,.3,{hatch:2.8});box(r,x,y-.14,0,.66,.14,.5,{hatch:2.4});box(r,x,y+l,0,.66,.14,.5,{hatch:2.4});});
const shelf=(x,y,w)=>item('sh'+x,x+w/2+y,r=>{box(r,x,y,0,w,.25,1.2,{hatch:2.6});for(const z of[.3,.6,.9]){r.ln(P(x,y+.25,z),P(x+w,y+.25,z),1);for(let i=x+.05;i<x+w-.06;i+=.07+r.r()*.04)if(r.r()<.85)r.pl(qY(i,i+.06,y+.25,z,z+.16+r.r()*.08),r.r()<.35?DARK:PAPER,.6);}});
const plant=(x,y)=>item('pl'+x+y,x+y,r=>{const c=P(x,y);r.pl([[c[0]-5,c[1]-10],[c[0]+5,c[1]-10],[c[0]+3.6,c[1]],[c[0]-3.6,c[1]]],PAPER,1.1);for(let i=0;i<8;i++){const a=-2.7+i*.32,l=13+r.r()*7;r.ln([c[0],c[1]-10],[c[0]+Math.cos(a)*l,c[1]-10+Math.sin(a)*l],1.5);}});
const counter=(x,y,w,d,f)=>item('cn'+x,x+w/2+y+d/2,r=>{box(r,x,y,0,w,d,.58,{hatch:2.8});f&&f(r);});
const rug=(r,x,y,w,d)=>{const c=P(x+w/2,y+d/2);r.el(c[0],c[1],(w+d)*16,(w+d)*8,WASH,1);r.el(c[0],c[1],(w+d)*13,(w+d)*6.4,PAPER,.8);};
function interior(p){
  const D=MZ[p.type],s=p.size,a=D.m,b=s-D.m,h=D.h*.92,back=new Rec('in'+p.id),front=new Rec('fr'+p.id);let it=[];
  shadow(back,a,b,a,b,.3);const fl=qZ(a,b,a,b,0);back.pl(fl,PAPER,1.2);for(let y=a+.3;y<b;y+=.3)back.ln(P(a,y),P(b,y),.4,WASH2);
  back.pl(qY(a,b,a,0,h),PAPER,1.5);back.pl(qX(a,a,b,0,h),WASH,1.5);back.hatch(qX(a,a,b,0,h),1.15,7,.4,WASH2);back.ln(P(a,a,.1),P(b,a,.1),.7);back.ln(P(a,a,.1),P(a,b,.1),.7);
  const pic=(x,z,f)=>{back.pl(qY(x,x+.5,a,z,z+.4),PAPER,1.1);const c=P(x+.25,a,z+.18);f(c);};
  if(p.type==='dorm'){rug(back,1.2,2.2,1,1);winX(back,a,1.5,.6,.7,.55);pic(2.7,.95,c=>{back.el(c[0],c[1],4,4,PAPER,.9);});
    it=[bed(.45,.3,1.2,1.1,true),bed(1.95,.3,1.2,1.1,true),table(2.55,2.25,.65,.6,r=>{plate(r,2.7,2.45,.55);cup(r,2.95,2.35,.55);laptop(r,2.75,2.7,.55);}),stool(2.35,2.1),stool(3,1.95),stool(2.3,2.75),stool(3.45,2.45),sofa(.28,2.3,1.1),plant(.5,1.9),shelf(3.0,.28,.7)];
  }else if(p.type==='house'){rug(back,1.2,2.2,1,1);winX(back,a,1.5,.6,.7,.55);pic(2.7,.95,c=>{back.el(c[0],c[1],4,4,PAPER,.9);back.ln([c[0]-6,c[1]+5],[c[0]+6,c[1]+9],.8);});
    it=[bed(.45,.3,1.25,1.15,true),bed(1.95,.3,.6,.85),
      item('desk',3.2+1.3,r=>{box(r,2.85,1.02,.48,.85,.32,.06,{hatch:0});r.ln(P(2.9,1.3,0),P(2.9,1.3,.48),2);r.ln(P(3.65,1.3,0),P(3.65,1.3,.48),2);laptop(r,3.25,1.25,.55);}),stool(3.3,.75),
      table(2.55,2.25,.65,.6,r=>{plate(r,2.7,2.45,.55);plate(r,3,2.6,.55);cup(r,2.95,2.35,.55);}),stool(2.35,2.1),stool(3,1.95),stool(2.3,2.75),stool(3.45,2.45),sofa(.28,2.3,1.1),plant(.5,1.9),
      item('toys',1.9+2.9,r=>{for(const[x,y]of[[1.9,2.9],[2.05,3.0],[1.97,2.95]])box(r,x,y,x===1.97?.12:0,.12,.12,.12,{hatch:0,w:.8});const c=P(1.5,3.5,.08);r.el(c[0],c[1],4,4,PAPER,1);})];
  }else if(p.type==='wagon'){winX(back,a,1.5,.6,.7,.4);
    if(p.bunks){it=[bed(.35,.3,.48,1),bed(.9,.3,.48,1),bed(1.5,.3,.48,1),bed(2.1,.3,.48,1),table(1.3,1.9,.6,.45,r=>{cup(r,1.5,2.1,.55);cup(r,1.7,2.15,.55);})];}
    else it=[bed(.35,.3,1.1,1,true),bed(1.5,.3,.55,.85),table(1.65,1.75,.6,.5,r=>{laptop(r,1.95,2.1,.55);cup(r,1.75,1.95,.55);}),stool(2,1.5),stool(1.45,1.75),stool(1.4,2.25),plant(.45,1.7)];
  }else if(p.type==='mini'){winX(back,a,.9,.5,.5,.35);it=[bed(.28,.26,.5,.95),table(1.1,1.1,.5,.4,r=>{cup(r,1.25,1.25,.55);plate(r,1.42,1.35,.55);}),stool(1.35,.8)];
  }else if(p.type==='cabin'){winX(back,a,1.6,.55,.6,.45);pic(1.35,.75,c=>{back.ln([c[0]-5,c[1]+3],[c[0],c[1]-4],1);back.ln([c[0],c[1]-4],[c[0]+6,c[1]+6],1);});rug(back,1,1.9,.7,.7);
    it=[bed(.4,.32,.62,1.05),shelf(2.0,.28,.7),table(1.65,1.45,.6,.5,r=>{laptop(r,1.95,1.8,.55);cup(r,1.75,1.65,.55);}),stool(1.95,1.15),stool(1.45,1.75),plant(.45,2.4)];
  }else if(p.type==='pvz'){const parcels=(x,y)=>item('pc'+x+y,x+y,r=>{for(let j=0;j<3;j++)for(let i=0;i<3-j%2;i++)box(r,x+i*.3,y,j*.24,.27,.3,.22,{hatch:2.6,w:.9});});
    it=[shelf(.5,.28,1.3),shelf(2.2,.28,1.3),counter(1.1,1.25,1.8,.4,r=>{box(r,1.3,1.3,.58,.35,.3,.25,{hatch:2.4});box(r,2.3,1.3,.58,.3,.25,.2,{hatch:2});}),parcels(.35,2.3),parcels(2.6,2.9),parcels(.5,3.1)];
  }else if(p.type==='sauna'){winX(back,a,1.6,.55,.6,.45);it=[item('bench1',.6+.6,r=>{box(r,.3,.3,0,2.4,.5,.6,{hatch:2.8});box(r,.3,.8,0,2.4,.4,.32,{hatch:2.8});for(let x=.4;x<2.7;x+=.25)r.ln(P(x,.8,.6),P(x,.3,.6),.5);}),item('stove',2.3+2.0,r=>{box(r,2.0,1.75,0,.5,.5,.55,{hatch:2.4});for(let i=0;i<6;i++){const c=P(2.1+(i%3)*.15,1.85+Math.floor(i/3)*.15,.6);r.el(c[0],c[1],3.6,2.6,PAPER,.8);}}),item('bucket',.7+2.3,r=>{const c=P(.7,2.3);r.pl([[c[0]-6,c[1]-11],[c[0]+6,c[1]-11],[c[0]+5,c[1]],[c[0]-5,c[1]]],PAPER,1.2);r.ln([c[0]+6,c[1]-11],[c[0]+12,c[1]-16],1.2);})];
  }else if(p.type==='dance'){back.pl(qY(.45,4.55,a+.02,.15,1.5),GLASS,1.4);for(let x=.7;x<4.5;x+=.55)back.ln(P(x,a+.02,.3),P(x+.25,a+.02,1.3),.6,WASH2);back.ln(P(.45,a+.15,.75),P(4.55,a+.15,.75),2.2);for(const x of[.8,2.5,4.2])back.ln(P(x,a+.15,.75),P(x,a+.02,.75),1.4);
    back.pl(qX(a+.02,.6,4.4,.15,1.5),GLASS,1.4);rug(back,1.6,1.6,1.8,1.8);it=[item('spk',4.3+1.0,r=>{box(r,4.1,.8,0,.35,.35,.7,{hatch:2.4});const c=P(4.45,.98,.45);r.el(c[0],c[1],4,5,INK,1);}),plant(.5,4.4),plant(4.5,4.4)];
  }else if(p.type==='music'){winX(back,a,1,.6,1,.8);winX(back,a,3,.6,1,.8);pic(2.2,1.1,c=>{back.el(c[0]-3,c[1]+3,3,2.4,INK,.8);back.ln([c[0],c[1]+3],[c[0],c[1]-6],1);});rug(back,2.6,2.6,1.4,1.4);
    it=[item('piano',.6+1.0,r=>{box(r,.45,.3,0,1.5,.55,1.0,{hatch:2.6});box(r,.45,.85,.62,1.5,.22,.06,{hatch:0});for(let i=0;i<14;i++){const x=.5+i*.1;r.ln(P(x,1.07,.68),P(x,.86,.68),i%2?1.6:.5);}}),stool(1.2,1.4),
      ...[[2.8,1.6],[3.6,1.9],[2.5,2.6],[3.4,2.9]].map(([x,y])=>item('ms'+x,x+y,r=>{r.ln(P(x,y,0),P(x,y,.75),1.4);r.pl(qY(x-.2,x+.2,y,.75,1.0),PAPER,1);})),
      ...[[2.7,1.9],[3.5,2.2],[2.4,2.9],[3.3,3.2]].map(([x,y])=>stool(x,y)),item('drum',4.2+3.8,r=>{const c=P(4.2,3.8,.35);r.el(c[0],c[1],10,6,PAPER,1.2);r.ln(P(4.0,3.8,0),P(4.0,3.8,.35),1);r.ln(P(4.4,3.8,0),P(4.4,3.8,.35),1);}),plant(.5,4.4)];
  }else if(p.type==='library'){it=[shelf(.45,.28,1.3),shelf(1.9,.28,1.3),shelf(3.35,.28,1.2),item('sh2',.3+2.8,r=>{box(r,.3,2.2,0,.25,1.4,1.2,{hatch:2.6});}),
      table(1.4,2.0,1.2,.6,r=>{for(const x of[1.6,2.2]){const c=P(x,2.3,.55);r.pl([[c[0]-6,c[1]-2],[c[0],c[1]],[c[0]+6,c[1]-2],[c[0],c[1]-5]],PAPER,.8);}}),stool(1.6,1.8),stool(2.3,1.8),stool(1.6,2.85),stool(2.3,2.85),
      table(3.0,3.0,.8,.6,r=>{const c=P(3.4,3.3,.55);r.ln(c,[c[0],c[1]-10],1);r.el(c[0],c[1]-12,5,3,PAPER,1);}),stool(3.2,2.8),stool(3.2,3.85),plant(4.4,4.4),sofa(.28,3.8,.9)];
  }else if(p.type==='psy'){winX(back,a,1.5,.6,.7,.55);pic(2.6,.95,c=>{back.ln([c[0]-6,c[1]+4],[c[0]-1,c[1]-3],1);back.ln([c[0]-1,c[1]-3],[c[0]+6,c[1]+5],1);});rug(back,1.4,1.4,1.2,1.2);
    it=[item('ac1',1.0+1.3,r=>{box(r,.8,1.1,0,.6,.6,.32,{hatch:2.8});box(r,.8,1.0,0,.6,.14,.75,{hatch:2.4});}),item('ac2',2.6+2.1,r=>{box(r,2.4,2.0,0,.6,.6,.32,{hatch:2.8});box(r,2.86,2.0,0,.14,.6,.75,{hatch:2.4});}),
      table(1.75,1.75,.4,.4,r=>{cup(r,1.9,1.9,.55);}),shelf(2.2,.28,1.1),plant(.5,2.9),plant(3.3,.6),sofa(.28,2.3,1.0)];
  }else if(p.type==='sawmill'){rug(back,0,0,0,0);
    it=[item('saw',2+2.3,r=>{box(r,1.2,1.8,0,1.8,.8,.55,{hatch:2.6});const c=P(2.1,2.2,.55);r.el(c[0],c[1]-6,13,13,PAPER,1.2);for(let i=0;i<12;i++){const q=i/12*6.283;r.ln([c[0]+Math.cos(q)*13,c[1]-6+Math.sin(q)*13],[c[0]+Math.cos(q)*16,c[1]-6+Math.sin(q)*16],1);}box(r,.6,2.0,.55,3,.4,.12,{hatch:0});}),
      item('logs',.8+4.2,r=>{for(let i=0;i<4;i++){const y=3.9+i*.25;r.pl(qY(.5,2.0,y+.22,0,.22),PAPER,1);const c=P(2.0,y+.11,.11);r.el(c[0],c[1],5,6,PAPER,1);}}),
      item('planks',4+4,r=>{for(let j=0;j<6;j++)box(r,3.4,3.6,j*.08,1.6,.7,.08,{hatch:0,w:.8});}),item('bench',4.3+1.5,r=>{box(r,4.0,.6,0,1.4,.55,.55,{hatch:2.6});})];
  }else if(p.type==='studio'){winX(back,a,1,.6,1,.8);winX(back,a,3,.6,1,.8);pic(.6,1.1,c=>textY(back,'GG',.85,a,1.28,11));pic(2.2,1.1,c=>textY(back,'ИГРА!',2.45,a,1.28,9));rug(back,3,3.2,1.2,1.2);
    const desk=(x,y)=>[item('dk'+x+y,x+y+.55,r=>{box(r,x-.6,y+.3,.46,1.2,.42,.06,{hatch:0});r.ln(P(x-.55,y+.68,0),P(x-.55,y+.68,.46),2);r.ln(P(x+.55,y+.68,0),P(x+.55,y+.68,.46),2);monitor(r,x+.12,y+.6,.52);cup(r,x-.4,y+.55,.52);}),stool(x,y)];
    it=[...desk(1.3,1),...desk(2.9,1),...desk(1.3,2.7),shelf(3.5,.28,1.1),plant(.5,4.4),plant(4.5,4.4),counter(3.9,1.7,.7,.35,r=>{box(r,4,1.75,.58,.25,.22,.3,{hatch:2});cup(r,4.45,1.95,.58);})];
  }else if(p.type==='shop'){it=[shelf(.5,.28,1.3),shelf(2.2,.28,1.3),counter(1.1,1.25,1.8,.4,r=>{box(r,2.3,1.3,.58,.3,.25,.2,{hatch:2});const c=P(1.5,1.5,.6);r.pl([[c[0]-5,c[1]-12],[c[0]+5,c[1]-12],[c[0]+4,c[1]],[c[0]-4,c[1]]],GLASS,1);}),item('cr1',.6+2.9,r=>{box(r,.35,2.2,0,.4,.9,.35,{hatch:2.4});for(let i=0;i<7;i++){const c=P(.45+r.r()*.2,2.3+i*.11,.42);r.el(c[0],c[1],3.6,3.4,PAPER,.8);}}),item('cr2',6.2,r=>{box(r,3.2,2.75,0,.45,.45,.35,{hatch:2.4});for(let i=0;i<5;i++){const c=P(3.3+r.r()*.25,2.85+r.r()*.25,.42);r.el(c[0],c[1],4,3.6,DARK,.7);}})];
  }else if(p.type==='cafe'){pic(2.6,.8,()=>textY(back,'МЕНЮ',2.85,a,.98,9));it=[shelf(.6,.28,1.2),counter(.6,1.25,1.9,.4,r=>{box(r,1.8,1.3,.58,.35,.25,.35,{hatch:2});cup(r,1.1,1.5,.58);cup(r,1.3,1.55,.58);}),
    table(1.05,2.35,.5,.5,r=>{cup(r,1.2,2.6,.55);plate(r,1.4,2.65,.55);}),table(2.75,2.65,.5,.5,r=>{plate(r,3,2.9,.55);}),stool(.85,2.45),stool(1.75,2.2),stool(.9,2.95),stool(2.45,2.95),stool(3.4,2.7),plant(3.6,.6)];}
  front.pl(qY(a,s/2-.35,b,0,.16),PAPER,1.3);front.pl(qY(s/2+.35,b,b,0,.16),PAPER,1.3);front.pl(qX(b,a,b,0,.16),PAPER,1.3);front.hatch(qX(b,a,b,0,.16),1.1,4,.5);
  for(const[x,y]of[[b,a],[a,b]])back.ln(P(x,y,0),P(x,y,h),1.8);
  return{back,front,items:it};
}
/* ---------- открытые места: список предметов {rec, x, y} с ключом глубины ---------- */
function fir(r,H,deco){r.ln([0,0],[0,-H*.16],4);const n=4;for(let i=0;i<n;i++){const y0=-H*(.12+i*.2),w=H*(.34-i*.07),y1=y0-H*.32,pts=[[0,y1]];const m=5;for(let j=0;j<=m;j++){const t=j/m;pts.push([w-2*w*t,y0+(j%2?-3:3)*H/70+Math.sin(t*3.14)*H*.03]);}r.pl(pts,PAPER,1.3);
    for(let j=0;j<11;j++){const t=r.r(),x=(t*2-1)*w*.8,y=y0-r.r()*H*.16;if(Math.abs(x)<w*(1-(y0-y)/(H*.32)))r.ln([x,y],[x+(x>0?3:-3),y+4],.8);}r.hatch([[w*.25,y0-2],[w*.9,y0],[0,y1]],1.2,3.4,.6);}
  if(deco){for(let i=0;i<20;i++){const t=r.r(),y=-H*(.16+t*.62),w=H*.3*(1-t*.9);const x=(r.r()*2-1)*w;r.el(x,y,3.2,3.2,r.r()<.5?DARK:PAPER,1);}const c=-H*1.06,s=[];for(let i=0;i<10;i++){const a=-1.57+i*.628,q=i%2?4:9;s.push([Math.cos(a)*q,c+Math.sin(a)*q]);}r.pl(s,PAPER,1.4);}}
const obj=(seed,x,y,f,ky)=>{const r=new Rec(seed);f(r);return{rec:r,x,y,key:ky??x+y};};
const bench=(x,y,seed='b')=>obj(seed+x+y,x,y,r=>{box(r,-.55,-.15,.2,1.1,.3,.06,{hatch:0});r.pl(qY(-.55,.55,-.18,.36,.56),PAPER,1.1);for(const i of[-.45,.45]){r.ln(P(i,.12,0),P(i,.12,.2),2);r.ln(P(i,-.15,.2),P(i,-.18,.5),1.6);}});
const OPEN={
 camp(p){const L=[];L.push(obj('fire',3,3,r=>{for(let i=0;i<9;i++){const a=i/9*6.28;r.el(Math.cos(a)*15,Math.sin(a)*7.5,4.6,3.2,i%2?WASH:PAPER,1);}r.ln([-10,3],[9,-5],3.4);r.ln([-9,-5],[10,3],3.4);r.ln([0,5],[0,-7],3);}));
  for(let i=0;i<7;i++){const a=.4+i/7*6.283,x=3+Math.cos(a)*1.35,y=3+Math.sin(a)*1.35;L.push(obj('log'+i,x,y,r=>{const c=[0,-5];r.pl([[-8,-9],[8,-9],[8,0],[-8,0]],PAPER,1.1);r.el(0,-9,8,3.6,PAPER,1.1);r.el(0,-9,4,1.8,0,.6);r.hatch([[2,-8],[8,-8],[8,0],[2,0]],1.4,2.4,.5);},x+y-.12));}
  L.push(obj('kettle',4.9,1.3,r=>{for(const i of[-12,12])r.ln([i,2],[i*.2,-26],2);r.ln([0,-26],[0,-14],1);r.el(0,-9,8,6.5,DARK,1.2);}));
  L.push(obj('wood',1,1.1,r=>{for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)r.el(-16+i*8+j*4,-4-j*7,4.2,4,PAPER,1);}));
  L.push(obj('tabl',.9,4.9,r=>{box(r,-.6,-.35,.42,1.2,.7,.06,{hatch:0});for(const[i,j]of[[-.5,.3],[.5,.3],[.5,-.3]])r.ln(P(i,j,0),P(i,j,.42),2);plate(r,-.2,0,.5);plate(r,.25,.1,.5);cup(r,.1,-.15,.5);}));return L;},
 playground(p,k=1){const L=[];const add=(t,o)=>{if(k>t)L.push(o);};
  add(.15,obj('sand',1.2,1.2,r=>{box(r,-.8,-.8,0,1.6,1.6,.14,{hatch:3});r.pl(qZ(-.68,.68,-.68,.68,.12),WASH,.8);for(let i=0;i<22;i++){const c=P((r.r()-.5)*1.2,(r.r()-.5)*1.2,.12);r.ln(c,[c[0]+1,c[1]],1.2);}const c=P(.1,.1,.12);r.pl([[c[0]-7,c[1]],[c[0]+7,c[1]],[c[0],c[1]-10]],PAPER,1);}));
  add(.4,obj('slide',3.9,1.2,r=>{box(r,-.35,-.5,1,.75,.75,.08,{hatch:2.4});for(const[i,j]of[[-.35,.25],[.4,.25],[.4,-.5]])r.ln(P(i,j,0),P(i,j,1.5),2.2);r.ln(P(-.35,.25,1.5),P(.4,.25,1.5),1.6);r.pl([P(-.4,.3,1.95-.4),P(.45,.3,1.55),P(.03,-.1,2.15)],PAPER,1.3);
    r.pl([P(-.2,.25,1.05),P(.25,.25,1.05),P(.25,1.75,.12),P(-.2,1.75,.12)],PAPER,1.6);r.ln(P(-.2,.25,1.2),P(-.2,1.75,.26),1.6);r.ln(P(.25,.25,1.2),P(.25,1.75,.26),1.6);for(let i=0;i<5;i++)r.ln(P(.4,-.4,.15+i*.18),P(.7,-.4,.15+i*.18),1.2);r.ln(P(.7,-.4,0),P(.7,-.4,1.1),1.6);},4.9));
  add(.65,obj('swing',.9,3.4,r=>{for(const j of[-.9,.9]){r.ln(P(-.35,j,0),P(0,j,1.5),2.2);r.ln(P(.35,j,0),P(0,j,1.5),2.2);}r.ln(P(0,-1,1.5),P(0,1,1.5),2.6);for(const j of[-.45,.35]){r.ln(P(0,j-.14,1.5),P(0,j-.14,.35),.9);r.ln(P(0,j+.14,1.5),P(0,j+.14,.35),.9);box(r,-.1,j-.17,.3,.2,.34,.05,{hatch:0});}}));
  add(.85,obj('goal',4.7,3.5,r=>{r.ln(P(0,-.7,0),P(0,-.7,.75),2.2);r.ln(P(0,.7,0),P(0,.7,.75),2.2);r.ln(P(0,-.7,.75),P(0,.7,.75),2.2);for(let i=-.5;i<.7;i+=.2)r.ln(P(0,i,.75),P(.35,i,0),.5);for(let z=.2;z<.7;z+=.2)r.ln(P(.2,-.7,z),P(.2,.7,z),.5);}));
  add(.9,bench(2.4,.5));return L;},
 square(p,k=1,o={}){const L=[];if(k>.5)for(const[x,y]of[[1.1,1.1],[3,.7],[4.9,1.1]])L.push(bench(x,y));
  if(k>.7&&o.tree)L.push(obj('bigfir'+(o.deco?1:0),3,3,r=>fir(r,190,o.deco)));return L;},
 well(p,k=1){return[obj('well'+(k<1),1.1,.95,r=>{if(k>.3){const c=[0,0];r.pl([[-20,-18],[20,-18],[20,0],[10,7],[-10,7],[-20,0]],PAPER,1.4);for(let j=0;j<3;j++)for(let i=-2;i<3;i++)r.el(i*8+(j%2?4:0),-13+j*6,4,2.8,j%2?WASH:PAPER,.8);r.el(0,-18,20,9,PAPER,1.4);r.el(0,-18,14,6,DARK,1);}
   else{r.el(0,0,18,9,WASH,1.2);r.el(0,1,11,5,DARK,1);r.pl([[22,2],[46,2],[33,-12]],PAPER,1.2);r.hatch([[22,2],[46,2],[33,-12]],.3,3,.7);}
   if(k>.6){r.ln([-17,-18],[-17,-54],2.6);r.ln([17,-18],[17,-54],2.6);r.ln([-17,-40],[21,-40],2.2);r.ln([0,-40],[0,-26],.9);r.pl([[-4,-27],[4,-27],[3,-20],[-3,-20]],PAPER,1);}
   if(k>=1){r.pl([[-28,-50],[0,-70],[28,-50],[0,-44]],PAPER,1.5);r.hatch([[0,-70],[28,-50],[0,-44]],1,3.2,.6);}})];},
 nature(){return[];},
 pool(p,k=1){const L=[],s=p.size;if(k>=.85){for(const x of[1.4,2.8,4.2])L.push(obj('lng'+x,x,.32,r=>{box(r,-.25,-.12,.14,.75,.32,.06,{hatch:0});r.pl([P(-.25,-.12,.2),P(-.25,.2,.2),P(-.45,.2,.5),P(-.45,-.12,.5)],PAPER,1.1);for(const[i,j]of[[-.2,.15],[.45,.15],[.45,-.1]])r.ln(P(i,j,0),P(i,j,.14),1.4);}));
    L.push(obj('ladder',s-.95,s-.75,r=>{for(const i of[-.15,.15]){r.ln(P(i,-.1,-.3),P(i,-.1,.55),1.8);r.ln(P(i,-.1,.55),P(i,.15,.6),1.8);}for(let z=-.2;z<.5;z+=.2)r.ln(P(-.15,-.1,z),P(.15,-.1,z),1.2);}));}
  if(k>=.6)L.push(obj('poolsign',s-1.3,s+.4,r=>ideaSign(r,0,0,p.idea)));return L;},
 stop(){return[obj('stop',3.6,.3,r=>{r.ln([0,2],[0,-56],2.6);r.pl([[-13,-72],[13,-72],[13,-50],[-13,-50]],PAPER,1.6);r.pl([[-8,-67],[8,-67],[8,-58],[-8,-58]],WASH,1.1);r.el(-5,-57,1.8,1.8,INK,.6);r.el(5,-57,1.8,1.8,INK,.6);r.ln([0,-67],[0,-58],.8);})];},
};
function ground(p,k=1){const r=new Rec('gr'+p.id),s=p.size;
  if(p.type==='pool'){const m=.75,d=-.3,W='#e9eef0';if(k<.3){const q=qZ(m,s-m,m,s-m,0);r.pl(q,WASH,1.6);r.hatch(q,.5,4,.6);for(let i=0;i<4;i++){const c=P(s+.3,1+i*1.3);r.el(c[0],c[1]-4,14,8,WASH,1);}return r;}
    r.pl(qZ(m-.4,s-m+.4,m-.4,s-m+.4,0),PAPER,1.6);for(let x=m-.2;x<s-m+.4;x+=.4){r.ln(P(x,m-.4),P(x,m),.5,WASH2);r.ln(P(x,s-m),P(x,s-m+.4),.5,WASH2);}for(let y=m-.2;y<s-m+.4;y+=.4){r.ln(P(m-.4,y),P(m,y),.5,WASH2);r.ln(P(s-m,y),P(s-m+.4,y),.5,WASH2);}
    r.pl(qY(m,s-m,m,d,0),WASH,1.2);r.pl(qX(m,m,s-m,d,0),WASH2,1.2);for(let x=m+.3;x<s-m;x+=.3)r.ln(P(x,m,d),P(x,m,0),.4);
    if(k>=.6){const w=qZ(m,s-m,m,s-m,d*.6);r.pl(w,W,1.3);for(let i=0;i<26;i++){const c=P(m+.3+r.r()*(s-2*m-.6),m+.3+r.r()*(s-2*m-.6),d*.6);r.path([[c[0]-7,c[1]],[c[0]-3,c[1]-2],[c[0]+1,c[1]],[c[0]+5,c[1]-2]],.8,'#8f95a0');}textY(r,'ГОРЯЧИЙ',s/2,m+.05,d*.6+.02,0.1);}
    else{const q=qZ(m,s-m,m,s-m,d);r.pl(q,WASH,1.2);for(let x=m+.4;x<s-m;x+=.4)r.ln(P(x,m,d),P(x,s-m,d),.5,WASH2);}
    r.pl(qY(m,s-m,s-m,d*.6,0),PAPER,1.2);r.pl(qX(s-m,m,s-m,d*.6,0),PAPER,1.2);return r;}
  if(p.type==='square'){const n=s*2,m=Math.floor(k*1.6*n);r.pl(qZ(.2,s-.2,.2,s-.2,0),k>.2?PAPER:null,1.3);for(let i=1;i<n&&i<m;i++){r.ln(P(.2,i/2),P(s-.2,i/2),.5,WASH2);r.ln(P(i/2,.2),P(i/2,s-.2),.5,WASH2);}if(k>.6){const c=P(3,3);r.el(c[0],c[1],70,35,PAPER,1.2);r.el(c[0],c[1],62,31,0,.7);}}
  else if(p.type==='playground'){const q=qZ(.1,s-.1,.1,s-.1,0);r.pl(q,null,.9);for(let i=0;i<60*k;i++){const c=P(.3+r.r()*(s-.6),.3+r.r()*(s-.6));r.ln(c,[c[0]+1.6,c[1]],1);}for(let i=0;i<=s;i+=.5){if(k>.9){for(const[x,y]of[[i,0],[0,i]]){r.ln(P(x,y,0),P(x,y,.35),1.8);}}}if(k>.9){r.ln(P(0,0,.25),P(s,0,.25),1.2);r.ln(P(0,0,.25),P(0,s,.25),1.2);}}
  else if(p.type==='camp'){for(let i=0;i<70;i++){const a=r.r()*6.28,d=Math.sqrt(r.r())*2.5,c=P(3+Math.cos(a)*d,3+Math.sin(a)*d);r.ln(c,[c[0]+2+r.r()*3,c[1]+.4],.7,WASH2);}}
  return r;}

/* автобус: едет на запад, к нам левым бортом */
const BUS=(()=>{const r=new Rec('bus'),L=4.6,W=1.35,z=.28,h=1.78;shadow(r,0,L,0,W,.5);for(const x of[.95,3.6]){const c=P(x,W,.24);r.el(c[0],c[1],12,13,DARK,1.6);r.el(c[0],c[1],5,5.6,PAPER,1);}{const c=P(L,.4,.22);r.el(c[0],c[1],8,11,DARK,1.3);}
  r.pl(qY(0,L,W,z,h),PAPER,1.8);r.pl(qX(L,0,W,z,h),PAPER,1.8);r.hatch(qX(L,0,W,z,.95),1.1,3.4,.6);r.pl(qZ(0,L,0,W,h),PAPER,1.8);r.pl(qZ(.2,L-.2,.15,W-.15,h),WASH,.9);
  r.pl(qY(.12,.72,W,.95,1.55),GLASS,1.3);for(let i=0;i<4;i++){const x=1.52+i*.75;r.pl(qY(x,x+.62,W,.95,1.55),GLASS,1.3);r.ln(P(x+.1,W,1.1),P(x+.28,W,1.42),.5);}
  r.pl(qY(.82,1.4,W,z+.02,1.55),WASH,1.5);r.ln(P(1.11,W,z),P(1.11,W,1.55),1);r.pl(qX(L,.18,W-.18,1.0,1.55),GLASS,1.3);
  r.hatch(qY(0,.8,W,.62,.82),.1,2.6,.8);r.hatch(qY(1.42,L,W,.62,.82),.1,2.6,.8);textY(r,'ГОРОД В КЛЕТКУ',2.95,W,.5,9.5);{const c=P(L,.22,.5),d=P(L,W-.22,.5);r.el(c[0],c[1],2.6,3.4,DARK,1);r.el(d[0],d[1],2.6,3.4,DARK,1);}
  for(let i=0;i<5;i++)box(r,1+i*.6,.35,h,.42,.5,.16+.08*(i%2),{hatch:2.6,w:.9});return r;})();
/* ---------- деревья и мелочи ---------- */
const TREES=[];for(let i=0;i<9;i++){const r=new Rec('tree'+i);r.ln([-12,2],[16,4],.6,WASH2);r.hatch([[0,0],[26,4],[20,9],[-4,6]],.1,2.6,.5,'rgba(34,37,45,.4)');
  if(i<5)fir(r,62+i*11);else if(i<8){const H=58+i*4;r.pl([[-3.4,0],[3.4,0],[.8,-H],[-.8,-H]],PAPER,1.2);for(let j=0;j<6;j++)r.ln([-2.4,-5-j*8],[.6,-6-j*8],1.5);
    for(let j=0;j<11;j++){const y=-H*(.34+j*.062),q=j%2?1:-1,l=(26-j*1.7)*(.8+r.r()*.4),e=[q*l*.78,y-l*.72];r.ln([0,y],e,1.2);for(let k=1;k<4;k++){const m=[e[0]*k/3.4,y+(e[1]-y)*k/3.4],d=q*(k%2?1:-.3);r.ln(m,[m[0]+d*8,m[1]-7-r.r()*4],.7);}}}
  else{r.pl([[-3,0],[3,0],[2,-20],[-2,-20]],PAPER,1.2);r.el(0,-38,21,22,PAPER,1.3);r.hatch([[4,-58],[20,-40],[16,-22],[2,-18]],1.1,4,.6);}TREES.push(r);}
const LAMP=new Rec('lamp');LAMP.el(0,0,5,2.6,PAPER,1.1);LAMP.ln([0,0],[0,-64],2.4);LAMP.pl([[-6,-64],[6,-64],[4,-78],[-4,-78]],GLASS,1.3);LAMP.pl([[-8,-78],[8,-78],[0,-86]],DARK,1.1);

/* ============================================================ ЛЮДИ ============================================================ */
const TONE={black:INK,dark:DARK,wash:WASH2,paper:PAPER,brown:'#70747e',light:'#f1f0ea',grey:'#c9ccd1',plain:PAPER};
let J=rng(1);const j=(a=.5)=>(J()-.5)*2*a;
function limb(g,p,w,f){g.beginPath();g.moveTo(p[0][0],p[0][1]);if(p.length===3)g.quadraticCurveTo(p[1][0]*1.0,p[1][1],p[2][0],p[2][1]);else for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.strokeStyle=INK;g.lineWidth=w+3.4;g.stroke();g.strokeStyle=f;g.lineWidth=w;g.stroke();}
/* рука: плечо, локоть, кисть. Локоть всегда смотрит вниз и назад, а не вверх */
function elbow(S,H,l,mir){let dx=H[0]-S[0],dy=H[1]-S[1],d=Math.hypot(dx,dy)||.01;const m=2*l*.985;if(d>m){H[0]=S[0]+dx*m/d;H[1]=S[1]+dy*m/d;dx=H[0]-S[0];dy=H[1]-S[1];d=m;}
  const h=Math.sqrt(Math.max(0,l*l-d*d/4)),q=mir?-1:1,E=[(S[0]+H[0])/2-dy/d*h*q,(S[1]+H[1])/2+dx/d*h*q],k=Math.max(0,Math.min(1,(1.15-d/l)/.6)); /* сильно согнутая рука: локоть опущен */
  return[E[0]+(S[0]+l*.42*(mir?-1:1)-E[0])*k,E[1]+(S[1]+l*.9-E[1])*k];}
function shape(g,f,fill,w=2){g.beginPath();f();if(fill){g.fillStyle=fill;g.fill();}if(w){g.strokeStyle=INK;g.lineWidth=w;g.stroke();}}
const el=(g,x,y,a,b,f,w=2,r=0)=>shape(g,()=>g.ellipse(x,y,a,b,r,0,6.29),f,w);
const li=(g,a,b,w=1.6,c=INK)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.strokeStyle=c;g.lineWidth=w;g.stroke();};
function head(g,L,o){ /* центр головы в (0,0), смотрит вправо */
  const R=L.child?14.5:15,ht=TONE[L.hairTone]||INK,st=L.hairTone==='light'||L.hairTone==='grey'?INK:'#9a9ea8',bk=o.back,hat=o.hat;
  if(L.hair==='long'&&o.closed){shape(g,()=>{g.moveTo(-R*.8,-R*.7);g.bezierCurveTo(-R*2,-R*.4,-R*2,R*1.1,-R*1.1,R*1.3);g.quadraticCurveTo(-R*.4,R*1.1,-R*.3,R*.6);},ht);for(let i=0;i<3;i++)li(g,[-R*(1.1+i*.15),-R*.2+i*3],[-R*(1.3+i*.1),R*.7+i],1,st);}
  if(L.hair==='ponytail'){shape(g,()=>{g.moveTo(-R*.7,-R*.5);g.bezierCurveTo(-R*2,-R*.7,-R*2.1,R*.9,-R*1.6,R*1.5);g.quadraticCurveTo(-R*1.2,R*.6,-R*.7,R*.1);},ht);li(g,[-R*1.2,-R*.2],[-R*1.6,R*.9],1,st);}
  el(g,j(.3),0,R*.93,R,PAPER,2.2);
  if(!bk){
    el(g,-R*.5,R*.12,R*.16,R*.24,PAPER,1.5);
    const bl=o.closed||o.blink;for(const x of[R*.08,R*.62]){if(bl){li(g,[x-2,R*.02],[x+2,R*.05],1.7);}else{el(g,x,0,1.65,2.1,INK,0);}
      if(L.female&&!bl)li(g,[x+1.2,-1.4],[x+3.6,-2.2],1.2);L.female?li(g,[x-2.2,-R*.4-(o.happy?1.2:0)],[x+2.4,-R*.38-(o.happy?1:0)],1.2):li(g,[x-2.4,-R*.3-(o.happy?1.2:0)],[x+2.2,-R*.34],L.child?1.2:2);}
    if(L.glasses){el(g,R*.06,0,4,4,null,1.4);el(g,R*.64,0,3.6,4,null,1.4);li(g,[-R*.2,0],[-R*.5,-1],1.2);}
    li(g,[R*.42,R*.08],[R*.5,R*.28],1.4);li(g,[R*.5,R*.28],[R*.36,R*.3],1.2);
    if(L.child){li(g,[-R*.12,R*.38],[0,R*.32],1);li(g,[R*.75,R*.36],[R*.84,R*.3],1);}
    const b=L.beard,bt=L.hairTone==='grey'?'#d9dbde':ht;
    if(b==='full'||b==='short'){shape(g,()=>{const d=b==='full'?1.45:1.1;g.moveTo(-R*.62,R*.15);g.bezierCurveTo(-R*.7,R*d,R*.5,R*(d+.2),R*.88,R*.2);g.quadraticCurveTo(R*.66,R*.42,R*.34,R*.4);g.quadraticCurveTo(-R*.2,R*.42,-R*.62,R*.15);},bt,1.6);}
    if(b==='moustache')shape(g,()=>{g.moveTo(R*.4,R*.36);g.quadraticCurveTo(-R*.05,R*.4,-R*.15,R*.68);g.quadraticCurveTo(R*.4,R*.62,R*.95,R*.6);g.quadraticCurveTo(R*.75,R*.36,R*.4,R*.36);},bt,1.4);
    else if(o.talk)el(g,R*.36,R*.62,2.4,2.8,b?PAPER:DARK,1.3);
    else{g.beginPath();g.moveTo(R*.12,R*.54);g.quadraticCurveTo(R*.38,R*(o.happy?.82:.68),R*.64,R*.52);g.strokeStyle=b?PAPER:INK;g.lineWidth=1.6;g.stroke();}
  }
  /* причёска */
  if(L.hair!=='bald'||bk){
    if(bk&&L.hair!=='bald'){shape(g,()=>{g.ellipse(0,-1,R*.99,R*1.02,0,0,6.29);},ht);for(let i=-2;i<3;i++)li(g,[i*4,-R*.7],[i*5.2,R*.6],1,st);}
    else if(L.hair==='curly'){for(const[x,y,r]of[[-.85,.05,.36],[-.88,-.4,.4],[-.5,-.82,.42],[0,-1.0,.42],[.48,-.86,.4],[.82,-.5,.34]])el(g,x*R,y*R,r*R,r*R,ht,1.6);}
    else if(L.hair!=='bald'){shape(g,()=>{g.moveTo(-R*.62,R*.3);g.quadraticCurveTo(-R*1.2,R*.1,-R*1.02,-R*.4);g.bezierCurveTo(-R*.8,-R*1.35,R*.8,-R*1.4,R*.98,-R*.3);
        if(L.hair==='messy'){g.lineTo(R*.72,-R*.62);g.lineTo(R*.52,-R*.3);g.lineTo(R*.28,-R*.66);g.lineTo(R*.02,-R*.3);g.lineTo(-R*.2,-R*.6);}
        else if(L.female){g.quadraticCurveTo(R*.6,-R*.5,R*.3,-R*.82);g.quadraticCurveTo(-R*.1,-R*.45,-R*.42,-R*.3);}
        else{g.quadraticCurveTo(R*.5,-R*.62,R*.1,-R*.55);g.quadraticCurveTo(-R*.3,-R*.5,-R*.42,-R*.28);}
        g.quadraticCurveTo(-R*.5,0,-R*.62,R*.3);},ht);
      if(L.hair==='messy'){for(const[x,y]of[[-.4,-1.25],[.1,-1.4],[.5,-1.2]]){shape(g,()=>{g.moveTo(x*R-4,-R*.95);g.lineTo(x*R,y*R);g.lineTo(x*R+4,-R*.95);},ht,1.5);}}
      for(let i=0;i<3;i++)li(g,[-R*.7+i*6,-R*.55-i*1.2],[-R*.35+i*7,-R*.95],1,st);}
    if(L.hair==='bald'&&bk)li(g,[-R*.7,R*.4],[R*.7,R*.4],1.4);
  }else{li(g,[-R*.2,-R*.8],[R*.2,-R*.86],1.1);shape(g,()=>{g.moveTo(-R*.95,-R*.2);g.quadraticCurveTo(-R*1.1,R*.4,-R*.6,R*.45);g.quadraticCurveTo(-R*.6,0,-R*.95,-R*.2);},ht,1.5);}
  if(L.hair==='long'&&!o.closed){const n=R*(.9+(L.hairLen||2.2)*.42),q=o.sway||0;shape(g,()=>{g.moveTo(-R*.98,-R*.25);g.bezierCurveTo(-R*1.3,R*.5,-R*1.05+q*.4,n*.7,-R*.86+q,n);g.quadraticCurveTo(-R*.5+q*.6,n*.75,-R*.52,R*.75);g.quadraticCurveTo(-R*.66,R*.35,-R*.56,-R*.1);},ht,1.9);li(g,[-R*.86,R*.1],[-R*.84+q*.5,n*.72],1,st);}
  /* шапки */
  if(hat==='helmet'){shape(g,()=>{g.moveTo(-R*1.08,-R*.35);g.bezierCurveTo(-R*1.05,-R*1.7,R*1,-R*1.7,R*1.02,-R*.4);g.lineTo(R*1.42,-R*.28);g.lineTo(R*1.35,-R*.12);g.lineTo(-R*1.1,-R*.2);g.closePath();},PAPER,2.2);li(g,[-3,-R*1.33],[-4,-R*.4],1.5);li(g,[4,-R*1.33],[5,-R*.4],1.5);}
  if(hat==='pompom'||hat==='beanie'){shape(g,()=>{g.moveTo(-R*1.05,-R*.2);g.bezierCurveTo(-R*1.1,-R*1.75,R*1.1,-R*1.75,R*1.05,-R*.28);g.closePath();},DARK,2);shape(g,()=>{g.rect(-R*1.12,-R*.5,R*2.24,R*.36);},PAPER,1.8);for(let i=-3;i<4;i++)li(g,[i*4.4,-R*.46],[i*4.4,-R*.18],1);if(hat==='pompom')el(g,0,-R*1.55,5.2,5,PAPER,1.8);}
  if(hat==='beret'){shape(g,()=>{g.moveTo(-R*.95,-R*.55);g.bezierCurveTo(-R*1.8,-R*1.2,-R*.3,-R*1.65,R*.5,-R*1.35);g.bezierCurveTo(R*1.3,-R*1.1,R*1.1,-R*.7,R*.85,-R*.62);g.closePath();},DARK,2);li(g,[-R*.3,-R*1.42],[-R*.2,-R*1.7],2);}
}
/* длинные волосы за спиной: рисуются раньше тела */
function hairBack(g,L,hc,q){if(L.hair!=='long')return;const R=15,ht=TONE[L.hairTone]||INK,st=L.hairTone==='light'||L.hairTone==='grey'?INK:'#9a9ea8',n=R*(L.hairLen||2.2);g.save();g.translate(hc[0],hc[1]);
  shape(g,()=>{g.moveTo(-R*.6,-R*.7);g.bezierCurveTo(-R*1.5,-R*.2,-R*1.25,n*.45,-R*1.5+q*.5,n*.72);g.bezierCurveTo(-R*1.62+q,n*.9,-R*1.25+q,n,-R*.95+q,n*1.04);g.quadraticCurveTo(-R*.55+q,n*.98,-R*.2+q*.6,n*1.02);g.quadraticCurveTo(R*.5+q*.4,n*.98,R*.78+q*.3,n*.86);g.bezierCurveTo(R*1.05,n*.55,R*.95,R*.6,R*.8,-R*.3);},ht,2.2);
  for(let i=0;i<5;i++)li(g,[-R*(1.08-i*.12),R*.4+i*2],[-R*(1.32-i*.2)+q*.8,n*(.9-(i%2)*.1)],1,st);g.restore();}
/* o: pose, d (0..3), ph секунды, out на улице, boil */
function person(g,L,o){
  J=rng(Math.floor(o.ph*5)%3*97+(L.seed||1));const kid=L.child,bk=false /* спиной к зрителю не поворачиваемся: вместо этого вполоборота */,fl=o.d===0||o.d===2,ph=o.ph+(L.seed||0)%7,B=L.build||1;
  const leg=kid?17:36,tor=kid?22:34,sw=(kid?9:L.female?10:12)*B,hw=(kid?8:L.female?9:9.5)*B,pose=o.pose,seat=kid?13:18;
  g.save();const sc=.4*(L.height||1);g.scale(fl?-sc:sc,sc);g.lineCap=g.lineJoin='round';
  if(pose==='sleep'){g.translate(0,0);g.rotate(fl?.25:-.25);head(g,L,{closed:true});g.restore();return 20*sc;}
  let hip=-leg,bob=0,lean=0,lhand=null,rhand=null,ll,rl,happy=false,talk=o.talk&&Math.sin(ph*13)>0;
  const s=Math.sin,w=ph*(kid?10.5:8);const sit=['sit','type','eat','read','guitar'].includes(pose)||(o.sit&&pose!=='toys');
  const A=kid?18:31; /* длина руки */
  if(pose==='walk'){bob=Math.abs(s(w))*-2;const a=s(w);ll=[a*leg*.42,Math.max(0,Math.cos(w))*-6];rl=[-a*leg*.42,Math.max(0,-Math.cos(w))*-6];}
  else if(pose==='jump'){const h=Math.abs(s(ph*5));bob=-h*14;ll=[-4,bob*.8];rl=[5,bob*.8];happy=true;}
  else if(pose==='dance'){bob=-Math.abs(s(ph*5))*3;lean=s(ph*2.5)*.09;ll=[-5+s(ph*5)*4,0];rl=[6,-Math.max(0,s(ph*5))*6];happy=true;}
  else if(pose==='kick'){const k=s(ph*3);ll=[-4,0];rl=[6+Math.max(0,k)*13,-Math.max(0,k)*9];lean=-.06;happy=true;}
  else if(pose==='yoga'){const k=s(ph*1.1)*.5+.5;ll=[0,0];rl=[7+k*9,-2-k*9];lean=-.05*k;}
  else{ll=[-5,0];rl=[6,0];bob=s(ph*2)*.5;}
  if(sit){hip=-seat;bob=s(ph*1.6)*.4;}
  if(pose==='toys'){hip=-7;bob=0;}
  /* тень */
  g.save();g.globalAlpha=.16;el(g,2,1,sit?17:15*B,5,INK,0);g.restore();
  const hy=hip+bob,sy0=hy-tor+3,hc=[lean*30+(bk?-1:1),sy0-(kid?13:15.5)];
  const LS=[-sw+2.5,sy0+6],RS=[sw-2.5,sy0+6],AL=kid?10:17;
  const D=(dx,dy,S)=>[S[0]+dx,S[1]+dy];
  switch(pose){
    case'walk':lhand=D(-s(w)*A*.42+1,A*.97,LS);rhand=D(s(w)*A*.42+1,A*.97,RS);break;
    case'type':lhand=[12+s(ph*17)*1.5,hy-11];rhand=[19+s(ph*19+1)*1.5,hy-10];break;
    case'eat':{const k=Math.max(0,s(ph*1.7));lhand=[10,hy-8];rhand=[18-k*10,hy-9-k*(tor*.75)];break;}
    case'cup':case'cook':{if(pose==='cook'){lhand=[14,sy0+A*.55];rhand=[19+Math.cos(ph*5)*4,sy0+A*.5+s(ph*5)*2];}else{const k=Math.max(0,s(ph*.9));lhand=D(-2.5,A*1.02,LS);rhand=kid?[14-k*4,sy0+13-k*13]:[17-k*5,sy0+20-k*22];}break;}
    case'warm':lhand=[17,sy0+13+s(ph*1.3)];rhand=[22,sy0+15+s(ph*1.3+1)];break;
    case'wave':lhand=D(-2.5,A*1.02,LS);rhand=[sw+9+s(ph*8)*4,sy0-A*.55];happy=true;break;
    case'point':lhand=D(-2.5,A*1.02,LS);rhand=[sw+A*.84,sy0+3+s(ph)*1.5];break;
    case'think':lhand=[7,hy-9];rhand=[kid?9:10,sy0-1];break;
    case'yoga':{const k=s(ph*1.1)*.5+.5;lhand=[-sw-15+k*9,sy0+9-k*36];rhand=[sw+15-k*9,sy0+9-k*36];break;}
    case'stretch':lhand=[-sw-4,sy0-A*.7+s(ph*2)*2];rhand=[sw+4,sy0-A*.7];break;
    case'clap':{const k=Math.abs(s(ph*7))*6;lhand=[10-k*.4,sy0+12];rhand=[13+k,sy0+12];happy=true;break;}
    case'jump':case'dance':lhand=[-sw-9,sy0-A*.35+s(ph*6)*7];rhand=[sw+9,sy0-A*.35-s(ph*6)*7];break;
    case'reach':lhand=[8,sy0-A*.7+s(ph*3)*3];rhand=[15,sy0-A*.75];happy=true;break;
    case'phone':case'read':lhand=[13,sy0+(sit?19:15)];rhand=[20,sy0+(sit?19:15)];break;
    case'shop':lhand=D(-2.5,A*1.0,LS);rhand=[sw+A*.5,sy0+9+s(ph*1.2)*7];break;
    case'hammer':{const k=Math.pow(Math.abs(s(ph*3.2)),.6);lhand=[14,sy0+A*.62];rhand=[19,sy0+A*.5-k*26];lean=.07;break;}
    case'saw':lhand=[12,sy0+A*.72];rhand=[20+s(ph*6)*7,sy0+A*.62];lean=.14;break;
    case'shovel':{const k=s(ph*2.6);lhand=[7,sy0+17+k*3];rhand=[19,sy0+27+k*5];lean=.12+k*.06;break;}
    case'fish':lhand=[14,sy0+17];rhand=[19,sy0+14];break;
    case'guitar':lhand=[25,sy0+9];rhand=[4+s(ph*9)*2,hy-9+s(ph*9)*3];happy=true;break;
    case'toys':lhand=[10,hy-2];rhand=[17+s(ph*3)*4,hy+1];happy=true;break;
    default:lhand=D(-2.5,A*1.02,LS);rhand=D(2,A*1.02,RS);}
  if(sit&&pose==='sit'){lhand=[8,hy-5];rhand=[14,hy-5];}
  const hold=o.hold; if(hold&&!['sleep','type','eat','read','guitar','toys','hammer','saw'].includes(pose))lhand=[-sw-4,kid?sy0-4:hy+2];
  const top=TONE[L.topTone]||PAPER,bot=TONE[L.bottomTone]||WASH2,arm=L.top==='vest'?WASH:top,lw=(kid?7.6:8.6)*(.6+B*.4),aw=(kid?6:6.6)*(.6+B*.4);
  const shoe=(x,y)=>{shape(g,()=>{g.moveTo(x-4.5,y);g.quadraticCurveTo(x-4.5,y-6,x+1,y-6);g.quadraticCurveTo(x+10,y-5,x+10,y);g.closePath();},INK,1.4);};
  const mir=pose==='stretch'||pose==='jump'||pose==='dance'||pose==='yoga';
  const armD=(S,H,near)=>{const E=elbow(S,H,AL,!near&&mir),dx=H[0]-E[0],dy=H[1]-E[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,W=[H[0]-ux*2.6,H[1]-uy*2.6],q=kid?.86:1;
    el(g,H[0],H[1],3.5*q,3.2*q,PAPER,1.6,Math.atan2(uy,ux));if(pose==='point'&&near)limb(g,[H,[H[0]+ux*5.5,H[1]+uy*5.5]],1.6,PAPER);
    const path=()=>{g.beginPath();g.moveTo(S[0],S[1]);g.lineTo(S[0]+(E[0]-S[0])*.72,S[1]+(E[1]-S[1])*.72);g.quadraticCurveTo(E[0],E[1],E[0]+(W[0]-E[0])*.28,E[1]+(W[1]-E[1])*.28);g.lineTo(W[0],W[1]);};
    path();g.strokeStyle=INK;g.lineWidth=aw+3.4;g.stroke();path();g.strokeStyle=arm;g.lineWidth=aw;g.stroke();
    li(g,[W[0]-uy*aw*.5-ux*1.4,W[1]+ux*aw*.5-uy*1.4],[W[0]+uy*aw*.5-ux*1.4,W[1]-ux*aw*.5-uy*1.4],1.1,arm===DARK||arm===INK?'#c4c7cd':INK);};
  g.rotate(lean*.6);
  const sway=pose==='walk'?-2-Math.abs(s(w))*2:s(ph*1.1)*.9;hairBack(g,L,hc,sway);armD(LS,lhand,false);
  /* ноги */
  if(pose==='toys'){limb(g,[[-3,hy],[14,hy-3],[20,-2]],lw,bot);limb(g,[[2,hy],[17,hy+1],[9,-1]],lw,bot);shoe(20,0);}
  else if(sit){const kx=kid?9:15;limb(g,[[-3,hy-2],[kx-3,hy+1]],lw,bot);limb(g,[[kx-3,hy+1],[kx-2,-3]],lw,bot);shoe(kx-3,0);limb(g,[[4,hy-1],[kx+4,hy+2]],lw,bot);limb(g,[[kx+4,hy+2],[kx+5,-2]],lw,bot);shoe(kx+4,1);}
  else{for(const[f,x]of[[ll,-hw*.45],[rl,hw*.45]]){const F=[x+f[0]*.95,f[1]-3],H0=[x,hy-2];limb(g,[H0,[(H0[0]+F[0])/2+(pose==='walk'?4:pose==='yoga'&&f===rl?3:1.5),(H0[1]+F[1])/2],F],L.bottom==='skirt'?5.6:lw,L.bottom==='skirt'?DARK:bot);shoe(F[0]-2,f[1]);}}
  /* туловище */
  const low=L.top==='coat'?(sit?4:12):L.top==='hoodie'?4:2;
  if(L.bottom==='skirt'&&!sit)shape(g,()=>{g.moveTo(-hw,hy-6);g.quadraticCurveTo(-hw-5,hy+10,-hw-7,hy+18);g.quadraticCurveTo(0,hy+22,hw+7,hy+18);g.quadraticCurveTo(hw+4,hy+8,hw,hy-6);},bot,2);
  const body=()=>{g.moveTo(-sw*.5,sy0);g.quadraticCurveTo(-sw,sy0+1,-sw,sy0+8);const wa=L.female?hw*.82:hw*(B>1.2?1.25:1.02);g.quadraticCurveTo(-wa,sy0+tor*.55,-hw-(low>5?3:0),hy+low);g.quadraticCurveTo(0,hy+low+3,hw+(low>5?3:0),hy+low);g.quadraticCurveTo(wa,sy0+tor*.55,sw,sy0+8);g.quadraticCurveTo(sw,sy0+1,sw*.5,sy0);g.closePath();};
  shape(g,body,top,2.3);
  g.save();g.beginPath();body();g.clip();const inv=L.topTone==='dark'||L.topTone==='black',pc=inv?'#c4c7cd':INK;
  if(L.pattern==='stripe')for(let y=sy0+4;y<hy+low;y+=6.5)li(g,[-20,y],[20,y+j(.4)],2.8,pc);
  if(L.pattern==='check'){for(let y=sy0+4;y<hy+low;y+=6)li(g,[-20,y],[20,y],1.1,pc);for(let x=-18;x<19;x+=6)li(g,[x,sy0],[x,hy+low],1.1,pc);}
  if(L.pattern==='dots')for(let y=sy0+6;y<hy+low;y+=7)for(let x=-18+(y%2?3:0);x<19;x+=7)el(g,x,y,1.2,1.2,pc,0);
  g.globalAlpha=.5;for(let i=0;i<5;i++)li(g,[-sw+1+i*1.6,sy0+tor*.4+i*4],[-sw+7+i*1.4,sy0+tor*.4+i*4+8],1,pc);g.globalAlpha=1;
  if(L.top==='vest'&&!bk){li(g,[-sw*.55,sy0],[-sw*.5,hy+4],3.4,DARK);li(g,[sw*.6,sy0],[sw*.55,hy+4],3.4,DARK);li(g,[-20,sy0+tor*.62],[20,sy0+tor*.62],3.6,DARK);}
  if(L.top==='vest'&&bk){li(g,[-sw*.8,sy0],[sw*.6,hy],3.4,DARK);li(g,[sw*.8,sy0],[-sw*.6,hy],3.4,DARK);}
  if(L.top==='coat'&&!bk){li(g,[3,sy0],[3.6,hy+low],1.6,pc);for(let i=0;i<3;i++)el(g,7,sy0+9+i*9,1.4,1.4,INK,0);}
  if(L.top==='hoodie'&&!bk){li(g,[0,sy0+2],[-1,sy0+12],1.6,'#f2f2ee');li(g,[6,sy0+2],[7,sy0+11],1.6,'#f2f2ee');shape(g,()=>{g.moveTo(-6,hy-11);g.lineTo(9,hy-11);g.lineTo(12,hy-1);g.lineTo(-9,hy-1);g.closePath();},null,0);g.strokeStyle='#c4c7cd';g.lineWidth=1.4;g.stroke();}
  g.restore();
  if(L.overalls){shape(g,()=>{g.rect(-6,hy-12,bk?12:13,13);},DARK,1.6);li(g,[-5,hy-12],[-6,sy0+2],2.6,DARK);li(g,[6,hy-12],[6,sy0+2],2.6,DARK);}
  if(L.top!=='coat'&&!L.overalls)li(g,[-hw,hy+1],[hw,hy+1],1.5);
  if(pose==='guitar'){g.save();g.translate(7,hy-9);g.rotate(-.42);el(g,0,0,12,9.5,PAPER,2);el(g,9,0,7,7,PAPER,1.8);el(g,4,0,3,3,INK,0);li(g,[12,0],[34,0],4.6);li(g,[12,0],[34,0],2,PAPER);li(g,[-7,0],[34,0],.8);g.restore();}
  /* голова */
  g.save();g.translate(hc[0],hc[1]);if(pose==='read'||pose==='type'||pose==='phone')g.translate(1.5,1.5);li(g,[0,12],[0,18],kid?6:8,PAPER);
  const hat=L.hat&&(o.out)?L.hat:o.out?L.hatOut:null;head(g,L,{back:bk,sway:sway*.5,hat,happy:happy||talk,talk,blink:pose==='yoga'||(ph*1.0%4.3)<.13});g.restore();
  if(L.scarf&&o.out){const f=L.scarf==='plain'?'#d3d6db':WASH2,y=sy0+1,q=s(ph*2)*.8,z=kid?9:13; /* конец шарфа плоский, с бахромой: не похож на руку */
    shape(g,()=>{g.moveTo(-3.5,y+3);g.lineTo(2.5,y+4);g.lineTo(2+q,y+4+z);g.lineTo(-4.5+q,y+3+z);g.closePath();},f,1.6);for(let i=0;i<3;i++)li(g,[-3.6+i*2.6+q,y+4+z],[-3.9+i*2.6+q*1.3,y+7.5+z],1.1);
    if(L.scarf!=='plain')for(const i of[.35,.7])li(g,[-3.8+q*i,y+3+z*i],[2.2+q*i,y+4+z*i],1.6);
    limb(g,[[-sw*.6,y],[0,y+4],[sw*.62,y]],5.6,f);if(L.scarf!=='plain')for(let i=-2;i<3;i++)li(g,[i*3.4,y-.5],[i*3.4+1,y+4.6],1.3);}
  armD(RS,rhand,true);
  /* предметы */
  const H=rhand;
  if(pose==='hammer'){li(g,H,[H[0]+9,H[1]-12],3);li(g,[H[0]+5,H[1]-16],[H[0]+14,H[1]-8],6.5);}
  if(pose==='saw'){shape(g,()=>{g.moveTo(H[0]+2,H[1]-3);g.lineTo(H[0]+27,H[1]+6);g.lineTo(H[0]+25,H[1]+9);g.lineTo(H[0],H[1]+5);g.closePath();},PAPER,1.5);}
  if(pose==='shovel'){li(g,[lhand[0]-4,lhand[1]-9],[H[0]+9,H[1]+15],2.8);shape(g,()=>{g.moveTo(H[0]+4,H[1]+13);g.lineTo(H[0]+14,H[1]+10);g.lineTo(H[0]+18,H[1]+22);g.lineTo(H[0]+10,H[1]+24);g.closePath();},WASH2,1.6);}
  if(pose==='cup'||(pose==='eat'))shape(g,()=>{g.rect(H[0]+1,H[1]-6,6,7);},PAPER,1.5);
  if(pose==='cook'){el(g,H[0]+3,H[1]+7,9,4,DARK,1.6);li(g,H,[H[0]+3,H[1]+6],1.8);}
  if(pose==='phone')shape(g,()=>{g.rect(H[0]-5,H[1]-9,7,11);},DARK,1.5);
  if(pose==='read')shape(g,()=>{g.moveTo(8,H[1]-9);g.lineTo(17,H[1]-6);g.lineTo(27,H[1]-10);g.lineTo(27,H[1]+3);g.lineTo(17,H[1]+6);g.lineTo(8,H[1]+3);g.closePath();g.moveTo(17,H[1]-6);g.lineTo(17,H[1]+6);},PAPER,1.6);
  if(pose==='shop'){shape(g,()=>{const q=lhand;g.moveTo(q[0]-6,q[1]+3);g.lineTo(q[0]+6,q[1]+3);g.lineTo(q[0]+7,q[1]+15);g.lineTo(q[0]-7,q[1]+15);g.closePath();},PAPER,1.6);}
  if(pose==='fish'){g.beginPath();g.moveTo(H[0],H[1]);g.quadraticCurveTo(H[0]+28,H[1]-34,H[0]+52,H[1]-30);g.strokeStyle=INK;g.lineWidth=2;g.stroke();li(g,[H[0]+52,H[1]-30],[H[0]+54+s(ph*2),H[1]+16],.8);el(g,H[0]+54+s(ph*2),H[1]+17+s(ph*2),2,3,DARK,1);}
  if(pose==='toys'){shape(g,()=>{g.rect(H[0]+1,H[1]-6,11,5);g.rect(H[0]+3,H[1]-10,6,4);},PAPER,1.5);el(g,H[0]+4,H[1],2,2,INK,0);el(g,H[0]+10,H[1],2,2,INK,0);}
  if(pose==='kick'){const k=Math.max(0,s(ph*3-.5)),q=Math.max(0,s(ph*1.5));el(g,22+k*22,-5-k*13,5.5,5.5,PAPER,1.7);shape(g,()=>{const x=22+k*22,y=-5-k*13;g.moveTo(x,y-2.5);g.lineTo(x+2.4,y);g.lineTo(x,y+2.6);g.lineTo(x-2.4,y);},INK,0);}
  if(o.bag){shape(g,()=>{g.rect(-sw-14,-20,15,17);},WASH2,1.8);li(g,[-sw-10,-20],[-sw-3,-20],2.4);}
  g.restore();return(-(sy0)+(kid?32:34))*sc;
}
function cat(g,ph,walk,fl){J=rng(Math.floor(ph*5)%3);g.save();g.scale(fl?-.4:.4,.4);g.lineCap=g.lineJoin='round';const s=Math.sin;g.save();g.globalAlpha=.16;el(g,0,1,17,4,INK,0);g.restore();
  if(walk){for(const[x,o]of[[-9,0],[-5,2],[7,1],[11,3]])li(g,[x,-9],[x+s(ph*11+o)*5,0],4);el(g,0,-13,14,6.5,INK,0);g.beginPath();g.moveTo(-12,-15);g.quadraticCurveTo(-24,-18,-22+s(ph*3)*3,-31);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke();g.translate(15,-21);}
  else{el(g,-1,-10,10,11,INK,0);g.beginPath();g.moveTo(-8,-3);g.quadraticCurveTo(-22,-1,-20+s(ph*2)*4,-11);g.strokeStyle=INK;g.lineWidth=3.6;g.stroke();g.translate(3,-24);}
  el(g,0,0,8,7,INK,0);shape(g,()=>{g.moveTo(-7,-3);g.lineTo(-6,-12);g.lineTo(-1,-6);g.moveTo(7,-3);g.lineTo(7,-12);g.lineTo(2,-6);},INK,0);if(ph%5>.2){el(g,-1,-1,1.7,2,PAPER,0);el(g,5,-1,1.7,2,PAPER,0);}for(const y of[1,3])li(g,[7,y+1],[14,y],.8);g.restore();}
window.ART={INK,PAPER,WASH,WASH2,DARK,TW,TH,ZH,P,Rec,rng,EXT,construction,interior,OPEN,ground,TREES,LAMP,BUS,person,cat,MZ,box,qZ,fir,obj};
})();
