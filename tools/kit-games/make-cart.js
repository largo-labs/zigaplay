/* Redraws the label art (games/<id>/cart.png, 288 x 192) for Drift Critters, Pipsqueak, Fourfall, Bouncy Bank and Multiply Ring from the games' own graphics.
   Needs Playwright:  node tools/kit-games/make-cart.js [id ...]   (run tools/kit-games/build.py first; with ids, only those labels) */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),game=id=>'file://'+path.join(ROOT,'games',id,'index.html'),out=id=>path.join(ROOT,'games',id,'cart.png');
(async()=>{
  const b=await chromium.launch();
  const only=process.argv.slice(2),want=id=>!only.length||only.includes(id);
  const open=async id=>{const ctx=await b.newContext({viewport:{width:288,height:192},deviceScaleFactor:1}),p=await ctx.newPage();await p.goto(game(id));await p.waitForTimeout(500);return p};
  let p;
  /* Drift Critters: nine seconds into a race on Clover Circuit, mid-drift, with the gauges hidden */
  if(want('driftcritters')){p=await open('driftcritters');
  await p.evaluate(()=>{const q=__dc;q.startRace(0);const R=q.R,P=R.P,tr=R.tr,angd=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
    for(let i=0;i<60*9.4;i++){const[tx,ty]=tr.at(P.idx+12,0),d=angd(Math.atan2(ty-P.y,tx-P.x),P.a);q.btnSet('left',d<-.08);q.btnSet('right',d>.08);if(i>60*8.6)q.btnSet('b',true);q.stepRace(1/60)}
    document.getElementById('hud').hidden=true;q.bare=true});
  await p.waitForTimeout(250);await (await p.$('#cv')).screenshot({path:out('driftcritters')})}
  /* Pipsqueak: big Pip under the first row of blocks */
  if(want('pipsqueak')){p=await open('pipsqueak');
  await p.evaluate(()=>{const q=__pq;q.newRun(0);let n=0;while(q.state!=='play'&&n++<2000)q.step(1/120);q.P.x=385;q.setForm(1);q.btnSet('right',true);for(let i=0;i<40;i++)q.step(1/120);q.btnSet('a',true);for(let i=0;i<34;i++)q.step(1/120);
    q.st='art';document.getElementById('hud').hidden=true;document.getElementById('ov').hidden=true;q.draw()});
  await p.waitForTimeout(200);await (await p.$('#cv')).screenshot({path:out('pipsqueak')})}
  /* Fourfall: a wide well of big blocks with three pieces on the way down */
  if(want('fourfall')){p=await open('fourfall');
  const u=await p.evaluate(()=>{const {BLK,ROT}=__ff,c=document.createElement('canvas');c.width=288;c.height=192;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
    const g=x.createLinearGradient(0,0,0,192);g.addColorStop(0,'#1c1650');g.addColorStop(1,'#0d0b20');x.fillStyle=g;x.fillRect(0,0,288,192);
    let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<60;i++){x.fillStyle=`rgba(200,190,255,${.15+r()*.5})`;x.fillRect(r()*288|0,r()*130|0,r()<.2?2:1,r()<.2?2:1)}
    const K='IOTSZJL',S=16,cols=18,rows=12,hs=[5,4,4,3,3,2,2,3,1,1,2,3,3,4,4,5,5,4];
    for(let cx=0;cx<cols;cx++)for(let k=0;k<hs[cx];k++)x.drawImage(BLK[K[(cx*3+k*5+(cx>>1))%7]],cx*S,(rows-1-k)*S,S,S);
    const put=(k,rot,px,py,a)=>{x.globalAlpha=a;for(const[cx,cy]of ROT[k][rot])x.drawImage(BLK[k],(px+cx)*S,(py+cy)*S,S,S);x.globalAlpha=1};
    x.fillStyle='rgba(255,209,92,.14)';x.fillRect(8*S,0,2*S,10*S);put('T',2,8,3,1);put('L',1,2,1,.9);put('I',1,13,0,.9);
    x.fillStyle='#fff';for(const[sx,sy]of[[150,60],[138,84],[166,96]])x.fillRect(sx,sy,2,2);return c.toDataURL()});
  fs.writeFileSync(out('fourfall'),Buffer.from(u.split(',')[1],'base64'))}
  /* Bouncy Bank: a full bowl of mixed coins bouncing off nine pads, the shop and money hidden */
  if(want('bouncybank')){p=await open('bouncybank');
    await p.evaluate(()=>{localStorage.clear();let s=11;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;const q=__bb;
      Object.assign(q.S.v,{pads:9,stage:1,started:true,coins:[]});q.art(2);
      const z=q.coins;z.length=0;[0,0,1,1,1,2,2,3,4,5,6,7].forEach((t,i)=>q.addCoin(t,52+((i*29)%44),30+((i*17)%34)));
      for(let i=0;i<60*2.6;i++)q.step(1/60);q.draw()});
    await p.waitForTimeout(200);await (await p.$('#cv')).screenshot({path:out('bouncybank')})}
  /* Multiply Ring: a ring busy with gadgets and a few hundred balls of every colour */
  if(want('multiring')){p=await open('multiring');
    await p.evaluate(()=>{localStorage.clear();let s=5;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;const q=__mr;q.play();q.S.v.cap=260;
      const N=(k,x,y,a,m,sz)=>{const it=q.newItem(k,x,y,a,m);if(sz)it.s=sz;q.itemGeo(it);return it};
      q.items=[N('laser',0,.05,0,2,.55),N('hoop',.45,.4,0,3),N('crusher',-.45,.38,0,5),N('vortex',0,-.45,0,10,.16),N('saw',.48,-.3,0,2),N('zapper',-.5,-.3,0,3,.15),N('portal',0,.6,0,2,.25)];q.items.forEach(q.itemGeo);
      for(let i=0;i<4;i++)q.dropBall();for(let i=0;i<60*6;i++)q.step(1/60);q.art();q.draw()});
    await p.waitForTimeout(200);await (await p.$('#cv')).screenshot({path:out('multiring')})}
  await b.close();
})();
