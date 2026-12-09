/* =====================================================================================================
   MULTIPLY RING: a big ring you fill with gadgets (lasers, crushers, rings, bumpers, spinners, walls, portals,
   saws, boosters, vortexes and zappers), each with a multiplier you pick. Drop a ball in: every ball a gadget
   catches becomes that many balls, and only those balls move. Grenades and cluster bombs thrown into the ring
   multiply every ball in the blast. Once the screen holds as many balls as it can, more copies go straight
   into the count. Everything is drawn on one small canvas scaled up in whole steps.
   ===================================================================================================== */
const S=makeSave('multiring',()=>({v:1,sound:2,best:0,items:null,nid:1,grav:1,mult:2,cap:0,capV:2,auto:false,rim:1,boomAt:0,started:false,savedAt:0}));
SND.mode=S.v.sound;
if(S.v.capV!==2){S.v.cap=0;S.v.capV=2}
const cv=$('#cv'),stage=$('#stage'),hud=$('#hud');let g=cv.getContext('2d');
let SC=2,VW=160,VH=240,CX=80,CY=120,RR=70,port=true,state='title',T=0,last=performance.now();
let ringT=0,shards=[],throws=[],booms=[],shake=0,rimN=0,anyDead=false,balls=[],items=[],sel=null,tool=null,drag=null,total=0,floats=[],parts=[],sndT=0,sndN=0,autoT=0,dropHold=null,cursor={x:0,y:0,on:false},grab=null,bgC=null,saveT=0,dirty=false;
const BR=.026,G=1.7,VMAX=3.2,E=.96;

/* ---------- the gadgets ---------- */
const KIND={
  laser:  {n:'LASER',  c:'#ff3d5a',s0:.32,smin:.08,smax:.9, cool:.25,tip:'balls that cross the beam multiply'},
  crusher:{n:'CRUSHER',c:'#c8d0e0',s0:.2, smin:.08,smax:.5, cool:.5, tip:'balls caught between the walls when they slam shut multiply'},
  hoop:   {n:'RING',   c:'#4ae0ff',s0:.12,smin:.05,smax:.4, cool:.3, tip:'balls that fly into the ring multiply'},
  bumper: {n:'BUMPER', c:'#ff9d3a',s0:.07,smin:.035,smax:.22,cool:.25,tip:'balls that bounce off it multiply'},
  spinner:{n:'SPINNER',c:'#7aff6a',s0:.2, smin:.08,smax:.55,cool:.25,tip:'balls the bar hits multiply'},
  wall:   {n:'WALL',   c:'#a48aff',s0:.24,smin:.06,smax:.9, cool:.25,tip:'balls that hit it multiply; at ×1 it is a plain wall'},
  portal: {n:'PORTAL', c:'#ffd23f',s0:.36,smin:.15,smax:1.2,cool:.45,tip:'a ball that falls in one hole comes out the other, multiplied'},
  saw:    {n:'SAW',    c:'#e8ecf4',s0:.09,smin:.04,smax:.25,cool:.35,tip:'balls it touches are sliced up and flung away'},
  booster:{n:'BOOSTER',c:'#4a7aff',s0:.16,smin:.06,smax:.5, cool:.4, tip:'balls that run over it multiply and shoot off the way the arrows point'},
  vortex: {n:'VORTEX', c:'#ff4ae0',s0:.2, smin:.1, smax:.45,cool:.3, tip:'pulls balls in and swallows them, then spits them all back out multiplied'},
  zapper: {n:'ZAPPER', c:'#d4ff3a',s0:.18,smin:.08,smax:.45,cool:.5, tip:'zaps every two seconds: every ball inside multiplies'}};
const KINDS=Object.keys(KIND),TH=.022,HOLE=.055,INK='#f2f0ff';
/* things you throw: tap the ring and it lands there and goes off */
const THROW={grenade:{n:'GRENADE',c:'#7ad04a',r:.24,tip:'every ball in the blast multiplies'},cluster:{n:'CLUSTER',c:'#ff6a3a',r:.13,tip:'bursts into six small bombs that scatter and go off'}};
const TOOLS=[...KINDS,...Object.keys(THROW)];
const roundM=m=>Math.max(1,Math.min(9999,Math.round(+m)||1));
function newItem(k,x,y,a,m){const K=KIND[k];return{id:S.v.nid++,k,x,y,a:a||0,s:K.s0,m:roundM(m),fl:0,ph:0,hits:0,ft:0}}
function starter(){return[{...newItem('laser',0,.05,0,2),s:.5},{...newItem('hoop',.45,.42,0,3)},{...newItem('crusher',-.42,.42,0,5)},{...newItem('bumper',0,-.45,0,2)}]}
function bound(it){const s=it.s,k=it.k;return k==='crusher'?Math.hypot(s,s*.85)+TH:k==='hoop'?s+.02:k==='portal'?s+HOLE+.02:k==='booster'?Math.hypot(s,.06):k==='bumper'||k==='saw'||k==='vortex'||k==='zapper'?s:s+TH}
const ROUND=k=>k==='hoop'||k==='bumper'||k==='saw'||k==='vortex'||k==='zapper';

/* ---------- numbers ---------- */
const fmtS=n=>{n=Math.floor(n);if(!isFinite(n))return'∞';if(n<100000)return n.toLocaleString('en-US');if(n>=1e18){const e=Math.floor(Math.log10(n));return(n/Math.pow(10,e)).toFixed(2)+'e'+e}
  const u=['K','M','B','T','Q'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++}return(n<100?n.toFixed(1).replace(/\.0$/,''):Math.floor(n))+u[i]};
/* a ball takes the colour of the last gadget it went through */
const BALLC={laser:'#ff7088',crusher:'#e8eef8',hoop:'#6ae8ff',bumper:'#ffb060',spinner:'#90ff80',wall:'#c0a8ff',portal:'#ffe070',saw:'#ffffff',booster:'#7a9cff',vortex:'#ff80ec',zapper:'#e4ff70',boom:'#ffc040'};

/* ---------- a tiny pixel font for the multipliers ---------- */
const GLYPH={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111',
  '6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','x':'000101010101000','K':'101101110101101','M':'101111111101101','.':'000000000000010'};
const txtCache=new Map();
function ptext(x,y,s,col,sh){const key=s+col+(sh||'');let c=txtCache.get(key);
  if(!c){if(txtCache.size>120){for(const v of txtCache.values())v.width=0;txtCache.clear()}c=mkCanvas(s.length*4+1,7);const q=c.getContext('2d');
    for(const pass of[0,1]){q.fillStyle=pass?col:(sh||'#120618');for(let i=0;i<s.length;i++){const gl=GLYPH[s[i]];if(!gl)continue;for(let k=0;k<15;k++)if(gl[k]==='1'){const px=1+i*4+k%3,py=1+(k/3|0);if(pass)q.fillRect(px,py,1,1);else q.fillRect(px-1,py-1,3,3)}}}
    txtCache.set(key,c)}
  g.drawImage(c,Math.round(x-(s.length*4-1)/2)-1,Math.round(y)-3)}
const mText=m=>'x'+(m>=10000?fmtS(m):m);
function tag(x,y,s,bg){const w=s.length*4+3,X=Math.round(x-w/2),Y=Math.round(y-5);g.fillStyle='#120618';g.fillRect(X-1,Y-1,w+2,11);g.fillStyle=bg;g.fillRect(X,Y,w,9);
  g.fillStyle='rgba(255,255,255,.35)';g.fillRect(X,Y,w,1);ptext(x+.5,y+1,s,'#120618',bg)}

/* ---------- sound ---------- */
const SFX={hit(m){if(sndN>=3)return;sndN++;const f=Math.min(1800,330*Math.pow(1.12,Math.log2(m+1)*3))*(1+rnd()*.06);SND.tone(f,.05,{vol:.035,type:'square'});SND.tone(f*1.5,.06,{vol:.025,at:.03,type:'triangle'})},
  crush(){SND.noise(.12,{lp:700,vol:.16});SND.tone(110,.1,{type:'triangle',vol:.12,to:60})},
  drop(){SND.tone(520,.05,{vol:.05,type:'triangle',to:780})},place(){SND.tone(660,.05,{vol:.06});SND.tone(990,.07,{vol:.05,at:.05})},
  del(){SND.tone(300,.08,{vol:.06,type:'triangle',to:150})},no(){SND.tone(140,.08,{type:'sawtooth',vol:.04})},
  /* each ball rings a note from a five-note scale when it hits the rim; only a few per moment, so a crowd patters instead of roaring */
  rim(v){if(!S.v.rim||rimN>=2)return;rimN++;const sc=[523,587,659,784,880,1047,1175,1319,1568,1760],f=sc[ri(sc.length)];SND.tone(f,.06,{vol:Math.min(.05,.015+v*.012),type:'triangle'})},
  boom(){SND.noise(.45,{lp:600,vol:.32});SND.tone(90,.35,{type:'sine',vol:.3,to:35});SND.noise(.15,{hp:2500,vol:.08,at:.02})},
  throw(){SND.tone(300,.18,{vol:.05,type:'triangle',to:700})},
  zap(){SND.noise(.12,{hp:3000,vol:.1});SND.tone(1400,.08,{type:'sawtooth',vol:.04,to:300})},
  warp(){if(sndN>=3)return;SND.tone(400,.12,{vol:.05,type:'sine',to:1600})},
  burst(){SND.tone(200,.2,{vol:.1,type:'square',to:900});SND.noise(.15,{lp:1500,vol:.12})},
  best(){[784,988,1175,1568].forEach((f,i)=>SND.tone(f,.12,{vol:.06,at:i*.07,type:'triangle'}))}};

