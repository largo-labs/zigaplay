/* =====================================================================================================
   BOUNCY BANK: coins bounce around a steel bowl. Every time a coin hits one of the striped pads it pays out
   its value. Spend the money on more pads, more coins, and on merging two coins into one worth three times as much.
   Reach each stage's goal for a bonus. Fill every pad spot and the bowl grows, with room for more pads. Everything is drawn on one small canvas scaled up in
   whole steps; the goal bar, the money and the shop cards are text on top.
   ===================================================================================================== */
const S=makeSave('bouncybank',()=>({v:1,sound:2,started:false,cash:20,earned:0,stage:1,coins:[0],pads:1,bought:0,merges:0,total:0,rate:0,top:0,savedAt:0}));
SND.mode=S.v.sound;
/* how long the game has been closed, read before anything saves again (it counts toward the welcome-back money) */
let awaySec=0;const readAway=()=>{awaySec=S.v.started&&S.v.savedAt&&S.v.rate>0?Math.max(0,(Date.now()-S.v.savedAt)/1000):0};readAway();
const cv=$('#cv'),g=cv.getContext('2d'),stage=$('#stage'),hud=$('#hud');

/* ---------- coins: each tier is worth three of the one before ---------- */
const TIERS=[
  {n:'COPPER',c:['#d9874a','#ffc08a','#7a3a18','#b0602c']},{n:'SILVER',c:['#c3ccd8','#ffffff','#5f6a7c','#8e99ab']},
  {n:'GOLD',c:['#ffc933','#fff2a0','#a06a08','#d8961a']},{n:'JADE',c:['#3fcf84','#b8ffd8','#16683e','#25a462']},
  {n:'RUBY',c:['#f0485a','#ffb4bc','#7a1022','#c02640']},{n:'SAPPHIRE',c:['#4a8cff','#c0d8ff','#163690','#2a62d8']},
  {n:'AMETHYST',c:['#b066ff','#e8ccff','#4e1a92','#8a40d8']},{n:'SUNSTONE',c:['#ff982a','#ffe2a6','#943e06','#d87018']},
  {n:'PRISM',c:['#ffffff','#ffffff','#5a6a90','#a0b0d0'],rb:true}];
/* past prism the tiers go on forever, each with its own colour */
const EXTRA=['NOVA','COMET','NEBULA','QUASAR','PULSAR','GALAXY','COSMOS'],tierCache={};
function tierOf(t){if(t<TIERS.length)return TIERS[t];if(tierCache[t])return tierCache[t];const k=t-TIERS.length,cyc=Math.floor(k/EXTRA.length),h=(k*67+200)%360;
  const hx=(l,sat)=>'#'+hsl(h,sat,l).map(v=>v.toString(16).padStart(2,'0')).join('');
  return tierCache[t]={n:EXTRA[k%EXTRA.length]+(cyc?' '+(cyc+1):''),c:[hx(.58,.9),hx(.88,1),hx(.24,.8),hx(.42,.9)],star:true}}
const VAL=t=>Math.pow(3,t);
const padCost=()=>Math.round(25*Math.pow(2.35,S.v.pads-1)),coinCost=()=>Math.round(5*Math.pow(1.13,S.v.bought)),mergeCost=t=>Math.round(15*Math.pow(3.4,t));
const goalOf=s=>Math.round(500*Math.pow(3.5,s-1)/10)*10;
/* new coins come out better at later stages: copper, then silver from stage 4, gold from stage 7 */
const newTier=()=>Math.floor((S.v.stage-1)/3);
const fmtS=n=>{n=Math.floor(n);if(n<10000)return String(n);if(n>=1e18){const e=Math.floor(Math.log10(n));return(n/Math.pow(10,e)).toFixed(1)+'e'+e}
  const u=['K','M','B','T','Q'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++}return(n<100?n.toFixed(1).replace(/\.0$/,''):Math.floor(n))+u[i]};
/* stage colours for the wall behind the bowl */
const THEMES=[['#2a4a8c','#13234a','#0a1430'],['#1f6a78','#0f3440','#071a22'],['#5a3a8c','#2a1a4a','#140a26'],['#7a3a2a','#3e1a14','#1e0a08'],['#2f6e3c','#15361c','#08180c'],['#6a5a1c','#352c0c','#181404']];

/* ---------- a tiny pixel font for the money that pops off the pads ---------- */
const GLYPH={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111',
  '6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','+':'000010111010000','$':'011110010011110','.':'000000000000010',
  'K':'101101110101101','M':'101111111101101','B':'110101110101110','T':'111010010010010','Q':'111101101111001','x':'000101010101000','e':'000111111100111'};
function ptext(x,y,s,col,sh){x=Math.round(x-(s.length*4-1)/2);y=Math.round(y);for(const pass of[0,1]){g.fillStyle=pass?col:(sh||'#06120a');
    for(let i=0;i<s.length;i++){const gl=GLYPH[s[i]];if(!gl)continue;for(let k=0;k<15;k++)if(gl[k]==='1'){const px=x+i*4+k%3,py=y+(k/3|0);if(pass)g.fillRect(px,py,1,1);else g.fillRect(px-1,py-1,3,3)}}}}

let SC=2,VW=150,VH=200,port=true,U=120,BX0=0,BY0=0,TH=4,PT=1.5,TOPY=24,R0=4,G=0,KICK=0;
let segs=[],pads=[],coins=[],belt=[],merging=[],floats=[],parts=[],bgC=null,bowlC=null,padSpr=[];
let artSC=0,state='title',T=0,shake=0,bumpCD=0,sel=1,rateAcc=0,rateT=0,saveT=0,aHeld=0,lastTop=0,demo=false;
const PTS=[[.30,0],[.04,.26],[.04,.58],[.32,.90],[.68,.90],[.96,.58],[.96,.26],[.70,0]];
/* pad spots: each wall is cut into pieces, more pieces for every size the bowl grows; the lowest spots fill first */
const BASE=[1,2,2,1,2,2,1],slotsAt=L=>11+7*(L-1);
const bowlLevel=()=>{let L=1;while(S.v.pads>=slotsAt(L))L++;return L};
function slotList(L){const out=[];BASE.forEach((b,si)=>{const n=b+L-1,[ax,ay]=PTS[si],[bx,by]=PTS[si+1];for(let j=0;j<n;j++){const t0=j/n+(j?.03:.07),t1=(j+1)/n-(j<n-1?.03:.07);
    out.push({si,t0,t1,my:ay+(by-ay)*(t0+t1)/2,mx:ax+(bx-ax)*(t0+t1)/2})}});
  return out.sort((p,q)=>(q.my-p.my)||(Math.abs(p.mx-.5)-Math.abs(q.mx-.5))||(p.mx-q.mx))}
