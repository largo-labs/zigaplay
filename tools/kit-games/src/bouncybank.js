/* =====================================================================================================
   BOUNCY BANK: coins bounce around a steel bowl. Every time a coin hits one of the striped pads it pays out
   its value. Spend the money on more pads, more coins, and on merging two coins into one worth three times as much.
   Reach each stage's goal for a bonus and a bigger coin multiplier. Fill every pad spot and the bowl grows, with room for more pads.
   Swipe right for the egg room: roll eggs that hatch conveyors and droppers, each multiplying the coins by its rarity.
   Rebirth turns the money you hold into gems; gems multiply your money and buy lasting upgrades in the gem shop. Everything is drawn on one small canvas scaled up in
   whole steps; the goal bar, the money and the shop cards are text on top.
   ===================================================================================================== */
const S=makeSave('bouncybank',()=>({v:1,sound:2,started:false,cash:20,earned:0,stage:1,coins:[0],pads:1,bought:0,merges:0,total:0,rate:0,top:0,items:{b:[0,0,0,0,0,0],d:[0,0,0,0,0,0]},eggs:0,luck:0,pending:[],hatched:0,equip:-1,gems:0,rebirths:0,shop:{pad:0,cash:0,tier:0,luck:0,egg:0},savedAt:0}));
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
const newTier=()=>Math.floor((S.v.stage-1)/3)+S.v.shop.tier;
/* ---------- eggs: each hatches a conveyor or a dropper; its rarity sets how much it multiplies the coins ---------- */
const RAR=[{n:'COMMON',c:'#b8c0cc'},{n:'UNCOMMON',c:'#5fd35f'},{n:'RARE',c:'#4aa8ff'},{n:'EPIC',c:'#b46cff'},{n:'LEGENDARY',c:'#ffb02e'},{n:'MYTHIC',c:'#ff4fd8'}];
const ITEMS={b:{t:'CONVEYOR',names:['Rusty Belt','Steel Belt','Turbo Belt','Neon Belt','Golden Belt','Cosmic Belt'],bonus:[.1,.25,.6,1.5,4,10]},
  d:{t:'DROPPER',names:['Tin Dropper','Brass Dropper','Chrome Dropper','Plasma Dropper','Royal Dropper','Star Dropper'],bonus:[.15,.35,.8,2,5,12]}};
const BASEW=[60,25,10,4,.9,.1];
/* luck makes every rarer tier more likely, the rarest the most */
function odds(){const L=S.v.luck+S.v.shop.luck,w=BASEW.map((b,r)=>b*Math.pow(1+.45*L,r)),t=w.reduce((a,b)=>a+b,0);return w.map(v=>v/t)}
const eggCost=()=>Math.round(150*Math.pow(1.42,S.v.eggs)*Math.pow(.85,S.v.shop.egg)),luckCost=()=>Math.round(500*Math.pow(3.2,S.v.luck));
const stageMult=()=>Math.pow(1.5,S.v.stage-1),itemSum=k=>S.v.items[k].reduce((a,n,r)=>a+n*ITEMS[k].bonus[r],0);
/* only the equipped conveyor counts (one conveyor, on the coin belt); droppers all add up */
const convBonus=()=>S.v.equip>=0?ITEMS.b.bonus[S.v.equip]:0,gemMult=()=>1+.1*S.v.gems,padPower=()=>1+.25*S.v.shop.pad;
const mult=()=>stageMult()*(1+convBonus())*(1+itemSum('d'))*gemMult()*padPower();
/* ---------- rebirth: the money you hold becomes gems, and a fresh run starts ---------- */
const rebirthGems=()=>Math.floor(Math.sqrt(Math.max(0,S.v.cash)/1e4));
const SHOP=[{id:'pad',n:'PAD POWER',d:'+25% coins from every pad hit',base:3},{id:'cash',n:'HEAD START',d:'start each run with more money',base:2},
  {id:'tier',n:'BETTER COINS',d:'new coins come out a tier higher',base:8},{id:'luck',n:'EGG LUCK',d:'+1 luck on every egg',base:4},{id:'egg',n:'CHEAP EGGS',d:'eggs cost 15% less',base:3}];
const shopCost=it=>Math.round(it.base*Math.pow(2,S.v.shop[it.id])),startCash=()=>S.v.shop.cash?Math.round(100*Math.pow(5,S.v.shop.cash)):20;
function rollEgg(){const o=odds();let x=rnd(),r=0;while(r<5&&x>=o[r]){x-=o[r];r++}return[rnd()<.5?'b':'d',r]}
const fmtM=x=>x<10?x.toFixed(2).replace(/\.?0+$/,''):x<1000?x.toFixed(1).replace(/\.0$/,''):fmtS(x);
const pct=v=>v*100<1000?Math.round(v*100)+'%':fmtS(v*100)+'%',pctO=v=>{const q=v*100;return(q>=10?Math.round(q):q>=1?q.toFixed(1):q.toFixed(2))+'%'};
const fmtS=n=>{n=Math.floor(n);if(n<10000)return String(n);if(n>=1e18){const e=Math.floor(Math.log10(n));return(n/Math.pow(10,e)).toFixed(1)+'e'+e}
  const u=['K','M','B','T','Q'];let i=-1;while(n>=1000&&i<u.length-1){n/=1000;i++}return(n<100?n.toFixed(1).replace(/\.0$/,''):Math.floor(n))+u[i]};
/* stage colours for the wall behind the bowl */
const THEMES=[['#2a4a8c','#13234a','#0a1430'],['#1f6a78','#0f3440','#071a22'],['#5a3a8c','#2a1a4a','#140a26'],['#7a3a2a','#3e1a14','#1e0a08'],['#2f6e3c','#15361c','#08180c'],['#6a5a1c','#352c0c','#181404']];

/* ---------- a tiny pixel font for the money that pops off the pads ---------- */
const GLYPH={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111',
  '6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','+':'000010111010000','$':'011110010011110','.':'000000000000010',
  'K':'101101110101101','M':'101111111101101','B':'110101110101110','T':'111010010010010','Q':'111101101111001','x':'000101010101000','e':'000111111100111'};
const txtCache=new Map();
function ptext(x,y,s,col,sh){const key=s+col+(sh||'');let c=txtCache.get(key);
  if(!c){if(txtCache.size>150){for(const v of txtCache.values())v.width=0;txtCache.clear()}c=mkCanvas(s.length*4+1,7);ptextRaw(1+(s.length*4-1)/2,1,s,col,sh,c.getContext('2d'));txtCache.set(key,c)}
  g.drawImage(c,Math.round(x-(s.length*4-1)/2)-1,Math.round(y)-1)}
function ptextRaw(x,y,s,col,sh,q){x=Math.round(x-(s.length*4-1)/2);y=Math.round(y);for(const pass of[0,1]){q.fillStyle=pass?col:(sh||'#06120a');
    for(let i=0;i<s.length;i++){const gl=GLYPH[s[i]];if(!gl)continue;for(let k=0;k<15;k++)if(gl[k]==='1'){const px=x+i*4+k%3,py=y+(k/3|0);if(pass)q.fillRect(px,py,1,1);else q.fillRect(px-1,py-1,3,3)}}}}

let SC=2,VW=150,VH=200,port=true,U=120,BX0=0,BY0=0,TH=4,PT=1.5,TOPY=24,R0=4,G=0,KICK=0;
let segs=[],pads=[],coins=[],belt=[],merging=[],floats=[],parts=[],bgC=null,bowlC=null,padSpr=[];
let artSC=0,multC=1,room=0,roomP=0,dragDX=0,libOpen=false,eggQ=[],reveal=null,eggParts=[],E={es:10,shk:0},EA={x:0,y:0,w:100,h:100},bg2C=null,state='title',T=0,shake=0,bumpCD=0,sel=1,rateAcc=0,rateT=0,saveT=0,aHeld=0,lastTop=0,demo=false;
const PTS=[[.30,0],[.04,.26],[.04,.58],[.32,.90],[.68,.90],[.96,.58],[.96,.26],[.70,0]];
/* pad spots: each wall is cut into pieces, more pieces for every size the bowl grows; the lowest spots fill first */
const BASE=[1,2,2,1,2,2,1],slotsAt=L=>11+7*(L-1);
const bowlLevel=()=>{let L=1;while(S.v.pads>=slotsAt(L))L++;return L};
function slotList(L){const out=[];BASE.forEach((b,si)=>{const n=b+L-1,[ax,ay]=PTS[si],[bx,by]=PTS[si+1];for(let j=0;j<n;j++){const t0=j/n+(j?.03:.07),t1=(j+1)/n-(j<n-1?.03:.07);
    out.push({si,t0,t1,my:ay+(by-ay)*(t0+t1)/2,mx:ax+(bx-ax)*(t0+t1)/2})}});
  return out.sort((p,q)=>(q.my-p.my)||(Math.abs(p.mx-.5)-Math.abs(q.mx-.5))||(p.mx-q.mx))}