/* ---------- layout ---------- */
function place(id,x,y,w,h){const e=typeof id==='string'?$('#'+id):id;e.style.left=x*SC+'px';e.style.top=y*SC+'px';if(w!=null)e.style.width=w*SC+'px';if(h!=null)e.style.height=h*SC+'px'}
function resize(){const W=innerWidth||300,H=innerHeight||400;SC=pickScale(W,H,150,150);VW=Math.floor(W/SC);VH=Math.floor(H/SC);
  cv.width=VW;cv.height=VH;stage.style.width=VW*SC+'px';stage.style.height=VH*SC+'px';stage.style.setProperty('--s',SC);g.imageSmoothingEnabled=false;
  port=VH>=VW*1.15;const mini=VH<200;hud.classList.toggle('mini',mini);const barH=mini?25+9+11+4+4:37+11+14+4+6;let top=24;
  if(mini){/* small screens: the count sits in the top corner beside the ring */const bw=VW-6;place('top',2,2,46);place('gear',VW-15,2);place('bar',3,VH-barH-2,bw,barH);place('tip',4,-99,VW-8);
    const ah=VH-barH-6;RR=Math.floor(Math.min(VW-8,ah)/2);CX=Math.floor(VW/2);CY=Math.floor(2+ah/2)}
  else if(port||VW<230){const bw=Math.min(VW-8,190);place('top',0,3,VW);place('gear',VW-17,4);place('bar',(VW-bw)/2,VH-barH-3,bw,barH);place('tip',4,VH-barH-17,VW-8);
    const ah=VH-barH-21-top;RR=Math.floor(Math.min(VW-10,ah)/2);CX=Math.floor(VW/2);CY=Math.floor(top+ah/2)}
  else{const bw=Math.min(150,Math.floor(VW*.42));RR=Math.floor(Math.min(VW-bw-14,VH-8)/2);CX=4+RR+2;CY=Math.floor(VH/2);const bx=CX+RR+6,w2=VW-bx-4;
    place('top',bx,6,w2);place('gear',VW-17,4);place('tip',bx,34,w2);place('bar',bx,VH-barH-4,w2,barH)}
  place('banner',0,CY-RR*.35);buildBg();bufI=null;drawIcons()}
function buildBg(noRim){bgC=bgC||mkCanvas(1,1);bgC.width=VW;bgC.height=VH;const x=bgC.getContext('2d'),d=x.createImageData(VW,VH),D=d.data,rw=Math.max(3,Math.round(RR/22));
  for(let py=0;py<VH;py++)for(let px=0;px<VW;px++){const i=(py*VW+px)*4,dx=px+.5-CX,dy=py+.5-CY,dd=Math.hypot(dx,dy),r=dd/RR;let c;
    if(r<1){const ring=r>.2&&Math.abs(((r*3)%1)-.5)>.5-.6/RR*3;c=ring?[26,19,54]:[17,12,38]}
    else if(!noRim&&dd<RR+rw)c=[242,240,255];else if(!noRim&&dd<RR+rw+2)c=[60,56,80];
    else c=[8,5,18];
    D[i]=c[0];D[i+1]=c[1];D[i+2]=c[2];D[i+3]=255}
  x.putImageData(d,0,0);
  /* the chute at the top that balls drop from */
  const[sx,sy]=px(0,-1);if(noRim)return;x.fillStyle='#0a0414';x.fillRect(sx-7,sy-5,14,7);x.fillStyle='#f2f0ff';x.fillRect(sx-6,sy-4,12,5);x.fillStyle='#0a0414';x.fillRect(sx-3,sy-2,6,3)}
const px=(x,y)=>[CX+x*RR,CY+y*RR],wx=(X,Y)=>[(X-CX)/RR,(Y-CY)/RR];

/* ---------- pixel drawing ---------- */
function pline(x0,y0,x1,y1,col,w){g.fillStyle=col;const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))),o=Math.floor(w/2);
  for(let i=0;i<=n;i++){const t=i/n;g.fillRect(Math.round(x0+(x1-x0)*t)-o,Math.round(y0+(y1-y0)*t)-o,w,w)}}
function pring(cx,cy,r,col,w){g.fillStyle=col;const n=Math.max(12,Math.ceil(r*6.3)),o=Math.floor((w||1)/2);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.fillRect(Math.round(cx+Math.cos(a)*r)-o,Math.round(cy+Math.sin(a)*r)-o,w||1,w||1)}}
const discs={};function disc(r,col,hi){const k=r+col+hi;let c=discs[k];if(c)return c;const n=r*2+1;c=discs[k]=mkCanvas(n,n);const x=c.getContext('2d');
  for(let y=0;y<n;y++)for(let X=0;X<n;X++){const dx=X-r,dy=y-r,d=dx*dx+dy*dy;if(d<=r*r+r*.8){x.fillStyle=(hi&&dx+dy<-r*.6&&d<r*r*.6)?hi:col;x.fillRect(X,y,1,1)}}return c}
function ballSpr(b){const rp=Math.max(1,Math.round(BR*RR));return disc(rp,b.c||'#ffffff','#ffffff')}

/* ---------- balls ---------- */
function addBall(x,y,vx,vy,c,ci,ct){const b={x,y,vx,vy,c,ci:ci||0,ct:ct||0,r:BR,dead:false};balls.push(b);return b}
/* the screen holds so many balls; past that, new copies go straight into the count and nothing on screen moves */
/* with NO LIMIT every copy is a real ball, always */
let frameMs=0,sepT=0;const room=()=>S.v.cap?Math.max(0,S.v.cap-balls.length):1e9;
function dropBall(){if(state!=='play'||ringT>0)return;const g0=S.v.grav,an=Math.PI/2+(rnd()-.5)*.9;total+=1;if(room()){addBall((rnd()-.5)*.04,-.9,g0?(rnd()-.5)*.5:Math.cos(an),g0?.2:Math.sin(an),null)}else addFloat(0,-.86,'+1','#ffffff');
  SFX.drop();hint()}
function multiply(b,it){return multN(b,it.m,BALLC[it.k])}
/* returns the new balls, so a gadget can send them (and the caught ball) where it wants */
function multN(b,m,col){if(m<=1)return[];const k=Math.min(m-1,room());b.c=col;total+=m-1;const out=[];const sp=Math.max(.7,Math.hypot(b.vx,b.vy)),base=Math.atan2(b.vy,b.vx);
  /* the copies burst out in a fan, each a little apart, so they never sit on top of each other */
  for(let i=0;i<k;i++){const an=base+(rnd()-.5)*2.4,v=sp*(.75+rnd()*.5),o=BR*(1.2+rnd()*2.5),oa=rnd()*6.283;
    out.push(addBall(b.x+Math.cos(oa)*o,b.y+Math.sin(oa)*o,Math.cos(an)*v,Math.sin(an)*v,b.c,b.ci,b.ct))}return out}
/* balls never sit on top of each other: overlapping pairs are nudged apart (found through a grid, so it stays quick); each keeps its own speed, so the ring stays lively */
const GN=48;let gHead=new Int32Array(GN*GN),gNext=new Int32Array(1024);
function separate(){const cs=BR*2,inv=1/cs,m2=cs*cs,n=balls.length;gHead.fill(-1);if(gNext.length<n)gNext=new Int32Array(n*2);
  const cell=b=>{let gx=Math.floor(b.x*inv)+24,gy=Math.floor(b.y*inv)+24;gx=gx<0?0:gx>=GN?GN-1:gx;gy=gy<0?0:gy>=GN?GN-1:gy;return gy*GN+gx};
  for(let i=0;i<n;i++){const k=cell(balls[i]);gNext[i]=gHead[k];gHead[k]=i}
  for(let i=0;i<n;i++){const b=balls[i],k0=cell(b),gx=k0%GN,gy=(k0/GN)|0;
    for(let oy=-1;oy<=1;oy++){const yy=gy+oy;if(yy<0||yy>=GN)continue;for(let ox=-1;ox<=1;ox++){const xx=gx+ox;if(xx<0||xx>=GN)continue;
      for(let j=gHead[yy*GN+xx];j>=0;j=gNext[j]){if(j<=i)continue;const q=balls[j];let dx=q.x-b.x,dy=q.y-b.y;const d2=dx*dx+dy*dy;if(d2>=m2)continue;
        let d=Math.sqrt(d2);if(d<1e-6){const an=rnd()*6.283;dx=Math.cos(an);dy=Math.sin(an);d=1;}else{dx/=d;dy/=d}
        const push=(cs-(d<1?d:0))*.5;b.x-=dx*push;b.y-=dy*push;q.x+=dx*push;q.y+=dy*push;}}}}}
