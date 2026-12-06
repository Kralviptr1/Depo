'use strict';
/* ---------- AYARLAR (oyuncu tercihleri + test için değer değişiklikleri) ---------- */
const DEFAULTS=JSON.parse(JSON.stringify(TUNING));
function getPath(p,o){return p.split('.').reduce((a,k)=>a[k],o||TUNING);}
function setPath(p,v){const ks=p.split('.');let o=TUNING;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=v;}
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
const SET=Object.assign({cam:'full',vib:true,quality:'auto',debug:false,music:true,diff:'normal'},lsGet('wa_settings')||{});
let OVR=lsGet('wa_tuning')||{};
for(const k in OVR){try{setPath(k,OVR[k]);}catch(e){delete OVR[k];}}
let LOWFX=SET.quality==='low';
const PERF={acc:0,n:0,fps:60,bad:0};
function DF(){return TUNING.difficulty[SET.diff]||TUNING.difficulty.normal;}
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
const btnRects={};
function cacheRects(){for(const id of ['atk','skill','dodge','ult','parry']){const el=document.getElementById(id);if(el)btnRects[id]=el.getBoundingClientRect();}}
function resize(){DPR=LOWFX?1:Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);cacheRects();}
addEventListener('resize',resize);resize();

const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a);
function angDiff(a,b){let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;}

/* ---------- SES ---------- */
let AC=null,master=null,muffle=null,noiseBuf=null;
function initAudio(){
 if(AC){if(AC.state==='suspended')AC.resume();return;}
 try{AC=new (window.AudioContext||window.webkitAudioContext)();
  muffle=AC.createBiquadFilter();muffle.type='lowpass';muffle.frequency.value=18000;
  master=AC.createGain();master.gain.value=0.6;master.connect(muffle);muffle.connect(AC.destination);
  const len=AC.sampleRate;noiseBuf=AC.createBuffer(1,len,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 }catch(e){AC=null;}
}
function setMuffle(on){if(!AC)return;const t=AC.currentTime;muffle.frequency.cancelScheduledValues(t);muffle.frequency.setTargetAtTime(on?600:18000,t,on?0.03:0.18);}
function sNoise(dur,f0,f1,vol,type,q,delay){if(!AC)return;const t=AC.currentTime+(delay||0);const src=AC.createBufferSource();src.buffer=noiseBuf;const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.Q.value=q||1;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);const g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);src.connect(fl);fl.connect(g);g.connect(master);src.start(t,Math.random()*0.4);src.stop(t+dur+0.05);}
function sTone(dur,f0,f1,vol,type,delay){if(!AC)return;const t=AC.currentTime+(delay||0);const o=AC.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);}
const SFX={
 swing(h){sNoise(h?0.24:0.12,h?1800:3000,h?450:900,h?0.35:0.2,'bandpass',0.9);},
 hit(l,c){sNoise(0.06,4500,2500,0.45,'highpass',0.7);sNoise(0.14,1300,300,0.55,'bandpass',1.2);sTone(0.16+l*0.09,160,38,0.45+l*0.17,'sine');if(c){sTone(0.4,260,1200,0.16,'sawtooth');sNoise(0.45,7000,1500,0.22,'bandpass',3,0.02);}},
 whoosh(){sNoise(0.4,300,3800,0.5,'bandpass',2.5);},
 dodge(){sNoise(0.16,700,2600,0.22,'bandpass',1.6);},
 heart(){sTone(0.14,72,40,0.9);sTone(0.14,66,38,0.7,'sine',0.2);},
 warn(){sTone(0.09,1000,1000,0.07,'triangle');},
 warnH(){sTone(0.26,520,330,0.13,'square');},
 ult(){sTone(0.7,180,900,0.22,'sawtooth');sNoise(0.7,400,5000,0.3,'bandpass',1.5);},
 ko(){sTone(1.5,110,26,0.95);sNoise(1.1,2200,80,0.6,'lowpass',0.7);},
 bell(){sTone(0.6,660,650,0.12,'triangle');sTone(0.6,990,980,0.06,'sine');},
 drop(){sTone(0.28,320,110,0.13,'square');},
 near(){sNoise(0.24,2600,6500,0.32,'bandpass',5);},
 parryUp(){sNoise(0.06,5200,3000,0.14,'highpass',1);},
 clash(p){p=p||1;sTone(0.4,1900*p,1800*p,0.12,'square');sTone(0.45,2650*p,2600*p,0.08,'triangle');sNoise(0.22,7000,3000,0.35,'highpass',1);},
 crowd(v){sNoise(1.4,500,900,0.16*(v||1),'bandpass',0.6);sNoise(1.1,1200,1800,0.08*(v||1),'bandpass',0.8,0.1);},
 thud(){sTone(0.3,90,35,0.6);sNoise(0.25,900,200,0.3,'lowpass',0.8);}
};
/* ---------- MÜZİK: savaş davulları (yoğunluk 0-2) ---------- */
const MUS={next:0,step:0,lvl:0};
function drum(t,f0,f1,dur,vol){if(!AC)return;const d=Math.max(0,t-AC.currentTime);sTone(dur,f0,f1,vol,'sine',d);}
function musStep(st,t){
 const L=MUS.lvl;if(L<=0)return;const v=0.5;
 if(st%8===0)drum(t,72,38,0.45,0.55*v);
 if(st%8===6)drum(t,64,36,0.3,0.32*v);
 if(st%4===2)sNoise(0.05,3200,2600,0.05*v,'bandpass',2,Math.max(0,t-AC.currentTime));
 if(L>=2){if(st%2===1)drum(t,st%4===1?130:105,70,0.16,0.22*v);if(st%16===12||st%16===14)drum(t,58,32,0.5,0.45*v);
  sNoise(0.03,8000,6000,0.025*v,'highpass',1,Math.max(0,t-AC.currentTime));}
}
function musTick(){
 if(!AC||!SET.music||AC.state!=='running')return;
 const spb=60/(MUS.lvl>=3?150:MUS.lvl>=2?124:100)/2;
 if(MUS.next<AC.currentTime-0.05)MUS.next=AC.currentTime+0.03;
 while(MUS.next<AC.currentTime+0.12){musStep(MUS.step,MUS.next);MUS.next+=spb;MUS.step=(MUS.step+1)%16;}
}
function vib(p){if(typeof SET!=='undefined'&&!SET.vib)return;try{if(navigator.vibrate)navigator.vibrate(p);}catch(e){}}

/* ---------- OYUN VERİSİ ---------- */
const WALL_R=13, FIGHT_R=6.4;
const ATK=TUNING.attacks;
const T=TUNING;
const PAL_P={armor:'#3a4356',armor2:'#5d6a86',cape:'#b3252f',cape2:'#6f141c',trim:'#e6b450',skin:'#e9c3a0',hair:'#1b1420',blade:'#eef9ff',glow:'#7fdcff',ink:'#0e0a10',leg:'#262b38'};
const PAL_B={armor:'#2c2933',armor2:'#4a4254',cape:'#4b2558',cape2:'#28122f',trim:'#9b8cb0',skin:'#d9cfbf',hair:'#120d14',blade:'#ffe6dc',glow:'#ff4a3a',ink:'#0b080c',leg:'#1f1c25',eye:'#ff3b3b'};
function monoPal(c,ink){return {armor:c,armor2:c,cape:c,cape2:c,trim:c,skin:c,hair:c,blade:c,glow:c,ink:ink||c,leg:c,eye:c,mono:true};}
const WHITE=monoPal('#ffffff','#000000'), FLASH=monoPal('#ffffff','#3a2a2a'), GHOST=monoPal('#7fdcff');
function mkF(isP){return {isP,x:0,z:isP?-3:3,mvx:0,mvz:0,vx:0,vz:0,hp:100,dhp:100,state:'idle',t:0,atk:null,atkKey:null,buf:null,bufT:0,stun:0,inv:0,flash:0,dodgeStart:-9,dodgeDist:9,dodgeDir:{x:0,z:0},stam:T.dodge.staminaMax,stamT:0,parryCd:0,skillCd:0,face:isP?Math.PI/2:-Math.PI/2,planDodgeT:-1,planParryT:-1,ult:0,counterWin:0,walk:0,lean:0,dead:false,stagDur:0,ultHits:0,aimx:0,aimz:0,lastGhost:0,pal:isP?PAL_P:PAL_B};}
let P=mkF(true),B=mkF(false);
const G={phase:'menu',roundT:60,frenzy:false,lines:[],clashStreak:0,lastClashT:-9,cineF:null,paused:false,killcam:false,kcMsg:false,perfectStreak:0,lastPerfectT:-99,lastDodgeLead:null,lastDodgeRes:'',round:1,pw:0,bw:0,time:0,msgs:[],hitstop:0,slowT:0,slowScale:1,slowMax:1,cineT:0,impactT:0,shake:0,victim:null,combo:0,comboT:0,koT:0,introT:0,cheer:0,parts:[],trails:[],nums:[],ghosts:[],hintT:0,
 ai:{think:0.5,mode:'approach',strafe:1,comboLeft:0},stats:{perfect:0,near:0,parries:0,maxCombo:0,counters:0,clashes:0,side:0,ultEvades:0}};
const cam={kick:0,px:0,pz:-8.6,fx:0,fz:1,rx:1,rz:0,base:Math.PI/2,yaw:0,yawT:0,dist:5.6,distT:5.6,h:3.1,focal:600,hor:200,sx:0,sy:0};
const input={jx:0,jy:0,active:false,ox:0,oy:0,cx:0,cy:0,id:null,keys:{}};

/* ---------- KAMERA / İZDÜŞÜM ---------- */
function proj(x,y,z,near){const rx=x-cam.px,rz=z-cam.pz;const d=rx*cam.fx+rz*cam.fz;if(d<(near||0.25))return null;const sd=rx*cam.rx+rz*cam.rz;const f=cam.focal/d;return {x:W/2+sd*f+cam.sx,y:cam.hor+(cam.h-y)*f+cam.sy,s:f,d};}
function updCam(rdt){
 const dx=B.x-P.x,dz=B.z-P.z,d=Math.hypot(dx,dz);
 if(d>0.7){cam.base+=angDiff(Math.atan2(dz,dx),cam.base)*Math.min(1,rdt*10);}
 if(G.phase==='fight')cam.yawT*=Math.exp(-rdt*3.2);
 const yr=G.phase==='ko'?2.0:G.phase==='intro'?1.8:9;
 cam.yaw+=(cam.yawT-cam.yaw)*Math.min(1,rdt*yr);
 if(G.phase==='fight'&&G.cineT<=0&&P.state!=='ult')cam.distT=clamp(5.6+(d-3)*0.3,5.0,6.2);
 cam.dist+=(cam.distT-cam.dist)*Math.min(1,rdt*5);
 cam.h+=((G.killcam?1.35:3.1)-cam.h)*Math.min(1,rdt*2.5);
 const a0=cam.base+cam.yaw,f0x=Math.cos(a0),f0z=Math.sin(a0);
 const off=G.phase==='ko'?0.4:1.25;
 const pvx=P.x+dx*0.15,pvz=P.z+dz*0.15;
 cam.px=pvx-f0x*cam.dist+f0z*off;cam.pz=pvz-f0z*cam.dist-f0x*off;
 const a=a0+Math.atan2(off,cam.dist+d*0.85);cam.fx=Math.cos(a);cam.fz=Math.sin(a);cam.rx=cam.fz;cam.rz=-cam.fx;
 const cr=Math.hypot(cam.px,cam.pz);if(cr>WALL_R-0.4){cam.px*=(WALL_R-0.4)/cr;cam.pz*=(WALL_R-0.4)/cr;}
 cam.kick*=Math.exp(-rdt*7);cam.focal=Math.min(H*0.95,W*0.8)*(1+cam.kick);
 cam.hor=H*0.82-cam.h*cam.focal/5.6;
 G.shake*=Math.exp(-rdt*12);
 cam.sx=(Math.random()-0.5)*G.shake;cam.sy=(Math.random()-0.5)*G.shake;
}