/* how big the bowl is on screen for each size, and how small the coins get once it already fills the screen */
const sizeF=L=>Math.min(1,.7+.075*(L-1)),coinF=L=>L<=5?1:Math.max(.45,Math.pow(.9,L-5));
let bowlL=1,growT=0,growFrom=null,glass=[];

/* ---------- sound ---------- */
const SFX={hit(t){const f=880*Math.pow(2,(t%12)/12);SND.tone(f,.05,{vol:.035});if(t>=2)SND.tone(f*1.5,.07,{vol:.025,at:.03,type:'triangle'})},
  wall(v){SND.tone(150+v*40,.025,{type:'triangle',vol:Math.min(.05,.01+v*.02)})},
  buy(){SND.tone(660,.05,{vol:.06});SND.tone(990,.08,{vol:.06,at:.05})},no(){SND.tone(120,.09,{type:'sawtooth',vol:.04})},
  pad(){SND.noise(.06,{lp:1200,vol:.12});SND.tone(330,.06,{vol:.06,at:.02});SND.tone(495,.1,{vol:.06,at:.08})},
  drop(){SND.tone(520,.04,{vol:.04,type:'triangle'});SND.tone(390,.06,{vol:.04,type:'triangle',at:.04})},
  merge(t){[523,659,784,1047].forEach((f,i)=>SND.tone(f*(1+t*.06),.12,{vol:.06,at:i*.05}));SND.noise(.25,{hp:4000,vol:.05,at:.15})},
  mergeStart(){SND.tone(260,.55,{type:'triangle',vol:.05,to:1200});SND.tone(390,.55,{type:'sine',vol:.03,to:1800,at:.05})},
  grow(){SND.noise(.5,{lp:600,vol:.18});[262,330,392,523,659,784,1047].forEach((f,i)=>SND.tone(f,.18,{vol:.07,at:.1+i*.07,type:'square'}))},
  bump(){SND.noise(.18,{lp:400,vol:.3});SND.tone(90,.2,{type:'triangle',vol:.2,to:45})},
  goal(){[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>SND.tone(f,.16,{vol:.08,at:i*.09}))}};
const SONG={bpm:112,ch:[
  SND.seq('square',.022,'E5 . G5 . C6 . G5 . E5 . G5 . A5 - G5 . F5 . A5 . D6 . A5 . F5 . A5 . B5 - A5 . E5 . G5 . C6 . G5 . E5 . G5 . A5 . B5 . C6 . B5 . A5 . G5 . F5 . E5 . D5 - - .'),
  SND.seq('triangle',.07,'C3 . . . G2 . . . C3 . . . G2 . . . D3 . . . A2 . . . G2 . . . B2 . . . C3 . . . G2 . . . A2 . . . E2 . . . F2 . . . G2 . . . C3 . G2 . C3 . . .'),
  SND.seq('drum',.035,'k . h . s . h h k . h . s . h .')]};

/* ---------- layout and the bowl ---------- */
function place(id,x,y,w,h){const e=typeof id==='string'?$('#'+id):id;e.style.left=x*SC+'px';e.style.top=y*SC+'px';if(w!=null)e.style.width=w*SC+'px';if(h!=null)e.style.height=h*SC+'px'}
const toPx=(ux,uy)=>[BX0+ux*U,BY0+uy*U];
function resize(){const W=innerWidth||300,H=innerHeight||400;SC=artSC||pickScale(W,H,150,150);VW=Math.floor(W/SC);VH=Math.floor(H/SC);
  cv.width=VW;cv.height=VH;stage.style.width=VW*SC+'px';stage.style.height=VH*SC+'px';stage.style.setProperty('--s',SC);g.imageSmoothingEnabled=false;
  port=VH>=VW*1.15;
  /* coins remember where they were in the bowl as a share of its size */
  const old=coins.map(c=>[(c.x-BX0)/U,(c.y-BY0)/U,c.vx/U,c.vy/U]);
  TOPY=26;let ax,ay,aw,ah;
  const cw=44,goalW=Math.min(96,VW-cw-14);place('goal',4+Math.max(0,(VW-cw-12-goalW)/2),3,goalW);place('cash',VW-cw-4,6,cw);
  if(port){const sh=Math.min(54,Math.max(44,Math.round(VH*.2))),sy=VH-sh-4;const shop=$('#shop');place(shop,4,sy,VW-8,sh);shop.style.gridTemplateColumns='1fr 1fr 1fr';shop.style.gridTemplateRows='1fr';
    place('tip',4,sy-10,VW-8);ax=4;ay=TOPY;aw=VW-8;ah=sy-12-TOPY}
  else{const sw=Math.min(62,Math.max(50,Math.round(VW*.26))),sx=VW-sw-4,sh=VH-TOPY-6;const shop=$('#shop');place(shop,sx,TOPY,sw,sh);shop.style.gridTemplateColumns='1fr';shop.style.gridTemplateRows='1fr 1fr 1fr';
    place('tip',4,VH-10,sx-8);ax=4;ay=TOPY;aw=sx-8;ah=VH-TOPY-12}
  if(artSC){ax=4;ay=4;aw=VW-8;ah=VH-6;TOPY=0}
  place('stageTag',VW-48,19,44);$('#stageTag').style.textAlign='right';
  const Umax=Math.floor(Math.min((aw-4)/1.08,(ah-6)/1.27));bowlL=bowlLevel();U=Math.floor(Umax*sizeF(bowlL));
  TH=Math.max(3,Math.round(Umax*.032*Math.max(.8,sizeF(bowlL))));PT=Math.max(1.5,Math.round(Umax*.012*2)/2);R0=Math.max(3.5,Umax*.034)*coinF(bowlL);if(R0<2.2)R0=2.2;
  BX0=Math.round(ax+(aw-U)/2);BY0=Math.round(ay+(ah-U*1.24)/2+U*.31);G=2.5*U;KICK=Math.sqrt(2*G*U*.5);
  place('banner',ax,BY0+U*.3,aw);
  segs=[];const cx=BX0+U*.5,cy=BY0+U*.5;
  for(let i=0;i<PTS.length-1;i++){const[ax2,ay2]=toPx(...PTS[i]),[bx,by]=toPx(...PTS[i+1]);const dx=bx-ax2,dy=by-ay2,L=Math.hypot(dx,dy);let nx=-dy/L,ny=dx/L;
    if((cx-ax2)*nx+(cy-ay2)*ny<0){nx=-nx;ny=-ny}segs.push({ax:ax2,ay:ay2,bx,by,nx,ny,L,th:TH})}
  /* glass walls rise from the arms' tips to the top, so no coin can leave the bowl */
  const[lx,ly]=toPx(.30,0),[rx2]=toPx(.70,0);glass=[{ax:lx,ay:ly,bx:lx,by:TOPY-40,nx:1,ny:0,th:1},{ax:rx2,ay:ly,bx:rx2,by:TOPY-40,nx:-1,ny:0,th:1}];
  buildPads();sprCache={};whiteCache={};buildBg();buildBowl();
  coins.forEach((c,i)=>{c.r=rad(c.t);c.x=BX0+old[i][0]*U;c.y=BY0+old[i][1]*U;c.vx=old[i][2]*U;c.vy=old[i][3]*U});
  drawIcons()}