function hitItem(b,it){if(b.ci===it.id&&b.ct>T)return null;b.ci=it.id;b.ct=T+KIND[it.k].cool;it.fl=1;it.hits++;if(it.m<=1)return[];const out=multiply(b,it);
  SFX.hit(it.m);return out}
/* send a ball and its copies off in a direction (radians), spread a little */
function fling(list,an,sp,spread){for(const q of list){const a=an+(rnd()-.5)*(spread||.6),v=sp*(.85+rnd()*.3);q.vx=Math.cos(a)*v;q.vy=Math.sin(a)*v}}
function addFloat(x,y,s,c){if(floats.length>40)floats.shift();floats.push({x,y,s,c,t:0})}

/* ---------- physics ---------- */
function capsule(b,ax,ay,bx,by,th,svx,svy){const ex=bx-ax,ey=by-ay,L2=ex*ex+ey*ey;let t=L2?((b.x-ax)*ex+(b.y-ay)*ey)/L2:0;t=t<0?0:t>1?1:t;
  const qx=ax+ex*t,qy=ay+ey*t;let dx=b.x-qx,dy=b.y-qy;const d2=dx*dx+dy*dy,m=th+b.r;if(d2>=m*m)return false;let d=Math.sqrt(d2);
  if(d<1e-7){dx=-ey;dy=ex;d=Math.hypot(dx,dy)||1}const nx=dx/d,ny=dy/d;b.x=qx+nx*m;b.y=qy+ny*m;
  const rvx=b.vx-svx,rvy=b.vy-svy,vn=rvx*nx+rvy*ny;if(vn<0){b.vx-=(1+E)*vn*nx;b.vy-=(1+E)*vn*ny;return true}return false}
function crushD(it){const u=it.ph%1,D=it.s*.85,dm=0;if(u<.45)return[D,0];if(u<.6){const k=(u-.45)/.15;return[lerp(D,dm,k*k),-(D-dm)*2*k/.15/1.9]}if(u<.72)return[dm,0];const k=(u-.72)/.28;return[lerp(dm,D,k),(D-dm)/.28/1.9]}
function itemGeo(it){const c=Math.cos(it.a),s=Math.sin(it.a);it.ca=c;it.sa=s;
  if(it.k==='spinner'){const a=it.a+it.ph;it.ca=Math.cos(a);it.sa=Math.sin(a)}
  if(it.k==='crusher'){const[d,dd]=crushD(it);it.d=d;it.dd=dd}it.bd=bound(it)}
function physics(h){const grav=S.v.grav?G:0;
  for(const b of balls){const px0=b.x,py0=b.y;b.vy+=grav*h;let sp=b.vx*b.vx+b.vy*b.vy;if(sp>VMAX*VMAX){sp=Math.sqrt(sp);b.vx*=VMAX/sp;b.vy*=VMAX/sp}
    b.x+=b.vx*h;b.y+=b.vy*h;
    for(const it of items){const dx=b.x-it.x,dy=b.y-it.y,R=it.bd+b.r+.03;if(dx*dx+dy*dy>R*R)continue;const c=it.ca,s=it.sa,L=it.s;
      switch(it.k){
        case'laser':{const ax=it.x-c*L,ay=it.y-s*L,ex=c*2*L,ey=s*2*L,s0=ex*(py0-ay)-ey*(px0-ax),s1=ex*(b.y-ay)-ey*(b.x-ax);
          if((s0<0)!==(s1<0)){const t=((b.x-ax)*ex+(b.y-ay)*ey)/(ex*ex+ey*ey);if(t>=-.02&&t<=1.02)hitItem(b,it)}break}
        case'hoop':{const d0=Math.hypot(px0-it.x,py0-it.y),d1=Math.hypot(dx,dy);if(d0>L&&d1<=L)hitItem(b,it);break}
        case'bumper':{const d=Math.hypot(dx,dy),m=L+b.r;if(d<m){const nx=d?dx/d:0,ny=d?dy/d:-1;b.x=it.x+nx*m;b.y=it.y+ny*m;const vn=b.vx*nx+b.vy*ny;
            if(vn<0){b.vx-=2*vn*nx;b.vy-=2*vn*ny;const sp2=Math.hypot(b.vx,b.vy);if(sp2<1.5){b.vx+=nx*(1.5-sp2);b.vy+=ny*(1.5-sp2)}hitItem(b,it)}}break}
        case'wall':if(capsule(b,it.x-c*L,it.y-s*L,it.x+c*L,it.y+s*L,TH,0,0))hitItem(b,it);break;
        case'spinner':{const w=2.6,ax=it.x-c*L,ay=it.y-s*L,bx=it.x+c*L,by=it.y+s*L,ex=bx-ax,ey=by-ay;let t=((b.x-ax)*ex+(b.y-ay)*ey)/(ex*ex+ey*ey);t=t<0?0:t>1?1:t;
          const rx=ax+ex*t-it.x,ry=ay+ey*t-it.y;if(capsule(b,ax,ay,bx,by,TH*1.2,-w*ry,w*rx))hitItem(b,it);break}
        case'crusher':{/* n = the way the walls close; t = along the walls */const nx=c,ny=s,tx=-s,ty=c,bn=dx*nx+dy*ny,bt=dx*tx+dy*ty,d=it.d,W=L;
          if(Math.abs(bt)<W&&Math.abs(bn)<d){const lim=Math.max(0,d-TH-b.r);if(bn>lim||bn<-lim){const nb=Math.max(-lim,Math.min(lim,bn)),sh=nb-bn;b.x+=nx*sh;b.y+=ny*sh;
              const vn=b.vx*nx+b.vy*ny;if((bn>0&&vn>0)||(bn<0&&vn<0)){b.vx-=2*vn*nx;b.vy-=2*vn*ny}}}
          else for(const sg of[1,-1]){const ox=it.x+nx*d*sg,oy=it.y+ny*d*sg;capsule(b,ox-tx*W,oy-ty*W,ox+tx*W,oy+ty*W,TH,nx*it.dd*sg,ny*it.dd*sg)}break}
        case'portal':{if(b.ci===it.id&&b.ct>T)break;for(const sg of[-1,1]){const hx=it.x+c*L*sg,hy=it.y+s*L*sg;if(Math.hypot(b.x-hx,b.y-hy)<HOLE){
              const ox=it.x-c*L*sg,oy=it.y-s*L*sg,sp2=Math.max(.8,Math.hypot(b.vx,b.vy)),an=Math.atan2(b.vy,b.vx);b.x=ox+Math.cos(an)*(HOLE+b.r+.01);b.y=oy+Math.sin(an)*(HOLE+b.r+.01);
              const out=hitItem(b,it)||[];fling([b,...out],an,sp2,.9);for(const q of out){q.x=b.x+(rnd()-.5)*.03;q.y=b.y+(rnd()-.5)*.03}SFX.warp();break}}break}
        case'saw':{const d=Math.hypot(dx,dy),m=L+b.r;if(d<m){const nx=d?dx/d:0,ny=d?dy/d:-1;b.x=it.x+nx*m;b.y=it.y+ny*m;const out=hitItem(b,it);
            if(out){fling([b,...out],Math.atan2(ny,nx)+.5,2.2,1.6);for(const q of out){const a=Math.atan2(q.vy,q.vx);q.x=it.x+Math.cos(a)*(m+.01);q.y=it.y+Math.sin(a)*(m+.01)}}
            else{const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=2*vn*nx;b.vy-=2*vn*ny}}}break}
        case'booster':{const al=dx*c+dy*s,ac=-dx*s+dy*c,ox=px0-it.x,oy=py0-it.y,al0=ox*c+oy*s,ac0=-ox*s+oy*c,inn=Math.abs(al)<L&&Math.abs(ac)<.05,was=Math.abs(al0)<L&&Math.abs(ac0)<.05;
          if(inn&&!was){const out=hitItem(b,it);if(out)fling([b,...out],it.a,2.6,.35)}break}
        case'vortex':{const d=Math.hypot(dx,dy);if(d<L&&d>1e-6){const a=(2.6*(1-d/L)+.5)*h;b.vx-=dx/d*a;b.vy-=dy/d*a;b.vx+=-dy/d*a*.5;b.vy+=dx/d*a*.5;
            if(d<.035){b.dead=true;anyDead=true;it.store=(it.store||0)+1}}break}}}
    /* the rim */
    const d=Math.hypot(b.x,b.y),lim=1-b.r;if(d>lim){const nx=b.x/d,ny=b.y/d;b.x=nx*lim;b.y=ny*lim;const vn=b.vx*nx+b.vy*ny;if(vn>0){if(vn>.45)SFX.rim(vn);b.vx-=2*vn*nx;b.vy-=2*vn*ny;
        if(S.v.grav&&Math.hypot(b.vx,b.vy)<.9&&ny>.6){b.vy-=.9;b.vx+=(rnd()-.5)*.6}}}
    if(!isFinite(b.x+b.y+b.vx+b.vy)){b.x=0;b.y=-.8;b.vx=0;b.vy=0}}
  if(anyDead){anyDead=false;balls=balls.filter(b=>!b.dead)}}