/* ---------- EFEKTLER ---------- */
function burst(x,y,z,dx,dz,n,col){
 for(let i=0;i<n;i++){const sp=rnd(4,11),a=Math.random()*Math.PI*2;
  G.parts.push({type:'spark',x,y,z,vx:dx*sp*0.75+Math.cos(a)*sp*0.55,vy:rnd(-0.4,1.2)*sp*0.6,vz:dz*sp*0.75+Math.sin(a)*sp*0.55,t:0,life:rnd(0.22,0.5),col,w:rnd(1,2.2)});}
 G.parts.push({type:'flash',x,y,z,t:0,life:0.14,col});
}
function ringFx(x,z,col){G.parts.push({type:'ring',x,y:0.05,z,t:0,life:0.45,col:col||'#ffd9a0'});}
function addTrail(F,a){G.trails.push({F,swing:a.swing||'h',lvl:a.lvl||1,t:0,life:a.lvl>=3?0.24:0.16,rot:a.rot||0,col:F.isP?(a.ult?'#ffd76a':'#8fe6ff'):'#ff5a3a'});}
function msg(txt,col,size,dur){G.msgs=[{txt,col,size:size||1,dur:dur||1,t:0}];}

/* ---------- DÖVÜŞ ---------- */
function startAtk(F,key){
 const a=ATK[key];F.state='atk';F.t=0;F.atkKey=key;
 F.atk=Object.assign({},a,{key,phase:'wind',hit:false});
 if(F.isP&&F.counterWin>0){F.atk.wind*=0.55;F.atk.lunge=Math.max(F.atk.lunge,9);F.atk.range+=1.1;}
 if(!F.isP){const D=DF();F.atk.wind*=D.wind;F.atk.dmg=Math.round(F.atk.dmg*D.dmg);}
 if(a.guardBreak){F.skillCd=F.isP?T.skill.cooldown:T.bot.skillCd;SFX.parryUp();}
 if(!F.isP){if(key==='bh'||key==='bs')SFX.warnH();else SFX.warn();}
 if(F.isP)botReact(key);
}
function startDodge(F,wx,wz){
 const O=F.isP?B:P;const m=Math.hypot(wx,wz)||1;
 F.state='dodge';F.t=0;F.atk=null;F.inv=T.dodge.invuln;F.stam--;F.stamT=0;F.dodgeStart=G.time;F.dodgeDist=Math.hypot(O.x-F.x,O.z-F.z);F.dodgeDir={x:wx/m,z:wz/m};F.buf=null;
 dust(F.x,F.z,5);
 if(F.isP){const lat=(wx*cam.rx+wz*cam.rz)/m;cam.yawT+=-lat*0.24*camAmt();SFX.dodge();}
}
function resolveHit(A,D,a,force){
 if(D.dead)return;
 if(!force&&D.inv>0){if(D.isP){SFX.dodge();}return;}
 if(!force&&D.state==='parry'&&D.t<=T.parry.window&&!a.guardBreak){parrySuccess(A,D);return;}
 if(!force&&a.guardBreak&&(D.state==='guard'||D.state==='parry')){msg(D.isP?'SAVUNMAN KIRILDI':'SAVUNMA KIRILDI!','#c58cff',1,0.8);}
 if(!force&&D.state==='guard'&&!a.guardBreak){
  SFX.clash();vib(25);G.hitstop=Math.max(G.hitstop,9/60);G.shake=Math.max(G.shake,7);
  const mx=(A.x+D.x)/2,mz=(A.z+D.z)/2,dd=Math.hypot(A.x-D.x,A.z-D.z)||1;
  burst(mx,1.25,mz,(A.x-D.x)/dd,(A.z-D.z)/dd,16,'#ffd76a');
  A.state='stagger';A.t=0;A.stagDur=0.6;A.atk=null;A.buf=null;A.vx+=(A.x-D.x)/dd*3;A.vz+=(A.z-D.z)/dd*3;
  msg(A.isP?'SAVUŞTURDU!':'SAVUŞTURDUN!','#ffae3a',0.9,0.8);G.combo=0;
  D.state='idle';D.t=0;if(!D.isP){startAtk(D,'b1');D.atk.wind=0.22;}
  return;
 }
 D.hitsTaken=(G.time-(D.lastHitT||-9)<1.2?(D.hitsTaken||0):0)+1;D.lastHitT=G.time;
 const counter=!force&&((D.state==='atk'&&D.atk&&D.atk.phase==='wind')||(A.isP&&A.counterWin>0)||D.state==='stagger');
 const dmg=Math.round(a.dmg*(counter?T.hit.counterMult:1));
 D.hp=Math.max(0,D.hp-dmg);
 if(D.state!=='ult'){D.state='hurt';D.t=0;D.atk=null;D.buf=null;D.stun=0.22+a.lvl*0.12+(counter?0.22:0);if(a.stun){D.state='stagger';D.stagDur=a.stun;}
  if(a.lvl>=3&&D.hp>0&&(!force||a.knock)){D.state='down';D.t=0;D.downSide=(Math.random()<0.5?1:-1);D.inv=T.hit.downTime+T.hit.wakeInv;SFX.thud();}}
 const dx=D.x-A.x,dz=D.z-A.z,dd=Math.hypot(dx,dz)||1;
 D.vx+=dx/dd*a.kb;D.vz+=dz/dd*a.kb;
 G.hitstop=Math.max(G.hitstop,(force?a.hs:Math.min(T.hit.maxHitstop,counter?Math.max(a.hs,T.hit.counterHitstop):a.hs))/60);
 G.victim=D;D.flash=T.hit.flashTime;
 G.shake=Math.max(G.shake,a.lvl*T.hit.shakePerLevel+(counter?7:0));
 if(a.lvl>=3||counter)G.impactT=T.hit.impactFrame;
 cam.kick=Math.max(cam.kick,counter?T.hit.camKickCounter:a.lvl>=3?T.hit.camKickHeavy:0.015);
 if(a.lvl>=3||counter)speedLines(D.x,1.2,D.z,counter?'#ffd76a':'#ffffff');
 if(counter||a.lvl>=3)SFX.crowd(0.6);
 burst(D.x-dx/dd*0.35,1.2,D.z-dz/dd*0.35,dx/dd,dz/dd,8+a.lvl*5+(counter?10:0),A.isP?(counter?'#ffd76a':'#c8f4ff'):'#ffab85');
 if(a.lvl>=3||counter)ringFx(D.x,D.z,counter?'#ffb43c':undefined);
 SFX.hit(a.lvl,counter);vib(a.lvl*T.hit.vibratePerLevel+(counter?40:0));
 gainUlt(A,A.isP?9:6);gainUlt(D,5);
 G.nums.push({x:D.x,y:2.05,z:D.z,t:0,txt:String(dmg),col:counter?'#ff7a3d':(A.isP?'#ffffff':'#ff8f8f'),big:counter||a.lvl>=3});
 if(A.isP){G.combo++;G.comboT=1.15;G.stats.maxCombo=Math.max(G.stats.maxCombo,G.combo);
  if(counter){msg('KARŞI SALDIRI!','#ff6a3d',1.05,0.9);A.counterWin=0;G.stats.counters++;}}
 else{if(G.combo>=3)SFX.drop();G.combo=0;if(counter)msg('KARŞI SALDIRI YEDİN','#ff8a8a',0.7,0.7);}
 G.cheer=0.7;
 if(D.hp<=0)ko(A,D);
}
function perfectDodge(Bt,Pl){
 const R=T.perfect;
 G.perfectStreak=(G.time-G.lastPerfectT<=R.repeatWindow)?G.perfectStreak+1:0;G.lastPerfectT=G.time;
 const f=Math.max(R.minFactor,Math.pow(R.repeatFalloff,G.perfectStreak));
 G.slowT=R.slowTime*f;G.slowMax=G.slowT;G.slowScale=R.slowScale;setMuffle(true);SFX.whoosh();SFX.heart();vib([15,40,30]);
 Pl.counterWin=R.counterWindow*f;gainUlt(Pl,R.ultGain*f);Pl.stam=Math.min(T.dodge.staminaMax,Pl.stam+1);Pl.inv=Math.max(Pl.inv,0.35);
 Bt.state='stagger';Bt.t=0;Bt.stagDur=R.attackerStagger*f;Bt.atk=null;
 const lat=Pl.dodgeDir.x*cam.rx+Pl.dodgeDir.z*cam.rz;cam.yawT=(lat>=0?-1:1)*0.45*camAmt();
 burst(Pl.x+(Bt.x-Pl.x)*0.3,1.3,Pl.z+(Bt.z-Pl.z)*0.3,Pl.dodgeDir.x,Pl.dodgeDir.z,8,'#cfe9ff');
 G.stats.perfect++;
 msg(G.perfectStreak>0?'MÜKEMMEL KAÇIŞ x'+(G.perfectStreak+1):'MÜKEMMEL KAÇIŞ!','#a8e6ff',1.1,1.2);
}
function nearDodge(Bt,Pl){
 SFX.near();vib(12);gainUlt(Pl,T.dodge.nearUlt);G.stats.near++;
 const lat=Pl.dodgeDir.x*cam.rx+Pl.dodgeDir.z*cam.rz;cam.yawT+=(lat>=0?-1:1)*0.2*camAmt();
 burst(Pl.x+(Bt.x-Pl.x)*0.25,1.3,Pl.z+(Bt.z-Pl.z)*0.25,Pl.dodgeDir.x,Pl.dodgeDir.z,6,'#cfe9ff');
 msg('KIL PAYI','#cfe9ff',0.75,0.6);
}
function parrySuccess(A,D){
 SFX.clash();SFX.heart();vib([20,30,40]);G.hitstop=Math.max(G.hitstop,14/60);G.shake=Math.max(G.shake,9);
 const mx=(A.x+D.x)/2,mz=(A.z+D.z)/2,dd=Math.hypot(A.x-D.x,A.z-D.z)||1;
 burst(mx,1.25,mz,(A.x-D.x)/dd,(A.z-D.z)/dd,22,'#ffd76a');ringFx(D.x,D.z,'#ffd76a');
 A.state='stagger';A.t=0;A.stagDur=T.parry.attackerStagger;A.atk=null;A.buf=null;A.vx+=(A.x-D.x)/dd*3;A.vz+=(A.z-D.z)/dd*3;
 D.state='idle';D.t=0;D.parryCd=0;D.counterWin=T.parry.counterWindow;gainUlt(D,T.parry.ultGain);G.combo=0;
 if(D.isP){G.stats.parries++;G.lastDodgeRes='SAVUŞTURMA';msg('SAVUŞTURMA!','#ffd76a',1.1,1.0);cam.yawT+=0.25*camAmt();}
 else{msg('BOT SAVUŞTURDU!','#ff9a6a',0.9,0.8);startAtk(D,'b1');D.atk.wind=0.2;}
}
function dust(x,z,n){if(LOWFX)n=Math.ceil(n/2);for(let i=0;i<n;i++){const a=Math.random()*7;G.parts.push({type:'dust',x:x+Math.cos(a)*0.2,y:0.08,z:z+Math.sin(a)*0.2,vx:Math.cos(a)*rnd(0.6,1.6),vy:rnd(0.2,0.6),vz:Math.sin(a)*rnd(0.6,1.6),t:0,life:rnd(0.35,0.6)});}}
function speedLines(x,y,z,col){const ang=[];for(let i=0;i<22;i++)ang.push(Math.random()*Math.PI*2);G.lines.push({x,y,z,col,ang,t:0,life:0.22});}
function inArc(F,O,a){return Math.abs(angDiff(Math.atan2(O.z-F.z,O.x-F.x),F.face))<=(a.arc||1);}
function recoil(F,ux,uz,st){F.state='stagger';F.t=0;F.stagDur=st;F.atk=null;F.buf=null;F.vx+=ux*T.clash.push;F.vz+=uz*T.clash.push;}
function clash(F,O){
 const a=F.atk,b=O.atk;a.hit=true;b.hit=true;
 const dd=Math.hypot(F.x-O.x,F.z-O.z)||1,ux=(F.x-O.x)/dd,uz=(F.z-O.z)/dd,mx=(F.x+O.x)/2,mz=(F.z+O.z)/2;
 G.clashStreak=(G.time-(G.lastClashT||-9)<=T.clash.streakWindow)?(G.clashStreak||0)+1:1;G.lastClashT=G.time;const n=G.clashStreak;
 SFX.clash(1+(n-1)*0.12);SFX.hit(1,false);vib([25,20,25]);G.hitstop=Math.max(G.hitstop,(T.clash.hitstop+n*2)/60);G.shake=Math.max(G.shake,6+n*2);cam.kick=Math.max(cam.kick,0.04+n*0.02);
 burst(mx,1.3,mz,0,0,26,'#fff2c0');ringFx(mx,mz,'#fff2c0');
 const C=T.clash,lf=a.lvl,lo=b.lvl;
 recoil(F,ux,uz,lf<lo?C.loserStagger:C.evenStagger);recoil(O,-ux,-uz,lo<lf?C.loserStagger:C.evenStagger);
 G.stats.clashes++;G.combo=0;G.cheer=0.6;
 const pl=F.isP?lf:lo,bl=F.isP?lo:lf;
 if(n>=T.clash.finaleAt){
  G.clashStreak=0;G.hitstop=Math.max(G.hitstop,16/60);G.shake=16;G.slowT=0.5;G.slowMax=0.5;G.slowScale=0.3;setMuffle(true);
  F.vx+=ux*T.clash.finalePush;F.vz+=uz*T.clash.finalePush;O.vx-=ux*T.clash.finalePush;O.vz-=uz*T.clash.finalePush;
  ringFx(mx,mz,'#ffd76a');speedLines(mx,1.3,mz,'#ffd76a');gainUlt(F,T.clash.finaleUlt);gainUlt(O,T.clash.finaleUlt);SFX.crowd(1.2);G.cheer=1.5;G.stats.storms=(G.stats.storms||0)+1;
  msg('KILIÇ FIRTINASI!','#ffd76a',1.3,1.1);
 }else{
  msg((pl>bl?'ÇARPIŞMA · ÜSTÜN GELDİN':pl<bl?'ÇARPIŞMA · GERİ SEKTİN':'ÇARPIŞMA!')+(n>1?' x'+n:''),'#fff2c0',1,0.8);
  const bot=F.isP?O:F;if(Math.random()<T.bot.reattackChance*DF().react)bot.planAtkT=G.time+bot.stagDur+rnd(0.02,0.12);
 }
}
function whiff(F,O,a,d){
 a.rec+=T.input.whiffRec;
 if(!F.isP&&!O.dead&&G.phase==='fight'&&O.state!=='dodge'&&d<=a.range+0.6&&!inArc(F,O,a)){
  O.counterWin=Math.max(O.counterWin,0.8);G.stats.side++;SFX.near();msg('YANDAN SIYRILDIN','#cfe9ff',0.75,0.6);
 }
}
function startUltWind(F){
 const O=F.isP?B:P;if(!F||F.dead||O.dead)return;
 const d=Math.hypot(O.x-F.x,O.z-F.z);
 if(d>T.ult.range){msg('ISKA','#bbbbbb',0.8,0.7);return;}
 F.state='ultwind';F.t=0;F.atk=null;F.buf=null;F.inv=T.ult.wind+0.1;SFX.warnH();
 if(F.isP){if(Math.random()<T.ult.botEvadeChance*DF().react)O.planDodgeT=G.time+T.ult.wind-rnd(0.03,T.ult.dodgeWindow-0.02);}
 else msg('ULTİ GELİYOR · KAÇ!','#ff7a5a',0.9,0.7);
}
function resolveUlt(F,O){
 const lead=G.time-O.dodgeStart;
 if(O.state==='dodge'&&lead<=T.ult.dodgeWindow){ultEvaded(F,O);return;}
 startUlt(F,O);
}
function ultEvaded(F,O){
 F.state='stagger';F.t=0;F.stagDur=T.ult.whiffStagger;F.atk=null;F.inv=0;
 addTrail(F,{swing:'v',lvl:3,ult:F.isP});SFX.swing(true);
 G.slowT=1.0;G.slowMax=1.0;G.slowScale=0.15;setMuffle(true);SFX.whoosh();SFX.heart();vib([20,40,60]);
 O.counterWin=T.perfect.counterWindow;O.inv=Math.max(O.inv,0.4);gainUlt(O,25);
 burst(O.x,1.3,O.z,O.dodgeDir.x,O.dodgeDir.z,12,'#cfe9ff');ringFx(F.x,F.z,'#ffd76a');
 if(O.isP){G.stats.ultEvades++;msg('ULTİDEN KAÇTIN!','#a8e6ff',1.3,1.4);const lat=O.dodgeDir.x*cam.rx+O.dodgeDir.z*cam.rz;cam.yawT=(lat>=0?-1:1)*0.5*camAmt();}
 else msg('BOT ULTİDEN KAÇTI!','#ff9a6a',1.1,1.2);
}
function gainUlt(F,amt){F.ult=Math.min(100,F.ult+amt*(F.hp<T.comeback.hpThreshold?T.comeback.ultMult:1));}
function camAmt(){return SET.cam==='full'?1:SET.cam==='low'?0.4:0;}
function updAtk(F,O,d,nx,nz){
 const a=F.atk;if(!a)return;
 if(a.phase==='wind'&&F.t>=a.wind){
  a.phase='act';
  const sp=Math.min(a.lunge,Math.max(0,d-1.05)/Math.max(0.05,a.act));F.vx+=Math.cos(F.face)*sp;F.vz+=Math.sin(F.face)*sp;
  SFX.swing(a.lvl>=3);addTrail(F,a);if(a.lunge>=5)dust(F.x,F.z,4);
  if(!F.isP&&O.state==='dodge'&&O.dodgeDist<=a.range+T.dodge.extraReach){
   const lead=G.time-O.dodgeStart;G.lastDodgeLead=lead;
   if(lead<=T.dodge.perfectWindow){G.lastDodgeRes='MÜKEMMEL';a.hit=true;perfectDodge(F,O);return;}
   if(lead<=T.dodge.nearWindow){G.lastDodgeRes='KIL PAYI';a.hit=true;nearDodge(F,O);}
   else G.lastDodgeRes='NORMAL';
  }
 }
 if(a.phase==='act'){
  if(!a.hit){
   const oa=O.atk;
   if(O.state==='atk'&&oa&&!oa.hit&&(oa.phase==='act'||(oa.phase==='wind'&&oa.wind-O.t<=T.clash.windGrace))&&d<=Math.max(a.range,oa.range)){clash(F,O);return;}
   if(d<=a.range&&inArc(F,O,a)){a.hit=true;resolveHit(F,O,a);if(F.state!=='atk')return;}
  }
  if(F.t>=a.wind+a.act){a.phase='rec';if(!a.hit)whiff(F,O,a,d);}
 }
 if(a.phase==='rec'&&F.state==='atk'){
  const since=F.t-a.wind-a.act;
  if(F.isP&&F.buf&&since>=0.03){
   const b=F.buf;
   if(b==='l'&&(F.atkKey==='p1'||F.atkKey==='p2')){F.buf=null;startAtk(F,F.atkKey==='p1'?'p2':'p3');return;}
   if(b==='h'&&F.atkKey!=='ph'){F.buf=null;startAtk(F,'ph');return;}
  }
  if(!F.isP&&F.atkKey==='b1'&&G.ai.comboLeft>0&&since>=0.08){G.ai.comboLeft--;startAtk(F,'b2');return;}
  if(since>=a.rec){F.state='idle';F.t=0;F.atk=null;}
 }
}
function updFighter(F,dt){
 const O=F.isP?B:P;
 const dx=O.x-F.x,dz=O.z-F.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
 const AM=G.frenzy?T.round.actionMult:1;F.t+=dt*AM;F.flash=Math.max(0,F.flash-dt);F.inv=Math.max(0,F.inv-dt);F.counterWin=Math.max(0,F.counterWin-dt);F.parryCd=Math.max(0,F.parryCd-dt);F.skillCd=Math.max(0,F.skillCd-dt);
 {const s=F.state,R=T.turn,ph=F.atk&&F.atk.phase;
  const rate=(s==='idle'||s==='move')?R.free:s==='atk'?(ph==='wind'?R.wind:R.active):s==='ultwind'?R.wind:s==='dodge'||s==='dead'?0:R.other;
  F.face+=clamp(angDiff(Math.atan2(dz,dx),F.face),-rate*dt,rate*dt);}
 if(!F.isP&&!F.dead&&G.phase==='fight'){
  if(F.planDodgeT>0&&G.time>=F.planDodgeT){F.planDodgeT=-1;if(F.state!=='dodge'&&F.state!=='ultwind'&&F.state!=='ult'){const s=Math.random()<0.5?1:-1;F.stam=Math.max(1,F.stam);startDodge(F,-nz*s,nx*s);}}
  if(F.planParryT>0&&G.time>=F.planParryT){F.planParryT=-1;if(F.state==='idle'||F.state==='move'){F.state='parry';F.t=0;}}
  if(F.planAtkT>0&&G.time>=F.planAtkT){F.planAtkT=-1;if(F.state==='idle'||F.state==='move'){startAtk(F,'b1');F.atk.wind=Math.max(F.atk.wind*0.7,0.22);G.ai.comboLeft=0;}}
 }
 if(F.bufT>0){F.bufT-=dt;if(F.bufT<=0)F.buf=null;}
 if(F.stam<T.dodge.staminaMax){F.stamT+=dt;if(F.stamT>=T.dodge.staminaRegen){F.stamT=0;F.stam++;}}
 if(F.dhp>F.hp)F.dhp=Math.max(F.hp,F.dhp-dt*35);
 let mvx=0,mvz=0;
 switch(F.state){
  case 'idle':case 'move':
   if(F.isP){
    if(G.phase==='fight'){
     let jx=input.jx,jy=input.jy;const k=input.keys;
     if(k.w||k.arrowup)jy=-1;if(k.s||k.arrowdown)jy=1;if(k.a||k.arrowleft)jx=-1;if(k.d||k.arrowright)jx=1;
     const m=Math.hypot(jx,jy);
     if(m>0.15){const wx=cam.fx*(-jy)+cam.rx*jx,wz=cam.fz*(-jy)+cam.rz*jx;const sp=T.input.moveSpeed*Math.min(1,m)/Math.max(1,m);mvx=wx*sp;mvz=wz*sp;F.state='move';}else F.state='idle';
     if(F.buf){const b=F.buf;F.buf=null;startAtk(F,b==='h'?'ph':'p1');}
    }else F.state='idle';
   }else{mvx=F.aimx;mvz=F.aimz;F.state=(Math.abs(mvx)+Math.abs(mvz)>0.1)?'move':'idle';}
   break;
  case 'atk':updAtk(F,O,d,nx,nz);break;
  case 'dodge':{
   const k=Math.min(1,F.t/T.dodge.duration),sp=T.dodge.speed*(1-k)*(1-k)+1;mvx=F.dodgeDir.x*sp;mvz=F.dodgeDir.z*sp;
   if(G.time-F.lastGhost>0.03){F.lastGhost=G.time;G.ghosts.push({x:F.x,z:F.z,t:0,life:0.28,isP:F.isP});}
   if(F.t>=T.dodge.duration){F.state='idle';F.t=0;if(F.buf){const b=F.buf;F.buf=null;startAtk(F,b==='h'?'ph':'p1');}}
   break;}
  case 'hurt':F.stun-=dt*AM;if(F.stun<=0){F.state='idle';F.t=0;
   if(!F.isP&&!F.dead&&G.phase==='fight'){
    if((F.hitsTaken||0)>=T.bot.guardAfterHits&&Math.random()<T.bot.guardChance){F.state='guard';F.t=0;}
    else if(F.stam>=1&&Math.random()<0.4){const s=Math.random()<0.5?1:-1;startDodge(F,-nx*0.7-nz*s*0.7,-nz*0.7+nx*s*0.7);}
   }}
   break;
  case 'parry':if(F.t>=T.parry.window+T.parry.whiff){F.state='idle';F.t=0;}break;
  case 'guard':if(F.t>=T.bot.guardTime){F.state='idle';F.t=0;F.hitsTaken=0;}break;
  case 'stagger':if(F.t>=F.stagDur){F.state='idle';F.t=0;}break;
  case 'down':if(F.t>=T.hit.downTime){F.state='idle';F.t=0;dust(F.x,F.z,4);}break;
  case 'ult':updUlt(F,O);break;
  case 'ultwind':mvx=nx*2.2;mvz=nz*2.2;if(F.t>=T.ult.wind)resolveUlt(F,O);break;
 }
 if(G.frenzy&&(F.state==='idle'||F.state==='move')){mvx*=T.round.moveMult;mvz*=T.round.moveMult;if(Math.hypot(mvx,mvz)>1&&G.time-F.lastGhost>0.05){F.lastGhost=G.time;G.ghosts.push({x:F.x,z:F.z,t:0,life:0.2,isP:F.isP});}}
 F.mvx=mvx;F.mvz=mvz;
 F.x+=(mvx+F.vx)*dt;F.z+=(mvz+F.vz)*dt;
 const dec=Math.exp(-9*dt);F.vx*=dec;F.vz*=dec;
 const lat=mvx*cam.rx+mvz*cam.rz;F.lean+=(clamp(lat*0.035,-0.2,0.2)-F.lean)*Math.min(1,dt*10);
 F.walk+=Math.hypot(mvx,mvz)*dt*2.3;
 const r=Math.hypot(F.x,F.z);const lim=F.dead?WALL_R-1:FIGHT_R;if(r>lim){F.x*=lim/r;F.z*=lim/r;}
}
function separate(){
 if(P.dead||B.dead)return;
 const dx=B.x-P.x,dz=B.z-P.z,d=Math.hypot(dx,dz);
 if(d<0.95&&d>0.001){const push=(0.95-d)/2,nx=dx/d,nz=dz/d;P.x-=nx*push;P.z-=nz*push;B.x+=nx*push;B.z+=nz*push;}
}
function botReact(key){
 if(B.state!=='idle'&&B.state!=='move')return;
 const d=Math.hypot(B.x-P.x,B.z-P.z);if(d>2.9||B.stam<1)return;
 const RX=DF().react;
 if(!ATK[key].guardBreak&&d<=2.6&&Math.random()<T.bot.answerChance*RX){startAtk(B,'b1');B.atk.wind=Math.max(0.07,ATK[key].wind*(P.counterWin>0?0.55:1));G.ai.comboLeft=0;return;}
 if(!ATK[key].guardBreak&&Math.random()<T.bot.parryChance*RX){B.planParryT=G.time+ATK[key].wind*(P.counterWin>0?0.55:1)-0.04;return;}
 const ch=(key==='ph'?T.bot.dodgeOnHeavy:key==='p1'?T.bot.dodgeOnLight:0)*RX;
 if(Math.random()<ch){const nx=(B.x-P.x)/d,nz=(B.z-P.z)/d,s=Math.random()<0.5?1:-1;startDodge(B,nx*0.6-nz*s*0.8,nz*0.6+nx*s*0.8);}
}
function ai(dt){
 const F=B,A=G.ai;F.aimx=0;F.aimz=0;
 if(F.state!=='idle'&&F.state!=='move')return;
 const dx=P.x-F.x,dz=P.z-F.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
 A.think-=dt;
 if(A.think<=0){
  A.think=rnd(0.2,0.55)*DF().think;const r=Math.random();
  if(F.ult>=100&&d<5.5&&G.cineT<=0&&Math.random()<T.ult.botUseChance){F.ult=0;G.cineT=0.75;G.cineF=F;SFX.ult();vib(40);cam.distT=4.4;return;}
  if(d<=2.4&&F.skillCd<=0&&(P.state==='parry'||Math.random()<T.bot.skillChance)){startAtk(F,'bs');return;}
  if(d>2.3){A.mode=r<0.72?'approach':'strafe';if(r<0.3)A.strafe*=-1;}
  else{
   if(r<0.5){A.comboLeft=Math.random()<0.5?1:0;startAtk(F,'b1');return;}
   else if(r<0.72){startAtk(F,'bh');return;}
   else if(r<0.88){A.mode='strafe';A.strafe=Math.random()<0.5?1:-1;}
   else A.mode='back';
  }
 }
 const tx=-nz,tz=nx;let mx=0,mz=0,sp=0;
 if(A.mode==='approach'){mx=nx;mz=nz;sp=d<1.6?0:3.4;}
 else if(A.mode==='strafe'){const fw=d>2.6?0.5:0;mx=tx*A.strafe+nx*fw;mz=tz*A.strafe+nz*fw;sp=2.6;}
 else{mx=-nx;mz=-nz;sp=2.3;}
 F.aimx=mx*sp;F.aimz=mz*sp;
}
function startUlt(F,O){
 const d=Math.hypot(O.x-F.x,O.z-F.z);
 if(d>7.5||O.dead){msg('ISKA','#bbbbbb',0.8,0.7);return;}
 const nx=(O.x-F.x)/d,nz=(O.z-F.z)/d;F.x=O.x-nx*1.2;F.z=O.z-nz*1.2;
 F.state='ult';F.t=0;F.ultHits=0;O.state='hurt';O.stun=1.5;O.atk=null;O.inv=0;G.shake=10;
 ringFx(F.x,F.z,'#ffd76a');burst(F.x,1,F.z,nx,nz,14,'#ffd76a');
}
function updUlt(F,O){
 const times=[0.04,0.13,0.22,0.31,0.4,0.72];
 while(F.ultHits<times.length&&F.t>=times[F.ultHits]){
  const last=F.ultHits===times.length-1;
  const a=last?{dmg:12,kb:10,hs:20,lvl:3,swing:'v'}:{dmg:4,kb:0.5,hs:4,lvl:1,swing:'h',rot:rnd(-1.4,1.4)};
  addTrail(F,Object.assign({ult:true},a));SFX.swing(last);
  resolveHit(F,O,a,true);if(!O.dead&&O.state==='hurt')O.stun=Math.max(O.stun,0.5);
  F.ultHits++;
 }
 if(F.t>1.0){F.state='idle';F.t=0;cam.distT=5.6;}
}
function ko(A,D){
 D.dead=true;D.state='dead';D.t=0;D.vx*=2.2;D.vz*=2.2;D.deadSide=Math.random()<0.5?1:-1;
 if(A.isP)G.pw++;else G.bw++;
 const fin=G.pw>=2||G.bw>=2;G.killcam=fin;G.kcMsg=false;
 G.phase='ko';G.koT=fin?T.finish.killcamTime:T.finish.koTime;
 G.slowT=fin?2.2:1.4;G.slowMax=G.slowT;G.slowScale=fin?T.finish.killcamSlow:0.18;setMuffle(true);G.impactT=fin?0.16:0.1;G.shake=18;
 cam.yawT=(Math.random()<0.5?1:-1)*(fin?1.35:1.15)*Math.max(0.35,camAmt());cam.distT=fin?3.9:4.6;SFX.ko();SFX.crowd(fin?1.4:1);vib(fin?[80,40,200]:[60,40,140]);
 msg(A.isP?'NAKAVT!':'NAKAVT OLDUN',A.isP?'#ffd36b':'#ff7a7a',1.6,fin?1.6:2.1);ringFx(D.x,D.z,'#ffd76a');
}
function timeOut(){
 G.frenzy=false;const ph=P.hp,bh=B.hp;
 if(ph===bh){G.phase='ko';G.koT=2.2;setMuffle(true);G.slowT=0;SFX.bell();msg('SÜRE DOLDU · BERABERE','#f3e7c9',1.1,2);return;}
 const W=ph>bh?P:B,L=ph>bh?B:P;L.hp=0;L.dhp=Math.max(L.dhp,1);ko(W,L);msg('SÜRE DOLDU · '+(W.isP?'KAZANDIN':'KAYBETTİN'),W.isP?'#ffd36b':'#ff7a7a',1.2,2);
}
function startRound(){
 const pu=P?P.ult:0,bu=B?B.ult:0;P=mkF(true);B=mkF(false);G.clashStreak=0;G.lines.length=0;G.roundT=T.round.time;G.frenzy=false;P.ult=pu;B.ult=bu;
 G.phase='intro';G.introT=1.7;G.killcam=false;cam.yaw=1.1*Math.max(0.3,camAmt());cam.yawT=0;cam.distT=5.6;cam.base=Math.PI/2;
 G.slowT=0;setMuffle(false);G.combo=0;G.parts.length=0;G.trails.length=0;G.ghosts.length=0;G.nums.length=0;G.ai.think=0.6;
 msg('RAUND '+G.round,'#f3e7c9',1.2,1.5);SFX.bell();
 if(G.round===1)G.hintT=7;
}
function startMatch(){G.round=1;G.pw=0;G.bw=0;G.stats={perfect:0,near:0,parries:0,maxCombo:0,counters:0,clashes:0,side:0,ultEvades:0};P=mkF(true);B=mkF(false);startRound();}
function endRound(){
 if(G.pw>=2||G.bw>=2){G.phase='end';setMuffle(false);const win=G.pw>=2;
  document.getElementById('endTitle').textContent=win?'ZAFER':'YENİLGİ';
  document.getElementById('endTitle').style.color=win?'#ffd36b':'#ff7a7a';
  document.getElementById('endStats').innerHTML='Mükemmel kaçış: <b>'+G.stats.perfect+'</b> · Kıl payı: <b>'+G.stats.near+'</b><br>Savuşturma: <b>'+G.stats.parries+'</b> · Karşı saldırı: <b>'+G.stats.counters+'</b><br>Kılıç çarpışması: <b>'+G.stats.clashes+'</b> · Yandan sıyrılma: <b>'+G.stats.side+'</b> · Kılıç fırtınası: <b>'+(G.stats.storms||0)+'</b> · Ultiden kaçış: <b>'+G.stats.ultEvades+'</b><br>En uzun kombo: <b>'+G.stats.maxCombo+' vuruş</b>';
  document.getElementById('end').classList.remove('hidden');
 }else{G.round++;startRound();}
}