/* how big the bowl is on screen for each size; the coins get smaller every time it grows, so there is more room for them */
const sizeF=L=>Math.min(1,.7+.075*(L-1)),coinF=L=>Math.max(.4,Math.pow(.88,L-1));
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
  roll(){SND.noise(.08,{lp:700,vol:.2});SND.tone(196,.08,{type:'square',vol:.07});SND.tone(392,.06,{vol:.05,at:.08})},
  luck(){[523,784,1047,1568].forEach((f,i)=>SND.tone(f,.1,{vol:.06,at:i*.06,type:'triangle'}))},
  wob(){SND.tone(300+rnd()*80,.03,{type:'triangle',vol:.05})},crack(){SND.noise(.06,{hp:2500,vol:.12})},
  hatch(r){SND.noise(.15,{hp:1500,vol:.15});const sc=[523,659,784,1047,1319,1568,2093];for(let i=0;i<=r+2;i++)SND.tone(sc[i],.14,{vol:.07,at:.08+i*.08,type:r>=4?'square':'triangle'});if(r>=4)SND.noise(.6,{hp:5000,vol:.06,at:.3})},
  whoosh(){SND.noise(.18,{hp:900,vol:.06})},
  rebirth(){SND.noise(.8,{hp:3000,vol:.08});[262,392,523,659,784,1047,1319,1568,2093].forEach((f,i)=>SND.tone(f,.22,{vol:.07,at:i*.08,type:'triangle'}))},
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
  TOPY=34;let ax,ay,aw,ah;
  const cw=44,goalW=Math.min(96,VW-cw-14);place('goal',4+Math.max(0,(VW-cw-12-goalW)/2),3,goalW);place('cash',VW-cw-4,6,cw);
  if(port){const sh=Math.min(54,Math.max(44,Math.round(VH*.2))),sy=VH-sh-4;const shop=$('#shop');place(shop,4,sy,VW-8,sh);shop.style.gridTemplateColumns='1fr 1fr 1fr';shop.style.gridTemplateRows='1fr';
    place('tip',4,sy-10,VW-8);place('dots',4,sy-16,VW-8);ax=4;ay=TOPY;aw=VW-8;ah=sy-12-TOPY}
  else{const sw=Math.min(62,Math.max(50,Math.round(VW*.26))),sx=VW-sw-4,sh=VH-TOPY-6;const shop=$('#shop');place(shop,sx,TOPY,sw,sh);shop.style.gridTemplateColumns='1fr';shop.style.gridTemplateRows='1fr 1fr 1fr';
    place('tip',4,VH-10,sx-8);place('dots',4,VH-15,sx-8);ax=4;ay=TOPY;aw=sx-8;ah=VH-TOPY-12}
  if(artSC){ax=4;ay=4;aw=VW-8;ah=VH-6;TOPY=0}
  place('stageTag',VW-74,26,70);place('rebirth',4,23,64,9);place('gear',70,23,9,9);$('#stageTag').style.textAlign='right';
  const Umax=Math.floor(Math.min((aw-4)/1.08,(ah-6)/1.27));bowlL=bowlLevel();U=Math.floor(Umax*sizeF(bowlL));
  TH=Math.max(3,Math.round(Umax*.032*Math.max(.8,sizeF(bowlL))));PT=Math.max(1.5,Math.round(Umax*.012*2)/2);R0=Math.max(3.5,Umax*.034)*coinF(bowlL);if(R0<2.2)R0=2.2;
  BX0=Math.round(ax+(aw-U)/2);BY0=Math.round(ay+(ah-U*1.24)/2+U*.31);G=2.5*U;KICK=Math.sqrt(2*G*U*.5);
  place('banner',ax,BY0+U*.3,aw);
  segs=[];const cx=BX0+U*.5,cy=BY0+U*.5;
  for(let i=0;i<PTS.length-1;i++){const[ax2,ay2]=toPx(...PTS[i]),[bx,by]=toPx(...PTS[i+1]);const dx=bx-ax2,dy=by-ay2,L=Math.hypot(dx,dy);let nx=-dy/L,ny=dx/L;
    if((cx-ax2)*nx+(cy-ay2)*ny<0){nx=-nx;ny=-ny}segs.push({ax:ax2,ay:ay2,bx,by,nx,ny,L,th:TH})}
  /* glass walls rise from the arms' tips to the top, so no coin can leave the bowl */
  const[lx,ly]=toPx(.30,0),[rx2]=toPx(.70,0);glass=[{ax:lx,ay:ly,bx:lx,by:TOPY-40,nx:1,ny:0,th:1},{ax:rx2,ay:ly,bx:rx2,by:TOPY-40,nx:-1,ny:0,th:1}];
  buildPads();sprCache={};whiteCache={};buildBg();buildBowl();layoutEggs(ax,ay,aw,ah);
  coins.forEach((c,i)=>{c.r=rad(c.t);c.x=BX0+old[i][0]*U;c.y=BY0+old[i][1]*U;c.vx=old[i][2]*U;c.vy=old[i][3]*U});
  drawIcons()}
const rad=t=>R0*(1+.07*Math.min(t,10));
function buildPads(){pads=[];const sl=slotList(bowlL);for(let i=0;i<Math.min(S.v.pads,sl.length);i++){const{si,t0,t1}=sl[i],s=segs[si],off=TH+PT+1;
    pads.push({ax:s.ax+(s.bx-s.ax)*t0+s.nx*off,ay:s.ay+(s.by-s.ay)*t0+s.ny*off,bx:s.ax+(s.bx-s.ax)*t1+s.nx*off,by:s.ay+(s.by-s.ay)*t1+s.ny*off,nx:s.nx,ny:s.ny,th:PT,fl:0,i})}
  for(const p of pads){p.minx=Math.min(p.ax,p.bx)-PT;p.maxx=Math.max(p.ax,p.bx)+PT;p.miny=Math.min(p.ay,p.by)-PT;p.maxy=Math.max(p.ay,p.by)+PT}
  buildPadLayer()}
/* draw a shape on a scratch canvas, then make every pixel fully on or off so the art stays crisp when scaled up */
const LAYERS={};function layer(id){let c=LAYERS[id];if(!c)c=LAYERS[id]=mkCanvas(VW,VH);if(c.width!==VW||c.height!==VH){c.width=VW;c.height=VH}else c.getContext('2d').clearRect(0,0,VW,VH);return c}
function crisp(fn){const c=layer('scratch'),x=c.getContext('2d');fn(x);const d=x.getImageData(0,0,VW,VH),a=d.data;for(let i=3;i<a.length;i+=4)a[i]=a[i]>110?255:0;x.putImageData(d,0,0);return c}
function offsetLine(d){const P=PTS.map(p=>toPx(...p)),out=[];for(let i=0;i<P.length;i++){const a=segs[Math.max(0,i-1)],b=segs[Math.min(segs.length-1,i)];
    let mx=a.nx+b.nx,my=a.ny+b.ny;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;const k=d/Math.max(.4,mx*a.nx+my*a.ny);out.push([P[i][0]+mx*k,P[i][1]+my*k])}return out}
function strokePoly(x,P,w,col){x.strokeStyle=col;x.lineWidth=w;x.lineJoin='miter';x.lineCap='round';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}
function buildBowl(){bowlC=layer('bowl');const b=bowlC.getContext('2d'),P=PTS.map(p=>toPx(...p));
  {const bg=beltGeom();for(const s of glass){const x=Math.round(s.ax);for(let y=Math.round(s.ay)-1;y>TOPY;y--){if(Math.abs(y-bg.y)<=bg.h/2+1)continue;
      b.fillStyle=y%11===0?'rgba(220,240,255,.4)':'rgba(170,210,255,.16)';b.fillRect(x,y,1,1);b.fillStyle='rgba(170,210,255,.07)';b.fillRect(x+s.nx,y,1,1)}}}
  b.drawImage(crisp(x=>strokePoly(x,P,TH*2+2,'#141826')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,P,TH*2,'#8a94a2')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,offsetLine(-TH*.55),TH*.8,'#5c6575')),0,0);
  b.drawImage(crisp(x=>strokePoly(x,offsetLine(TH*.5),Math.max(1.2,TH*.55),'#c2cbd6')),0,0);
  /* light caps on the arms' tips, seams at the bottom corners, and bolts */
  b.drawImage(crisp(x=>{for(const[i,j]of[[0,1],[7,6]]){const[ax2,ay2]=P[i],[bx,by]=P[j],L=Math.hypot(bx-ax2,by-ay2);strokePoly(x,[[ax2,ay2],[ax2+(bx-ax2)/L*U*.1,ay2+(by-ay2)/L*U*.1]],TH*2-1,'#c9d3dd')}}),0,0);
  b.fillStyle='#2e3442';for(const i of[3,4]){const s=segs[3],[px,py]=P[i];const dx=i===3?1:-1;b.fillRect(Math.round(px+dx*U*.04),Math.round(py-TH),1,TH*2)}
  for(const[ux,uy]of[[.12,.15],[.88,.15],[.5,.90]]){const[px,py]=toPx(ux,uy);const s=ux<.3?segs[0]:ux>.7?segs[6]:segs[3];b.fillStyle='#262b36';b.fillRect(Math.round(px-s.nx*TH*.6)-1,Math.round(py-s.ny*TH*.6)-1,2,2)}}
let padC=null;function buildPadLayer(){padC=layer('pads');const x=padC.getContext('2d'),d=x.createImageData(VW,VH);for(const p of pads)padInto(d.data,p);x.putImageData(d,0,0)}
function padInto(a,p){const dx=p.bx-p.ax,dy=p.by-p.ay,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
  const x0=Math.floor(Math.min(p.ax,p.bx)-6),x1=Math.ceil(Math.max(p.ax,p.bx)+6),y0=Math.floor(Math.min(p.ay,p.by)-6),y1=Math.ceil(Math.max(p.ay,p.by)+6);
  const put=(X,Y,h)=>{if(X<0||Y<0||X>=VW||Y>=VH)return;const k=(Y*VW+X)*4;a[k]=parseInt(h.substr(1,2),16);a[k+1]=parseInt(h.substr(3,2),16);a[k+2]=parseInt(h.substr(5,2),16);a[k+3]=255};
  for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const rx=X+.5-p.ax,ry=Y+.5-p.ay,u=rx*ux+ry*uy,v=rx*p.nx+ry*p.ny;
    if(u>=0&&u<=L&&Math.abs(v)<=PT+.25){const edge=v<-PT+.75?'#2a2a20':v>PT-.75?'#fff2a0':null;put(X,Y,edge||((Math.floor((u+v*1.2)/3)&1)?'#1e1e24':'#ffcf1f'))}
    else if(v<-PT&&v>-PT-1.6&&(Math.abs(u-L*.5)<1.2||(L>U*.25&&(Math.abs(u-L*.18)<1||Math.abs(u-L*.82)<1))))put(X,Y,'#3a404c')}}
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
function buildBg(){bgC=layer('bg');const b=bgC.getContext('2d'),th=THEMES[(S.v.stage-1)%THEMES.length];
  const gr=b.createRadialGradient(VW*.5,VH*.42,10,VW*.5,VH*.5,Math.max(VW,VH)*.75);gr.addColorStop(0,th[0]);gr.addColorStop(.55,th[1]);gr.addColorStop(1,th[2]);b.fillStyle=gr;b.fillRect(0,0,VW,VH);
  let sd=S.v.stage*97+13;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<9;i++){const w=20+r()*50|0,h=20+r()*60|0,x=r()*(VW-w)|0,y=r()*(VH-h)|0;b.fillStyle='rgba(0,0,0,.22)';b.fillRect(x+1,y+1,w,h);b.fillStyle='rgba(255,255,255,.05)';b.fillRect(x,y,w,1);b.fillRect(x,y,1,h);
    b.fillStyle='rgba(0,0,0,.18)';b.fillRect(x,y+h-1,w,1);b.fillRect(x+w-1,y,1,h);b.fillStyle='rgba(0,0,0,.35)';for(const[px,py]of[[3,3],[w-5,3],[3,h-5],[w-5,h-5]])b.fillRect(x+px,y+py,2,2)}
  for(let i=0;i<4;i++){const x=r()*VW|0;b.fillStyle='rgba(0,0,0,.16)';b.fillRect(x,0,1,VH)}}