/* crushers slam shut once per cycle: everything caught between them multiplies and squirts out the open ends */
function stepItems(dt){for(const it of items){if(it.fl>0)it.fl=Math.max(0,it.fl-dt*4);if(it.ft>0)it.ft-=dt;
    if(it.k==='spinner')it.ph+=dt*2.6;
    if(it.k==='crusher'){const u0=it.ph%1;it.ph+=dt/1.9;const u1=it.ph%1;
      if(u0<.6&&(u1>=.6||u1<u0)){let any=false;const c=it.ca,s=it.sa,W=it.s,D=it.s*.85;
        for(const b of balls.slice()){const dx=b.x-it.x,dy=b.y-it.y,bn=dx*c+dy*s,bt=-dx*s+dy*c;if(Math.abs(bt)<W&&Math.abs(bn)<D*.6){
            const sg=bt===0?(rnd()<.5?1:-1):Math.sign(bt),sp=1.6+rnd()*.8;const out=hitItem(b,it)||[];any=true;
            for(const q of[b,...out]){const j=(rnd()-.5)*.5;q.vx=(-s*sg)*sp+c*j;q.vy=(c*sg)*sp+s*j;q.x=it.x-s*sg*(W*.5+rnd()*W*.4)+c*(rnd()-.5)*.02;q.y=it.y+c*sg*(W*.5+rnd()*W*.4)+s*(rnd()-.5)*.02}}}
        if(any)SFX.crush()}}
    /* the vortex spits out everything it swallowed, multiplied, every 1.4 seconds */
    if(it.k==='vortex'){it.ph+=dt;if(it.ph>=1.4){it.ph=0;const n=it.store||0;if(n){it.store=0;it.fl=1;const m=it.m,want=n*m,k=Math.min(want,room());total+=n*(m-1);
          for(let i=0;i<k;i++){const a=rnd()*6.283,v=1.6+rnd()*.9;addBall(it.x+Math.cos(a)*.05,it.y+Math.sin(a)*.05,Math.cos(a)*v,Math.sin(a)*v,BALLC.vortex,it.id,T+.6)}
          SFX.burst()}}}
    /* the zapper charges for two seconds, then every ball inside multiplies */
    if(it.k==='zapper'){it.ph+=dt/2;if(it.ph>=1){it.ph-=1;let any=0;const r2=it.s*it.s;for(const b of balls.slice()){const dx=b.x-it.x,dy=b.y-it.y;if(dx*dx+dy*dy<r2){const out=hitItem(b,it);if(out){any++;for(const q of[b,...out]){q.vx+=(rnd()-.5)*1.2;q.vy+=(rnd()-.5)*1.2}}}}
        it.fl=1;it.bolts=[...Array(7)].map(()=>rnd()*6.283);SFX.zap()}}
    itemGeo(it)}}

/* ---------- throwing ---------- */
function throwAt(k,x,y){const d=Math.hypot(x,y);if(d>.97){x*=.97/d;y*=.97/d}const x0=0,y0=1.08;throws.push({k,x0,y0,x1:x,y1:y,t:0,dur:.32+Math.hypot(x-x0,y-y0)*.12,m:S.v.mult});SFX.throw()}
function explode(x,y,r,m,big){booms.push({x,y,r,t:0});shake=Math.max(shake,big?.35:.18);SFX.boom();let hit=0;
  for(const b of balls.slice()){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);if(d>r)continue;hit++;const out=multN(b,m,BALLC.boom),f=1-d/r;
    for(const q of[b,...out]){const a=d>1e-4&&q===b?Math.atan2(dy,dx):rnd()*6.283,v=1+2.2*f+rnd()*.6;q.vx=Math.cos(a)*v;q.vy=Math.sin(a)*v}}}
/* the ring holds as many balls as you set, then bursts: the rim shatters, every ball flies out, and it starts again */
function ringBoom(){const n=balls.length;ringT=2.6;dropHold=null;shake=.6;SFX.boom();setTimeout(()=>SFX.boom(),180);buildBg(true);bufI=null;
  for(const b of balls){const a=Math.atan2(b.y,b.x)+(rnd()-.5)*.6,v=1.5+rnd()*2.5;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v}
  shards=[];for(let i=0;i<48;i++){const a=i/48*6.283,v=.6+rnd()*1.2;shards.push({x:Math.cos(a),y:Math.sin(a),vx:Math.cos(a)*v,vy:Math.sin(a)*v,a:a+1.57,w:rnd()*8-4})}
  banner('THE RING BURST!<br>'+fmtS(n)+' BALLS')}
function stepRing(dt){ringT-=dt;for(const b of balls){b.x+=b.vx*dt;b.y+=b.vy*dt}for(const q of shards){q.x+=q.vx*dt;q.y+=q.vy*dt;q.a+=q.w*dt}
  if(ringT<=0){ringT=0;shards=[];balls=[];total=0;for(const it of items)it.store=0;buildBg();bufI=null;SND.ui.ok();hint()}}
function stepThrows(dt){for(let i=throws.length-1;i>=0;i--){const t=throws[i];t.t+=dt;if(t.t<t.dur)continue;throws.splice(i,1);
    if(t.k==='grenade')explode(t.x1,t.y1,THROW.grenade.r,t.m,true);
    else if(t.k==='cluster'){explode(t.x1,t.y1,.08,t.m,false);for(let j=0;j<6;j++){const a=j/6*6.283+rnd()*.5,dd=.12+rnd()*.14;let x=t.x1+Math.cos(a)*dd,y=t.y1+Math.sin(a)*dd;const q=Math.hypot(x,y);if(q>.95){x*=.95/q;y*=.95/q}
        throws.push({k:'bomblet',x0:t.x1,y0:t.y1,x1:x,y1:y,t:0,dur:.28+rnd()*.2,m:t.m})}}
    else explode(t.x1,t.y1,THROW.cluster.r,t.m,false)}
  for(let i=booms.length-1;i>=0;i--){booms[i].t+=dt*3;if(booms[i].t>=1)booms.splice(i,1)}if(shake>0)shake-=dt}