/* ---------- GİRDİ ---------- */
function pressAtk(type){
 if(G.phase!=='fight'||G.cineT>0)return;const F=P;
 if(F.state==='idle'||F.state==='move')startAtk(F,type==='h'?'ph':'p1');
 else if(F.state==='atk'||F.state==='dodge'||F.state==='hurt'){F.buf=type;F.bufT=T.input.buffer;}
}
function pressDodge(){
 if(G.phase!=='fight'||G.cineT>0)return;const F=P;
 if(F.stam<1){G.stamWarn=0.4;return;}
 const ok=F.state==='idle'||F.state==='move'||(F.state==='atk'&&F.atk&&F.atk.phase!=='act');
 if(!ok)return;
 let jx=input.jx,jy=input.jy;const k=input.keys;
 if(k.w||k.arrowup)jy=-1;if(k.s||k.arrowdown)jy=1;if(k.a||k.arrowleft)jx=-1;if(k.d||k.arrowright)jx=1;
 let wx,wz;if(Math.hypot(jx,jy)>0.25){wx=cam.fx*(-jy)+cam.rx*jx;wz=cam.fz*(-jy)+cam.rz*jx;}else{wx=-cam.fx;wz=-cam.fz;}
 startDodge(F,wx,wz);
}
function pressParry(){
 if(G.phase!=='fight'||G.cineT>0)return;const F=P;if(F.parryCd>0)return;
 const ok=F.state==='idle'||F.state==='move'||(F.state==='atk'&&F.atk&&F.atk.phase==='rec');if(!ok)return;
 F.state='parry';F.t=0;F.atk=null;F.buf=null;F.parryCd=T.parry.window+T.parry.whiff+T.parry.cooldown;SFX.parryUp();
}
function pressSkill(){
 if(G.phase!=='fight'||G.cineT>0)return;const F=P;if(F.skillCd>0){G.skillWarn=0.3;return;}
 const ok=F.state==='idle'||F.state==='move'||(F.state==='atk'&&F.atk&&F.atk.phase==='rec');if(!ok)return;
 startAtk(F,'ps');
}
function pressUlt(){
 if(G.phase!=='fight'||G.cineT>0)return;const F=P;if(F.ult<100)return;
 const ok=F.state==='idle'||F.state==='move'||F.state==='dodge'||(F.state==='atk'&&F.atk&&F.atk.phase==='rec');if(!ok)return;
 F.ult=0;F.state='idle';F.atk=null;G.cineT=0.75;G.cineF=F;SFX.ult();vib(70);cam.distT=3.9;cam.yawT=0.45*camAmt();
}
const stickEl=document.getElementById('stick');
stickEl.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();if(input.id!==null)return;input.id=e.pointerId;input.active=true;input.ox=input.cx=e.clientX;input.oy=input.cy=e.clientY;input.jx=input.jy=0;try{stickEl.setPointerCapture(e.pointerId);}catch(_){}});
stickEl.addEventListener('pointermove',e=>{if(e.pointerId!==input.id)return;const R=55;let dx=e.clientX-input.ox,dy=e.clientY-input.oy;const m=Math.hypot(dx,dy);if(m>R){input.ox+=dx*(1-R/m)*0.35;input.oy+=dy*(1-R/m)*0.35;dx=e.clientX-input.ox;dy=e.clientY-input.oy;const m2=Math.hypot(dx,dy);if(m2>R){dx*=R/m2;dy*=R/m2;}}input.cx=input.ox+dx;input.cy=input.oy+dy;input.jx=dx/R;input.jy=dy/R;});
function stickUp(e){if(e.pointerId!==input.id)return;input.id=null;input.active=false;input.jx=input.jy=0;}
stickEl.addEventListener('pointerup',stickUp);stickEl.addEventListener('pointercancel',stickUp);
function bindBtn(id,fn){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();el.classList.add('on');fn();});const off=()=>el.classList.remove('on');el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);}
(function(){const el=document.getElementById('atk');let hold=null;
 el.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();el.classList.add('on');if(hold)clearTimeout(hold.t);
  pressAtk('l');const h={fired:false};h.t=setTimeout(()=>{h.fired=true;el.classList.add('charge');pressAtk('h');},T.input.holdHeavy*1000);hold=h;});
 const up=()=>{el.classList.remove('on','charge');if(hold)clearTimeout(hold.t);hold=null;};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);})();