/* the little pictures on the shop cards and next to the money */
function drawIcons(){const cards=$$('.card canvas');const titles=room?['ROLL EGG','LUCK UP','LIBRARY']:['ADD PAD','ADD COIN','MERGE'];$$('.card b').forEach((b,i)=>b.textContent=titles[i]);const ci=$('#cashIco').getContext('2d');ci.clearRect(0,0,11,9);
  ci.fillStyle='#0d3a14';ci.fillRect(0,1,11,8);ci.fillStyle='#3fae4a';ci.fillRect(1,2,9,6);ci.fillStyle='#7ef05e';ci.fillRect(1,2,9,1);ci.fillStyle='#bfffa8';ci.fillRect(4,3,3,4);ci.fillStyle='#226b30';ci.fillRect(5,4,1,2);ci.fillStyle='#ffd23f';ci.fillRect(0,0,11,1);
  if(room){eggIcons(cards);return}
  mergeIconT=-2;let x=cards[0].getContext('2d');x.clearRect(0,0,22,12);x.fillStyle='#141826';x.fillRect(1,3,16,5);for(let i=0;i<14;i++){x.fillStyle=((i>>1)&1)?'#1e1e24':'#ffcf1f';x.fillRect(2+i,4,1,3)}x.fillStyle='#3a404c';x.fillRect(8,8,2,3);plus(x);
  x=cards[1].getContext('2d');x.clearRect(0,0,22,12);const s=smallCoin(newTier());if(s)x.drawImage(s,8-s.width/2,6-s.height/2);plus(x);
  drawMergeIcon()}
function plus(x){x.fillStyle='#0c3a10';x.fillRect(15,5,7,7);x.fillStyle='#7ef05e';x.fillRect(16,8,5,1);x.fillRect(18,6,1,5)}
const smallCache={};function smallCoin(t){if(smallCache[t])return smallCache[t];const s=R0;R0=4.6/(1+.07*Math.min(t,10));const c=coinSprite(t);R0=s;return smallCache[t]=c}
let mergeIconT=-2;function drawMergeIcon(force){if(room)return;const t=mergeTier();const show=t<0?0:t;if(!force&&show===mergeIconT)return;mergeIconT=show;const x=$$('.card canvas')[2].getContext('2d');x.clearRect(0,0,22,12);
  const s=smallCoin(show);x.drawImage(s,4-s.width/2+1,6-s.height/2);x.drawImage(s,18-s.width/2-1,6-s.height/2);x.fillStyle='#fff';x.fillRect(9,6,4,1);x.fillRect(10,5,2,3);x.fillRect(11,4,0,0)}