/* ---------- drawing ---------- */
function thick(ax,ay,bx,by,col,w){pline(ax,ay,bx,by,'#0a0414',w+2);pline(ax,ay,bx,by,col,w)}
function drawItem(it,ghost){const K=KIND[it.k],c=it.ca,s=it.sa,L=it.s*RR,[X,Y]=px(it.x,it.y),fl=false,col=INK,W=Math.max(2,Math.round(RR/26));if(ghost)g.globalAlpha=.55;
  const ends=()=>[X-c*L,Y-s*L,X+c*L,Y+s*L];
  switch(it.k){
    case'laser':{const[ax,ay,bx,by]=ends();g.globalAlpha=(ghost?.55:1)*.35;pline(ax,ay,bx,by,INK,W+4);g.globalAlpha=ghost?.55:1;thick(ax,ay,bx,by,col,W);pline(ax,ay,bx,by,INK,1);
      for(const[ex,ey]of[[ax,ay],[bx,by]]){const q=W+1;g.fillStyle='#0a0414';g.fillRect(Math.round(ex)-q-1,Math.round(ey)-q-1,q*2+3,q*2+3);g.fillStyle='#0a0414';g.fillRect(Math.round(ex)-q,Math.round(ey)-q,q*2+1,q*2+1);g.fillStyle=col;g.fillRect(Math.round(ex)-q+1,Math.round(ey)-q+1,q*2-1,q*2-1)}break}
    case'hoop':{g.globalAlpha=(ghost?.55:1)*(fl?.45:.16);g.drawImage(disc(Math.max(2,Math.round(L)),INK,null),Math.round(X-Math.round(L)),Math.round(Y-Math.round(L)));g.globalAlpha=ghost?.55:1;
      pring(X,Y,L,'#0a0414',W+2);pring(X,Y,L,col,W);break}
    case'bumper':{const r=Math.max(3,Math.round(L));g.drawImage(disc(r+1,'#0a0414',null),Math.round(X)-r-1,Math.round(Y)-r-1);g.drawImage(disc(r,col,INK),Math.round(X)-r,Math.round(Y)-r);
      const r2=Math.max(1,Math.round(r*.45));g.drawImage(disc(r2,INK,null),Math.round(X)-r2,Math.round(Y)-r2);break}
    case'wall':{const[ax,ay,bx,by]=ends();thick(ax,ay,bx,by,col,W+1);break}
    case'spinner':{const[ax,ay,bx,by]=ends();thick(ax,ay,bx,by,col,W+1);const h=W+1;g.drawImage(disc(h+1,'#0a0414',null),Math.round(X)-h-1,Math.round(Y)-h-1);g.drawImage(disc(h,INK,null),Math.round(X)-h,Math.round(Y)-h);break}
    case'crusher':{const d=(it.d==null?it.s*.85:it.d)*RR,tx=-s,ty=c,D=it.s*.85*RR,u=it.ph%1,hot=u>.42&&u<.72;
      /* the zone between the walls, red while they slam shut */
      g.globalAlpha=(ghost?.3:1)*(hot?.32:.12);g.fillStyle=hot?INK:INK;
      const qx=[X-tx*L-c*d,X+tx*L-c*d,X+tx*L+c*d,X-tx*L+c*d],qy=[Y-ty*L-s*d,Y+ty*L-s*d,Y+ty*L+s*d,Y-ty*L+s*d];g.beginPath();g.moveTo(qx[0],qy[0]);for(let i=1;i<4;i++)g.lineTo(qx[i],qy[i]);g.fill();
      g.globalAlpha=ghost?.55:1;for(const e of[1,-1])pline(X+tx*L*e-c*D,Y+ty*L*e-s*D,X+tx*L*e+c*D,Y+ty*L*e+s*D,INK,1);
      for(const sg of[1,-1]){const ox=X+c*d*sg,oy=Y+s*d*sg;thick(ox-tx*L,oy-ty*L,ox+tx*L,oy+ty*L,col,W+1);
        g.fillStyle='#0a0414';g.fillRect(Math.round(ox-tx*L)-3,Math.round(oy-ty*L)-3,7,7);g.fillRect(Math.round(ox+tx*L)-3,Math.round(oy+ty*L)-3,7,7);
        g.fillStyle=INK;g.fillRect(Math.round(ox-tx*L)-2,Math.round(oy-ty*L)-2,5,5);g.fillRect(Math.round(ox+tx*L)-2,Math.round(oy+ty*L)-2,5,5)}break}
    case'portal':{const[ax,ay,bx,by]=ends(),hr=Math.max(3,Math.round(HOLE*RR));g.globalAlpha=(ghost?.55:1)*.4;const n=Math.ceil(Math.hypot(bx-ax,by-ay)/3);g.fillStyle=INK;
      for(let i=1;i<n;i++)if((i+Math.floor(T*8))%2)g.fillRect(Math.round(ax+(bx-ax)*i/n),Math.round(ay+(by-ay)*i/n),1,1);g.globalAlpha=ghost?.55:1;
      [[ax,ay,INK],[bx,by,INK]].forEach(([hx,hy,INK],j)=>{g.drawImage(disc(hr+1,'#0a0414',null),Math.round(hx)-hr-1,Math.round(hy)-hr-1);g.drawImage(disc(hr,'#0a0414',null),Math.round(hx)-hr,Math.round(hy)-hr);
        pring(hx,hy,hr,INK,W);g.fillStyle=INK;for(let q=0;q<3;q++){const a=T*(j?-5:5)+q*2.09,rr=hr*.5;g.fillRect(Math.round(hx+Math.cos(a)*rr),Math.round(hy+Math.sin(a)*rr),1,1)}});break}
    case'saw':{const r=Math.max(3,Math.round(L)),sp=T*9+it.id;g.fillStyle='#0a0414';const nT=Math.max(6,Math.round(r*1.2));
      for(let i=0;i<nT;i++){const a=sp+i/nT*6.283;g.fillRect(Math.round(X+Math.cos(a)*(r+1.5))-1,Math.round(Y+Math.sin(a)*(r+1.5))-1,3,3)}
      g.fillStyle=INK;for(let i=0;i<nT;i++){const a=sp+i/nT*6.283;g.fillRect(Math.round(X+Math.cos(a)*(r+1.5)),Math.round(Y+Math.sin(a)*(r+1.5)),1,1)}
      g.drawImage(disc(r+1,'#0a0414',null),Math.round(X)-r-1,Math.round(Y)-r-1);g.drawImage(disc(r,INK,INK),Math.round(X)-r,Math.round(Y)-r);
      const r2=Math.max(1,Math.round(r*.35));g.drawImage(disc(r2,'#0a0414',null),Math.round(X)-r2,Math.round(Y)-r2);
      g.fillStyle=INK;for(let i=0;i<3;i++){const a=sp*.6+i*2.09;g.fillRect(Math.round(X+Math.cos(a)*r*.65),Math.round(Y+Math.sin(a)*r*.65),1,1)}break}
    case'booster':{const[ax,ay,bx,by]=ends(),w=Math.max(4,Math.round(.1*RR));pline(ax,ay,bx,by,'#0a0414',w+2);pline(ax,ay,bx,by,fl?INK:'#0a0414',w);
      const n=Math.max(2,Math.round(L*2/7)),ch=Math.max(2,Math.round(w*.45));g.fillStyle=INK;
      for(let i=0;i<n;i++){const f=((i+T*2.2)%n)/n,cx=ax+(bx-ax)*f,cy=ay+(by-ay)*f;for(let q=0;q<=ch;q++){const bxx=cx-c*q,byy=cy-s*q;g.fillRect(Math.round(bxx-s*q),Math.round(byy+c*q),1,1);g.fillRect(Math.round(bxx+s*q),Math.round(byy-c*q),1,1)}}break}
    case'vortex':{const r=L;g.globalAlpha=(ghost?.55:1)*.13;g.drawImage(disc(Math.max(2,Math.round(r)),INK,null),Math.round(X-Math.round(r)),Math.round(Y-Math.round(r)));g.globalAlpha=ghost?.55:1;
      g.fillStyle=INK;for(let j=0;j<3;j++)for(let q=0;q<18;q++){const f=q/18,rr=r*(1-f)+2,a=T*2.6+j*2.094+f*4;g.fillRect(Math.round(X+Math.cos(a)*rr),Math.round(Y+Math.sin(a)*rr),1+(f<.5?1:0),1+(f<.5?1:0))}
      pring(X,Y,r,INK,1);const cr=Math.max(3,Math.round(r*.22))+(it.store?1:0);g.drawImage(disc(cr+1,INK,null),Math.round(X)-cr-1,Math.round(Y)-cr-1);g.drawImage(disc(cr,'#0a0414',null),Math.round(X)-cr,Math.round(Y)-cr);break}
    case'zapper':{const r=L,ch=it.ph%1;g.globalAlpha=(ghost?.55:1)*(.06+.22*ch);g.drawImage(disc(Math.max(2,Math.round(r)),INK,null),Math.round(X-Math.round(r)),Math.round(Y-Math.round(r)));g.globalAlpha=ghost?.55:1;
      const n=Math.max(12,Math.ceil(r*RR*6.3/3));g.fillStyle='#0a0414';for(let i=0;i<n;i++)if(i%2===0){const a=i/n*6.283+T;g.fillRect(Math.round(X+Math.cos(a)*r)-1,Math.round(Y+Math.sin(a)*r)-1,W+1,W+1)}
      g.fillStyle=INK;for(let i=0;i<n;i++)if(i%2===0){const a=i/n*6.283+T;g.fillRect(Math.round(X+Math.cos(a)*r)-1+1,Math.round(Y+Math.sin(a)*r)-1+1,W-1||1,W-1||1)}
      g.drawImage(disc(3,'#0a0414',null),Math.round(X)-3,Math.round(Y)-3);g.drawImage(disc(2,ch>.85&&Math.sin(T*40)>0?INK:INK,null),Math.round(X)-2,Math.round(Y)-2);
      if(it.fl>0&&it.bolts){g.globalAlpha=it.fl;for(const a0 of it.bolts){let x0=X,y0=Y;const seg=5;for(let q=1;q<=seg;q++){const f=q/seg,a=a0+(rnd()-.5)*.5,x1=X+Math.cos(a)*r*f+(rnd()-.5)*3,y1=Y+Math.sin(a)*r*f+(rnd()-.5)*3;pline(x0,y0,x1,y1,q%2?INK:INK,1);x0=x1;y0=y1}}g.globalAlpha=1}break}}
  g.globalAlpha=1;
}
function handleOf(it){if(it.k==='hoop'||it.k==='bumper')return[it.x+Math.cos(it.a)*it.s,it.y+Math.sin(it.a)*it.s];return[it.x+Math.cos(it.a)*it.s,it.y+Math.sin(it.a)*it.s]}
function draw(){g.setTransform(1,0,0,1,0,0);g.drawImage(bgC,0,0);if(state==='title'){drawTitleBalls();return}
  if(shake>0)g.setTransform(1,0,0,1,Math.round((rnd()-.5)*shake*14),Math.round((rnd()-.5)*shake*14));
  drawBalls();
  for(const it of items)drawItem(it);
  if(sel&&items.includes(sel)){const[X,Y]=px(sel.x,sel.y),r=sel.bd*RR+4;g.globalAlpha=.5+.3*Math.sin(T*6);const n=Math.ceil(r*2);g.fillStyle='#fff';
    for(let i=0;i<n;i++)if(i%3<2){const a=i/n*Math.PI*2+T;g.fillRect(Math.round(X+Math.cos(a)*r),Math.round(Y+Math.sin(a)*r),1,1)}g.globalAlpha=1;
    const[hx,hy]=px(...handleOf(sel));pline(X,Y,hx,hy,INK,1);g.drawImage(disc(3,INK,null),Math.round(hx)-3,Math.round(hy)-3);g.drawImage(disc(1,'#0a0414',null),Math.round(hx)-1,Math.round(hy)-1)}
  for(const p of parts){const[X,Y]=px(p.x,p.y);g.globalAlpha=Math.min(1,p.l*4);g.fillStyle=p.c;g.fillRect(Math.round(X),Math.round(Y),1,1)}g.globalAlpha=1;
  for(const e of booms){const[X,Y]=px(e.x,e.y),r=e.r*RR*(.3+e.t*.9);g.globalAlpha=(1-e.t)*.5;g.drawImage(disc(Math.max(2,Math.round(r*.8)),INK,null),Math.round(X-Math.round(r*.8)),Math.round(Y-Math.round(r*.8)));
    g.globalAlpha=1-e.t;pring(X,Y,r,INK,2);g.globalAlpha=1}
  for(const q of shards){const[X,Y]=px(q.x,q.y),c=Math.cos(q.a)*4,sn=Math.sin(q.a)*4;thick(X-c,Y-sn,X+c,Y+sn,INK,2)}
  for(const t of throws){const f=t.t/t.dur,x=lerp(t.x0,t.x1,f),y=lerp(t.y0,t.y1,f),[X,Y]=px(x,y),hgt=Math.sin(Math.PI*f),[SX,SY]=[X,Y];
    g.globalAlpha=.35;g.fillStyle='#000';g.fillRect(Math.round(SX)-2,Math.round(SY)+1,5,2);g.globalAlpha=1;drawThrown(t.k,X,Y-hgt*RR*.25,t.t)}
  for(const f of floats){const[X,Y]=px(f.x,f.y);g.globalAlpha=Math.min(1,(1-f.t)*2.5);ptext(X,Y-f.t*10,f.s,f.c);g.globalAlpha=1}
  if(cursor.on){const[X,Y]=px(cursor.x,cursor.y);if(tool&&KIND[tool]&&!grab)drawItem({...newItemPreview(tool),x:cursor.x,y:cursor.y},true);
    if(tool&&THROW[tool]){g.globalAlpha=.6;pring(X,Y,THROW[tool].r*RR,INK,1);g.globalAlpha=1}
    g.fillStyle='#fff';g.fillRect(Math.round(X)-4,Math.round(Y),3,1);g.fillRect(Math.round(X)+2,Math.round(Y),3,1);g.fillRect(Math.round(X),Math.round(Y)-4,1,3);g.fillRect(Math.round(X),Math.round(Y)+2,1,3)}}