const rad=t=>R0*(1+.07*Math.min(t,10));
function buildPads(){pads=[];const sl=slotList(bowlL);for(let i=0;i<Math.min(S.v.pads,sl.length);i++){const{si,t0,t1}=sl[i],s=segs[si],off=TH+PT+1;
    pads.push({ax:s.ax+(s.bx-s.ax)*t0+s.nx*off,ay:s.ay+(s.by-s.ay)*t0+s.ny*off,bx:s.ax+(s.bx-s.ax)*t1+s.nx*off,by:s.ay+(s.by-s.ay)*t1+s.ny*off,nx:s.nx,ny:s.ny,th:PT,fl:0,i})}
  padSpr=pads.map(padSprite)}
/* draw a shape on a scratch canvas, then make every pixel fully on or off so the art stays crisp when scaled up */
function crisp(fn){const c=mkCanvas(VW,VH),x=c.getContext('2d');fn(x);const d=x.getImageData(0,0,VW,VH),a=d.data;for(let i=3;i<a.length;i+=4)a[i]=a[i]>110?255:0;x.putImageData(d,0,0);return c}
function offsetLine(d){const P=PTS.map(p=>toPx(...p)),out=[];for(let i=0;i<P.length;i++){const a=segs[Math.max(0,i-1)],b=segs[Math.min(segs.length-1,i)];
    let mx=a.nx+b.nx,my=a.ny+b.ny;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;const k=d/Math.max(.4,mx*a.nx+my*a.ny);out.push([P[i][0]+mx*k,P[i][1]+my*k])}return out}
function strokePoly(x,P,w,col){x.strokeStyle=col;x.lineWidth=w;x.lineJoin='miter';x.lineCap='round';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}
function buildBowl(){bowlC=mkCanvas(VW,VH);const b=bowlC.getContext('2d'),P=PTS.map(p=>toPx(...p));
  b.drawImage(crisp(x=>strokePoly(x,P,TH*2+2,'#141826')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,P,TH*2,'#8a94a2')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,offsetLine(-TH*.55),TH*.8,'#5c6575')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,offsetLine(TH*.5),Math.max(1.2,TH*.55),'#c2cbd6')),0,0);
  /* light caps on the arms' tips, seams at the bottom corners, and bolts */
  b.drawImage(crisp(x=>{for(const[i,j]of[[0,1],[7,6]]){const[ax2,ay2]=P[i],[bx,by]=P[j],L=Math.hypot(bx-ax2,by-ay2);strokePoly(x,[[ax2,ay2],[ax2+(bx-ax2)/L*U*.1,ay2+(by-ay2)/L*U*.1]],TH*2-1,'#c9d3dd')}}),0,0);
  b.fillStyle='#2e3442';for(const i of[3,4]){const s=segs[3],[px,py]=P[i];const dx=i===3?1:-1;b.fillRect(Math.round(px+dx*U*.04),Math.round(py-TH),1,TH*2)}
  for(const[ux,uy]of[[.12,.15],[.88,.15],[.5,.90]]){const[px,py]=toPx(ux,uy);const s=ux<.3?segs[0]:ux>.7?segs[6]:segs[3];b.fillStyle='#262b36';b.fillRect(Math.round(px-s.nx*TH*.6)-1,Math.round(py-s.ny*TH*.6)-1,2,2)}}
function padSprite(p){const c=mkCanvas(VW,VH),x=c.getContext('2d'),d=x.createImageData(VW,VH),a=d.data,dx=p.bx-p.ax,dy=p.by-p.ay,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
  const x0=Math.floor(Math.min(p.ax,p.bx)-6),x1=Math.ceil(Math.max(p.ax,p.bx)+6),y0=Math.floor(Math.min(p.ay,p.by)-6),y1=Math.ceil(Math.max(p.ay,p.by)+6);
  const put=(X,Y,h)=>{if(X<0||Y<0||X>=VW||Y>=VH)return;const k=(Y*VW+X)*4;a[k]=parseInt(h.substr(1,2),16);a[k+1]=parseInt(h.substr(3,2),16);a[k+2]=parseInt(h.substr(5,2),16);a[k+3]=255};
  for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const rx=X+.5-p.ax,ry=Y+.5-p.ay,u=rx*ux+ry*uy,v=rx*p.nx+ry*p.ny;
    if(u>=0&&u<=L&&Math.abs(v)<=PT+.25){const edge=v<-PT+.75?'#2a2a20':v>PT-.75?'#fff2a0':null;put(X,Y,edge||((Math.floor((u+v*1.2)/3)&1)?'#1e1e24':'#ffcf1f'))}
    else if(v<-PT&&v>-PT-1.6&&(Math.abs(u-L*.5)<1.2||(L>U*.25&&(Math.abs(u-L*.18)<1||Math.abs(u-L*.82)<1))))put(X,Y,'#3a404c')}
  x.putImageData(d,0,0);return c}
let sprCache={},whiteCache={};const coinSpr=new Proxy({},{get:(_,t)=>sprCache[t]||(sprCache[t]=coinSprite(+t))});
function whiteSpr(t){if(whiteCache[t])return whiteCache[t];const s=coinSpr[t],c=mkCanvas(s.width,s.height),x=c.getContext('2d');x.drawImage(s,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return whiteCache[t]=c}
function coinSprite(t){const r=rad(t),n=Math.ceil(r*2)+2,c=mkCanvas(n,n),x=c.getContext('2d'),d=x.createImageData(n,n),a=d.data,o=n/2,T=tierOf(t);
  const rgb=h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];const[body,lite,dark,emb]=T.c.map(rgb);
  for(let Y=0;Y<n;Y++)for(let X=0;X<n;X++){const dx=X+.5-o,dy=Y+.5-o,dd=Math.hypot(dx,dy);if(dd>r)continue;let col=body;
    if(T.rb){const h=(Math.atan2(dy,dx)/Math.PI*180+360)%360;col=hsl(h,.9,.72)}
    if(dd>r-1.1)col=dark;else if(dd>r-2.1&&dx+dy<-r*.5)col=lite;else if(dd>r-2.1&&dx+dy>r*.6)col=mix(body,dark,.45);
    else if(T.star){const an=Math.atan2(dy,dx),sr=r*(.28+.22*Math.abs(Math.cos(an*2.5)));col=dd<sr?(dx+dy<0?lite:emb):dd<r-2.1&&((Math.atan2(dy,dx)+T.n.length)%1.3<.25)?mix(body,lite,.4):body}
    else{const e=Math.abs(dx)+Math.abs(dy);if(t>=2&&dd<r*.62&&Math.abs(dx)<1&&Math.abs(dy)<r*.55)col=emb;if(e<r*.46)col=dx+dy<0?mix(emb,lite,.35):emb;if(e<r*.46&&e>r*.46-1.1&&dx+dy<0)col=lite}
    const k=(Y*n+X)*4;a[k]=col[0];a[k+1]=col[1];a[k+2]=col[2];a[k+3]=255}
  x.putImageData(d,0,0);return c}