bindBtn('skill',pressSkill);bindBtn('dodge',pressDodge);bindBtn('ult',pressUlt);bindBtn('parry',pressParry);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(input.keys[k])return;input.keys[k]=true;initAudio();
 if(k==='j')pressAtk('l');else if(k==='k')pressAtk('h');else if(k===' '||k==='l'||k==='shift')pressDodge();else if(k==='u'||k==='i')pressUlt();else if(k==='o')pressParry();else if(k==='e')pressSkill();else if(k==='escape')toggleSettings();});
addEventListener('keyup',e=>{input.keys[e.key.toLowerCase()]=false;});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.getElementById('goBtn').addEventListener('click',()=>{initAudio();document.getElementById('start').classList.add('hidden');startMatch();});
document.getElementById('againBtn').addEventListener('click',()=>{initAudio();document.getElementById('end').classList.add('hidden');startMatch();});
if(innerHeight<=innerWidth)document.getElementById('orient').textContent='Ses açık olsun. Bilgisayarda: WASD, J saldır, K ağır, E kalkan, Boşluk kaç, O savuştur, U ulti, Esc ayarlar.';

/* ---------- ÇİZİM: DÜNYA ---------- */
const STARS=[];for(let i=0;i<70;i++)STARS.push({x:Math.random(),y:Math.random(),r:Math.random()*1.3+0.3,a:Math.random()});
const CROWD=['#3a2a3f','#4a2f2a','#2e3346','#523a2a','#3d2f4f','#2f3d34','#4f2a33'];
function seg(r,y,a){return proj(Math.cos(a)*r,y,Math.sin(a)*r,0.5);}
function strokeRing(r,y,n,style,lw){ctx.strokeStyle=style;ctx.lineWidth=lw;ctx.beginPath();let on=false;for(let i=0;i<=n;i++){const p=seg(r,y,i/n*Math.PI*2);if(!p){on=false;continue;}if(!on){ctx.moveTo(p.x,p.y);on=true;}else ctx.lineTo(p.x,p.y);}ctx.stroke();}
function drawWorld(){
 const hor=cam.hor;
 let g=ctx.createLinearGradient(0,0,0,Math.max(hor,10));g.addColorStop(0,'#0b0918');g.addColorStop(0.6,'#24142e');g.addColorStop(1,'#4a2420');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const ang=cam.base+cam.yaw;
 ctx.fillStyle='#fff';
 for(const s of STARS){let x=((s.x-ang/(Math.PI*2))%1+1)%1*W*1.0;const y=s.y*hor*0.8;ctx.globalAlpha=0.3+0.5*Math.abs(Math.sin(G.time*0.7+s.a*9));ctx.fillRect(x,y,s.r,s.r);}
 ctx.globalAlpha=1;
 const mx=((0.72-ang/(Math.PI*2))%1+1)%1*W;const my=hor*0.28;
 let mg=ctx.createRadialGradient(mx,my,4,mx,my,60);mg.addColorStop(0,'rgba(255,240,215,.35)');mg.addColorStop(1,'rgba(255,240,215,0)');ctx.fillStyle=mg;ctx.fillRect(mx-60,my-60,120,120);
 ctx.fillStyle='#f4ead6';ctx.beginPath();ctx.arc(mx,my,14,0,7);ctx.fill();
 g=ctx.createLinearGradient(0,hor,0,H);g.addColorStop(0,'#2a201d');g.addColorStop(1,'#56443a');ctx.fillStyle=g;ctx.fillRect(0,hor,W,H-hor);
 const N=48;
 // tribünler
 for(let i=0;i<N;i++){
  const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;
  const p1=seg(WALL_R+0.4,1.3,a0),p2=seg(WALL_R+0.4,1.3,a1),p3=seg(WALL_R+7,7,a1),p4=seg(WALL_R+7,7,a0);
  if(!p1||!p2||!p3||!p4)continue;
  ctx.fillStyle=i%2?'#1c1420':'#211824';ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.lineTo(p3.x,p3.y);ctx.lineTo(p4.x,p4.y);ctx.closePath();ctx.fill();
  for(let row=0;row<(LOWFX?1:3);row++){const t=0.2+row*0.28;const rr=lerp(WALL_R+0.4,WALL_R+7,t),yy=lerp(1.3,7,t);
   for(let j=0;j<3;j++){const aa=a0+(j+0.5)/3*(a1-a0);const bob=G.cheer>0?Math.abs(Math.sin(G.time*18+i*3+j+row))*0.25*G.cheer:0;const p=seg(rr,yy+0.45+bob,aa);if(!p)continue;const sz=Math.max(1.5,0.42*p.s);ctx.fillStyle=CROWD[(i*7+j*3+row*5)%CROWD.length];ctx.fillRect(p.x-sz/2,p.y-sz/2,sz,sz*1.3);}}
 }
 // duvar
 for(let i=0;i<N;i++){
  const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;
  const p1=seg(WALL_R,0,a0),p2=seg(WALL_R,0,a1),p3=seg(WALL_R,1.3,a1),p4=seg(WALL_R,1.3,a0);
  if(!p1||!p2||!p3||!p4)continue;
  ctx.fillStyle=i%2?'#3b2f2b':'#43352f';ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.lineTo(p3.x,p3.y);ctx.lineTo(p4.x,p4.y);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#5c4a3c';ctx.lineWidth=Math.max(1,0.08*p3.s);ctx.beginPath();ctx.moveTo(p4.x,p4.y);ctx.lineTo(p3.x,p3.y);ctx.stroke();
 }
 // zemin desenleri
 strokeRing(11,0,64,'rgba(0,0,0,.28)',2);strokeRing(9,0,64,'rgba(0,0,0,.22)',2);strokeRing(4,0,48,'rgba(0,0,0,.18)',2);strokeRing(2,0,40,'rgba(0,0,0,.18)',2);
 ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=2;
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const p1=seg(FIGHT_R+0.2,0,a),p2=seg(WALL_R-0.1,0,a);if(p1&&p2){ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();}}
 ctx.globalCompositeOperation='lighter';
 const pulse=0.55+0.15*Math.sin(G.time*2);
 strokeRing(FIGHT_R+0.15,0.01,72,'rgba(255,170,70,'+(0.35*pulse)+')',6);
 strokeRing(FIGHT_R+0.15,0.01,72,'rgba(255,215,140,'+(0.7*pulse)+')',1.6);
 strokeRing(1.3,0.01,40,'rgba(255,170,70,.18)',3);
 // meşaleler
 for(let i=0;i<12;i++){
  const a=i/12*Math.PI*2+0.13;const base=seg(WALL_R-0.25,1.3,a),top=seg(WALL_R-0.25,2.2,a);if(!base||!top)continue;
  ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#22180f';ctx.lineWidth=Math.max(1,0.09*top.s);ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(top.x,top.y);ctx.stroke();
  ctx.globalCompositeOperation='lighter';
  const fl=0.85+0.15*Math.sin(G.time*13+i*2.1)+0.08*Math.sin(G.time*31+i);
  const R=1.1*top.s*fl;if(LOWFX){ctx.fillStyle='rgba(255,150,60,.7)';ctx.beginPath();ctx.arc(top.x,top.y,R*0.4,0,7);ctx.fill();}else{const gg=ctx.createRadialGradient(top.x,top.y,0,top.x,top.y,R);gg.addColorStop(0,'rgba(255,220,140,.95)');gg.addColorStop(0.25,'rgba(255,140,50,.55)');gg.addColorStop(1,'rgba(255,90,20,0)');ctx.fillStyle=gg;ctx.fillRect(top.x-R,top.y-R,R*2,R*2);}
  if(!LOWFX&&Math.random()<0.04)G.parts.push({type:'ember',x:Math.cos(a)*(WALL_R-0.25),y:2.2,z:Math.sin(a)*(WALL_R-0.25),vx:rnd(-.3,.3),vy:rnd(0.8,1.6),vz:rnd(-.3,.3),t:0,life:rnd(1,2)});
 }
 ctx.globalCompositeOperation='source-over';
}

