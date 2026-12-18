/* Звук города: весёлая музыка в духе Sims, «симлиш» жителей и звуки мира. Всё синтезируется в браузере. */
(function(){
let ac=null,on=false,master,mus,sfx,noise,nextNote=0,step=0,amb={};
const h=(...a)=>{let x=2166136261;const s=a.join('|');for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619);}x^=x>>>13;x=Math.imul(x,0x5bd1e995);return((x^x>>>15)>>>0)/4294967296;};
const mtof=m=>440*Math.pow(2,(m-69)/12),R=Math.random;
let saved=null;try{saved=localStorage.getItem('city-sound');}catch(e){}
function init(){
  ac=new (window.AudioContext||window.webkitAudioContext)();
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;comp.connect(ac.destination);
  master=ac.createGain();master.gain.value=0;master.connect(comp);
  mus=ac.createGain();mus.gain.value=.45;mus.connect(master);sfx=ac.createGain();sfx.gain.value=.9;sfx.connect(master);
  const n=ac.sampleRate*2;noise=ac.createBuffer(1,n,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  /* река и ветер: постоянный шум, громкость меняется */
  for(const k of['river','fire','engine']){const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const f=ac.createBiquadFilter(),g=ac.createGain();g.gain.value=0;
    if(k==='river'){f.type='lowpass';f.frequency.value=700;}else if(k==='fire'){f.type='bandpass';f.frequency.value=900;f.Q.value=.6;}else{f.type='lowpass';f.frequency.value=180;}
    s.connect(f);f.connect(g);g.connect(sfx);s.start();amb[k]=g;}
  nextNote=ac.currentTime+.1;
}
function env(g,t,a,peak,dec,end=.0001){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(Math.max(end,.0001),t+a+dec);}
function tone(t,f,type,peak,dec,dest,a=.005,detune=0){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o.detune.value=detune;env(g,t,a,peak,dec);o.connect(g);g.connect(dest);o.start(t);o.stop(t+a+dec+.05);return o;}
function nz(t,dur,type,freq,q,peak,dest,pan=0){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ac.createGain();env(g,t,.002,peak,dur);
  let out=g;if(pan){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);out=p;}s.connect(f);f.connect(g);out.connect(dest);s.start(t,R()*1.5);s.stop(t+dur+.05);}