const mix=(p,q,k)=>p.map((v,i)=>Math.round(v+(q[i]-v)*k));
function hsl(h,s,l){const f=n=>{const k=(n+h/30)%12,A=s*Math.min(l,1-l);return Math.round(255*(l-A*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
function buildBg(){bgC=mkCanvas(VW,VH);const b=bgC.getContext('2d'),th=THEMES[(S.v.stage-1)%THEMES.length];
  const gr=b.createRadialGradient(VW*.5,VH*.42,10,VW*.5,VH*.5,Math.max(VW,VH)*.75);gr.addColorStop(0,th[0]);gr.addColorStop(.55,th[1]);gr.addColorStop(1,th[2]);b.fillStyle=gr;b.fillRect(0,0,VW,VH);
  let sd=S.v.stage*97+13;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<9;i++){const w=20+r()*50|0,h=20+r()*60|0,x=r()*(VW-w)|0,y=r()*(VH-h)|0;b.fillStyle='rgba(0,0,0,.22)';b.fillRect(x+1,y+1,w,h);b.fillStyle='rgba(255,255,255,.05)';b.fillRect(x,y,w,1);b.fillRect(x,y,1,h);
    b.fillStyle='rgba(0,0,0,.18)';b.fillRect(x,y+h-1,w,1);b.fillRect(x+w-1,y,1,h);b.fillStyle='rgba(0,0,0,.35)';for(const[px,py]of[[3,3],[w-5,3],[3,h-5],[w-5,h-5]])b.fillRect(x+px,y+py,2,2)}
  for(let i=0;i<4;i++){const x=r()*VW|0;b.fillStyle='rgba(0,0,0,.16)';b.fillRect(x,0,1,VH)}}
/* the little pictures on the shop cards and next to the money */
function drawIcons(){const cards=$$('.card canvas');const ci=$('#cashIco').getContext('2d');ci.clearRect(0,0,11,9);
  ci.fillStyle='#0d3a14';ci.fillRect(0,1,11,8);ci.fillStyle='#3fae4a';ci.fillRect(1,2,9,6);ci.fillStyle='#7ef05e';ci.fillRect(1,2,9,1);ci.fillStyle='#bfffa8';ci.fillRect(4,3,3,4);ci.fillStyle='#226b30';ci.fillRect(5,4,1,2);ci.fillStyle='#ffd23f';ci.fillRect(0,0,11,1);
  let x=cards[0].getContext('2d');x.clearRect(0,0,22,12);x.fillStyle='#141826';x.fillRect(1,3,16,5);for(let i=0;i<14;i++){x.fillStyle=((i>>1)&1)?'#1e1e24':'#ffcf1f';x.fillRect(2+i,4,1,3)}x.fillStyle='#3a404c';x.fillRect(8,8,2,3);plus(x);
  x=cards[1].getContext('2d');x.clearRect(0,0,22,12);const s=smallCoin(newTier());if(s)x.drawImage(s,8-s.width/2,6-s.height/2);plus(x);
  drawMergeIcon()}
function plus(x){x.fillStyle='#0c3a10';x.fillRect(15,5,7,7);x.fillStyle='#7ef05e';x.fillRect(16,8,5,1);x.fillRect(18,6,1,5)}
const smallCache={};function smallCoin(t){if(smallCache[t])return smallCache[t];const s=R0;R0=4.6/(1+.07*Math.min(t,10));const c=coinSprite(t);R0=s;return smallCache[t]=c}
let mergeIconT=-2;function drawMergeIcon(force){const t=mergeTier();const show=t<0?0:t;if(!force&&show===mergeIconT)return;mergeIconT=show;const x=$$('.card canvas')[2].getContext('2d');x.clearRect(0,0,22,12);
  const s=smallCoin(show);x.drawImage(s,4-s.width/2+1,6-s.height/2);x.drawImage(s,18-s.width/2-1,6-s.height/2);x.fillStyle='#fff';x.fillRect(9,6,4,1);x.fillRect(10,5,2,3);x.fillRect(11,4,0,0)}

/* ---------- shop ---------- */
function mergeTier(){const n={};let best=-1;for(const c of coins)if(!c.lock){n[c.t]=(n[c.t]||0)+1;if(n[c.t]>=2&&(best<0||c.t<best))best=c.t}return best}
const count=()=>coins.length+belt.length-merging.length;
function offer(k){if(k==='pad'){const p=padCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  if(k==='coin'){const p=coinCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  const t=mergeTier();if(t<0)return{ok:false,price:merging.length?'…':'—'};const p=mergeCost(t);return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
const KINDS=['pad','coin','merge'];
function buy(k,quiet){const o=offer(k),card=$$('.card')[KINDS.indexOf(k)];
  if(!o.ok){if(!quiet){SFX.no();card.classList.remove('no');void card.offsetWidth;card.classList.add('no')}return false}
  S.v.cash-=o.cost;card.classList.remove('buy');void card.offsetWidth;card.classList.add('buy');
  if(k==='pad'){S.v.pads++;if(bowlLevel()>bowlL)growBowl();else{buildPads();const p=pads[pads.length-1];p.fl=1;for(let i=0;i<14;i++)spark((p.ax+p.bx)/2,(p.ay+p.by)/2,i%2?'#ffcf1f':'#fff',1.2);SFX.pad()}}
  else if(k==='coin'){S.v.bought++;belt.push({t:newTier(),x:0});SFX.buy()}
  else{const t=mergeTier(),pool=coins.filter(c=>!c.lock&&c.t===t),a=pool[0];pool.sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y));const pair=[a,pool[1]];
    startMerge(pair[0],pair[1],t);S.v.merges++;SFX.buy()}
  syncCoins();S.save();hudText();return true}
function syncCoins(){S.v.coins=coins.filter(c=>!c.lock).map(c=>c.t).concat(belt.map(b=>b.t),merging.map(m=>m.t+1))}

/* ---------- physics ---------- */
function newCoin(t,x,y,vx,vy){const c={t,x,y,vx,vy,r:rad(t),lp:-1,lt:0,lock:false};coins.push(c);return c}
function collide(c,s,pad){const dx=s.bx-s.ax,dy=s.by-s.ay,L2=dx*dx+dy*dy;let k=((c.x-s.ax)*dx+(c.y-s.ay)*dy)/L2;k=k<0?0:k>1?1:k;
  const qx=s.ax+dx*k,qy=s.ay+dy*k;let ex=c.x-qx,ey=c.y-qy,d=Math.hypot(ex,ey);const m=c.r+s.th;if(d>=m)return false;
  if(d<1e-4){ex=s.nx;ey=s.ny;d=1}ex/=d;ey/=d;c.x=qx+ex*m;c.y=qy+ey*m;const vn=c.vx*ex+c.vy*ey;if(vn>=0)return true;
  if(pad){const out=Math.max(-vn*.9,KICK*(.86+rnd()*.28));c.vx+=ex*(out-vn);c.vy+=ey*(out-vn);c.vx+=(rnd()-.5)*U*.25;
    if(c.lp!==s.i||T-c.lt>.12)padHit(c,s,qx,qy);c.lp=s.i;c.lt=T}
  else{c.vx-=1.55*vn*ex;c.vy-=1.55*vn*ey;const tx=-ey,ty=ex,vt=c.vx*tx+c.vy*ty;c.vx-=tx*vt*.02;c.vy-=ty*vt*.02;if(-vn>U*.5&&state==='play'&&rnd()<.5)SFX.wall(-vn/U)}
  return true}
function padHit(c,p,x,y){p.fl=1;spark(x,y,'#ffe27a',.6);spark(x,y,'#fff',.5);if(state!=='play')return;
  const v=VAL(c.t);S.v.cash+=v;S.v.earned+=v;S.v.total+=v;rateAcc+=v;
  if(floats.length<36)floats.push({x:c.x+(rnd()-.5)*4,y:c.y-c.r-3,s:'+$'+fmtS(v),t:0,c:c.t>=4?'#ffd23f':'#7ef05e'});SFX.hit(c.t);
  if(S.v.earned>=goalOf(S.v.stage))reachGoal()}
function spark(x,y,col,sp){parts.push({x,y,vx:(rnd()-.5)*U*sp,vy:(rnd()-.8)*U*sp,l:.25+rnd()*.25,c:col})}
function physics(dt){
  for(const c of coins){if(c.lock)continue;c.vy+=G*dt;c.vx*=1-dt*.05;const sp=Math.hypot(c.vx,c.vy),mx=U*3.2;if(sp>mx){c.vx*=mx/sp;c.vy*=mx/sp}c.x+=c.vx*dt;c.y+=c.vy*dt;
    for(const p of pads)collide(c,p,true);for(const s of segs)collide(c,s,false);for(const s of glass)collide(c,s,false);
    if(c.y-c.r<TOPY){c.y=TOPY+c.r;if(c.vy<0)c.vy=-c.vy*.6}}
  for(let i=0;i<coins.length;i++){const a=coins[i];if(a.lock)continue;for(let j=i+1;j<coins.length;j++){const b=coins[j];if(b.lock)continue;
    let dx=b.x-a.x,dy=b.y-a.y;const m=a.r+b.r;if(Math.abs(dx)>m||Math.abs(dy)>m)continue;let d=Math.hypot(dx,dy);if(d>=m)continue;if(d<1e-4){dx=1;dy=0;d=1}
    dx/=d;dy/=d;const o=(m-d)/2;a.x-=dx*o;a.y-=dy*o;b.x+=dx*o;b.y+=dy*o;const rv=(b.vx-a.vx)*dx+(b.vy-a.vy)*dy;if(rv<0){const j2=-.9*rv;a.vx-=dx*j2;a.vy-=dy*j2;b.vx+=dx*j2;b.vy+=dy*j2}}}
  /* the glass and the walls hold every coin in; should one ever slip through anyway, it goes straight back to the middle */
  for(const c of coins)if(!c.lock&&!inside(c)){const[px,py]=toPx(.5,.4);c.x=px;c.y=py;c.vx=0;c.vy=0}}
function inside(c){const ux=(c.x-BX0)/U,uy=(c.y-BY0)/U;if(uy<0)return ux>.28&&ux<.72;let k=false;
  for(let i=0,j=PTS.length-1;i<PTS.length;j=i++){const[xi,yi]=PTS[i],[xj,yj]=PTS[j];if((yi>uy)!==(yj>uy)&&ux<(xj-xi)*(uy-yi)/(yj-yi)+xi)k=!k}return k||uy<.02}
function beltGeom(){const[x0,y0]=toPx(.15,-.10),[x1]=toPx(.47,0);return{x0,x1,y:y0,h:Math.max(3,Math.round(U*.045))}}
function stepBelt(dt){const bg=beltGeom(),L=bg.x1-bg.x0;belt.sort((a,b)=>b.x-a.x);
  for(let i=0;i<belt.length;i++){const b=belt[i],r=rad(b.t),lim=i?belt[i-1].x-r-rad(belt[i-1].t)-1:Infinity;b.x=Math.min(b.x+U*.45*dt,lim);
    if(b.x>=L){belt.splice(i,1);i--;newCoin(b.t,bg.x0+L,bg.y-bg.h/2-r,U*.35,-U*.05);if(state==='play')SFX.drop()}}}
/* a merge: the two coins spin round each other, faster and closer, flash white as they meet, and the new coin pops out with a shockwave */
const MERGE_SPIN=.62,MERGE_END=1.05;
function startMerge(a,b,t){a.lock=b.lock=true;let x=(a.x+b.x)/2,y=(a.y+b.y)/2-U*.1;const[px,py]=toPx(.5,.45);const ux=(x-BX0)/U;if(ux<.2||ux>.8||(y-BY0)/U>.72||(y-BY0)/U<.08){x=lerp(x,px,.5);y=lerp(y,py,.5)}
  const m={a,b,t,k:0,x,y,done:false,tr:[[],[]]};for(const[c,i]of[[a,0],[b,1]]){c.ma=Math.atan2(c.y-y,c.x-x);c.md=Math.max(U*.08,Math.hypot(c.x-x,c.y-y));c.sx=c.x;c.sy=c.y}merging.push(m);SFX.mergeStart()}
function stepMerges(dt){for(let i=merging.length-1;i>=0;i--){const m=merging[i];m.k+=dt;
    if(!m.done){const e=Math.min(1,m.k/MERGE_SPIN),pull=Math.min(1,e*2.2),spin=e*e*13,rr=(1-e)*(1-e);
      [m.a,m.b].forEach((c,j)=>{const ox=m.x+Math.cos(c.ma+spin)*c.md*rr,oy=m.y+Math.sin(c.ma+spin)*c.md*rr;c.x=lerp(c.sx,ox,pull);c.y=lerp(c.sy,oy,pull);
        const tr=m.tr[j];tr.unshift([c.x,c.y]);if(tr.length>7)tr.pop()});
      if(m.k>=MERGE_SPIN){m.done=true;coins.splice(coins.indexOf(m.a),1);coins.splice(coins.indexOf(m.b),1);const t=m.t+1,n=newCoin(t,m.x,m.y,(rnd()-.5)*U*.2,-U*.7);n.pop=1;m.n=n;
        for(let k=0;k<26;k++){const an=k/26*Math.PI*2,sp=U*(.6+rnd()*.7);parts.push({x:m.x,y:m.y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,l:.35+rnd()*.3,c:k%3?tierOf(t).c[0]:k%2?tierOf(t).c[1]:'#fff'})}
        for(const c of coins)if(c!==n&&!c.lock){const dx=c.x-m.x,dy=c.y-m.y,d=Math.hypot(dx,dy);if(d<U*.3&&d>0){const f=U*1.2*(1-d/(U*.3));c.vx+=dx/d*f;c.vy+=dy/d*f}}
        if(floats.length<36)floats.push({x:m.x,y:m.y-rad(t)-6,s:'x3',t:0,c:'#ffd23f'});shake=Math.max(shake,.12);
        if(t>S.v.top){S.v.top=t;if(t>=2)banner(tierOf(t).n+' COIN!')}SFX.merge(t);syncCoins();S.save()}}
    if(m.k>=MERGE_END)merging.splice(i,1)}
  for(const c of coins)if(c.pop>0)c.pop=Math.max(0,c.pop-dt*1.8)}
function drawMerges(){for(const m of merging){const t1=m.t+1;
    if(!m.done){const e=Math.min(1,m.k/MERGE_SPIN);
      /* glow gathering in the middle and afterimages trailing the two coins */
      const gr=Math.round(rad(t1)*(.4+e*1.1));g.globalAlpha=.15+.35*e;ring(m.x,m.y,gr,tierOf(m.t).c[1]);ring(m.x,m.y,Math.max(1,gr-2),'#fff');g.globalAlpha=1;
      m.tr.forEach((tr,j)=>{const s=coinSpr[m.t];for(let k=tr.length-1;k>=1;k--){g.globalAlpha=(1-k/tr.length)*.45;g.drawImage(s,Math.round(tr[k][0]-s.width/2),Math.round(tr[k][1]-s.height/2))}});g.globalAlpha=1;
      [m.a,m.b].forEach(c=>{const s=coinSpr[c.t];g.drawImage(s,Math.round(c.x-s.width/2),Math.round(c.y-s.height/2));if(e>.6){g.globalAlpha=(e-.6)/.4;const w=whiteSpr(c.t);g.drawImage(w,Math.round(c.x-w.width/2),Math.round(c.y-w.height/2));g.globalAlpha=1}})}
    else{const f=(m.k-MERGE_SPIN)/(MERGE_END-MERGE_SPIN);
      /* white flash, then a ring that races outward */
      if(f<.25){g.globalAlpha=1-f/.25;g.fillStyle='#fff';const fr=Math.round(rad(t1)*(1.4+f*4));disc(m.x,m.y,fr);g.globalAlpha=1}
      g.globalAlpha=1-f;ring(m.x,m.y,Math.round(rad(t1)+f*U*.32),tierOf(t1).c[1]);if(f>.1)ring(m.x,m.y,Math.round(rad(t1)+(f-.1)*U*.22),'#fff');g.globalAlpha=1}}}
function ring(x,y,r,col){g.fillStyle=col;const n=Math.max(8,Math.round(r*6.3));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),1,1)}}
function disc(x,y,r){for(let dy=-r;dy<=r;dy++){const w=Math.round(Math.sqrt(r*r-dy*dy));g.fillRect(Math.round(x-w),Math.round(y+dy),w*2+1,1)}}
/* the bowl grows: every spot has a pad, so it gets bigger and gains new spots */
function growBowl(){const oldU=U,[ocx,ocy]=toPx(.5,.45);resize();const[ncx,ncy]=toPx(.5,.45);growFrom={r:oldU/U,ox:ocx,oy:ocy,nx:ncx,ny:ncy};growT=1;
  const p=pads[pads.length-1];if(p)p.fl=1;for(const q of pads)q.fl=.8;
  banner(`BOWL UPGRADE!<br>ROOM FOR ${slotsAt(bowlL)-S.v.pads} MORE PADS`);SFX.grow();shake=.3;
  for(let i=0;i<50;i++){const an=rnd()*Math.PI*2;parts.push({x:ncx+Math.cos(an)*U*.45,y:ncy+Math.sin(an)*U*.4,vx:Math.cos(an)*U*.5,vy:Math.sin(an)*U*.5,l:.5+rnd()*.4,c:pick(['#ffcf1f','#fff','#c2cbd6'])})}}
function bump(){if(bumpCD>0){SFX.no();return}bumpCD=4;shake=.25;SFX.bump();for(const c of coins)if(!c.lock){c.vy=Math.min(c.vy,0)-U*(1+rnd()*.5);c.vx+=(rnd()-.5)*U}}

/* ---------- goals and the game's flow ---------- */
function reachGoal(){const s=S.v.stage,bonus=Math.round(goalOf(s)*.2);S.v.stage++;S.v.earned=0;S.v.cash+=bonus;SFX.goal();shake=.3;
  banner(`GOAL REACHED!<br>+$${fmtS(bonus)} · STAGE ${S.v.stage}`);buildBg();drawIcons();for(let i=0;i<40;i++)spark(BX0+U*rnd(),BY0+U*.4*rnd(),pick(['#ffd23f','#7ef05e','#fff','#5cbcff']),1.6);S.save();hudText()}
function banner(t){const b=$('#banner');b.innerHTML=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
function loadField(){if(bowlLevel()!==bowlL)resize();coins=[];belt=[];merging=[];floats=[];parts=[];const list=S.v.coins;
  list.forEach((t,i)=>{const ux=.2+rnd()*.6,uy=.25+rnd()*.5;newCoin(Math.max(0,t|0),BX0+ux*U,BY0+uy*U,(rnd()-.5)*U*.4,0)});buildPads()}
function play(){closeMenu();S.v.started=true;S.save();state='play';hud.hidden=false;SND.play(SONG);hudText();
  const away=awaySec;awaySec=0;
  if(away>90){const gain=Math.floor(away*S.v.rate*.5);if(gain>0){state='away';
      menu({html:`<h2>WELCOME BACK</h2><p>Your coins kept bouncing while you were gone.</p><div class="big">+$${fmtS(gain)}</div>`,items:[{t:'COLLECT',fn:()=>{S.v.cash+=gain;S.v.total+=gain;S.save();closeMenu();state='play';hudText()}}]})}}
}
function newGame(){const snd=S.v.sound;Object.assign(S.v,{started:true,cash:20,earned:0,stage:1,coins:[0],pads:1,bought:0,merges:0,total:0,rate:0,top:0});S.v.sound=snd;S.save();
  resize();buildBg();loadField();drawIcons();awaySec=0;sel=1;play()}
const soundItem=()=>({t:'SOUND',v:()=>SOUND_NAMES[S.v.sound],adj:d=>{S.v.sound=(S.v.sound+d+3)%3;SND.mode=S.v.sound;S.save()}});
function pause(){if(state!=='play')return;state='pause';SND.pause(true);
  menu({html:'<h2>PAUSED</h2>',items:[{t:'RESUME',fn:resume},soundItem(),{t:'HOW TO PLAY',fn:()=>how(pause2)},{t:'TITLE',fn:()=>{SND.pause(false);title()}}],back:resume})}
function pause2(){state='play';pause()}
function resume(){closeMenu();state='play';SND.pause(false)}
function title(){state='title';SND.stop();hud.hidden=true;if(PANEL)PANEL.clear();
  const items=S.v.started?[{t:'CONTINUE',fn:play},{t:'NEW GAME',fn:confirmNew}]:[{t:'PLAY',fn:newGame}];
  menu({cls:'title',html:'<h1 class="logo"><b>BOUNCY</b><b>BANK</b></h1><p>Bounce coins off the pads. Every hit pays.</p>',
    items:items.concat([soundItem(),{t:'HOW TO PLAY',fn:()=>how(title)}]),
    foot:S.v.started?`STAGE ${S.v.stage} · $${fmtS(S.v.cash)} · EARNED $${fmtS(S.v.total)}`:''})}
function confirmNew(){menu({html:'<h2>START OVER?</h2><p>Your coins, pads and money will be gone.</p>',items:[{t:'KEEP PLAYING',fn:title},{t:'START OVER',fn:newGame}],back:title})}
function how(back){menu({html:'<h2>HOW TO PLAY</h2><p>Coins bounce around the bowl. Each time one hits a striped pad, you earn its value.</p><p class="keys"><b>ADD PAD</b> another pad in the bowl<br><b>ADD COIN</b> a new coin down the belt<br><b>MERGE</b> two alike coins into one worth 3×</p><p class="keys"><b>◀ ▶</b> choose &nbsp; <b>A</b> buy (hold for more)<br><b>B</b> bump the bowl &nbsp; <b>START</b> pause</p>',
  items:[{t:'BACK',fn:back}],back})}

/* ---------- the HUD and the second screen ---------- */
let lastHud='';
function hudText(){const goal=goalOf(S.v.stage),e=Math.min(S.v.earned,goal);$('#goalFill').style.width=(e/goal*100).toFixed(1)+'%';
  $('#goalTxt').textContent=fmtS(e)+' / '+fmtS(goal);$('#cashTxt').textContent=fmtS(S.v.cash);$('#stageTag').textContent='STAGE '+S.v.stage;
  $$('.card').forEach((c,i)=>{const o=offer(KINDS[i]);c.classList.toggle('off',!o.ok);c.classList.toggle('hot',i===sel);const p=$('.price',c);if(p.textContent!==o.price)p.textContent=o.price});
  drawMergeIcon();
  let tip='REACH THE GOAL!';if(S.v.total<1)tip='COINS PAY WHEN THEY HIT A PAD';else if(S.v.pads<2&&offer('pad').ok)tip='ADD A PAD!';else if(S.v.pads===slotsAt(bowlL)-1&&offer('pad').ok)tip='ONE MORE PAD AND THE BOWL GROWS!';
  else if(S.v.bought<3&&offer('coin').ok)tip='ADD MORE COINS!';else if(merging.length)tip='MERGING!';$('#tip').textContent=tip;
  if(PANEL){const rows=[['STAGE',S.v.stage],['PER SEC','$'+fmtS(S.v.rate)],['COINS',count()],['PADS',S.v.pads+' / '+slotsAt(bowlL)],['BOWL','SIZE '+bowlL],['BEST COIN',tierOf(S.v.top).n]],k=JSON.stringify(rows);if(k!==lastHud){lastHud=k;PANEL.rows(rows)}}}

/* ---------- buttons ---------- */
const moveSel=d=>{sel=(sel+d+3)%3;SND.ui.tick();hudText()};
onBtn=(b,d)=>{if(M){if(d)menuInput(b);return}
  if(b==='a')aHeld=d?.42:0;
  if(!d||state!=='play')return;
  if(b==='start'){pause();return}
  if(b==='left'||(b==='up'&&!port))moveSel(-1);else if(b==='right'||(b==='down'&&!port))moveSel(1);
  else if(b==='a')buy(KINDS[sel]);else if(b==='b')bump();else if(b==='select')moveSel(1)};
$$('.card').forEach((c,i)=>c.addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state!=='play')return;sel=i;buy(KINDS[i])}));
cv.addEventListener('pointerdown',()=>{SND.unlock();if(state==='play'&&!M)bump()});