/* ---------- ÇİZİM: KARAKTER ---------- */
function swordAng(F){
 const rest=0.95;let a=rest;const s=F.state;
 if(s==='atk'&&F.atk){
  const A=F.atk;let w0,e;
  if(A.swing==='v'){w0=-2.5;e=1.35;}else if(A.swing==='hr'){w0=-Math.PI-0.2;e=0.35;}else if(A.swing==='d'){w0=-1.95;e=1.2;}else{w0=0.25;e=-Math.PI-0.35;}
  if(A.phase==='wind'){const k=Math.min(1,F.t/A.wind);a=lerp(rest,w0,1-(1-k)*(1-k));}
  else if(A.phase==='act'){const k=Math.min(1,(F.t-A.wind)/A.act);a=lerp(w0,e,k);}
  else{const k=Math.min(1,(F.t-A.wind-A.act)/A.rec);let tgt=rest;if(e<w0){while(tgt>e)tgt-=Math.PI*2;}else{while(tgt<e)tgt+=Math.PI*2;}a=lerp(e,tgt,k*k);}
 }else if(s==='guard')a=-0.25;else if(s==='ultwind')a=-1.5+Math.sin(F.t*30)*0.08;else if(s==='parry')a=F.t<=T.parry.window?-0.35:0.4;else if(s==='dodge')a=1.75;else if(s==='hurt')a=1.95;else if(s==='stagger')a=2.3+Math.sin(F.t*14)*0.2;else if(s==='dead'||s==='down')a=2.1;else if(s==='ult')a=-F.t*28;
 return a;
}
function limb(pts,w,col,ink,lw){ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.strokeStyle=ink;ctx.lineWidth=w+lw*2;ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
function drawFighter(F,pal,alpha,px,pz){
 const x=px!==undefined?px:F.x,z=pz!==undefined?pz:F.z;
 const p=proj(x,0,z);if(!p)return;
 const k=p.s;let X=p.x,Y=p.y;
 if(G.hitstop>0&&G.victim===F&&!pal.mono)X+=(Math.random()-0.5)*0.12*k;
 const back=F.isP,hs=back?1:-1;
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(X,Y);
 let rot=F.lean;
 if(F.state==='hurt')rot+=Math.sin(F.t*40)*0.04;
 if(F.state==='stagger')rot+=Math.sin(F.t*9)*0.12;
 if(F.state==='dead')rot=(F.deadSide||1)*Math.min(1.45,F.t*4.5);
 if(F.state==='down'){const up=T.hit.downTime-0.28;rot=(F.downSide||1)*(F.t<up?Math.min(1.4,F.t*7):1.4*Math.max(0,(T.hit.downTime-F.t)/0.28));}
 ctx.rotate(rot);
 const lw=Math.max(1.1,0.032*k);ctx.lineJoin='round';ctx.lineCap='round';
 const idle=F.state==='idle'||F.state==='move';
 const bob=idle?Math.sin(G.time*3.2+(F.isP?0:1.3))*0.018:0;
 let crouch=0;if(F.state==='hurt')crouch=0.1;else if(F.state==='dodge')crouch=0.16;else if(F.state==='atk'&&F.atk)crouch=F.atk.phase==='wind'?0.07:F.atk.phase==='act'?0.03:0.05;else if(F.state==='stagger')crouch=0.12;
 const hipY=-(0.92-crouch+bob)*k,shY=-(1.43-crouch*1.15+bob)*k,headY=-(1.66-crouch*1.15+bob)*k;
 const moving=Math.hypot(F.mvx,F.mvz)>0.3;const sw=moving?Math.sin(F.walk*3):0;
 // gölge
 if(!pal.mono){ctx.save();ctx.rotate(-rot);ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(0,0,0.5*k,0.15*k,0,0,7);ctx.fill();ctx.restore();}
 // pelerin (önden bakışta gövdenin arkasında)
 const sway=Math.sin(G.time*2.6+(F.isP?0:2))*0.05+F.lean*-1.2+(moving?Math.sin(F.walk*3)*0.04:0)+(F.state==='dodge'?0.25*-Math.sign(F.lean||1):0);
 function cape(){
  ctx.beginPath();ctx.moveTo(-0.27*k,shY+0.02*k);
  ctx.quadraticCurveTo((-0.36+sway*0.5)*k,(hipY+shY)/2,(-0.34+sway)*k,-0.32*k);
  ctx.lineTo((-0.12+sway)*k,-0.26*k);ctx.lineTo((0.02+sway)*k,-0.33*k);ctx.lineTo((0.16+sway)*k,-0.26*k);ctx.lineTo((0.34+sway)*k,-0.32*k);
  ctx.quadraticCurveTo((0.36+sway*0.5)*k,(hipY+shY)/2,0.27*k,shY+0.02*k);ctx.closePath();
  ctx.fillStyle=pal.cape;ctx.fill();ctx.strokeStyle=pal.ink;ctx.lineWidth=lw;ctx.stroke();
  if(!pal.mono){ctx.strokeStyle=pal.trim;ctx.lineWidth=Math.max(1,0.022*k);ctx.beginPath();ctx.moveTo((-0.32+sway)*k,-0.35*k);ctx.lineTo((-0.12+sway)*k,-0.29*k);ctx.lineTo((0.02+sway)*k,-0.36*k);ctx.lineTo((0.16+sway)*k,-0.29*k);ctx.lineTo((0.32+sway)*k,-0.35*k);ctx.stroke();
   ctx.fillStyle=pal.cape2;ctx.globalAlpha=alpha*0.5;ctx.beginPath();ctx.moveTo(0,shY+0.05*k);ctx.lineTo((0.18+sway*0.8)*k,-0.3*k);ctx.lineTo((0.02+sway)*k,-0.33*k);ctx.closePath();ctx.fill();ctx.globalAlpha=alpha;}
 }
 if(!back)cape();
 // bacaklar
 for(const sd of [-1,1]){const st=sd*sw*0.14;limb([sd*0.1*k,hipY,(sd*0.13+st*0.5)*k,-0.47*k,(sd*0.14+st)*k,-0.03*k],0.12*k,pal.leg,pal.ink,lw);}
 // gövde
 ctx.beginPath();ctx.moveTo(-0.17*k,hipY);ctx.lineTo(-0.27*k,shY);ctx.lineTo(0.27*k,shY);ctx.lineTo(0.17*k,hipY);ctx.closePath();ctx.fillStyle=pal.armor;ctx.fill();ctx.strokeStyle=pal.ink;ctx.lineWidth=lw;ctx.stroke();
 if(!pal.mono){ctx.fillStyle=pal.armor2;ctx.beginPath();ctx.moveTo(-0.13*k,shY+0.08*k);ctx.lineTo(0.13*k,shY+0.08*k);ctx.lineTo(0.08*k,(shY+hipY)/2);ctx.lineTo(-0.08*k,(shY+hipY)/2);ctx.closePath();ctx.fill();
  ctx.strokeStyle=pal.trim;ctx.lineWidth=Math.max(1,0.03*k);ctx.beginPath();ctx.moveTo(-0.18*k,hipY-0.03*k);ctx.lineTo(0.18*k,hipY-0.03*k);ctx.stroke();}
 // omuzluklar
 for(const sd of [-1,1]){ctx.beginPath();ctx.ellipse(sd*0.27*k,shY+0.03*k,0.1*k,0.075*k,sd*0.3,0,7);ctx.fillStyle=pal.armor2;ctx.fill();ctx.strokeStyle=pal.ink;ctx.lineWidth=lw;ctx.stroke();}
 if(back)cape();
 // diğer kol
 limb([-hs*0.27*k,shY+0.05*k,-hs*0.33*k,shY+0.33*k,-hs*0.26*k,hipY+0.05*k],0.085*k,pal.armor,pal.ink,lw);
 // kafa
 ctx.beginPath();ctx.arc(0,headY,0.15*k,0,7);ctx.fillStyle=back?pal.hair:pal.skin;ctx.fill();ctx.strokeStyle=pal.ink;ctx.lineWidth=lw;ctx.stroke();
 if(back){ctx.fillStyle=pal.hair;ctx.beginPath();const hx=-F.lean*0.6;ctx.moveTo(-0.16*k,headY);for(let i=0;i<=5;i++){const t=i/5;ctx.lineTo((-0.17+t*0.34+hx*0.3)*k,headY+(0.12+((i%2)?0.1:0.03))*k);}ctx.lineTo(0.16*k,headY);ctx.closePath();ctx.fill();ctx.stroke();
  if(!pal.mono){ctx.strokeStyle=pal.cape;ctx.lineWidth=Math.max(1,0.035*k);ctx.beginPath();ctx.moveTo(-0.15*k,headY-0.02*k);ctx.lineTo(0.15*k,headY-0.02*k);ctx.stroke();ctx.beginPath();ctx.moveTo(0.12*k,headY);ctx.quadraticCurveTo((0.25-sway*0.5)*k,headY+0.08*k,(0.3-sway)*k,headY+0.18*k);ctx.stroke();}}
 else if(!pal.mono){
  ctx.fillStyle=pal.hair;ctx.beginPath();ctx.arc(0,headY,0.155*k,Math.PI*1.05,Math.PI*1.95);ctx.lineTo(0.16*k,headY-0.02*k);ctx.closePath();ctx.fill();
  const tele=F.state==='atk'&&F.atk&&F.atk.phase==='wind';const eg=tele?1:0.55+0.2*Math.sin(G.time*4);
  ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,60,50,'+eg+')';
  for(const sd of [-1,1]){ctx.beginPath();ctx.ellipse(sd*0.055*k,headY+0.01*k,0.035*k,0.016*k,sd*-0.25,0,7);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
 }
 // kılıç kolu + kılıç
 let a=swordAng(F);if(!back)a=Math.PI-a;
 const sx=hs*0.27*k,sy=shY+0.05*k;const hx2=sx+Math.cos(a)*0.42*k,hy2=sy+Math.sin(a)*0.42*k;
 limb([sx,sy,hx2,hy2],0.09*k,pal.armor,pal.ink,lw);
 const bx=hx2+Math.cos(a)*1.05*k,by=hy2+Math.sin(a)*1.05*k;
 const charged=(F.isP&&F.counterWin>0)||F.state==='ult'||(F.state==='atk'&&F.atk&&F.atk.phase==='wind'&&!F.isP);
 if(!pal.mono){ctx.globalCompositeOperation='lighter';ctx.strokeStyle=F.isP&&(F.counterWin>0||F.state==='ult')?'rgba(255,200,90,.55)':(F.isP?'rgba(127,220,255,.28)':'rgba(255,74,58,'+(charged?0.6:0.22)+')');ctx.lineWidth=(charged?0.16:0.1)*k;ctx.beginPath();ctx.moveTo(hx2,hy2);ctx.lineTo(bx,by);ctx.stroke();ctx.globalCompositeOperation='source-over';}
 ctx.strokeStyle=pal.ink;ctx.lineWidth=0.05*k+lw*2;ctx.beginPath();ctx.moveTo(hx2,hy2);ctx.lineTo(bx,by);ctx.stroke();
 ctx.strokeStyle=pal.blade;ctx.lineWidth=0.05*k;ctx.beginPath();ctx.moveTo(hx2,hy2);ctx.lineTo(bx,by);ctx.stroke();
 const px2=-Math.sin(a)*0.12*k,py2=Math.cos(a)*0.12*k;const gx=hx2+Math.cos(a)*0.06*k,gy=hy2+Math.sin(a)*0.06*k;
 limb([gx-px2,gy-py2,gx+px2,gy+py2],0.035*k,pal.trim,pal.ink,lw*0.7);
 ctx.restore();
}
function drawUltWind(){
 for(const F of [P,B]){if(F.state!=='ultwind')continue;const p=proj(F.x,0,F.z);if(!p)continue;const k=p.s,t=Math.min(1,F.t/T.ult.wind);
  ctx.globalCompositeOperation='lighter';const col=F.isP?'255,200,90':'255,80,50';
  const R=(0.6+1.6*t)*k,cy=p.y-1.1*k;const g=ctx.createRadialGradient(p.x,cy,0,p.x,cy,R);g.addColorStop(0,'rgba('+col+','+(0.2+0.6*t)+')');g.addColorStop(1,'rgba('+col+',0)');ctx.fillStyle=g;ctx.fillRect(p.x-R,cy-R,R*2,R*2);
  ctx.globalCompositeOperation='source-over';
  if(!F.isP){const sc=1+0.3*Math.sin(G.time*40);ctx.font='900 '+Math.round(0.5*k*sc)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.strokeText('!!!',p.x,p.y-2.1*k);ctx.fillStyle='#ff5a3a';ctx.fillText('!!!',p.x,p.y-2.1*k);}
 }
}
function drawTelegraph(){
 if(B.state==='guard'){const p=proj(B.x,0,B.z);if(!p)return;const k=p.s;ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,200,90,'+(0.5+0.3*Math.sin(G.time*20))+')';ctx.lineWidth=Math.max(2,0.06*k);ctx.beginPath();ctx.ellipse(p.x,p.y-1.0*k,0.75*k,1.05*k,0,0,7);ctx.stroke();ctx.globalCompositeOperation='source-over';
  ctx.font='900 '+Math.round(0.24*k)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText('SAVUNMA',p.x,p.y-2.25*k);ctx.fillStyle='#ffd76a';ctx.fillText('SAVUNMA',p.x,p.y-2.25*k);return;}
 if(B.state!=='atk'||!B.atk||B.atk.phase!=='wind')return;
 const p=proj(B.x,0,B.z);if(!p)return;const k=p.s;const A=B.atk;const t=Math.min(1,B.t/A.wind);const heavy=B.atkKey==='bh'||B.atkKey==='bs',brk=B.atkKey==='bs';
 ctx.globalCompositeOperation='lighter';
 const R=(heavy?1.7:1.25)*k*(0.8+0.3*t);const cy=p.y-1.1*k;
 const g=ctx.createRadialGradient(p.x,cy,0,p.x,cy,R);g.addColorStop(0,heavy?'rgba(255,120,30,'+(0.15+0.5*t)+')':'rgba(255,50,40,'+(0.12+0.45*t)+')');g.addColorStop(1,'rgba(255,40,30,0)');ctx.fillStyle=g;ctx.fillRect(p.x-R,cy-R,R*2,R*2);
 if(heavy){ctx.strokeStyle='rgba(255,140,40,'+(0.25+0.5*t)+')';ctx.lineWidth=2+3*t;ctx.beginPath();let on=false;for(let i=0;i<=32;i++){const aa=i/32*Math.PI*2;const q=proj(B.x+Math.cos(aa)*A.range*t,0.02,B.z+Math.sin(aa)*A.range*t);if(!q){on=false;continue;}if(!on){ctx.moveTo(q.x,q.y);on=true;}else ctx.lineTo(q.x,q.y);}ctx.stroke();}
 ctx.globalCompositeOperation='source-over';
 const sc=1+0.25*Math.sin(G.time*30);ctx.font='900 '+Math.round(0.42*k*sc)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#000';
 const txt=heavy?'!!':'!';ctx.strokeText(txt,p.x,p.y-2.05*k);ctx.fillStyle=brk?'#c58cff':heavy?'#ffae3a':'#ff4a3a';ctx.fillText(txt,p.x,p.y-2.05*k);
}
function drawTrails(mono){
 ctx.globalCompositeOperation=mono?'source-over':'lighter';
 for(const tr of G.trails){
  const F=tr.F;const p=proj(F.x,0,F.z);if(!p)continue;const k=p.s;const al=1-tr.t/tr.life;const hs=F.isP?1:-1;
  ctx.save();ctx.translate(p.x,p.y-(tr.swing==='v'?1.0:1.15)*k);ctx.scale(hs,1);
  if(tr.swing==='d')ctx.rotate(-0.55);if(tr.rot)ctx.rotate(tr.rot);
  const big=tr.lvl>=3?1.15:1;ctx.beginPath();
  if(tr.swing==='v'){const rx=0.6*k*big,ry=1.2*k*big;ctx.ellipse(0.12*k,0,rx,ry,0,-Math.PI/2-0.25,Math.PI/2+0.2,false);ctx.ellipse(0.12*k,0,rx*0.62,ry*0.85,0,Math.PI/2+0.2,-Math.PI/2-0.25,true);}
  else{const rx=1.4*k*big,ry=0.45*k*big;ctx.ellipse(0,0,rx,ry,0,0.15,-Math.PI-0.15,true);ctx.ellipse(0,0,rx*0.8,ry*0.62,0,-Math.PI-0.15,0.15,false);}
  ctx.closePath();ctx.globalAlpha=(mono?1:0.85)*al;ctx.fillStyle=mono?'#fff':tr.col;ctx.fill();
  if(!mono){ctx.globalAlpha=al;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,0.03*k);ctx.stroke();}
  ctx.restore();
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function drawLines(){
 ctx.globalCompositeOperation='lighter';
 for(const l of G.lines){const p=proj(l.x,l.y,l.z);if(!p)continue;const k=p.s,al=1-l.t/l.life,r0=(0.55+l.t*4)*k,r1=r0+2.2*k;
  ctx.strokeStyle=l.col;ctx.globalAlpha=al*0.85;ctx.lineWidth=Math.max(1.5,0.05*k);ctx.beginPath();
  for(const a of l.ang){ctx.moveTo(p.x+Math.cos(a)*r0,p.y+Math.sin(a)*r0);ctx.lineTo(p.x+Math.cos(a)*r1,p.y+Math.sin(a)*r1);}ctx.stroke();}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function drawParts(){
 ctx.globalCompositeOperation='lighter';
 for(const q of G.parts){
  const al=1-q.t/q.life;
  if(q.type==='spark'){const a=proj(q.x,q.y,q.z),b=proj(q.x-q.vx*0.035,q.y-q.vy*0.035,q.z-q.vz*0.035);if(!a||!b)continue;ctx.strokeStyle=q.col;ctx.globalAlpha=al;ctx.lineWidth=Math.max(1,q.w*a.s*0.02);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
  else if(q.type==='flash'){const a=proj(q.x,q.y,q.z);if(!a)continue;const R=1.1*a.s*(0.6+q.t/q.life);const g=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,R);g.addColorStop(0,'rgba(255,255,255,'+al+')');g.addColorStop(0.3,q.col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=al;ctx.fillStyle=g;ctx.fillRect(a.x-R,a.y-R,R*2,R*2);}
  else if(q.type==='ring'){const rr=0.3+q.t/q.life*2.6;ctx.strokeStyle=q.col;ctx.globalAlpha=al*0.8;ctx.lineWidth=3;ctx.beginPath();let on=false;for(let i=0;i<=28;i++){const aa=i/28*Math.PI*2;const a=proj(q.x+Math.cos(aa)*rr,q.y,q.z+Math.sin(aa)*rr);if(!a){on=false;continue;}if(!on){ctx.moveTo(a.x,a.y);on=true;}else ctx.lineTo(a.x,a.y);}ctx.stroke();}
  else if(q.type==='dust'){const a=proj(q.x,q.y,q.z);if(!a)continue;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=al*0.45;ctx.fillStyle='#a08a72';ctx.beginPath();ctx.arc(a.x,a.y,Math.max(1,(0.08+0.25*q.t/q.life)*a.s),0,7);ctx.fill();ctx.globalCompositeOperation='lighter';}
  else if(q.type==='ember'){const a=proj(q.x,q.y,q.z);if(!a)continue;ctx.globalAlpha=al*0.8;ctx.fillStyle='#ffa040';const s=Math.max(1,0.05*a.s);ctx.fillRect(a.x,a.y,s,s);}
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
function drawNums(){
 ctx.textAlign='center';
 for(const n of G.nums){const p=proj(n.x,n.y+n.t*1.2,n.z);if(!p)continue;const al=1-n.t/0.9;const pop=n.t<0.08?1.5-n.t*6:1;const sz=Math.round((n.big?0.36:0.26)*p.s*pop);ctx.font='900 '+sz+'px system-ui,sans-serif';ctx.globalAlpha=Math.max(0,al);ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.strokeText(n.txt,p.x,p.y);ctx.fillStyle=n.col;ctx.fillText(n.txt,p.x,p.y);}
 ctx.globalAlpha=1;
}

/* ---------- ÇİZİM: ARAYÜZ ---------- */
function bar(x,y,w,h,hp,dhp,col,label,wins,right){
 ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x-2,y-2,w+4,h+4);
 ctx.strokeStyle='rgba(230,180,80,.75)';ctx.lineWidth=1.5;ctx.strokeRect(x-2,y-2,w+4,h+4);
 const dw=w*dhp/100,hw=w*hp/100;
 ctx.fillStyle='#fff3dc';ctx.fillRect(right?x+w-dw:x,y,dw,h);
 const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,.35)');ctx.fillStyle=hp<25?(Math.sin(G.time*12)>0?'#ff3b3b':col):col;ctx.fillRect(right?x+w-hw:x,y,hw,h);ctx.fillStyle=g;ctx.globalAlpha=0.5;ctx.fillRect(right?x+w-hw:x,y,hw,h);ctx.globalAlpha=1;
 ctx.font='800 12px system-ui,sans-serif';ctx.textAlign=right?'right':'left';ctx.fillStyle='#f3e7c9';ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.strokeText(label,right?x+w:x,y+h+15);ctx.fillText(label,right?x+w:x,y+h+15);
 for(let i=0;i<2;i++){const cx=right?x+w-60-i*14:x+52+i*14;ctx.beginPath();ctx.arc(cx,y+h+10,4.5,0,7);ctx.fillStyle=i<wins?'#ffd36b':'rgba(255,255,255,.15)';ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.stroke();}
}
function drawHUD(rdt){
 const top=12,bw=Math.min(W*0.36,340),bh=13;
 bar(14,top,bw,bh,P.hp,P.dhp,'#4fd1ff','SEN',G.pw,false);
 bar(W-14-bw,top,bw,bh,B.hp,B.dhp,'#ff5050','BOT',G.bw,true);
 ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.roundRect?ctx.roundRect(W/2-32,top-3,64,38,10):ctx.rect(W/2-32,top-3,64,38);ctx.fill();
 {const sec=Math.ceil(G.phase==='menu'?T.round.time:G.roundT),fz=G.frenzy;const sc=fz?1+0.12*Math.abs(Math.sin(G.time*8)):1;
  ctx.save();ctx.translate(W/2,top+15);ctx.scale(sc,sc);ctx.textAlign='center';ctx.font='900 24px system-ui,sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(sec,0,0);ctx.fillStyle=fz?'#ff6a3a':'#f3e7c9';ctx.fillText(sec,0,0);ctx.restore();
  ctx.textAlign='center';ctx.font='800 10px system-ui,sans-serif';ctx.fillStyle='rgba(243,231,201,.7)';ctx.fillText('RAUND '+G.round,W/2,top+30);}
 if(G.combo>=2&&G.comboT>0){const sc=1+Math.max(0,G.comboT-0.95)*3;ctx.save();ctx.translate(Math.max(70,W*0.12),H*0.42);ctx.scale(sc,sc);ctx.textAlign='center';ctx.font='900 34px system-ui,sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#000';const c=G.combo>=5?'#ffb43c':G.combo>=3?'#ffe08a':'#ffffff';ctx.strokeText(G.combo,0,0);ctx.fillStyle=c;ctx.fillText(G.combo,0,0);ctx.font='800 12px system-ui,sans-serif';ctx.strokeText('VURUŞ',0,16);ctx.fillText('VURUŞ',0,16);ctx.restore();}
 const r=btnRects.dodge;
 if(r){G.stamWarn=Math.max(0,(G.stamWarn||0)-rdt);for(let i=0;i<T.dodge.staminaMax;i++){const cx=r.left+r.width/2+(i-(T.dodge.staminaMax-1)/2)*16,cy=r.top-10;ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);const full=i<P.stam;ctx.fillStyle=full?'#7fdcff':(G.stamWarn>0?'#ff5050':'rgba(255,255,255,.15)');ctx.fillRect(-4.5,-4.5,9,9);ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.strokeRect(-4.5,-4.5,9,9);ctx.restore();}}
 for(const m of G.msgs){const t=m.t/m.dur;const sc=(t<0.12?lerp(1.7,1,t/0.12):1)*m.size;const al=t>0.75?(1-t)/0.25:1;ctx.save();ctx.globalAlpha=Math.max(0,al);ctx.translate(W/2,H*0.3);ctx.scale(sc,sc);ctx.textAlign='center';ctx.font='900 '+Math.round(Math.min(46,W*0.075))+'px system-ui,sans-serif';ctx.lineWidth=7;ctx.strokeStyle='rgba(0,0,0,.9)';ctx.strokeText(m.txt,0,0);ctx.fillStyle=m.col;ctx.fillText(m.txt,0,0);ctx.restore();}
 if(G.hintT>0&&G.phase==='fight'){ctx.globalAlpha=Math.min(1,G.hintT);ctx.textAlign='center';ctx.font='700 13px system-ui,sans-serif';ctx.fillStyle='#ffd9c9';ctx.lineWidth=3;ctx.strokeStyle='#000';const s='Bot kırmızı parlıyor = saldırı geliyor. Vurmadan hemen önce KAÇ!';ctx.strokeText(s,W/2,60);ctx.fillText(s,W/2,60);ctx.globalAlpha=1;}
 if(input.active){ctx.globalAlpha=0.5;ctx.strokeStyle='#f3e7c9';ctx.lineWidth=2;ctx.beginPath();ctx.arc(input.ox,input.oy,55,0,7);ctx.stroke();ctx.globalAlpha=0.7;ctx.fillStyle='#f3e7c9';ctx.beginPath();ctx.arc(input.cx,input.cy,24,0,7);ctx.fill();ctx.globalAlpha=1;}
 else if(G.phase==='fight'){ctx.globalAlpha=0.18;ctx.strokeStyle='#f3e7c9';ctx.lineWidth=2;ctx.beginPath();ctx.arc(90,H-90,50,0,7);ctx.stroke();ctx.globalAlpha=1;}
 if(SET.debug){
  const l=G.lastDodgeLead,lines=['FPS '+Math.round(PERF.fps)+' · DPR '+DPR+(LOWFX?' · düşük grafik':''),
   'Son kaçış: '+(l===null?'-':Math.round(l*1000)+' ms önce → '+G.lastDodgeRes),
   'Mükemmel ≤ '+Math.round(T.dodge.perfectWindow*1000)+' ms · Kıl payı ≤ '+Math.round(T.dodge.nearWindow*1000)+' ms',
   'Sen: '+P.state+' · Bot: '+B.state];
  ctx.textAlign='left';ctx.font='600 11px ui-monospace,Menlo,monospace';ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.fillStyle='#9fe2ff';
  lines.forEach((t,i)=>{ctx.strokeText(t,14,62+i*14);ctx.fillText(t,14,62+i*14);});
 }
}
let lastUltTxt='',lastCounter=null,lastPc=null,lastSk=null;
function updDom(){
 const u=Math.floor(P.ult);const el=document.getElementById('ult');const txt=u>=100?'HAZIR':u+'%';
 if(txt!==lastUltTxt){lastUltTxt=txt;document.getElementById('ultp').textContent=txt;el.style.background='conic-gradient(rgba(255,200,90,.55) '+u+'%, rgba(255,255,255,.06) 0)';el.classList.toggle('ready',u>=100);}
 const c=P.counterWin>0;if(c!==lastCounter){lastCounter=c;document.getElementById('atk').classList.toggle('counter',c);}
 if(document.body.classList.contains('cine')!==G.killcam)document.body.classList.toggle('cine',G.killcam);
 const sk=Math.ceil(P.skillCd),skt=sk>0?sk+' sn':'hazır';if(skt!==lastSk){lastSk=skt;const se=document.getElementById('skill');document.getElementById('skillp').textContent=skt;se.classList.toggle('cd',sk>0);}
 const pc=P.parryCd>0&&P.state!=='parry';if(pc!==lastPc){lastPc=pc;document.getElementById('parry').classList.toggle('cd',pc);}
}

/* ---------- AYARLAR MENÜSÜ ---------- */
const OPTS=[
 ['cam','Dinamik kamera',[['full','Tam'],['low','Az'],['off','Kapalı']]],
 ['diff','Zorluk',[['easy','Kolay'],['normal','Normal'],['hard','Zor']]],
 ['music','Müzik',[[true,'Açık'],[false,'Kapalı']]],
 ['vib','Titreşim',[[true,'Açık'],[false,'Kapalı']]],
 ['quality','Grafik',[['auto','Otomatik'],['high','Yüksek'],['low','Düşük']]],
 ['debug','Geliştirici bilgisi',[[false,'Kapalı'],[true,'Açık']]]
];
const SLIDERS=[
 ['dodge.perfectWindow','Mükemmel kaçış penceresi',0.05,0.3,0.01,'sn'],
 ['dodge.nearWindow','Kıl payı penceresi',0.1,0.4,0.01,'sn'],
 ['parry.window','Savuşturma penceresi',0.05,0.35,0.01,'sn'],
 ['input.buffer','Girdi tamponu',0.05,0.4,0.01,'sn'],
 ['perfect.slowTime','Yavaşlama süresi',0.2,1.5,0.05,'sn'],
 ['perfect.slowScale','Yavaşlama hızı (az = daha yavaş)',0.1,0.6,0.02,'x'],
 ['hit.counterMult','Karşı saldırı hasarı',1,2,0.05,'x'],
 ['ult.dodgeWindow','Ultiden kaçış penceresi',0.05,0.3,0.01,'sn'],
 ['turn.wind','Saldırırken dönüş hızı (az = yana kaçmak kolay)',0.5,6,0.1,'rad/sn'],
 ['bot.parryChance','Botun savuşturma olasılığı',0,0.5,0.01,''],
 ['bot.answerChance','Botun karşılık verip çarpışma olasılığı',0,0.8,0.01,''],
 ['clash.windGrace','Çarpışma zaman aralığı',0.03,0.3,0.01,'sn'],
 ['ult.botEvadeChance','Botun ultiden kaçma olasılığı',0,0.6,0.01,''],
 ['attacks.b1.wind','Bot hafif saldırı hazırlığı',0.2,0.8,0.02,'sn'],
 ['attacks.bh.wind','Bot ağır saldırı hazırlığı',0.4,1.2,0.02,'sn']
];
function buildSettings(){
 const oc=document.getElementById('setOpts');oc.innerHTML='';
 for(const [key,label,vals] of OPTS){
  const row=document.createElement('div');row.className='srow';row.innerHTML='<span>'+label+'</span>';
  const seg=document.createElement('div');seg.className='seg';
  for(const [v,t] of vals){const b=document.createElement('button');b.textContent=t;if(SET[key]===v)b.className='on';
   b.addEventListener('click',()=>{SET[key]=v;lsSet('wa_settings',SET);buildDiff();if(key==='quality'){LOWFX=v==='low';PERF.bad=0;resize();}buildSettings();});seg.appendChild(b);}
  row.appendChild(seg);oc.appendChild(row);
 }
 const sc=document.getElementById('setSliders');sc.innerHTML='';
 for(const [path,label,mn,mx,st,unit] of SLIDERS){
  const row=document.createElement('label');row.className='slider';
  const v=getPath(path),changed=Math.abs(v-getPath(path,DEFAULTS))>1e-9;
  row.innerHTML='<span>'+label+'</span><b>'+(+v.toFixed(2))+' '+unit+(changed?' *':'')+'</b>';
  const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=st;r.value=v;
  r.addEventListener('input',()=>{const nv=+r.value;setPath(path,nv);OVR[path]=nv;lsSet('wa_tuning',OVR);row.querySelector('b').textContent=(+nv.toFixed(2))+' '+unit+' *';});
  row.appendChild(r);sc.appendChild(row);
 }
}
function toggleSettings(force){
 const el=document.getElementById('settings');const open=force!==undefined?force:el.classList.contains('hidden');
 el.classList.toggle('hidden',!open);if(open)buildSettings();
 G.paused=open&&(G.phase==='fight'||G.phase==='intro'||G.phase==='ko');
 if(G.paused)setMuffle(true);else if(G.slowT<=0)setMuffle(false);
}
function buildDiff(){const el=document.getElementById('diffSel');if(!el)return;el.innerHTML='';
 for(const [v,t] of [['easy','Kolay'],['normal','Normal'],['hard','Zor']]){const b=document.createElement('button');b.textContent=t;if(SET.diff===v)b.className='on';b.addEventListener('click',()=>{SET.diff=v;lsSet('wa_settings',SET);buildDiff();});el.appendChild(b);}}
buildDiff();
document.getElementById('helpBtn').addEventListener('click',()=>document.getElementById('help').classList.remove('hidden'));
document.getElementById('closeHelp').addEventListener('click',()=>document.getElementById('help').classList.add('hidden'));
document.getElementById('gear').addEventListener('click',()=>{initAudio();toggleSettings();});
document.getElementById('closeSet').addEventListener('click',()=>toggleSettings(false));
document.getElementById('resetBtn').addEventListener('click',()=>{for(const k in OVR)setPath(k,getPath(k,DEFAULTS));OVR={};lsSet('wa_tuning',OVR);buildSettings();});
document.getElementById('copyBtn').addEventListener('click',()=>{
 const txt=JSON.stringify(TUNING,null,2);const btn=document.getElementById('copyBtn');
 const done=ok=>{btn.textContent=ok?'Kopyalandı':'Kopyalanamadı';setTimeout(()=>btn.textContent='Değerleri kopyala',1500);};
 try{navigator.clipboard.writeText(txt).then(()=>done(true),()=>done(false));}catch(e){done(false);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.phase==='fight'&&!G.paused)toggleSettings(true);});

/* ---------- DÖNGÜ ---------- */
function update(dt,rdt,pdt){
 G.time+=dt;
 for(const m of G.msgs)m.t+=rdt;G.msgs=G.msgs.filter(m=>m.t<m.dur);
 if(G.hintT>0&&G.phase==='fight')G.hintT-=rdt;
 G.cheer=Math.max(0,G.cheer-rdt);
 if(G.comboT>0){G.comboT-=dt;if(G.comboT<=0)G.combo=0;}
 if(G.phase==='fight'){G.roundT-=dt;
  if(!G.frenzy&&G.roundT<=T.round.frenzyAt){G.frenzy=true;msg('SON '+T.round.frenzyAt+' SANİYE · HIZLANIN!','#ff9a3a',1.1,1.3);SFX.warnH();SFX.crowd(1);vib([30,30,30]);G.cheer=1;}
  if(G.roundT<=0){G.roundT=0;timeOut();}}
 if(G.phase==='intro'){G.introT-=rdt;if(G.introT<=0){G.phase='fight';msg('DÖVÜŞ!','#ffd36b',1.3,0.9);}}
 if(G.phase==='ko'){G.koT-=rdt;if(G.killcam&&!G.kcMsg&&G.koT<T.finish.killcamTime-1.5){G.kcMsg=true;const w=G.pw>=2;msg(w?'ZAFER':'YENİLGİ',w?'#ffd36b':'#ff7a7a',1.9,1.8);if(w)SFX.bell();}if(G.koT<=0)endRound();}
 if(G.phase==='menu'||G.phase==='end'){B.aimx=B.aimz=0;}
 if(G.phase==='fight')ai(dt);
 updFighter(P,dt);updFighter(B,dt);separate();
 for(const q of G.parts){q.t+=pdt;if(q.type==='spark'){q.x+=q.vx*pdt;q.y+=q.vy*pdt;q.z+=q.vz*pdt;q.vy-=14*pdt;const d=Math.exp(-3*pdt);q.vx*=d;q.vz*=d;if(q.y<0.02){q.y=0.02;q.vy*=-0.3;}}else if(q.type==='ember'){q.x+=q.vx*pdt;q.y+=q.vy*pdt;q.z+=q.vz*pdt;}}
 G.parts=G.parts.filter(q=>q.t<q.life);
 for(const t of G.trails)t.t+=pdt;G.trails=G.trails.filter(t=>t.t<t.life);
 for(const n of G.nums)n.t+=rdt;G.nums=G.nums.filter(n=>n.t<0.9);
 for(const l of G.lines)l.t+=rdt;G.lines=G.lines.filter(l=>l.t<l.life);
 for(const g of G.ghosts)g.t+=pdt;G.ghosts=G.ghosts.filter(g=>g.t<g.life);
}
function render(rdt){
 drawWorld();
 if(G.slowT>0){const a=Math.min(1,G.slowT/0.15)*0.5;ctx.fillStyle='rgba(8,16,40,'+a+')';ctx.fillRect(0,0,W,H);}
 if(G.cineT>0){ctx.fillStyle='rgba(0,0,0,'+Math.min(0.8,(0.75-G.cineT)*4)+')';ctx.fillRect(0,0,W,H);}
 drawTelegraph();drawUltWind();
 for(const F of [P,B])if(F.state==='parry'&&F.t<=T.parry.window){const p=proj(F.x,0,F.z);if(p){const k=p.s;ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,215,106,.9)';ctx.lineWidth=Math.max(2,0.07*k);ctx.beginPath();ctx.ellipse(p.x,p.y-1.0*k,0.7*k,1.0*k,0,0,7);ctx.stroke();ctx.globalCompositeOperation='source-over';}}
 for(const g of G.ghosts){const F=g.isP?P:B;drawFighter(F,GHOST,0.32*(1-g.t/g.life),g.x,g.z);}
 const list=[P,B].map(F=>{const rx=F.x-cam.px,rz=F.z-cam.pz;return {F,d:rx*cam.fx+rz*cam.fz};}).sort((a,b)=>b.d-a.d);
 for(const o of list)drawFighter(o.F,o.F.flash>0?FLASH:o.F.pal,1);
 drawTrails(false);drawParts();drawLines();drawNums();
 if(G.impactT>0){ctx.fillStyle='rgba(0,0,0,.9)';ctx.fillRect(0,0,W,H);for(const o of list)drawFighter(o.F,WHITE,1);drawTrails(true);}
 if(G.cineT>0){const CF=G.cineF||P;const p=proj(CF.x,1.2,CF.z);if(p){ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,200,90,.35)';ctx.lineWidth=2;for(let i=0;i<36;i++){const a=i/36*Math.PI*2+G.time*0.5;const r0=60+Math.random()*40,r1=Math.max(W,H);ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*r0,p.y+Math.sin(a)*r0);ctx.lineTo(p.x+Math.cos(a)*r1,p.y+Math.sin(a)*r1);ctx.stroke();}ctx.globalCompositeOperation='source-over';drawFighter(CF,CF.pal,1);}
  ctx.textAlign='center';ctx.font='900 '+Math.round(Math.min(48,W*0.08))+'px system-ui,sans-serif';ctx.lineWidth=7;ctx.strokeStyle='#000';const UN=CF.isP?'GÖK KESİĞİ':'KARANLIK KESİK';ctx.strokeText(UN,W/2,H*0.3);ctx.fillStyle=CF.isP?'#ffd76a':'#ff6a4a';ctx.fillText(UN,W/2,H*0.3);}
 if(G.slowT>0){const a=Math.min(1,G.slowT/0.15);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(60,140,255,'+(0.35*a)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
 if(P.hp>0&&P.hp<25){const a=0.25+0.15*Math.sin(G.time*6);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(200,0,0,'+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
 if(G.frenzy&&G.phase==='fight'){const a=0.18+0.08*Math.sin(G.time*10);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.4,W/2,H/2,Math.max(W,H)*0.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(255,110,30,'+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
 if(G.killcam){const b=Math.min(1,(T.finish.killcamTime-G.koT)/0.4)*H*0.11;ctx.fillStyle='#000';ctx.fillRect(0,0,W,b);ctx.fillRect(0,H-b,W,b);}
 drawHUD(rdt);
}
let last=performance.now();
function frame(now){
 const raw=(now-last)/1000;const rdt=Math.min(0.05,raw);last=now;
 PERF.acc+=raw;PERF.n++;
 if(PERF.acc>=1){PERF.fps=PERF.n/PERF.acc;PERF.acc=0;PERF.n=0;
  if(SET.quality==='auto'&&!LOWFX&&G.phase==='fight'&&!G.paused){PERF.bad=PERF.fps<48?PERF.bad+1:0;if(PERF.bad>=3){LOWFX=true;resize();}}}
 if(G.paused){render(0);requestAnimationFrame(frame);return;}
 let ts=1;
 if(G.slowT>0){G.slowT-=rdt;const k=G.slowT/G.slowMax;ts=k>0.25?G.slowScale:lerp(1,G.slowScale,k/0.25);if(G.slowT<=0){setMuffle(false);ts=1;}}
 if(G.cineT>0){G.cineT-=rdt;ts=0;if(G.cineT<=0)startUltWind(G.cineF);}
 if(G.hitstop>0){G.hitstop-=rdt;ts=0;}
 if(G.impactT>0)G.impactT-=rdt;
 const dt=rdt*ts,pdt=rdt*(ts===0?0.3:ts);
 if(G.phase!=='menu')update(dt,rdt,pdt);
 MUS.lvl=G.frenzy&&G.phase==='fight'?3:(G.phase==='fight'||G.phase==='intro')?((P.hp<T.comeback.hpThreshold||B.hp<T.comeback.hpThreshold||(G.pw===1&&G.bw===1))?2:1):G.phase==='ko'&&!G.killcam?1:0;
 musTick();
 updCam(rdt);render(rdt);updDom();
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