function drawThrown(k,X,Y,t){X=Math.round(X);Y=Math.round(Y);if(k==='grenade'){g.drawImage(disc(4,'#0a0414',null),X-4,Y-4);g.drawImage(disc(3,INK,INK),X-3,Y-3);g.fillStyle=INK;g.fillRect(X-1,Y-5,3,2);g.fillStyle=Math.sin(t*40)>0?INK:INK;g.fillRect(X+2,Y-6,1,1)}
  else if(k==='cluster'){g.drawImage(disc(4,'#0a0414',null),X-4,Y-4);g.drawImage(disc(3,INK,INK),X-3,Y-3);g.fillStyle=INK;g.fillRect(X-1,Y-1,1,1);g.fillRect(X+1,Y,1,1);g.fillRect(X,Y+1,1,1)}
  else{g.drawImage(disc(2,'#0a0414',null),X-2,Y-2);g.drawImage(disc(1,INK,null),X-1,Y-1)}}
let bufI=null,bufU=null,bgU=null;const col32={};
function c32(c){let v=col32[c];if(v==null){const n=parseInt(c.slice(1),16);v=col32[c]=(255<<24|(n&255)<<16|((n>>8)&255)<<8|(n>>16))>>>0}return v}
function drawBalls(){if(!bufI||bufI.width!==VW||bufI.height!==VH){bufI=g.createImageData(VW,VH);bufU=new Uint32Array(bufI.data.buffer);bgU=new Uint32Array(bgC.getContext('2d').getImageData(0,0,VW,VH).data.buffer)}
  bufU.set(bgU);const rp=Math.max(1,Math.round(BR*RR)),offs=[];for(let y=-rp;y<=rp;y++)for(let x=-rp;x<=rp;x++)if(x*x+y*y<=rp*rp+rp*.8)offs.push(y*VW+x);
  const hi=(-Math.max(1,rp>>1))*VW-Math.max(1,rp>>1)+(rp>1?1:0),W=VW,H=VH,white=c32(INK),sx=shake>0?Math.round((rnd()-.5)*shake*14):0,sy=shake>0?Math.round((rnd()-.5)*shake*14):0;
  for(let i=0;i<balls.length;i++){const b=balls[i],X=Math.round(CX+b.x*RR)+sx,Y=Math.round(CY+b.y*RR)+sy;if(X<rp||Y<rp||X>=W-rp||Y>=H-rp)continue;const o=Y*W+X;
    for(let k=0;k<offs.length;k++)bufU[o+offs[k]]=white}
  g.putImageData(bufI,0,0)}
function newItemPreview(k){const it={id:0,k,x:0,y:0,a:0,s:KIND[k].s0,m:S.v.mult,fl:0,ph:0};itemGeo(it);return it}
let tball=[];function drawTitleBalls(){if(!tball.length)for(let i=0;i<40;i++){const b={x:(rnd()-.5)*1.4,y:(rnd()-.5)*1.4,vx:(rnd()-.5),vy:(rnd()-.5),c:pick(Object.values(BALLC))};tball.push(b)}
  for(const b of tball){b.x+=b.vx/60;b.y+=b.vy/60;const d=Math.hypot(b.x,b.y);if(d>.95){b.vx*=-1;b.vy*=-1;b.x*=.94;b.y*=.94}const rp=Math.max(1,Math.round(BR*RR)),[X,Y]=px(b.x,b.y);g.drawImage(disc(rp,INK,null),Math.round(X)-rp,Math.round(Y)-rp)}}

/* ---------- the toolbar ---------- */
function drawIcons(){$$('#tools button').forEach(bt=>{const k=bt.dataset.k,c=$('canvas',bt);c.width=28;c.height=24;const G0=g,cx0=CX,cy0=CY,r0=RR;
    if(THROW[k]){g=c.getContext('2d');g.imageSmoothingEnabled=false;try{g.save();g.translate(14,12);g.scale(2,2);drawThrown(k,0,0,.3)}finally{g.restore();g=G0}return}
    g=c.getContext('2d');CX=14;CY=12;RR=24;const it=newItemPreview(k);it.s={laser:.4,crusher:.36,hoop:.3,bumper:.26,spinner:.42,wall:.42,portal:.36,saw:.24,booster:.4,vortex:.42,zapper:.4}[k];if(k==='booster')it.a=-1.2;if(k==='crusher'){it.s=.36;it.d=.18}if(k==='laser'||k==='wall'||k==='spinner'){it.a=k==='spinner'?-.6:0;itemGeo(it);if(k==='crusher')it.d=.18}
    itemGeo(it);if(k==='crusher')it.d=.16;const m=it.m;it.m=1;try{drawItem(it)}finally{it.m=m;g=G0;CX=cx0;CY=cy0;RR=r0}})}
function buildTools(){const t=$('#tools');t.innerHTML='';for(const k of TOOLS){const b=el('button',THROW[k]?'throw':'',`<canvas></canvas><b>${(KIND[k]||THROW[k]).n}</b>`);b.dataset.k=k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state!=='play'||M)return;pickTool(tool===k?null:k)});t.append(b)}}
function pickTool(k){tool=k;if(k){sel=null;SND.ui.tick()}syncBar();hint()}
function curM(){return sel?sel.m:S.v.mult}
function setM(m){m=roundM(m);if(sel){sel.m=m;markDirty()}else{S.v.mult=m;S.save()}syncBar();hint()}
function syncBar(){$$('#tools button').forEach(b=>b.classList.toggle('on',b.dataset.k===tool));const m=curM(),inp=$('#multIn');
  $('#multL').textContent=sel?KIND[sel.k].n+' ×':tool&&THROW[tool]?'THROW ×':'NEW ×';let hit=false;$$('#mults button').forEach(b=>{const on=+b.dataset.m===m;b.classList.toggle('on',on);if(on)hit=true});
  if(document.activeElement!==inp)inp.value=hit?'':String(m);inp.classList.toggle('on',!hit);
  $('#auto').classList.toggle('on',!!S.v.auto);for(const id of['auto','clearB'])$('#'+id).hidden=!!sel;for(const id of['del','done'])$('#'+id).hidden=!sel}