/* ---------- one step of time ---------- */
function step(dt){T+=dt;if(shake>0)shake-=dt;if(bumpCD>0)bumpCD-=dt;
  let n=Math.ceil(dt/(1/240));const h=dt/n;for(let i=0;i<n;i++)physics(h);
  stepBelt(dt);stepMerges(dt);
  for(const p of pads)if(p.fl>0)p.fl-=dt*5;if(growT>0)growT=Math.max(0,growT-dt/.8);
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=G*.6*dt}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;f.y-=dt*16*(1-f.t);if(f.t>=1)floats.splice(i,1)}
  if(state==='play'){rateT+=dt;if(rateT>=1){S.v.rate=S.v.rate*.85+rateAcc/rateT*.15;rateAcc=0;rateT=0}
    saveT+=dt;if(saveT>6){saveT=0;syncCoins();S.save()}
    if(aHeld>0&&held.a){aHeld-=dt;if(aHeld<=0){aHeld=.14;buy(KINDS[sel],true)}}}}

/* ---------- drawing ---------- */
function drawMachine(){const bg=beltGeom(),h=bg.h,mw=Math.round(U*.17),mh=Math.round(U*.15),mx=Math.round(bg.x0-mw+2),my=Math.round(bg.y-mh*.55);
  const r=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(hh))};
  /* belt */
  r(bg.x0-1,bg.y-h/2-1,bg.x1-bg.x0+3,h+2,'#141826');r(bg.x0,bg.y-h/2,bg.x1-bg.x0+1,h,'#c9d3dd');r(bg.x0+1,bg.y-h/2+1,bg.x1-bg.x0-1,h-2,'#2a2f3a');
  const off=(T*U*.45)%8;for(let x=bg.x0+1-8+off;x<bg.x1;x+=8){const a=Math.max(bg.x0+1,x),b=Math.min(bg.x1,x+4);if(b>a)r(a,bg.y-h/2+1,b-a,h-2,'#4a5060')}
  for(const x of[bg.x0+U*.02,bg.x0+(bg.x1-bg.x0)*.45,bg.x1-2])r(x,bg.y+h/2-2,2,1,'#ffcf1f');
  /* machine */
  const tb=Math.round(mw*.62);r(mx+(mw-tb)/2-1,my-tb,tb+2,tb+1,'#141826');r(mx+(mw-tb)/2,my-tb+1,tb,tb,'#7d8796');r(mx+(mw-tb)/2+1,my-tb+2,tb-2,1,'#b9c3cd');
  const bx=mx+mw/2,by=my-tb/2;g.fillStyle='#ffcf1f';[[0,-3],[-1,-2],[-1,-1],[-2,0],[-1,0],[0,0],[1,0],[0,1],[0,2],[-1,3]].forEach(([dx,dy])=>g.fillRect(Math.round(bx+dx),Math.round(by+dy),1,1));
  r(mx-1,my-1,mw+2,mh+2,'#141826');r(mx,my,mw,mh,'#9aa4b2');r(mx,my,mw,2,'#d7dee6');r(mx,my+mh*.32,mw,1,'#5c6575');r(mx+mw-2,my,2,mh,'#ffcf1f');
  const lights=['#ff3a3a','#ffd23f','#5aef5a'];lights.forEach((c,i)=>r(mx+3+i*3,my+3,2,2,(Math.floor(T*3)+i)%3===0?'#fff':c));
  r(mx+3,my+mh*.5,mw-7,mh*.36,'#3a404c');for(let x=mx+4;x<mx+mw-5;x+=2)r(x,my+mh*.5+1,1,mh*.36-2,'#1d2028');
  for(const b of belt){const s=coinSpr[b.t];g.drawImage(s,Math.round(bg.x0+b.x-s.width/2),Math.round(bg.y-h/2-rad(b.t)-s.height/2))}}