/* ---------- shop ---------- */
function mergeTier(){const n={};let best=-1;for(const c of coins)if(!c.lock){n[c.t]=(n[c.t]||0)+1;if(n[c.t]>=2&&(best<0||c.t<best))best=c.t}return best}
const count=()=>coins.length+belt.length-merging.length;
function offer(k){if(k==='pad'){const p=padCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  if(k==='coin'){const p=coinCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  if(k==='egg'){const p=eggCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  if(k==='luck'){const p=luckCost();return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
  if(k==='lib')return{ok:true,price:'OPEN'};
  const t=mergeTier();if(t<0)return{ok:false,price:merging.length?'…':'—'};const p=mergeCost(t);return{ok:S.v.cash>=p,cost:p,price:'$'+fmtS(p)}}
const KINDS=['pad','coin','merge'],EKINDS=['egg','luck','lib'],kinds=()=>room?EKINDS:KINDS;
function buy(k,quiet){if(k==='lib'){if(!quiet)openLib();return false}const o=offer(k),card=$$('.card')[Math.max(0,kinds().indexOf(k))];
  if(!o.ok){if(!quiet){SFX.no();card.classList.remove('no');void card.offsetWidth;card.classList.add('no')}return false}
  S.v.cash-=o.cost;card.classList.remove('buy');void card.offsetWidth;card.classList.add('buy');
  if(k==='pad'){S.v.pads++;if(bowlLevel()>bowlL)growBowl();else{buildPads();const p=pads[pads.length-1];p.fl=1;for(let i=0;i<14;i++)spark((p.ax+p.bx)/2,(p.ay+p.by)/2,i%2?'#ffcf1f':'#fff',1.2);SFX.pad()}}
  else if(k==='coin'){S.v.bought++;belt.push({t:newTier(),x:0});SFX.buy()}
  else if(k==='egg'){S.v.eggs++;const[ik,ir]=rollEgg();S.v.pending.push([ik,ir]);const lst=eggQ[eggQ.length-1];eggQ.push({k:ik,r:ir,x:lst?Math.min(0,lst.x-E.es*1.5):0,ph:'ride',t:0});E.shk=.2;
    const rb=$('#rollBtn');rb.classList.remove('push');void rb.offsetWidth;rb.classList.add('push');setTimeout(()=>rb.classList.remove('push'),120);SFX.roll()}
  else if(k==='luck'){S.v.luck++;SFX.luck();const ei=$('#eggInfo');ei.classList.remove('flash');void ei.offsetWidth;ei.classList.add('flash');banner('LUCK UP!<br>RARER EGGS')}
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
function padHit(c,p,x,y){p.fl=1;if(roomP<1){spark(x,y,'#ffe27a',.6);spark(x,y,'#fff',.5)}if(state!=='play')return;
  const v=VAL(c.t)*multC;S.v.cash+=v;S.v.earned+=v;S.v.total+=v;rateAcc+=v;
  if(floats.length<36)floats.push({x:c.x+(rnd()-.5)*4,y:c.y-c.r-3,s:'+$'+fmtS(v),t:0,c:c.t>=4?'#ffd23f':'#7ef05e'});SFX.hit(c.t);
  if(S.v.earned>=goalOf(S.v.stage))reachGoal()}
function spark(x,y,col,sp){if(parts.length>220)return;parts.push({x,y,vx:(rnd()-.5)*U*sp,vy:(rnd()-.8)*U*sp,l:.25+rnd()*.25,c:col})}
function physics(dt){
  for(const c of coins){if(c.lock)continue;c.vy+=G*dt;c.vx*=1-dt*.05;const sp=Math.hypot(c.vx,c.vy),mx=U*3.2;if(sp>mx){c.vx*=mx/sp;c.vy*=mx/sp}c.x+=c.vx*dt;c.y+=c.vy*dt;
    for(const p of pads){if(c.x+c.r<p.minx||c.x-c.r>p.maxx||c.y+c.r<p.miny||c.y-c.r>p.maxy)continue;collide(c,p,true)}for(const s of segs)collide(c,s,false);for(const s of glass)collide(c,s,false);
    if(c.y-c.r<TOPY){c.y=TOPY+c.r;if(c.vy<0)c.vy=-c.vy*.6}}
  const cs=coins.filter(c=>!c.lock).sort((p,q)=>p.x-q.x);let mr=0;for(const c of cs)if(c.r>mr)mr=c.r;
  for(let i=0;i<cs.length;i++){const a=cs[i];for(let j=i+1;j<cs.length;j++){const b=cs[j];
    let dx=b.x-a.x,dy=b.y-a.y;if(dx>mr*2)break;const m=a.r+b.r;if(dx>m||Math.abs(dy)>m)continue;let d=Math.hypot(dx,dy);if(d>=m)continue;if(d<1e-4){dx=1;dy=0;d=1}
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
      if(m.k>=MERGE_SPIN){m.done=true;coins.splice(coins.indexOf(m.a),1);coins.splice(coins.indexOf(m.b),1);const t=Math.max(m.t+1,newTier()),n=newCoin(t,m.x,m.y,(rnd()-.5)*U*.2,-U*.7);n.pop=1;m.n=n;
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
  multC=mult();banner(`GOAL REACHED! +$${fmtS(bonus)}<br>STAGE ${S.v.stage} · COINS ×${fmtM(stageMult())}`);buildBg();drawIcons();for(let i=0;i<40;i++)spark(BX0+U*rnd(),BY0+U*.4*rnd(),pick(['#ffd23f','#7ef05e','#fff','#5cbcff']),1.6);upgradeCoins();S.save();hudText()}
/* when new coins come out a tier better, older coins below it can never be bought again, so they move up to the new tier and can still be merged */
function upgradeCoins(){const t=newTier();let n=0;for(const c of coins)if(c.t<t){if(!c.lock){c.t=t;c.r=rad(t);c.pop=1;for(let k=0;k<8;k++)spark(c.x,c.y,k%2?tierOf(t).c[0]:'#fff',.9)}else c.up=true;n++}
  for(const b of belt)if(b.t<t){b.t=t;n++}if(n){setTimeout(()=>banner(`${n} COIN${n>1?'S':''} UPGRADED<br>TO ${tierOf(t).n}!`),1900);syncCoins();S.save()}}
function banner(t){const b=$('#banner');b.innerHTML=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
function loadField(){multC=mult();if(bowlLevel()!==bowlL)resize();coins=[];belt=[];merging=[];floats=[];parts=[];const list=S.v.coins;
  list.forEach((t,i)=>{const ux=.2+rnd()*.6,uy=.25+rnd()*.5;newCoin(Math.max(newTier(),t|0),BX0+ux*U,BY0+uy*U,(rnd()-.5)*U*.4,0)});buildPads()}
function play(){closeMenu();S.v.started=true;S.save();state='play';hud.hidden=false;SND.play(SONG);hudText();
  const away=awaySec;awaySec=0;
  if(away>90){const gain=Math.floor(away*S.v.rate*.5);if(gain>0){state='away';
      menu({html:`<h2>WELCOME BACK</h2><p>Your coins kept bouncing while you were gone.</p><div class="big">+$${fmtS(gain)}</div>`,items:[{t:'COLLECT',fn:()=>{S.v.cash+=gain;S.v.total+=gain;S.save();closeMenu();state='play';hudText()}}]})}}
}
function newGame(){const snd=S.v.sound;Object.assign(S.v,{started:true,cash:20,earned:0,stage:1,coins:[0],pads:1,bought:0,merges:0,total:0,rate:0,top:0,items:{b:[0,0,0,0,0,0],d:[0,0,0,0,0,0]},eggs:0,luck:0,pending:[],hatched:0,equip:-1,gems:0,rebirths:0,shop:{pad:0,cash:0,tier:0,luck:0,egg:0}});S.v.sound=snd;S.save();
  room=0;roomP=0;resize();buildBg();loadField();spawnEggs();drawIcons();awaySec=0;sel=1;play()}
const soundItem=()=>({t:'SOUND',v:()=>SOUND_NAMES[S.v.sound],adj:d=>{S.v.sound=(S.v.sound+d+3)%3;SND.mode=S.v.sound;S.save()}});
/* settings: the gear button, or START */
function pause(i){if(state!=='play')return;state='pause';SND.pause(true);const le=lastErr();
  menu({html:'<h2>SETTINGS</h2>'+(le?`<p class="small">Last problem: ${le.replace(/[<>&]/g,'')}</p>`:''),i:i||0,
    items:[{t:'RESUME',fn:resume},soundItem(),{t:'REBIRTH · GEM SHOP',fn:()=>{SND.pause(false);closeMenu();state='play';openRebirth()}},{t:'RESET RUN',fn:askReset},{t:'HOW TO PLAY',fn:()=>how(pause2)},{t:'TITLE',fn:()=>{SND.pause(false);title()}}],back:resume})}
function askReset(){menu({html:'<h2>RESET RUN?</h2><p>Money, stage, coins and pads go back to the start of a run.</p><p class="small">Your eggs, luck, gems and gem shop upgrades stay.</p>',
  items:[{t:'KEEP PLAYING',fn:()=>{state='play';pause(3)}},{t:'RESET RUN',fn:()=>{SND.pause(false);resetRun(0)}}],back:()=>{state='play';pause(3)}})}
function pause2(){state='play';pause()}
function resume(){closeMenu();state='play';SND.pause(false)}
function title(){state='title';SND.stop();hud.hidden=true;if(PANEL)PANEL.clear();
  const items=S.v.started?[{t:'CONTINUE',fn:play},{t:'NEW GAME',fn:confirmNew}]:[{t:'PLAY',fn:newGame}];
  menu({cls:'title',html:'<h1 class="logo"><b>BOUNCY</b><b>BANK</b></h1><p>Bounce coins off the pads. Every hit pays.</p>',
    items:items.concat([soundItem(),{t:'HOW TO PLAY',fn:()=>how(title)}]),
    foot:S.v.started?`STAGE ${S.v.stage} · $${fmtS(S.v.cash)} · EARNED $${fmtS(S.v.total)}`:''})}
function confirmNew(){menu({html:'<h2>START OVER?</h2><p>Your coins, pads and money will be gone.</p>',items:[{t:'KEEP PLAYING',fn:title},{t:'START OVER',fn:newGame}],back:title})}
function how(back){menu({html:'<h2>HOW TO PLAY</h2><p>Coins bounce around the bowl. Each time one hits a striped pad, you earn its value.</p><p class="keys"><b>ADD PAD</b> another pad in the bowl<br><b>ADD COIN</b> a new coin down the belt<br><b>MERGE</b> two alike coins into one worth 3×</p><p>Swipe right (or SELECT) for the egg room. Each egg hatches a conveyor or a dropper that multiplies your coins; the rarer, the more. Every stage multiplies them too.</p><p class="keys"><b>◀ ▶</b> choose &nbsp; <b>A</b> buy (hold to keep buying, faster and faster)<br><b>B</b> bump the bowl &nbsp; <b>SELECT</b> switch room &nbsp; <b>START</b> pause</p>',
  items:[{t:'BACK',fn:back}],back})}

/* ---------- rooms: the bowl, and the egg room to its left ---------- */
function goRoom(r){if(r===room||state!=='play')return;room=r;sel=r?0:1;SFX.whoosh();drawIcons();hudText()}
function stepRoom(dt){if(drag&&drag.moved)roomP=clamp(room+dragDX,0,1);else{roomP+=(room-roomP)*Math.min(1,dt*11);if(Math.abs(roomP-room)<.002)roomP=room}}
function roomUI(){const off=Math.round((roomP-1)*VW*SC);$('#eggUI').style.transform=`translateX(${off}px)`;$('#eggUI').style.visibility=roomP>0?'visible':'hidden';
  const t=$('#roomTab'),show=state==='play'&&(roomP===0||roomP===1);t.hidden=!show;if(show){const want=room?'BOWL':'EGGS';if(t.textContent!==want){t.textContent=want;t.className=room?'r':'l';place(t,room?VW-9:0,TOPY+Math.round((EA.h-36)/2)+10,9,36)}}
  $$('#dots i').forEach((d,i)=>d.classList.toggle('on',(roomP>.5?1:0)===1-i))}

/* ---------- the egg room: a machine with a ROLL button, a conveyor, and a heat lamp where eggs hatch ---------- */
function layoutEggs(ax,ay,aw,ah){EA={x:ax,y:ay,w:aw,h:ah};const h=ah;E.es=clamp(Math.round(h*.1),8,22);E.eh=Math.round(E.es*1.3);E.ey=Math.round(ay+h*(port?.6:.7));E.bh=Math.max(5,Math.round(h*.045));
  E.mx=ax+2;E.mw=Math.round(clamp(aw*.3,34,90));E.mb=E.ey+Math.round(h*.1);E.mt=Math.round(Math.max(ay+h*.3,E.mb-E.mw*1.5));E.x0=E.mx+E.mw;E.x1=ax+aw-2;E.hx=Math.round(E.x0+(E.x1-E.x0)*.5);
  E.lampY=Math.round(E.ey-h*.36);E.cab=[E.x1-14,ay+Math.round(h*.04)];
  const d=Math.round(Math.min(E.mw*.62,(E.mb-E.mt)*.5));place('rollBtn',E.mx+Math.round((E.mw-d)/2),E.mt+Math.round((E.mb-E.mt)*.55-d/2),d,d);
  place('eggInfo',ax+2,ay+2,aw-22);if(port)place('reveal',ax+4,E.mb+10,aw-8);else place('reveal',E.x0-6,Math.max(ay+2,E.lampY-Math.round(h*.3)),E.x1-E.x0+8);
  eggSprC=eggSpr(E.es,E.eh);buildBg2()}
const eggCache={};const eggSpr=(w,h)=>eggCache[w+'x'+h]||(eggCache[w+'x'+h]=eggSprite(w,h));
let eggSprC=null;const itemCache={},urlCache={};
function eggSprite(w,h){const c=mkCanvas(w,h),x=c.getContext('2d'),d=x.createImageData(w,h),a=d.data,cx=w/2,cy=h*.56;let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const spots=[];for(let i=0;i<7;i++)spots.push([r()*w,r()*h*.9,.6+r()*.8]);
  for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const ny=(Y+.5-cy)/(Y<cy?cy:h-cy),hw=w/2*Math.sqrt(Math.max(0,1-ny*ny))*(1-.12*Math.max(0,-ny)),dx=X+.5-cx;if(Math.abs(dx)>hw||Math.abs(ny)>1)continue;
    let col=[244,234,210];const edge=hw-Math.abs(dx);if(edge<1||Math.abs(ny)>.93)col=[90,74,48];else if(dx>hw*.35||ny>.6)col=[205,191,158];else if(dx<-hw*.3&&ny<-.2)col=[255,250,240];
    for(const[sx,sy,sr]of spots)if(Math.hypot(X-sx,Y-sy)<sr&&edge>=1)col=[180,154,108];const k=(Y*w+X)*4;a[k]=col[0];a[k+1]=col[1];a[k+2]=col[2];a[k+3]=255}
  x.putImageData(d,0,0);return c}
/* conveyors and droppers, drawn pixel by pixel in their rarity's colour */
function itemSprite(k,r,n){const key=k+r+'_'+n;if(itemCache[key])return itemCache[key];const c=mkCanvas(n,n),x=c.getContext('2d'),d=x.createImageData(n,n),a=d.data;
  const hex=h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)],rc=hex(RAR[r].c),dk=mix(rc,[0,0,0],.5),lt=mix(rc,[255,255,255],.5);
  const put=(X,Y,col)=>{if(X<0||Y<0||X>=n||Y>=n)return;const q=(Y*n+X)*4;a[q]=col[0];a[q+1]=col[1];a[q+2]=col[2];a[q+3]=255};
  const rcAt=X=>r===5?hsl((X/n*300+200)%360,.9,.65):rc;
  for(let Y=0;Y<n;Y++)for(let X=0;X<n;X++){const u=(X+.5)/n,v=(Y+.5)/n;
    if(k==='b'){const top=.38,bot=.66,rr=(bot-top)/2,cy=(top+bot)/2;let inside=v>=top&&v<=bot&&u>=.1+rr*.5&&u<=.9-rr*.5;const cap=Math.min(Math.hypot(u-(.1+rr*.5),v-cy),Math.hypot(u-(.9-rr*.5),v-cy));if(cap<=rr)inside=true;
      if(inside){const edge=v<top+.05||v>bot-.05||(cap>rr-.06&&cap<=rr&&(u<.1+rr*.5||u>.9-rr*.5));let col=edge?[20,24,38]:((Math.floor((u*n+v*n)/2.5)&1)?[40,44,58]:rcAt(X));
        if(!edge&&v<top+.1)col=mix(col,[255,255,255],.35);if(cap<rr*.55&&(u<.25||u>.75))col=v<cy?[220,228,236]:[140,150,164];put(X,Y,col)}
      else if(v>bot&&v<bot+.16&&(Math.abs(u-.28)<.05||Math.abs(u-.72)<.05))put(X,Y,[58,64,76])}
    else{const bx0=.18,bx1=.82,by0=.12,by1=.58;if(u>=bx0&&u<=bx1&&v>=by0&&v<=by1){const edge=u<bx0+.06||u>bx1-.06||v<by0+.06||v>by1-.06;let col=edge?[20,24,38]:v<by0+.14?mix(rcAt(X),[255,255,255],.45):v>by1-.14?dk:rcAt(X);
        if(!edge&&Math.hypot(u-.68,v-.3)<.07)col=[255,255,255];if(!edge&&u>.26&&u<.5&&Math.abs(v-.42)<.035)col=[20,24,38];put(X,Y,col)}
      else if(v>by1&&v<.76&&Math.abs(u-.5)<.2-(v-by1)*.6)put(X,Y,v<by1+.05?[20,24,38]:[96,104,118]);
      else if(Math.hypot(u-.5,v-.86)<.08)put(X,Y,Math.hypot(u-.47,v-.83)<.04?[255,242,160]:[255,201,51])}}
  x.putImageData(d,0,0);return itemCache[key]=c}
function itemURL(k,r){const key=k+r;return urlCache[key]||(urlCache[key]=itemSprite(k,r,16).toDataURL())}
function eggIcons(cards){let x=cards[0].getContext('2d');x.clearRect(0,0,22,12);const e=eggSpr(8,10);x.drawImage(e,5,1);plus(x);
  x=cards[1].getContext('2d');x.clearRect(0,0,22,12);x.fillStyle='#1d5a1a';for(const[dx,dy]of[[0,-3],[-3,0],[3,0],[0,3]]){x.fillRect(8+dx-2,6+dy-2,4,4)}x.fillStyle='#5fd35f';for(const[dx,dy]of[[0,-3],[-3,0],[3,0],[0,3]])x.fillRect(8+dx-1,6+dy-1,3,3);x.fillStyle='#bfffa8';x.fillRect(7,2,1,1);x.fillStyle='#3a2a10';x.fillRect(9,8,1,3);
  x.fillStyle='#fff';x.fillRect(17,3,1,7);x.fillRect(16,4,3,1);x.fillRect(15,5,5,1);
  x=cards[2].getContext('2d');x.clearRect(0,0,22,12);x.fillStyle='#141826';x.fillRect(4,1,15,11);const cols=['#ff4fd8','#ffb02e','#4aa8ff','#5fd35f','#b46cff'];cols.forEach((c,i)=>{x.fillStyle=c;x.fillRect(5+i*3,2+(i%2),2,9-(i%2))});x.fillStyle='#8a6a3a';x.fillRect(4,11,15,1)}
function spawnEggs(){eggQ=(S.v.pending||[]).map((p,i)=>({k:p[0],r:p[1],x:-i*E.es*1.5,ph:'ride',t:0}));reveal=null}
function stepEggs(dt){if(E.shk>0)E.shk-=dt;if(roomP===0)eggParts.length=0;for(let i=eggParts.length-1;i>=0;i--){const p=eggParts[i];p.l-=dt;if(p.l<=0){eggParts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=EA.h*2*dt}
  if(reveal){reveal.t+=dt;if(reveal.t>=2.4)reveal=null}$('#eggInfo').style.opacity=reveal&&reveal.t<2.1?0:1;
  /* the egg conveyor keeps rolling and hatching wherever you are; a hatch you don't see is announced in the bowl room */
  if(state!=='play')return;E.moving=false;const target=E.hx-E.x0,sp=E.es*4.5;
  for(let i=0;i<eggQ.length;i++){const e=eggQ[i];if(e.ph==='ride'){const lim=i?eggQ[i-1].x-E.es*1.5:target,nx=Math.min(e.x+sp*dt,lim,target);if(nx>e.x)E.moving=true;e.x=nx;
      if(i===0&&e.x>=target&&!reveal){e.ph='wob';e.t=0;e.tick=0}}
    else if(e.ph==='wob'){e.t+=dt;e.tick-=dt;if(e.tick<=0){e.tick=e.t>.6?.07:.15;SFX.wob()}if(e.t>.55&&!e.cr){e.cr=1;SFX.crack()}if(e.t>.9&&e.cr<2){e.cr=2;SFX.crack()}if(e.t>=1.25)hatch(e)}}
  if(E.moving)E.belt=(E.belt||0)+sp*dt}
function hatch(e){eggQ.shift();S.v.pending.shift();S.v.items[e.k][e.r]++;S.v.hatched++;const eq=e.k==='b'&&e.r>S.v.equip;if(eq)S.v.equip=e.r;multC=mult();const x=E.hx,y=E.ey-E.bh/2-E.eh/2;
  if(roomP>0)for(let i=0;i<22;i++){const an=rnd()*Math.PI*2,sp=EA.h*(.4+rnd()*.8);eggParts.push({x,y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-EA.h*.5,l:.5+rnd()*.5,c:i%3?'#f4eadc':i%2?'#cdbf9e':RAR[e.r].c,s:rnd()<.4?2:1})}
  reveal=roomP>0?{k:e.k,r:e.r,t:0}:null;const it=ITEMS[e.k],rv=$('#reveal');
  rv.innerHTML=`<i style="color:${RAR[e.r].c}">${RAR[e.r].n} ${it.t}</i><b>${it.names[e.r]}</b><em>${e.k==='b'?(eq?'EQUIPPED! ':'KEPT IN THE LIBRARY · '):''}+${pct(it.bonus[e.r])} COINS · NOW ×${fmtM(multC)}</em>`;rv.classList.remove('go');void rv.offsetWidth;rv.classList.add('go');
  SFX.hatch(e.r);if(room!==1){banner(`<span style="color:${RAR[e.r].c}">${RAR[e.r].n}</span> ${it.names[e.r].toUpperCase()}${e.k==='b'&&eq?' EQUIPPED':''}!<br>COINS ×${fmtM(multC)}`)}else if(e.r>=4){shake=.3;banner(RAR[e.r].n+'!')}syncCoins();S.save();hudText()}
let eggHtml='';function eggHud(){if(room!==1&&roomP===0)return;const o=odds(),h=`<b>LUCK LV ${S.v.luck}</b> · COINS ×${fmtM(multC)}<br>`+o.map((v,r)=>`<span style="color:${RAR[r].c}">${RAR[r].n.slice(0,4)} ${pctO(v)}</span>`).join('');if(h!==eggHtml){eggHtml=h;$('#eggInfo').innerHTML=h}
  const rb=$('#rollBtn');rb.classList.toggle('off',S.v.cash<eggCost());const sp=$('span',rb),pr='$'+fmtS(eggCost());if(sp.textContent!==pr)sp.textContent=pr}
function buildBg2(){bg2C=layer('bg2');const b=bg2C.getContext('2d');const gr=b.createLinearGradient(0,0,0,VH);gr.addColorStop(0,'#2c1f46');gr.addColorStop(.7,'#1a1230');gr.addColorStop(1,'#0e0a1c');b.fillStyle=gr;b.fillRect(0,0,VW,VH);
  b.fillStyle='rgba(255,255,255,.035)';for(let y=0;y<E.ey;y+=9)b.fillRect(0,y,VW,1);b.fillStyle='rgba(0,0,0,.25)';for(let y=4;y<E.ey;y+=9)for(let x=(y/9|0)%2*12;x<VW;x+=24)b.fillRect(x,y,1,5);
  b.fillStyle='#120c20';b.fillRect(0,E.ey+E.bh,VW,VH);b.fillStyle='#2a1f40';b.fillRect(0,E.ey+E.bh,VW,1);
  b.fillStyle='rgba(255,210,63,.12)';for(let x=0;x<VW;x+=10)b.fillRect(x,E.mb+4,5,2)}
function drawEggs(){g.drawImage(bg2C,0,0);const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const wob=eggQ[0]&&eggQ[0].ph==='wob'?eggQ[0]:null;
  /* heat lamp: a cord, the shade and a cone of light that blazes in the egg's colour as it hatches */
  r(E.hx,EA.y-2,1,E.lampY-EA.y+2,'#0a0812');
  g.globalAlpha=wob?.12+.25*wob.t:.08;g.fillStyle=wob?RAR[wob.r].c:'#ffe27a';g.beginPath();g.moveTo(E.hx-4,E.lampY+4);g.lineTo(E.hx+4,E.lampY+4);g.lineTo(E.hx+E.es*1.3,E.ey-E.bh/2);g.lineTo(E.hx-E.es*1.3,E.ey-E.bh/2);g.fill();g.globalAlpha=1;
  r(E.hx-6,E.lampY,13,5,'#141826');r(E.hx-5,E.lampY+1,11,3,'#c94a3a');r(E.hx-5,E.lampY+1,11,1,'#ff8a70');r(E.hx-2,E.lampY+4,5,1,'#fff6c0');
  /* library cabinet, where every hatch ends up */
  const[cx,cy]=E.cab;r(cx-1,cy-1,14,12,'#0a0812');r(cx,cy,12,10,'#6a4a2a');['#ff4fd8','#ffb02e','#4aa8ff','#5fd35f'].forEach((c,i)=>r(cx+1+i*3,cy+1,2,8,c));r(cx,cy+9,12,1,'#3a2a14');
  ptext(cx+6,cy+12,String(S.v.hatched),'#ffd23f');
  /* belt */
  const x0=E.x0,x1=E.x1,ey=E.ey,bh=E.bh;r(x0-1,ey-bh/2-1,x1-x0+2,bh+2,'#0a0812');r(x0,ey-bh/2,x1-x0,bh,'#c9d3dd');r(x0,ey-bh/2+1,x1-x0,bh-2,'#2a2f3a');
  const off=(E.belt||0)%8;for(let x=x0-8+off;x<x1;x+=8){const a=Math.max(x0,x),b=Math.min(x1,x+4);if(b>a)r(a,ey-bh/2+1,b-a,bh-2,'#4a5060')}
  for(let x=x0+3;x<x1;x+=Math.max(10,Math.round((x1-x0)/6)))r(x,ey+bh/2,3,3,'#3a404c');
  /* eggs ride out of the machine's slot */
  for(let i=eggQ.length-1;i>=0;i--){const e=eggQ[i],ex=x0+e.x;if(ex<x0-E.es)continue;const ey2=ey-bh/2-E.eh/2;
    if(e.ph==='wob'){const a=Math.sin(e.t*34)*.22*Math.min(1,e.t*1.6);g.globalAlpha=.25+.3*Math.sin(e.t*20);g.fillStyle=RAR[e.r].c;disc(ex,ey2,Math.round(E.es*.8+e.t*3));g.globalAlpha=1;
      g.save();g.translate(Math.round(ex),Math.round(ey-bh/2));g.rotate(a);g.drawImage(eggSprC,-E.es/2,-E.eh);g.restore();
      if(e.cr){g.fillStyle='#3a2a14';const n=e.cr>1?6:3;let px=ex-E.es/2+2,py=ey2;for(let k=0;k<n;k++){g.fillRect(Math.round(px),Math.round(py),1,1);px+=E.es/(n+1)*1.2;py+=k%2?-1.5:1.5}
        if(e.cr>1){g.fillStyle=RAR[e.r].c;g.fillRect(Math.round(ex-1),Math.round(ey2-1),2,2)}}}
    else g.drawImage(eggSprC,Math.round(ex-E.es/2),Math.round(ey-bh/2-E.eh))}
  drawIncubator();
  /* the hatched thing: rays in its rarity's colour, a pop, then off to the library */
  if(reveal){const t=reveal.t,n=Math.round(E.es*2.2),sx=E.hx,sy=E.lampY-E.es*.2;let x=sx,y=sy,sc=Math.min(1,t/.25);sc=sc<1?sc*1.2:1+Math.exp(-(t-.25)*6)*Math.sin((t-.25)*20)*.15;
    if(t>1.9){const f=(t-1.9)/.5;x=lerp(sx,E.cab[0]+6,f*f);y=lerp(sy,E.cab[1]+5,f*f)-Math.sin(f*Math.PI)*EA.h*.1;sc=1-f*.75}
    if(t<1.9&&reveal.r>=1){g.save();g.translate(x,y);g.rotate(t*1.2);g.fillStyle=RAR[reveal.r].c;g.globalAlpha=.18+.06*reveal.r;const rays=6+reveal.r*2,len=n*(1+reveal.r*.25);
      for(let i=0;i<rays;i++){g.rotate(Math.PI*2/rays);g.beginPath();g.moveTo(0,0);g.lineTo(len,-len*.12);g.lineTo(len,len*.12);g.fill()}g.restore();g.globalAlpha=1}
    if(t<1.9){g.globalAlpha=.5;g.fillStyle=RAR[reveal.r].c;disc(x,y,Math.round(n*.45));g.globalAlpha=1}
    const s=itemSprite(reveal.k,reveal.r,n),w=Math.max(2,Math.round(n*sc));g.drawImage(s,Math.round(x-w/2),Math.round(y-w/2),w,w);
    if(t<.15){g.globalAlpha=1-t/.15;g.fillStyle='#fff';disc(x,y,Math.round(n*.7));g.globalAlpha=1}}
  for(const p of eggParts){g.fillStyle=p.c;g.globalAlpha=Math.min(1,p.l*3);g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}g.globalAlpha=1}
function drawIncubator(){const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};const sk=E.shk>0?Math.round((rnd()-.5)*2):0,mx=E.mx+sk,mw=E.mw,mt=E.mt,mb=E.mb;
  /* glass dome full of eggs on top */
  const dr=Math.round(mw*.36),dcx=mx+mw/2,dcy=mt;g.fillStyle='#0a0812';disc(dcx,dcy,dr+1);g.fillStyle='#2a4a6a';disc(dcx,dcy,dr);g.fillStyle='rgba(160,210,255,.25)';disc(dcx-dr*.3,dcy-dr*.3,Math.round(dr*.35));
  const se=eggSpr(Math.max(5,Math.round(dr*.55)),Math.max(6,Math.round(dr*.7)));for(const[ox,oy]of[[-.45,.05],[.1,-.25],[.4,.1],[-.1,.25]])g.drawImage(se,Math.round(dcx+ox*dr-se.width/2),Math.round(dcy+oy*dr-se.height/2));
  r(mx-2,mt-1,mw+4,4,'#0a0812');r(mx-1,mt,mw+2,2,'#c9d3dd');
  /* body */
  r(mx-1,mt+2,mw+2,mb-mt-1,'#0a0812');r(mx,mt+3,mw,mb-mt-3,'#9aa4b2');r(mx,mt+3,mw,2,'#d7dee6');r(mx+mw-3,mt+3,3,mb-mt-3,'#6a7484');
  for(let x=mx;x<mx+mw;x+=6)r(x,mb-4,3,3,'#ffcf1f');r(mx,mb-4,mw,1,'#141826');
  ['#ff3a3a','#ffd23f','#5aef5a'].forEach((c,i)=>r(mx+3+i*4,mt+6,2,2,(Math.floor(T*3)+i)%3===0?'#fff':c));
  /* the slot the eggs come out of */
  r(mx+mw-3,E.ey-E.bh/2-E.eh-2,4,E.eh+2,'#141826');r(mx+mw-2,E.ey-E.bh/2-E.eh-1,2,E.eh,'#05040a');
  r(mx+4,mb,3,4,'#3a404c');r(mx+mw-7,mb,3,4,'#3a404c')}
/* in the bowl room: droppers sit on the coin belt, coloured by their rarity (the belt itself wears the equipped conveyor's colours) */
function drawExtras(){const bg=beltGeom(),best=k=>{for(let r=5;r>=0;r--)if(S.v.items[k][r])return r;return-1};
  const nb=S.v.items.b.reduce((a,b)=>a+b,0),nd=S.v.items.d.reduce((a,b)=>a+b,0);
  if(nd){const list=[];for(let r=5;r>=0&&list.length<6;r--)for(let n=0;n<S.v.items.d[r]&&list.length<6;n++)list.push(r);const ds=Math.max(4,Math.round(U*.05)),L=bg.x1-bg.x0;
    list.forEach((rr,i)=>{const x=Math.round(bg.x0+L*(i+.5)/list.length-ds/2),y=Math.round(bg.y-bg.h/2-ds-3),col=rr===5?`hsl(${(T*120+i*40)%360},90%,62%)`:RAR[rr].c;
      g.fillStyle='#141826';g.fillRect(x-1,y-1,ds+2,ds+2);g.fillStyle=col;g.fillRect(x,y,ds,ds);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(x,y,ds,1);g.fillStyle='#3a404c';g.fillRect(x+ds/2-1,y+ds,2,2);
      if(((T*1.5+i*.37)%2)<.1){g.fillStyle='#fff6c0';g.fillRect(x+ds/2-1,y+ds+3,2,1)}});
    if(nd>6)ptext(bg.x1-2,bg.y-bg.h/2-Math.max(4,Math.round(U*.05))-10,'+'+(nd-6),'#fff')}}
/* the egg library: every conveyor and dropper you have hatched, the rarest first, and the ones still to find */
function openLib(keep){libOpen=true;const st=keep&&$('.libgrid')?$('.libgrid').scrollTop:0;
  let h=`<h2>EGG LIBRARY</h2><p class="libsum">COINS ×${fmtM(multC)} · CONVEYOR +${pct(convBonus())} · DROPPERS +${pct(itemSum('d'))} · GEMS ×${fmtM(gemMult())}</p><div class="libgrid">`;
  for(let r=5;r>=0;r--)for(const k of['b','d']){const n=S.v.items[k][r],it=ITEMS[k],eq=k==='b'&&S.v.equip===r;
    const em=!n?'+'+pct(it.bonus[r])+(k==='b'?' equipped':' each'):k==='b'?(eq?'EQUIPPED · +'+pct(it.bonus[r]):'×'+n+' · TAP TO EQUIP'):'×'+n+' · +'+pct(it.bonus[r]*n);
    h+=`<div class="tile${n?'':' none'}${eq?' eq':''}" data-k="${k}" data-r="${r}" style="--rc:${RAR[r].c}"><img src="${itemURL(k,r)}" alt=""><b>${n?it.names[r]:'???'}</b><i>${RAR[r].n} ${it.t}</i><em>${em}</em></div>`}
  h+=`</div><p class="foot">${S.v.hatched} HATCHED${eggQ.length?' · '+eggQ.length+' ON THE BELT':''} · ▲▼ SCROLL · ◀ ▶ CHANGE CONVEYOR</p>`;
  menu({cls:'lib',html:h,items:[{t:'BACK',fn:closeLib}],back:closeLib});const lg=$('.libgrid');lg.scrollTop=st;
  $$('.tile',lg).forEach(t=>t.addEventListener('click',()=>{if(t.dataset.k==='b'&&S.v.items.b[+t.dataset.r])equipConv(+t.dataset.r)}))}
function equipConv(r){if(r===S.v.equip)return;S.v.equip=r;multC=mult();SND.ui.ok();S.save();hudText();openLib(true)}
function cycleConv(d){const own=[];for(let r=0;r<6;r++)if(S.v.items.b[r])own.push(r);if(!own.length)return;let i=own.indexOf(S.v.equip);i=i<0?0:(i+d+own.length)%own.length;equipConv(own[i])}
function closeLib(){libOpen=false;closeMenu()}

/* ---------- rebirth and the gem shop ---------- */
function openRebirth(){if(libOpen||!((state==='play'&&!M)||state==='rebirth'))return;state='rebirth';const n=rebirthGems();SND.ui.ok();
  menu({cls:'reb',html:`<h2>REBIRTH</h2><p class="gemline">${gemTag()} ${S.v.gems} GEMS · MONEY ×${fmtM(gemMult())}</p>`+(n?`<p>Trade your <b class="y">$${fmtS(S.v.cash)}</b> for</p><div class="big gem">+${n} GEMS</div>`+(VH<200?`<p class="small">Money, stage, coins and pads reset. Eggs, luck, gems and upgrades stay.</p>`:`<p>The more money you hold, the more gems. Every gem you keep adds ×0.1 to your money.</p><p class="small">Starts a new run: money, stage, coins and pads reset. Your eggs, luck, gems and gem shop upgrades stay.</p>`)
      :`<p>Hold at least <b class="y">$10K</b> to rebirth.<br>$${fmtS(S.v.cash)} now.</p><p class="small">The more money you hold, the more gems you get. Gems multiply your money and buy upgrades.</p>`),
    items:(n?[{t:'REBIRTH FOR '+n+' GEMS',fn:doRebirth}]:[]).concat([{t:'GEM SHOP',fn:openShop},{t:'BACK',fn:closeRebirth}]),back:closeRebirth})}
function closeRebirth(){closeMenu();state='play';hudText()}
function doRebirth(){const n=rebirthGems();if(!n)return;S.v.gems+=n;S.v.rebirths++;resetRun(n)}
/* a fresh run: used by rebirth (with gems) and by RESET RUN in the settings (without) */
function resetRun(n){const snd=S.v.sound;
  Object.assign(S.v,{cash:startCash(),earned:0,stage:1,coins:[0],pads:1,bought:0,merges:0,top:0});S.v.coins=[newTier()];S.v.sound=snd;
  room=0;roomP=0;bowlL=0;resize();buildBg();loadField();drawIcons();closeMenu();state='play';S.save();SFX.rebirth();shake=.4;multC=mult();
  banner(n?`REBIRTH ${S.v.rebirths}!<br>+${n} GEMS · MONEY ×${fmtM(gemMult())}`:'NEW RUN!');if(!n){hudText();return}
  for(let i=0;i<60;i++){const an=rnd()*Math.PI*2,[cx,cy]=toPx(.5,.45);parts.push({x:cx,y:cy,vx:Math.cos(an)*U*(.4+rnd()),vy:Math.sin(an)*U*(.4+rnd()),l:.6+rnd()*.5,c:pick(['#c58aff','#7ae0ff','#fff','#ff7ad8'])})}hudText()}
/* the gem shop buys ×1, ×10, ×100, as many as you can afford (MAX), or any amount you type */
let shopQ=1,shopCustom='';const SHOPQ=[1,10,100,'max'];
const lvCost=(it,L)=>Math.round(it.base*Math.pow(2,L));
function shopPlan(it){const want=shopQ==='max'?Infinity:Math.max(1,Math.floor(shopQ)||1),L0=S.v.shop[it.id];let n=0,c=0;
  while(n<want&&n<100000){const k=lvCost(it,L0+n);if(!isFinite(k)||c+k>S.v.gems)break;c+=k;n++}
  if(n===0&&shopQ!=='max'){let full=0;for(let j=0;j<Math.min(want,2000);j++)full+=lvCost(it,L0+j);return{n:0,want,c:full}}
  if(n===0)return{n:0,want:1,c:lvCost(it,L0)};return{n,want,c}}
function shopVal(it){const pl=shopPlan(it);return(pl.n>1||shopQ!==1?'+'+fmtS(pl.n||pl.want)+' ':'')+'◆ '+fmtS(pl.c)}
function qtyHtml(){return `<div class="qty">BUY${SHOPQ.map(q=>`<button data-q="${q}" class="${(shopQ===q&&!shopCustom)?'on':''}">${q==='max'?'MAX':'×'+q}</button>`).join('')}<input id="qtyIn" type="text" inputmode="numeric" maxlength="6" placeholder="#" value="${shopCustom}" class="${shopCustom?'on':''}"></div>`}
function setQty(q,custom){shopQ=q;shopCustom=custom||'';const i=M?M.i:0;openShop(i)}
function cycleQty(d){const k=shopCustom?-1:SHOPQ.indexOf(shopQ);setQty(SHOPQ[(k+d+SHOPQ.length)%SHOPQ.length])}
function openShop(i){const items=SHOP.map(it=>({t:`${it.n} LV ${S.v.shop[it.id]}`,v:()=>shopVal(it),fn:()=>buyShop(it)}));items.push({t:'BACK',fn:openRebirth2});
  menu({cls:'reb',html:`<h2>GEM SHOP</h2><p class="gemline">${gemTag()} ${S.v.gems} GEMS · MONEY ×${fmtM(gemMult())}</p>${VH<200?'':'<p class="small">Gems you spend no longer multiply your money.</p>'}${qtyHtml()}<p class="small" id="shopDesc"></p>`,items,i:i||0,back:openRebirth2});shopDesc();
  $$('.qty button').forEach(b=>b.addEventListener('click',()=>{SND.ui.tick();setQty(b.dataset.q==='max'?'max':+b.dataset.q)}));
  const inp=$('#qtyIn');if(inp){
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape')inp.blur()});inp.addEventListener('keyup',e=>e.stopPropagation());
    inp.addEventListener('input',()=>{const v=inp.value.replace(/[^0-9]/g,'').slice(0,6);inp.value=v;shopCustom=v;if(+v>0){shopQ=+v;inp.classList.add('on');$$('.qty button').forEach(b=>b.classList.remove('on'))}menuMark()});
    inp.addEventListener('change',()=>{if(!(+inp.value>0)){shopCustom='';if(typeof shopQ!=='string'&&!SHOPQ.includes(shopQ))shopQ=1}openShop(M?M.i:0)})}}
function shopDesc(){const d=$('#shopDesc');if(d&&M){const it=SHOP[M.i];d.textContent=it?it.d+'.':''}}
function openRebirth2(){openRebirth()}
function buyShop(it){const i=SHOP.indexOf(it),pl=shopPlan(it);if(pl.n<1){SFX.no();return}S.v.gems-=pl.c;S.v.shop[it.id]+=pl.n;multC=mult();if(it.id==='tier')upgradeCoins();S.save();SFX.luck();drawIcons();openShop(i);hudText()}
const gemTag=()=>'<i class="gemi"></i>';

/* ---------- the HUD and the second screen ---------- */
let lastHud='',rebHtml='';
function hudText(){const goal=goalOf(S.v.stage),e=Math.min(S.v.earned,goal);$('#goalFill').style.width=(e/goal*100).toFixed(1)+'%';
  $('#goalTxt').textContent=fmtS(e)+' / '+fmtS(goal);$('#cashTxt').textContent=fmtS(S.v.cash);$('#stageTag').textContent='STAGE '+S.v.stage+' · ×'+fmtM(multC);const rg=rebirthGems(),rt=`<i class="gemi"></i>${fmtS(S.v.gems)}<b>${rg?'REBIRTH +'+fmtS(rg):'REBIRTH'}</b>`,rb=$('#rebirth');if(rebHtml!==rt){rebHtml=rt;rb.innerHTML=rt}rb.classList.toggle('ready',rg>0);
  $$('.card').forEach((c,i)=>{const o=offer(kinds()[i]);c.classList.toggle('off',!o.ok);c.classList.toggle('hot',i===sel);const p=$('.price',c);if(p.textContent!==o.price)p.textContent=o.price});
  drawMergeIcon();
  let tip='REACH THE GOAL!';if(S.v.total<1)tip='COINS PAY WHEN THEY HIT A PAD';else if(S.v.pads<2&&offer('pad').ok)tip='ADD A PAD!';else if(S.v.pads===slotsAt(bowlL)-1&&offer('pad').ok)tip='ONE MORE PAD AND THE BOWL GROWS!';
  else if(S.v.bought<3&&offer('coin').ok)tip='ADD MORE COINS!';else if(merging.length)tip='MERGING!';else if(S.v.eggs<1&&S.v.cash>=eggCost())tip='SWIPE RIGHT FOR EGGS ▶';
  if(room)tip=eggQ.length?(eggQ[0].ph==='wob'?'HATCHING…':eggQ.length+' EGG'+(eggQ.length>1?'S':'')+' ON THE BELT'):S.v.cash>=eggCost()?'PRESS ROLL FOR AN EGG!':S.v.luck<1&&S.v.cash>=luckCost()?'LUCK UP FOR RARER EGGS':'EGGS MULTIPLY YOUR COINS';
  $('#tip').textContent=tip;eggHud();
  if(PANEL){const rows=[['STAGE',S.v.stage],['PER SEC','$'+fmtS(S.v.rate)],['COINS',count()],['PADS',S.v.pads+' / '+slotsAt(bowlL)],['BOWL','SIZE '+bowlL],['COINS ×',fmtM(multC)],['EGGS',S.v.hatched],['GEMS',S.v.gems],['BEST COIN',tierOf(S.v.top).n]],k=JSON.stringify(rows);if(k!==lastHud){lastHud=k;PANEL.rows(rows)}}}

/* ---------- buttons ---------- */
const moveSel=d=>{sel=(sel+d+3)%3;SND.ui.tick();hudText()};
onBtn=(b,d)=>{if(M){if(d&&(b==='up'||b==='down')&&$('#shopDesc')){menuInput(b);shopDesc();return}if(d&&(b==='left'||b==='right')&&$('#shopDesc')){cycleQty(b==='left'?-1:1);return}if(libOpen&&d&&(b==='left'||b==='right')){cycleConv(b==='left'?-1:1);return}if(libOpen&&d&&(b==='up'||b==='down')){const lg=$('.libgrid');if(lg)lg.scrollTop+=(b==='up'?-1:1)*lg.clientHeight*.5;SND.ui.tick();return}if(d)menuInput(b);return}
  if(b==='a'){if(d){if(!M&&state==='play')startHold(kinds()[sel],'key')}else if(hold&&hold.by==='key')hold=null}
  if(!d||state!=='play')return;
  if(b==='start'){pause();return}
  if(b==='left'||(b==='up'&&!port))moveSel(-1);else if(b==='right'||(b==='down'&&!port))moveSel(1);
  else if(b==='a')buy(kinds()[sel]);else if(b==='b'){if(!room)bump()}else if(b==='select')goRoom(room?0:1)};
/* hold a buy button (or A) and it keeps buying, faster and faster the longer you hold */
let hold=null;
function startHold(k,by){hold=k==='lib'?null:{k,by,t:.35,n:0}}
function stepHold(dt){if(!hold)return;if(M||state!=='play'||(hold.by==='key'&&!held.a)){hold=null;return}
  hold.t-=dt;let n=0;while(hold&&hold.t<=0&&n<4){buy(hold.k,true);hold.n++;n++;
    const fast=hold.k==='pad'?.05:.025;hold.t+=Math.max(fast,.16*Math.pow(.88,hold.n))}if(hold&&hold.t<0)hold.t=0}
const endHold=e=>{if(hold&&hold.by!=='key')hold=null};
['pointerup','pointercancel','blur'].forEach(ev=>window.addEventListener(ev,endHold));
$$('.card').forEach((c,i)=>{c.addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state!=='play'||M)return;sel=i;buy(kinds()[i]);startHold(kinds()[i],'touch')});
  c.addEventListener('pointerleave',endHold)});
$('#rollBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();SND.unlock();if(state!=='play'||M)return;sel=0;buy('egg');startHold('egg','touch')});$('#rollBtn').addEventListener('pointerleave',endHold);
$('#gear').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state==='play'&&!M)pause()});
$('#rebirth').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();openRebirth()});
$('#roomTab').addEventListener('pointerdown',e=>{e.preventDefault();SND.unlock();if(state!=='play'||M)return;goRoom(room?0:1)});
/* swipe: drag the screen right for the egg room, left to go back; a plain tap bumps the bowl */
let drag=null;
cv.addEventListener('pointerdown',e=>{SND.unlock();if(state!=='play'||M)return;drag={x:e.clientX,y:e.clientY,t:performance.now(),moved:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(!drag.moved&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(e.clientY-drag.y))drag.moved=true;if(drag.moved)dragDX=dx/(VW*SC)});
const endDrag=e=>{if(!drag)return;const dx=e.clientX-drag.x,fast=Math.abs(dx)/(performance.now()-drag.t+1)>.5;
  if(drag.moved){if((dx>VW*SC*.18||(fast&&dx>30))&&room===0)goRoom(1);else if((dx<-VW*SC*.18||(fast&&dx<-30))&&room===1)goRoom(0)}else if(room===0&&state==='play'&&!M)bump();
  drag=null;dragDX=0};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',e=>{drag=null;dragDX=0});

/* ---------- one step of time ---------- */
function step(dt){T+=dt;if(shake>0)shake-=dt;if(bumpCD>0)bumpCD-=dt;
  /* the bowl only runs while it is on screen; while you are in the egg room it keeps paying at the rate it was earning */
  if(roomP<1||state!=='play'){let n=Math.ceil(dt/(1/150));const h=dt/n;for(let i=0;i<n;i++)physics(h)}
  else{const v=S.v.rate*dt;if(v>0&&isFinite(v)){S.v.cash+=v;S.v.earned+=v;S.v.total+=v;if(S.v.earned>=goalOf(S.v.stage))reachGoal()}}
  stepBelt(dt);stepMerges(dt);stepEggs(dt);stepRoom(dt);
  for(const p of pads)if(p.fl>0)p.fl-=dt*5;if(growT>0)growT=Math.max(0,growT-dt/.8);
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=G*.6*dt}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;f.y-=dt*16*(1-f.t);if(f.t>=1)floats.splice(i,1)}
  if(S.v.started){saveT+=dt;if(saveT>=4){saveT=0;syncCoins();S.save()}}
  if(state==='play'){rateT+=dt;if(rateT>=1){S.v.rate=S.v.rate*.85+rateAcc/rateT*.15;rateAcc=0;rateT=0}
    stepHold(dt)}}