/* ---------- музыка: светлый босса-лаунж, как в режиме строительства Sims ---------- */
const BPM=112,B=60/BPM,E=B/2;
const PROG=[[48,[64,67,71,74]],[45,[60,64,67,71]],[50,[60,65,69,72]],[43,[59,65,69,74]],[41,[60,64,65,69]],[40,[59,62,67,71]],[50,[60,65,69,72]],[43,[59,62,65,69]]];
const SCALE=[72,74,76,79,81,83,84,86,88];
let night=0,hasMusic=true;
function ep(t,m,dur,v){const f=mtof(m);tone(t,f,'sine',v,dur+.6,mus,.006);tone(t,f*2,'sine',v*.16,.35,mus,.004);tone(t,f*7.02,'sine',v*.04,.08,mus,.002);}
function scheduleStep(t,i){const bar=Math.floor(i/8),e=i%8,[root,ch]=PROG[bar%8],sw=e%2?E*.16:0,T=t+sw,day=1-night;
  if(e===0)ch.forEach((m,k)=>ep(T+k*.012,m,B*1.6,.055));
  if(e===3||e===6)ch.forEach((m,k)=>ep(T+k*.01,m,B*.5,.04));
  if(e===0)tone(T,mtof(root-12),'triangle',.22,B*1.7,mus,.01);
  if(e===3)tone(T,mtof(root-12+7),'triangle',.17,B*1.2,mus,.01);
  if(e===7)tone(T,mtof(root-12+(PROG[(bar+1)%8][0]>root?-1:2)),'triangle',.12,B*.5,mus,.01);
  /* маримба-мелодия */
  const sec=Math.floor(bar/8)%4;if(sec>0&&h('m',bar%16,e,sec)<(e%2?.32:.55)){const m=SCALE[Math.floor(h('n',bar%16,e,sec)*SCALE.length)],f=mtof(m);tone(T,f,'sine',.075,.5,mus,.003);tone(T,f*4,'sine',.02,.09,mus,.002);}
  /* барабаны днём */
  if(day>.3){nz(T,.045,'highpass',7000,.7,(e%2?.05:.028)*day,mus);if(e===0||e===4){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(110,T);o.frequency.exponentialRampToValueAtTime(48,T+.12);env(g,T,.003,.28*day,.16);o.connect(g);g.connect(mus);o.start(T);o.stop(T+.25);}
    if(e===2||e===6)tone(T,1750,'triangle',.05*day,.025,mus,.001);}
}
function musicTick(){if(!hasMusic)return;while(nextNote<ac.currentTime+.25){scheduleStep(nextNote,step);step++;nextNote+=E;}}
/* ---------- симлиш ---------- */
const VOW=[[800,1200],[500,1900],[300,2300],[520,900],[350,800],[650,1700]],talking={};
function babble(p,pan,vol,len=6,ask=false){const L=p.look||{},base=(L.child?300:L.female?215:118)*(.88+h(p.id,'v')*.26),t=ac.currentTime+.02,n=Math.max(3,Math.min(10,len)),dt=.105+h(p.id,'r')*.04;
  const o=ac.createOscillator();o.type='sawtooth';const vca=ac.createGain(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g2=ac.createGain(),lp=ac.createBiquadFilter(),pn=ac.createStereoPanner(),out=ac.createGain();
  f1.type=f2.type='bandpass';f1.Q.value=7;f2.Q.value=10;g2.gain.value=.55;lp.type='lowpass';lp.frequency.value=3600;pn.pan.value=Math.max(-.9,Math.min(.9,pan));out.gain.value=vol*1.6;
  o.connect(vca);vca.connect(f1);vca.connect(f2);f2.connect(g2);f1.connect(lp);g2.connect(lp);lp.connect(pn);pn.connect(out);out.connect(sfx);vca.gain.setValueAtTime(0,t);
  const ns=ac.createBufferSource();ns.buffer=noise;const nf=ac.createBiquadFilter();nf.type='bandpass';nf.frequency.value=3800;nf.Q.value=1.5;const ng=ac.createGain();ng.gain.setValueAtTime(0,t);ns.connect(nf);nf.connect(ng);ng.connect(pn);
  let tt=t;for(let i=0;i<n;i++){const v=VOW[Math.floor(R()*VOW.length)],d=dt*(.75+R()*.6),last=i===n-1,f0=base*(1+(R()-.45)*.28)*(last&&ask?1.35:last?.85:1);
    o.frequency.linearRampToValueAtTime(f0,tt+.03);f1.frequency.setValueAtTime(v[0]*(L.child?1.25:L.female?1.12:1),tt);f2.frequency.setValueAtTime(v[1]*(L.child?1.2:L.female?1.1:1),tt);
    if(R()<.55){ng.gain.setValueAtTime(.22,tt);ng.gain.linearRampToValueAtTime(0,tt+.03);}
    vca.gain.linearRampToValueAtTime(.9,tt+.025);vca.gain.linearRampToValueAtTime(.12,tt+d*.92);tt+=d;if(R()<.12&&!last)tt+=.08;}
  vca.gain.linearRampToValueAtTime(0,tt+.04);o.frequency.setValueAtTime(base,t);o.start(t);o.stop(tt+.1);ns.start(t,R());ns.stop(tt+.1);talking[p.id]=performance.now()+(tt-t)*1000;}
/* ---------- звуки мира ---------- */
function knock(t,pan,v){tone(t,180,'triangle',.3*v,.07,sfx,.001);nz(t,.04,'bandpass',1400,2,.25*v,sfx,pan);}
function saw(t,pan,v){nz(t,.18,'bandpass',2600,4,.12*v,sfx,pan);}
function bird(){const t=ac.currentTime+.01,f=2400+R()*1800,n=2+Math.floor(R()*4),pn=ac.createStereoPanner();pn.pan.value=R()*1.6-.8;pn.connect(sfx);
  for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.13;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*(1.3+R()*.4),s+.07);env(g,s,.005,.035,.08);o.connect(g);g.connect(pn);o.start(s);o.stop(s+.12);}}
function horn(){const t=ac.currentTime+.02;for(const[f,d]of[[392,.22],[494,.22],[392,.4]].map((x,i)=>[x[0],x[1]+i*0]))0;[[0,392],[0,494],[.3,392],[.3,494]].forEach(([s,f])=>tone(t+s,f,'square',.05,.22,sfx,.01));nz(t+.75,.5,'highpass',2500,.5,.06,sfx);}
function meow(pan=0){const t=ac.currentTime+.01,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner();p.pan.value=pan;o.type='sawtooth';o.frequency.setValueAtTime(520,t);o.frequency.linearRampToValueAtTime(780,t+.18);o.frequency.linearRampToValueAtTime(420,t+.5);
  f.type='bandpass';f.Q.value=5;f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1600,t+.2);f.frequency.linearRampToValueAtTime(700,t+.5);env(g,t,.04,.18,.5);o.connect(f);f.connect(g);g.connect(p);p.connect(sfx);o.start(t);o.stop(t+.6);}