const TIPS={none:'Pick a gadget below, then tap inside the ring to place it',placing:k=>THROW[k]?`Tap the ring to throw a ${THROW[k].n.toLowerCase()}: ${THROW[k].tip} ×${S.v.mult}`:`Tap the ring to place a ${KIND[k].n.toLowerCase()}: ${KIND[k].tip}`,
  sel:k=>`Drag to move · drag the yellow dot to turn and resize`};
function hint(){const t=$('#tip');if(!t)return;t.textContent=tool?TIPS.placing(tool):sel?TIPS.sel(sel.k):balls.length?'Drop more balls, or tap a gadget to change it':items.length?'Press DROP BALL (hold it to drop lots)':TIPS.none}
let bannerT=0;function banner(s){const b=$('#banner');b.innerHTML=s;b.classList.add('on');bannerT=1.6}

/* ---------- editing the ring ---------- */
function markDirty(){dirty=true}
function saveItems(){S.v.items=items.map(it=>({id:it.id,k:it.k,x:+it.x.toFixed(4),y:+it.y.toFixed(4),a:+it.a.toFixed(4),s:+it.s.toFixed(4),m:it.m}));S.save();dirty=false}
function clampItem(it){if(it.k==='portal'){for(let n=0;n<3;n++)for(const sg of[1,-1]){const hx=it.x+Math.cos(it.a)*it.s*sg,hy=it.y+Math.sin(it.a)*it.s*sg,d=Math.hypot(hx,hy),lim=.93-HOLE;if(d>lim){const k=d-lim;it.x-=hx/d*k;it.y-=hy/d*k}}
    if(it.s>.88){it.s=.88}return}
  const d=Math.hypot(it.x,it.y),lim=.97-Math.min(.5,ROUND(it.k)?it.s:it.s*.3);if(d>lim){it.x*=lim/d;it.y*=lim/d}}
function itemAt(x,y){for(let i=items.length-1;i>=0;i--){const it=items[i],c=it.ca,s=it.sa,dx=x-it.x,dy=y-it.y,pad=.06;
    if(ROUND(it.k)){if(Math.hypot(dx,dy)<it.s+pad)return it;continue}
    if(it.k==='portal'){const ex=Math.cos(it.a)*it.s,ey=Math.sin(it.a)*it.s;if(Math.hypot(dx-ex,dy-ey)<HOLE+pad||Math.hypot(dx+ex,dy+ey)<HOLE+pad||Math.hypot(dx,dy)<pad)return it;continue}
    const along=dx*c+dy*s,across=-dx*s+dy*c;
    if(it.k==='crusher'){if(Math.abs(along)<it.s*.85+pad&&Math.abs(across)<it.s+pad)return it;continue}
    if(it.k==='spinner'){if(Math.hypot(dx,dy)<it.s+pad*.5&&Math.abs(Math.hypot(dx,dy))<it.s+pad){/* a spinning bar is easiest to grab anywhere on its circle */if(Math.hypot(dx,dy)<it.s*.6+pad||Math.abs(across)<pad*1.4)return it}continue}
    if(Math.abs(along)<it.s+pad&&Math.abs(across)<pad*(it.k==='booster'?1.6:1.2))return it}return null}
function addItem(k,x,y){const it=newItem(k,x,y,k==='booster'?-Math.PI/2:k==='crusher'||k==='laser'||k==='wall'||k==='portal'?0:-.6,S.v.mult);clampItem(it);itemGeo(it);items.push(it);sel=it;tool=null;SFX.place();markDirty();syncBar();hint();return it}
function delSel(){if(!sel)return;items=items.filter(i=>i!==sel);sel=null;SFX.del();markDirty();syncBar();hint()}
function setSel(it){sel=it;tool=null;syncBar();hint()}

/* pointer on the canvas: place, pick, move, turn */
cv.addEventListener('pointerdown',e=>{SND.unlock();if(state!=='play'||M)return;cursor.on=false;const r=cv.getBoundingClientRect(),[x,y]=wx((e.clientX-r.left)/SC,(e.clientY-r.top)/SC);
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(tool&&THROW[tool]){if(Math.hypot(x,y)<1.02)throwAt(tool,x,y);return}
  if(sel){const[hx,hy]=handleOf(sel);if(Math.hypot(x-hx,y-hy)<8/RR+.03){drag={m:'h',it:sel};return}}
  const it=itemAt(x,y);if(it){setSel(it);drag={m:'mv',it,ox:it.x-x,oy:it.y-y};return}
  if(tool&&Math.hypot(x,y)<1){const n=addItem(tool,x,y);drag={m:'mv',it:n,ox:n.x-x,oy:n.y-y};return}
  if(sel){sel=null;syncBar();hint()}});
cv.addEventListener('pointermove',e=>{if(!drag)return;const r=cv.getBoundingClientRect(),[x,y]=wx((e.clientX-r.left)/SC,(e.clientY-r.top)/SC),it=drag.it,K=KIND[it.k];
  if(drag.m==='mv'){it.x=x+drag.ox;it.y=y+drag.oy;clampItem(it)}
  else{const dx=x-it.x,dy=y-it.y;it.a=Math.atan2(dy,dx);it.s=clamp(Math.hypot(dx,dy),K.smin,K.smax);clampItem(it)}itemGeo(it);markDirty()});
const endDrag=()=>{if(drag){drag=null;if(dirty)saveItems()}};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);

/* buttons */
$$('#mults button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();SND.ui.tick();setM(+b.dataset.m)}));
{const inp=$('#multIn');inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape')inp.blur()});inp.addEventListener('keyup',e=>e.stopPropagation());
  inp.addEventListener('input',()=>{const v=inp.value.replace(/[^0-9]/g,'').slice(0,4);inp.value=v;if(+v>0){const m=roundM(v);if(sel){sel.m=m;markDirty()}else S.v.mult=m;
      $$('#mults button').forEach(b=>b.classList.toggle('on',+b.dataset.m===m));inp.classList.add('on')}});
  inp.addEventListener('change',()=>{if(dirty)saveItems();S.save();syncBar()})}
const startDrop=e=>{e.preventDefault();SND.unlock();if(state!=='play'||M)return;dropBall();dropHold={t:.35,n:0};$('#drop').classList.add('held')};
const endDrop=()=>{dropHold=null;$('#drop').classList.remove('held')};
$('#drop').addEventListener('pointerdown',startDrop);['pointerup','pointercancel','blur'].forEach(ev=>addEventListener(ev,endDrop));$('#drop').addEventListener('pointerleave',endDrop);
$('#auto').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();S.v.auto=!S.v.auto;S.save();SND.ui.tick();syncBar()});
$('#clearB').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();clearBalls()});
$('#del').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();delSel();saveItems()});
$('#done').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();sel=null;SND.ui.tick();syncBar();hint()});
$('#gear').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state==='play'&&!M)pause()});
function clearBalls(){balls=[];total=0;floats=[];parts=[];throws=[];booms=[];for(const it of items)it.store=0;SFX.del();hint()}

/* ---------- menus ---------- */
const soundItem=()=>({t:'SOUND',v:()=>SOUND_NAMES[S.v.sound],adj:d=>{S.v.sound=(S.v.sound+d+3)%3;SND.mode=S.v.sound;S.save()}});
const MLIST=[1,2,3,4,5,10,20,50,100];
function title(){state='title';hud.hidden=true;tool=null;sel=null;if(PANEL)PANEL.clear();
  menu({cls:'title',html:'<h1 class="logo"><b>MULTIPLY</b><b>RING</b></h1><p>Fill the ring with gadgets. Every ball that hits one becomes many.</p>',
    items:[{t:S.v.started?'CONTINUE':'PLAY',fn:play},soundItem(),{t:'HOW TO PLAY',fn:()=>how(title)}],foot:S.v.best?`BEST ${fmtS(S.v.best)} BALLS`:''})}
function how(back){menu({html:'<h2>HOW TO PLAY</h2><p>Pick a gadget at the bottom, then tap inside the ring to place it. Pick a multiplier for it (or type one). Then drop balls in. Every ball a gadget catches turns into that many balls.</p><p class="keys"><b>LASER</b> cross it · <b>CRUSHER</b> get squashed · <b>RING</b> fly in · <b>BUMPER</b> <b>SPINNER</b> <b>WALL</b> get hit · <b>PORTAL</b> in one hole, out the other · <b>SAW</b> get sliced · <b>BOOSTER</b> get shot along · <b>VORTEX</b> swallowed, then spat out · <b>ZAPPER</b> be inside when it zaps</p><p>Pick <b>GRENADE</b> or <b>CLUSTER</b> and tap the ring to throw one: every ball in the blast multiplies.</p><p class="keys">Tap a gadget to change it: drag it to move, drag its yellow dot to turn and resize it.<br>Hold DROP BALL to drop lots; AUTO drops them for you.</p>',
  items:[{t:'BACK',fn:back}],back})}