/* ---------- drawing ---------- */
function drawMachine(o){o=o||{};const bg=beltGeom(),h=bg.h,mw=Math.round(U*.17),mh=Math.round(U*.15),mx=Math.round(bg.x0-mw+2),my=Math.round(bg.y-mh*.55);
  const r=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(hh))};
  /* belt */
  r(bg.x0-1,bg.y-h/2-1,bg.x1-bg.x0+3,h+2,'#141826');r(bg.x0,bg.y-h/2,bg.x1-bg.x0+1,h,'#c9d3dd');r(bg.x0+1,bg.y-h/2+1,bg.x1-bg.x0-1,h-2,'#2a2f3a');
  const off=(T*U*.45)%8;for(let x=bg.x0+1-8+off;x<bg.x1;x+=8){const a=Math.max(bg.x0+1,x),b=Math.min(bg.x1,x+4);if(b>a)r(a,bg.y-h/2+1,b-a,h-2,o.stripe||'#4a5060')}
  for(const x of[bg.x0+U*.02,bg.x0+(bg.x1-bg.x0)*.45,bg.x1-2])r(x,bg.y+h/2-2,2,1,'#ffcf1f');
  /* machine */
  const tb=Math.round(mw*.62);r(mx+(mw-tb)/2-1,my-tb,tb+2,tb+1,'#141826');r(mx+(mw-tb)/2,my-tb+1,tb,tb,'#7d8796');r(mx+(mw-tb)/2+1,my-tb+2,tb-2,1,'#b9c3cd');
  const bx=mx+mw/2,by=my-tb/2;g.fillStyle='#ffcf1f';[[0,-3],[-1,-2],[-1,-1],[-2,0],[-1,0],[0,0],[1,0],[0,1],[0,2],[-1,3]].forEach(([dx,dy])=>g.fillRect(Math.round(bx+dx),Math.round(by+dy),1,1));
  r(mx-1,my-1,mw+2,mh+2,'#141826');r(mx,my,mw,mh,'#9aa4b2');r(mx,my,mw,2,'#d7dee6');r(mx,my+mh*.32,mw,1,'#5c6575');r(mx+mw-2,my,2,mh,'#ffcf1f');
  const lights=['#ff3a3a','#ffd23f','#5aef5a'];lights.forEach((c,i)=>r(mx+3+i*3,my+3,2,2,(Math.floor(T*3)+i)%3===0?'#fff':c));
  r(mx+3,my+mh*.5,mw-7,mh*.36,'#3a404c');for(let x=mx+4;x<mx+mw-5;x+=2)r(x,my+mh*.5+1,1,mh*.36-2,'#1d2028');
  if(o.mirror)return;
  for(const b of belt){const s=coinSpr[b.t];g.drawImage(s,Math.round(bg.x0+b.x-s.width/2),Math.round(bg.y-h/2-rad(b.t)-s.height/2))}}