function strum(pan,v){const t=ac.currentTime+.01,bar=Math.floor(step/8),[root,ch]=PROG[bar%8];[root,...ch].forEach((m,i)=>{const f=mtof(m<55?m:m-12);tone(t+i*.018,f,'triangle',.06*v,.9,sfx,.003);tone(t+i*.018,f*2,'sine',.02*v,.3,sfx,.002);});}
function clap(pan,v){nz(ac.currentTime+R()*.05,.06,'bandpass',1300,1.2,.18*v,sfx,pan);}
function pop(){if(!ac||!on)return;tone(ac.currentTime+.005,880,'sine',.08,.07,sfx,.002);tone(ac.currentTime+.04,1320,'sine',.05,.06,sfx,.002);}
const lastPh={},lastSay={};let lastChat=0,lastBird=0,hornFor=null;
function tick(o){if(!on||!ac)return;night=o.nl;musicTick();mus.gain.setTargetAtTime(.45*(1-.45*o.nl),ac.currentTime,.5);
  const{Z,W,H}=o,now=performance.now(),vz=Math.max(0,Math.min(1,(Z-.35)/.7));
  /* река */
  const wx=(o.cam.x/32+o.cam.y/16)/2,wy=(o.cam.y/16-o.cam.x/32)/2,dr=Math.abs(wy-o.riverY(wx));amb.river.gain.setTargetAtTime(Math.max(0,1-dr/14)*.06*(.4+vz*.6),ac.currentTime,.4);
  /* костёр */
  const c=o.toS(o.camp[0],o.camp[1]),dc=Math.hypot(c[0]-W/2,c[1]-H/2)/Math.max(W,H),fv=o.burn?Math.max(0,1-dc*1.6)*(.3+vz*.7):0;amb.fire.gain.setTargetAtTime(fv*.05*(.6+.4*Math.sin(now/300)),ac.currentTime,.1);
  if(fv>.05&&R()<fv*.35)nz(ac.currentTime+R()*.03,.015,'highpass',3000,.7,.12*fv,sfx,(c[0]/W-.5));
  /* автобус */
  let ev=0;if(o.bus){const b=o.toS(o.bus.sx,o.bus.sy);const d=Math.hypot(b[0]-W/2,b[1]-H/2)/Math.max(W,H);ev=Math.max(0,1-d*1.4)*(o.bus.moving?1:.4)*o.bus.fade;
    if(o.bus.stop&&ev>.1&&hornFor!==o.bus.key){hornFor=o.bus.key;horn();}}amb.engine.gain.setTargetAtTime(ev*.22,ac.currentTime,.3);
  /* птицы днём */
  if(o.nl<.5&&now-lastBird>2500&&R()<.02){lastBird=now;bird();}
  /* люди */
  const vis=[];for(const q of o.people){const s=q.s;if(s.pose==='sleep')continue;const sc=o.toS(...o.P(s.x,s.y));if(sc[0]<-60||sc[0]>W+60||sc[1]<-60||sc[1]>H+60)continue;
    const pan=(sc[0]/W-.5)*1.4,inside=s.inb&&!(o.openA[s.inb.id]>.5),v=vz*(inside?.35:1);if(v<.05)continue;vis.push({q,pan,v});
    const ph=(o.ph+q.p.n*1.7),k=q.p.id;
    if(s.pose==='hammer'){const a=Math.sin(ph*3.2);if(lastPh[k]!==undefined&&Math.sign(a)!==Math.sign(lastPh[k])&&a>0)knock(ac.currentTime+.01,pan,v*.8);lastPh[k]=a;}
    else if(s.pose==='saw'){const a=Math.sin(ph*6);if(lastPh[k]!==undefined&&Math.sign(a)!==Math.sign(lastPh[k]))saw(ac.currentTime+.01,pan,v*.7);lastPh[k]=a;}
    else if(s.pose==='guitar'){const a=Math.sin(ph*1.5);if(lastPh[k]!==undefined&&lastPh[k]<0&&a>=0)strum(pan,v);lastPh[k]=a;}
    else if(s.pose==='clap'&&R()<.04*v)clap(pan,v*.6);
    if(s.say&&lastSay[k]!==s.say&&(talking[k]||0)<now){lastSay[k]=s.say;babble(q.p,pan,.11*v,Math.round(s.say.length/3),/\?$/.test(s.say));}else if(!s.say)lastSay[k]=null;}
  /* фоновая болтовня там, где собрались люди */
  if(now-lastChat>650&&vis.length>1){lastChat=now;const busy=Object.values(talking).filter(t=>t>now).length,cand=vis.filter(x=>(talking[x.q.p.id]||0)<now&&['party','warm','guitar','eat','greet','arrive','buy','play','ball','dance','sing'].includes(x.q.s.seg.act));
    if(busy<3&&cand.length&&R()<.5){const x=cand[Math.floor(R()*cand.length)];babble(x.q.p,x.pan,.07*x.v,3+Math.floor(R()*6),R()<.3);}}
}
function setOn(v){on=v;try{localStorage.setItem('city-sound',v?'1':'0');}catch(e){}if(v){if(!ac)init();ac.resume();master.gain.setTargetAtTime(1.5,ac.currentTime,.3);}else if(ac)master.gain.setTargetAtTime(0,ac.currentTime,.15);window.dispatchEvent(new Event('soundchange'));}
document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():on&&ac.resume();});
/* звук включается с первым касанием, если его не выключали раньше */
const first=()=>{removeEventListener('pointerdown',first,true);if(saved!=='0'&&!on)setOn(true);};addEventListener('pointerdown',first,true);
window.SND={tick,setOn,isOn:()=>on,pop,meow:()=>on&&ac&&meow(),babbleFor:p=>{if(on&&ac)babble(p,0,.12,5,true);}};
})();