function pause(){state='pause';SND.pause(true);
  const mv=()=>{const m=curM();return'×'+m},madj=d=>{const m=curM();let i=MLIST.findIndex(v=>v>=m);if(i<0)i=MLIST.length;i=d>0?(MLIST[i]===m?i+1:i):i-1;setM(MLIST[clamp(i,0,MLIST.length-1)])};
  setTimeout(hookBoomIn,0);
  menu({cls:'set',html:`<h2>SETTINGS</h2><div class="boomrow">RING BURSTS AT<input id="boomIn" type="text" inputmode="numeric" maxlength="9" placeholder="NEVER" value="${S.v.boomAt||''}">BALLS</div>`,items:[{t:'RESUME',fn:resume},{t:sel?KIND[sel.k].n+' ×':'NEW ×',v:mv,adj:madj},
    {t:'GRAVITY',v:()=>S.v.grav?'ON':'OFF',adj:()=>{S.v.grav=S.v.grav?0:1;S.save()}},
    {t:'BALL LIMIT',v:()=>S.v.cap?S.v.cap:'NONE',adj:d=>{const L=[300,600,1000,2000,5000,10000,0];let i=L.indexOf(S.v.cap);if(i<0)i=L.length-1;S.v.cap=L[clamp(i+d,0,L.length-1)];S.save()}},
    soundItem(),{t:'RIM NOTES',v:()=>S.v.rim?'ON':'OFF',adj:()=>{S.v.rim=S.v.rim?0:1;S.save()}},{t:'CLEAR BALLS',fn:()=>{clearBalls();resume()}},{t:'CLEAR GADGETS',fn:askClear},{t:'RESET LAYOUT',fn:()=>{items=starter();items.forEach(itemGeo);sel=null;saveItems();clearBalls();resume()}},
    {t:'HOW TO PLAY',fn:()=>how(pause)},{t:'TITLE',fn:()=>{SND.pause(false);title()}}],back:resume,
    foot:'Leave RING BURSTS AT empty for never. Game slow? Set a BALL LIMIT.'})}
function hookBoomIn(){const inp=$('#boomIn');if(!inp)return;inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape')inp.blur()});inp.addEventListener('keyup',e=>e.stopPropagation());
  inp.addEventListener('input',()=>{const v=inp.value.replace(/[^0-9]/g,'').slice(0,9);inp.value=v;S.v.boomAt=+v||0;S.save()})}
function askClear(){menu({html:'<h2>CLEAR GADGETS?</h2><p>Every gadget in the ring goes.</p>',items:[{t:'CLEAR THEM',fn:()=>{items=[];sel=null;saveItems();clearBalls();resume()}},{t:'KEEP THEM',fn:pause}],back:pause})}
function resume(){SND.pause(false);closeMenu();state='play';hud.hidden=false;syncBar();hint()}
function play(){closeMenu();state='play';hud.hidden=false;if(!S.v.started||!Array.isArray(S.v.items)){items=starter();S.v.started=true;saveItems()}else loadItems();items.forEach(itemGeo);syncBar();hint();resize()}
function loadItems(){items=[];for(const o of S.v.items||[]){if(!o||!KIND[o.k])continue;const it=newItem(o.k,+o.x||0,+o.y||0,+o.a||0,o.m);it.id=o.id||it.id;const K=KIND[o.k];it.s=clamp(+o.s||K.s0,K.smin,K.smax);clampItem(it);items.push(it)}
  S.v.nid=Math.max(S.v.nid,...items.map(i=>i.id+1),1)}

/* ---------- console buttons ---------- */
let curV={x:0,y:0};
onBtn=(b,d)=>{if(M){if(d)menuInput(b);return}if(state!=='play')return;
  if(b==='b'){if(d){dropBall();dropHold={t:.35,n:0,key:1}}else if(dropHold&&dropHold.key)dropHold=null;return}
  if(!d)return;
  if(b==='start'){pause();return}
  if(b==='select'){cursor.on=true;const i=tool?TOOLS.indexOf(tool):-1;pickTool(i+1<TOOLS.length?TOOLS[i+1]:null);return}
  if(b==='a'){cursor.on=true;if(tool&&THROW[tool]){throwAt(tool,cursor.x,cursor.y);return}if(grab){grab=null;saveItems();SND.ui.ok();return}const it=itemAt(cursor.x,cursor.y);if(it){setSel(it);grab={it,ox:it.x-cursor.x,oy:it.y-cursor.y};SND.ui.tick();return}
    if(tool){addItem(tool,cursor.x,cursor.y);saveItems();return}if(sel){sel=null;syncBar();hint()}return}
  if(b==='c'&&sel){sel.a+=Math.PI/12;itemGeo(sel);saveItems();SND.ui.tick();return}
  if(b==='d'&&sel){grab=null;delSel();saveItems();return}
  if(['up','down','left','right'].includes(b))cursor.on=true};
function stepCursor(dt){if(!cursor.on||M||state!=='play')return;let dx=(held.right?1:0)-(held.left?1:0)+stickX,dy=(held.down?1:0)-(held.up?1:0)+stickY;
  cursor.x+=dx*dt*.9;cursor.y+=dy*dt*.9;const d=Math.hypot(cursor.x,cursor.y);if(d>.98){cursor.x*=.98/d;cursor.y*=.98/d}
  if(grab){grab.it.x=cursor.x+grab.ox;grab.it.y=cursor.y+grab.oy;clampItem(grab.it);itemGeo(grab.it)}}

/* ---------- the loop ---------- */
let hudT=0,lastTxt='',lastPanel='';
function hudText(){const t=fmtS(total),el2=$('#tot');if(t!==lastTxt){lastTxt=t;el2.textContent=t}
  if(total>S.v.best+.5){const first=S.v.best>0&&!S.v.beatOnce;S.v.best=Math.floor(total);if(first){S.v.beatOnce=true}}
  $('#sub').textContent=`${balls.length} ON SCREEN · BEST ${fmtS(S.v.best)}`;
  if(PANEL){const rows=[['BALLS',fmtS(total)],['ON SCREEN',balls.length],['BEST',fmtS(S.v.best)],['GADGETS',items.length],['GRAVITY',S.v.grav?'ON':'OFF']],k=JSON.stringify(rows);if(k!==lastPanel){lastPanel=k;PANEL.rows(rows)}}}
function step(dt){T+=dt;sndT+=dt;if(sndT>.06){sndT=0;sndN=0;rimN=0}
  if(state==='play'){stepCursor(dt);stepItems(dt);if(ringT>0){stepRing(dt)}else{if(S.v.boomAt>0&&balls.length>=S.v.boomAt){ringBoom()}else{
    const N=balls.length,hz=N>20000?40:N>6000?60:N>2500?100:150,n=Math.ceil(dt/(1/hz)),h=dt/n;stepThrows(dt);
    for(let i=0;i<n;i++){physics(h);if(N<8000?(i%2===1||i===n-1):N<20000&&i===n-1&&(sepT=(sepT+1)%2)===0)separate()}}}
    if(dropHold&&!ringT){dropHold.t-=dt;let k=0;while(dropHold&&dropHold.t<=0&&k<4){dropBall();dropHold.n++;k++;dropHold.t+=Math.max(.03,.16*Math.pow(.88,dropHold.n))}if(dropHold&&dropHold.t<0)dropHold.t=0}
    if(S.v.auto&&!ringT){autoT-=dt;if(autoT<=0){autoT=.6;dropBall()}}
    saveT+=dt;if(saveT>4){saveT=0;if(dirty)saveItems();else S.save()}
    if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('#banner').classList.remove('on')}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt*1.4;if(f.t>=1)floats.splice(i,1)}}
let lastErr='';
function frame(now){requestAnimationFrame(frame);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
  try{const t0=performance.now();step(dt);draw();frameMs=frameMs*.9+(performance.now()-t0)*.1;hudT-=dt;if(hudT<=0&&state==='play'){hudT=.15;hudText()}}catch(e){lastErr=String(e&&e.message||e);console.error(e);balls=balls.filter(b=>isFinite(b.x+b.y))}}
addEventListener('resize',()=>{resize();draw()});
addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty)saveItems();S.save();if(state==='play')pause()}});
hookConsole('multiring','Multiply Ring',S,{async home(){if(dirty)saveItems();S.save();try{await S.flush()}catch(e){}return true}});
buildTools();resize();title();requestAnimationFrame(frame);S.init(()=>{SND.mode=S.v.sound;if(state==='title')title()});
window.__mr={S,KIND,get balls(){return balls},get items(){return items},set items(v){items=v},get total(){return total},get state(){return state},get sel(){return sel},
  throwAt,get throws(){return throws},play,step,draw,resize,addItem,dropBall,newItem,itemGeo,clearBalls,btnSet,hudText,get lastErr(){return lastErr},art(){state='art';hud.hidden=true;closeMenu()},set tool(v){tool=v},toClient(x,y){const r=cv.getBoundingClientRect(),[X,Y]=px(x,y);return[r.left+X*SC,r.top+Y*SC]},get RRpx(){return RR}};