function drawGlass(){const bg=beltGeom();for(const s of glass){const x=Math.round(s.ax);for(let y=Math.round(s.ay)-1;y>TOPY;y--){if(Math.abs(y-bg.y)<=bg.h/2+1)continue;
      g.fillStyle=(y+Math.floor(T*12))%11===0?'rgba(220,240,255,.45)':'rgba(170,210,255,.16)';g.fillRect(x,y,1,1);g.fillStyle='rgba(170,210,255,.07)';g.fillRect(x+s.nx,y,1,1)}}}
function drawBowl(){g.drawImage(bgC,0,0);const sx=shake>0?Math.round((rnd()-.5)*3):0,sy=shake>0?Math.round((rnd()-.5)*2):0;g.save();g.translate(sx,sy);
  /* while the bowl grows, everything in it is drawn from its old size up to the new one */
  if(growT>0&&growFrom){const e=1-growT,k=1-Math.pow(1-e,3),r=growFrom.r,sc=lerp(r,1,k),tx=(1-k)*(growFrom.ox-growFrom.nx*r),ty=(1-k)*(growFrom.oy-growFrom.ny*r);g.transform(sc,0,0,sc,tx,ty)}
  drawMachine({stripe:S.v.equip<0?null:S.v.equip===5?`hsl(${(T*120)%360},90%,60%)`:RAR[S.v.equip].c});drawExtras();g.drawImage(bowlC,0,0);
  g.drawImage(padC,0,0);for(let i=0;i<pads.length;i++){const p=pads[i];if(p.fl>0){g.globalAlpha=Math.min(1,p.fl)*.8;g.strokeStyle='#fff';g.lineWidth=PT*2;g.beginPath();g.moveTo(p.ax,p.ay);g.lineTo(p.bx,p.by);g.stroke();g.globalAlpha=1}}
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

function draw(){const p=roomP;if(p<1){g.save();g.translate(Math.round(p*VW),0);drawBowl();g.restore()}if(p>0){g.save();g.translate(Math.round((p-1)*VW),0);drawEggs();g.restore()}roomUI()}
let last=performance.now(),hudT=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
  try{step(dt);draw();hudT-=dt;if(hudT<=0&&state==='play'){hudT=.2;hudText()}}catch(e){noteErr(e);repair()}}