function drawGlass(){const bg=beltGeom();for(const s of glass){const x=Math.round(s.ax);for(let y=Math.round(s.ay)-1;y>TOPY;y--){if(Math.abs(y-bg.y)<=bg.h/2+1)continue;
      g.fillStyle=(y+Math.floor(T*12))%11===0?'rgba(220,240,255,.45)':'rgba(170,210,255,.16)';g.fillRect(x,y,1,1);g.fillStyle='rgba(170,210,255,.07)';g.fillRect(x+s.nx,y,1,1)}}}
function draw(){g.drawImage(bgC,0,0);const sx=shake>0?Math.round((rnd()-.5)*3):0,sy=shake>0?Math.round((rnd()-.5)*2):0;g.save();g.translate(sx,sy);
  /* while the bowl grows, everything in it is drawn from its old size up to the new one */
  if(growT>0&&growFrom){const e=1-growT,k=1-Math.pow(1-e,3),r=growFrom.r,sc=lerp(r,1,k),tx=(1-k)*(growFrom.ox-growFrom.nx*r),ty=(1-k)*(growFrom.oy-growFrom.ny*r);g.transform(sc,0,0,sc,tx,ty)}
  drawMachine();drawGlass();g.drawImage(bowlC,0,0);
  for(let i=0;i<pads.length;i++){g.drawImage(padSpr[i],0,0);const p=pads[i];if(p.fl>0){g.globalAlpha=Math.min(1,p.fl)*.8;g.strokeStyle='#fff';g.lineWidth=PT*2;g.beginPath();g.moveTo(p.ax,p.ay);g.lineTo(p.bx,p.by);g.stroke();g.globalAlpha=1}}
  for(const c of coins){if(c.lock)continue;const s=coinSpr[c.t];
    if(c.pop>0){const q=1-c.pop,sc=1+Math.exp(-q*5)*Math.cos(q*14)*.7,w=Math.max(1,Math.round(s.width*sc)),h=Math.max(1,Math.round(s.height*(2-sc)*.5+s.height*sc*.5));
      g.drawImage(s,Math.round(c.x-w/2),Math.round(c.y-h/2),w,h);if(c.pop>.7){g.globalAlpha=(c.pop-.7)/.3;g.drawImage(whiteSpr(c.t),Math.round(c.x-w/2),Math.round(c.y-h/2),w,h);g.globalAlpha=1}continue}
    g.drawImage(s,Math.round(c.x-s.width/2),Math.round(c.y-s.height/2));
    if(c.t>=4&&((T*2+c.x*.1)%3)<.18){g.fillStyle='#fff';const a=Math.round(c.x-c.r*.4),b2=Math.round(c.y-c.r*.4);g.fillRect(a-1,b2,3,1);g.fillRect(a,b2-1,1,3)}}
  drawMerges();
  for(const p of parts){g.fillStyle=p.c;g.globalAlpha=Math.min(1,p.l*4);g.fillRect(Math.round(p.x),Math.round(p.y),1,1)}g.globalAlpha=1;
  for(const f of floats){g.globalAlpha=f.t<.7?1:(1-f.t)/.3;ptext(f.x,f.y,f.s,f.c)}g.globalAlpha=1;
  g.restore();
  if(state==='play'&&bumpCD>0){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(BX0+U*.4,BY0+U*.9+TH+3,Math.round(U*.2*bumpCD/4),1)}}

let last=performance.now(),hudT=0;
function frame(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;step(dt);draw();hudT-=dt;if(hudT<=0&&state==='play'){hudT=.1;hudText()}requestAnimationFrame(frame)}
addEventListener('resize',()=>{resize();draw()});
addEventListener('visibilitychange',()=>{if(document.hidden){syncCoins();S.save();if(state==='play')pause()}});
addEventListener('pagehide',()=>{syncCoins();S.save()});
hookConsole('bouncybank','Bouncy Bank',S,{async home(){syncCoins();S.save();try{await S.flush()}catch(e){}return true}});
resize();loadField();title();requestAnimationFrame(frame);
S.init(()=>{SND.mode=S.v.sound;readAway();buildBg();loadField();if(state==='title')title()});
window.__bb={get state(){return state},get coins(){return coins},get belt(){return belt},get pads(){return pads},S,step,draw,title,addCoin:(t,ux,uy)=>newCoin(t,ux,uy,0,0),play,newGame,buy,bump,btnSet,offer,hudText,resize,
  get bowlL(){return bowlL},growBowl,
  art(sc){artSC=sc||0;state='art';hud.hidden=true;closeMenu();resize()}};