let errN=0;function noteErr(e){errN++;console.error(e);if(errN>20)return;try{localStorage.setItem('bouncybank-err',String(e&&e.message||e).slice(0,140)+' @'+((e&&e.stack||'').split('\n')[1]||'').trim().slice(0,80))}catch(_){}}
const lastErr=()=>{try{return localStorage.getItem('bouncybank-err')}catch(_){return null}};
/* after a problem, put back anything that could keep it happening */
function repair(){if(!isFinite(S.v.cash))S.v.cash=0;if(!isFinite(S.v.earned))S.v.earned=0;coins=coins.filter(c=>isFinite(c.x)&&isFinite(c.y)&&isFinite(c.vx)&&isFinite(c.vy));
  merging=merging.filter(m=>coins.includes(m.a)&&coins.includes(m.b));for(const c of coins)if(c.lock&&!merging.some(m=>m.a===c||m.b===c))c.lock=false;floats.length=Math.min(floats.length,36)}
addEventListener('resize',()=>{resize();draw()});
addEventListener('visibilitychange',()=>{if(document.hidden){syncCoins();S.save();if(state==='play')pause()}});
addEventListener('pagehide',()=>{syncCoins();S.save()});
hookConsole('bouncybank','Bouncy Bank',S,{async home(){syncCoins();S.save();try{await S.flush()}catch(e){}return true}});
function fixSave(){for(const k of['cash','earned','total','rate','gems'])if(!isFinite(S.v[k]))S.v[k]=0;if(!Array.isArray(S.v.coins))S.v.coins=[0];S.v.coins=S.v.coins.filter(t=>isFinite(t)&&t>=0);if(!Array.isArray(S.v.pending))S.v.pending=[];
  S.v.items=S.v.items&&S.v.items.b&&S.v.items.d?S.v.items:{b:[0,0,0,0,0,0],d:[0,0,0,0,0,0]};S.v.shop=Object.assign({pad:0,cash:0,tier:0,luck:0,egg:0},S.v.shop||{});if(S.v.equip<0)for(let r=5;r>=0;r--)if(S.v.items.b[r]){S.v.equip=r;break}}
fixSave();resize();loadField();spawnEggs();title();requestAnimationFrame(frame);
S.init(()=>{SND.mode=S.v.sound;fixSave();readAway();buildBg();loadField();spawnEggs();drawIcons();if(state==='title')title()});
window.__bb={get state(){return state},get coins(){return coins},get belt(){return belt},get pads(){return pads},S,step,draw,title,addCoin:(t,ux,uy)=>newCoin(t,ux,uy,0,0),play,newGame,buy,bump,btnSet,offer,hudText,resize,
  openRebirth,doRebirth,openShop,rebirthGems,get bowlL(){return bowlL},growBowl,goRoom,get room(){return room},get roomP(){return roomP},get eggQ(){return eggQ},openLib,mult:()=>multC,
  art(sc){artSC=sc||0;state='art';hud.hidden=true;closeMenu();resize()}};
