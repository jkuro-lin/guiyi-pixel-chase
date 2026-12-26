const stage=$('#stage'),canvas=$('#world');
const context=canvas.getContext('2d',{alpha:false});
const art={},tiles=[];
const clamp=(a,x,b)=>Math.max(a,Math.min(x,b));
const mix=(a,b,t)=>a+(b-a)*t;
const mod=(a,b)=>(a%b+b)%b;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PLAYER=.755;
let leadY=.14;
let width,height,track,stride,drain,tileH,bikeH;
let mode='loading',tick=0,meters=0,travel=0,speed=0,record=Math.max(0,parseInt(load('best','0'))||0);
let lastFrame=0,crashTime=0,fallenSide=1,stepMark=100,toastTime=0,high=false;
let kid,rival,rows,route,serial,held,pressedAt,movePointer;

// All simulation coordinates are lanes or fractions of screen height. Resizing never
// changes reaction time or the order of a wave. The camera follows both scooters.
function rider(){return {pos:0,target:0,tilt:0}}
function steer(who,dir){
  const goal=clamp(-1,who.target+dir,1);
  if(goal!==who.target&&who===kid)sfx.steer();
  who.target=goal;
}
function move(who,dt){
  const offset=who.target-who.pos;
  const delta=clamp(-dt*7.5,offset,dt*7.5);
  who.pos+=delta;
  who.tilt+=(delta/(dt*7.5)-who.tilt)*(1-Math.exp(-dt*20));
}
function wave(y,lanes,types,clear){
  return {y,blocks:lanes.map((lane,i)=>({lane,type:types[i]})),clear,passed:false}
}
function planNext(){
  // Pick a reachable safe line first. The leader provides a visual hint.
  const level=clamp(0,meters/350,1),last=rows[rows.length-1];
  const y=last.y-(.402-.094*level+Math.random()*.085);
  let choices=[-1,0,1].filter(n=>Math.abs(n-route)<=1);
  if(serial===0||Math.random()<.79)choices=choices.filter(n=>n!==route);
  const open=choices[Math.floor(Math.random()*choices.length)];
  let blocked=[-1,0,1].filter(n=>n!==open);
  if(route!==open&&blocked[0]!==route)blocked.reverse();
  if(route===open&&Math.random()<.5)blocked.reverse();
  if(serial<2||Math.random()>.16+.40*level)blocked.length=1;
  let types=blocked.map(()=>Math.random()<.24&&serial>1?2:Math.random()<.56?0:1);
  if(serial===0)types[0]=0;
  rows.push(wave(y,blocked,types,open));route=open;serial++;
}
function reset(){
  kid=rider();rival=rider();route=0;serial=0;
  rows=[wave(.689,[1],[1],0),wave(.61,[-1],[0],0),wave(.179,[-1],[1],0),wave(.118,[1],[0],0)];
  rows[0].passed=rows[1].passed=rows[2].passed=true;
  meters=travel=crashTime=toastTime=0;speed=.292;stepMark=100;high=false;
  $('#milestone').hidden=true;
  meter($('#meters'),0);meter($('#best'),record,true);
}
function release(){held=null;movePointer=null}
function placeLeader(){
  // Leave space for the score and pause control over narrow roads.
  leadY=(mode!=='menu'&&mode!=='help'&&width/height<1.17)?.216:.14;
}
function switchTo(next){
  mode=next;stage.dataset.mode=next;release();placeLeader();
  const panel={pause:'#break',over:'#over',help:'#how'}[mode];
  $('#shade').hidden=!panel;
  for(const el of all('.panel'))el.hidden='#'+el.id!==panel;
  $('#controls').inert=!!panel;$('#menu').inert=!!panel;
  if(panel){
    const primary=$(panel+' .gold');
    primary.focus({preventScroll:true});
  }else document.activeElement?.blur();
  sfx.scene(mode);
  if(mode!=='race')sfx.engine(0);
  $('#milestone').hidden=toastTime<=0||mode!=='race';
  lastFrame=performance.now();
}
function play(){
  sfx.unlock();reset();
  // Start with the nearest hazard well ahead, even if the player turns instantly.
  rows=[wave(.381,[-1],[0],0),wave(.078,[1],[1],0)];
  rows[0].passed=true;
  switchTo('race');sfx.go();sfx.engine(speed);
  $('#status').textContent='追击开始';
}
function menu(){reset();switchTo('menu')}
function pauseGame(){
  if(mode!=='race')return;
  $('#now').textContent='已追击 '+Math.floor(meters)+' 米';
  switchTo('pause');sfx.tap();
}
function resume(){
  if(mode!=='pause')return;
  sfx.unlock();sfx.tap();switchTo('race');sfx.engine(speed);
}
function impact(block){
  if(mode!=='race')return;
  crashTime=0;
  fallenSide=Math.sign(kid.pos)||Math.sign(kid.tilt)||(Math.random()<.5?-1:1);
  high=Math.floor(meters)>record;
  if(high){
    record=Math.floor(meters);save('best',record);meter($('#best'),record,true);
  }
  block.hit=true;
  switchTo('crash');sfx.crash();
}
function finish(){
  $('#total').textContent=Math.floor(meters)+' m';
  $('#record').textContent=record+' m';
  $('#bestLabel').firstChild.nodeValue=high?'新纪录！':'最佳里程';
  switchTo('over');
}
function advance(dt){
  if(mode==='pause'||mode==='over')return;
  tick+=dt;
  if(mode==='crash'){
    const old=crashTime;crashTime+=dt;
    travel+=speed*dt*Math.max(0,1-crashTime*3.6);
    for(const row of rows)row.y+=speed*dt*Math.max(0,1-crashTime*3.6);
    if(old<.49&&crashTime>=.49)sfx.splash();
    if(crashTime>=1.03)finish();
    return;
  }
  if(mode!=='race')return;
  if(held&&tick-pressedAt>.27){steer(kid,held.dir);held=null}
  speed=.292+.37*(1-Math.exp(-meters/265));
  const distance=speed*dt;
  travel+=distance;meters+=distance*30;
  meter($('#meters'),meters);
  if(meters>=stepMark){
    toastTime=.84;
    $('#milestone').textContent=stepMark+' m !';
    stepMark+=100;sfx.score();
  }
  if(toastTime>0){
    toastTime-=dt;
    $('#milestone').hidden=toastTime<=0;
    $('#milestone').style.opacity=Math.min(1,toastTime*4);
  }
  rows.forEach(row=>row.y+=distance);
  while(rows[0].y>1.22)rows.shift();
  while(rows[rows.length-1].y>-.17)planNext();
  const next=rows.find(row=>!row.passed);
  if(next&&next.y>leadY-.05-speed*.22){
    rival.target=next.clear;next.passed=true;
  }
  move(kid,dt);move(rival,dt);
  // The raised head and handlebar sprites are above the ground. Only test the
  // tyre's path against the obstacle base, so grazing a mirror is allowed.
  for(const row of rows){
    if(Math.abs(row.y-(PLAYER+bikeH*.17))>bikeH*.26)continue;
    for(const block of row.blocks){
      const hitWidth=bikeH*(.165+blockWidth(block.type)*.395);
      if(Math.abs(kid.pos-block.lane)*stride<hitWidth){impact(block);return}
    }
  }
}

function blockWidth(type){return [.39,.46,.59][type]}

// Layer the road, parallel canals and houses independently on narrow displays.
function resize(){
  const cssW=stage.clientWidth,cssH=stage.clientHeight;
  if(!cssW||!cssH)return;
  const scale=Math.min(window.devicePixelRatio||1,2,2048/Math.max(cssW,cssH));
  width=canvas.width=Math.round(cssW*scale);
  height=canvas.height=Math.round(cssH*scale);
  context.imageSmoothingEnabled=false;
  placeLeader();
  const aspect=width/height;
  track=Math.min(aspect*.57,Math.max(.545,aspect*.374));
  if(aspect>2.2)track=.83+(aspect-2.2)*.18;
  stride=track*.309;bikeH=Math.min(.195,track*.42);
  const side=(aspect-track)/2;
  drain=Math.min(.126,side*.224);
  const canalPx=Math.round(drain*height),l=Math.round(side*height),r=width-l;
  const building=l-canalPx;
  tileH=Math.round(clamp(height*.49,building*2.50,height*1.42));
  [art.village,art.villageB].forEach((img,i)=>{
    const tile=surface(width,tileH);
    tile.imageSmoothingEnabled=true;tile.imageSmoothingQuality='high';
    const from=[0,412,518,1018,1122,1536],to=[0,building,l,r,r+canalPx,width];
    for(let k=0;k<5;k++){
      const sw=from[k+1]-from[k],dw=to[k+1]-to[k];
      let start=from[k],span=sw;
      if(k===0||k===4){
        span=Math.min(sw,Math.round(dw*1024/tileH*1.23));
        if(k===0)start=from[k+1]-span;
      }
      tile.drawImage(img,start,0,span,1024,to[k],0,dw,tileH);
    }
    tiles[i]=tile.canvas;
  });
}
const C=context;
const X=lane=>width/2+height*stride*lane;
const px=v=>Math.round(height*v);
function rect(x,y,w,h,color){
  C.fillStyle=color;C.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function scatter(x,y,r,color){
  const b=Math.max(1,Math.round(r/3));
  rect(x-b,y-3*b,2*b,6*b,color);rect(x-3*b,y-b,6*b,2*b,color);
  rect(x-2*b,y-2*b,b*4,b*4,color);
}
function oval(x,y,w,h,color){
  rect(x-w*.5,y-h*.21,w,h*.42,color);
  rect(x-w*.43,y-h*.36,w*.86,h*.72,color);
  rect(x-w*.31,y-h*.5,w*.62,h,color);
}
function scene(){
  const offset=Math.round(travel*height),idx=Math.floor(offset/tileH);
  for(let y=offset%tileH-tileH,i=idx+1;y<height;y+=tileH,i--){
    C.drawImage(tiles[mod(i,2)],0,y);
  }
  for(let side of [-1,1]){
    let x=width/2+side*height*(track+drain)/2;
    for(let j=0;j<6;j++){
      const t=mod(tick*.66+j*.567+side*.12,1),y=mod(j*.207+travel+side*.058,1.08)-.03;
      const u=x+px(Math.sin(j*9.34)*drain*.165);
      if(t<.36)scatter(u,px(y),px(.009*Math.sin(t*Math.PI/.36)),'#d0fff5');
      if(t>.43&&t<.83){
        const p=(t-.43)/.4,dy=px(y-p*.02);
        C.globalAlpha=1-p;
        rect(u-p*drain*height*.15,dy,px(drain*p*.3),px(.0018),'#caffb2');
        rect(u+px(.004),dy-3,px(.006),px(.0025),'#edffd0');C.globalAlpha=1;
      }
    }
  }
}
function drawBlock(row,block){
  const {type,lane}=block;
  const img=obstacles[type],w=px(bikeH*blockWidth(type)),h=Math.round(w*img.height/img.width);
  const x=X(lane),y=px(row.y),flip=block.hit?Math.min(1,crashTime*4):0;
  C.save();
  C.translate(Math.round(x-flip*fallenSide*w*.58),y+flip*h*.14);
  oval(0,0,w*1.23,h*.27,'#71392650');
  if(flip)C.rotate(-fallenSide*flip*.7);
  C.drawImage(img,Math.round(-w/2),-h,w,h);
  if(type===1){
    for(const [a,b,s] of [[-.66,-.1,.22],[.58,.05,.16],[-.46,.11,.12]])
      C.drawImage(img,Math.round(a*w),Math.round(b*h-h*s),Math.round(w*s),Math.round(h*s));
  }
  C.restore()
}
function dust(x,y,h,isLeader){
  const amount=isLeader?10:17,rate=mode==='menu'?.9:1.65+speed;
  for(let i=0;i<amount;i++){
    const t=mod(tick*rate+i*.3377,1),s=i%2===0?-1:1;
    const size=h*(.02+.084*t)*(.65+Math.cos(i*29)*.27);
    const a=x+s*h*(.037+t*(.22+Math.sin(i*28)*.1));
    const b=y+h*(-.13+t*.48+Math.sin(12*i)*.06);
    C.globalAlpha=(1-t)*.82;
    if(i%4===0)rect(a,b,size*.72,size*.7,'#b16435');
    else scatter(a,b,size,i%3?'#fff1b9':'#ffda83');
  }
  C.globalAlpha=1;
}
function marker(x,y,s){
  const z=Math.max(1,Math.round(s/29));
  const by=Math.round(y-z*9+Math.sin(tick*5)*z*.66);
  for(let j=0;j<7;j++){
    rect(x-(7-j)*z,by+j*z,(14-j*2)*z,z,ink);
    if(j>0&&j<5)rect(x-(5-j)*z,by+j*z,(10-j*2)*z,z,j===1?'#ff9c51':'#fc3531');
  }
}
function drawBike(who){
  const ahead=who===rival,rolling=mode==='race'||mode==='menu'||mode==='help';
  const x=Math.round(X(who.pos)),h=px(bikeH*(ahead?.705:1)),w=Math.round(h*.56);
  let y=px(ahead?leadY:PLAYER);
  if((mode==='crash'||mode==='over')&&ahead)y-=px(.38*crashTime);
  if(y<-h)return;
  if(rolling)dust(x,y+h*.5,h,ahead);
  oval(x+Math.round(h*.03),y+.304*h,h*.51,h*.39,'#67292456');
  oval(x,y+.41*h,h*.34,h*.19,'#54212966');
  const bounce=rolling&&!reduced?Math.round(h*.007*Math.sin(tick*25+(ahead?2:0))):0;
  if(ahead)marker(x,y-h*.52,h);
  C.save();C.translate(x,y+bounce+h*.31);
  if(Math.abs(who.tilt)>.05)C.rotate(who.tilt*.157);
  C.drawImage(ahead?art.rival:art.kid,-Math.round(w/2),-Math.round(h*.81),w,h);
  // Wheel tread and the tiny tail lamp highlights.
  const d=Math.max(1,Math.round(h/48));
  for(let i=0;i<3;i++){
    const y0=Math.round((.035+mod(tick*.93+i*.043,.13))*h);
    rect(-d,y0,d*2,d,'#343445');rect(-2*d,y0+d,d,d,'#343445');rect(d,y0+d,d,d,'#343445');
  }
  if(Math.sin(tick*9)>0)rect(-.033*h,-.19*h,h*.066,d,'#fff298');
  C.restore();
}
function fall(){
  const t=crashTime,h=px(bikeH),a=clamp(0,t/.52,1);
  const x0=X(kid.pos),y0=px(PLAYER),water=width/2+fallenSide*px((track+drain)/2);
  const x=mix(x0,water,1-(1-a)**1.44),y=y0+height*(a*.046-Math.sin(a*Math.PI)*.132);
  const size=h*mix(1,.66,a);
  if(t<.21){
    for(let i=0;i<12;i++){
      let theta=i*Math.PI/6,dist=(.2+t*1.3)*h;
      scatter(x0+Math.cos(theta)*dist,y0+Math.sin(theta)*dist,.045*h,i%2?cream:yellow);
    }
  }
  if(t<.64){
    C.save();
    if(a>.85){C.beginPath();C.rect(0,0,width,y0+height*(.085-Math.max(0,t-.52)*1.2));C.clip()}
    C.translate(x,y);C.rotate(fallenSide*a*2.57);
    C.drawImage(art.kid,-size*.28,-size*.5,size*.56,size);C.restore();
  }
  if(t<.48)return;
  const k=(t-.48)/.56,wy=y0+height*.076;
  for(let i=0;i<3;i++){
    let f=mod(k+i*.33,1);
    C.globalAlpha=.85*(1-f);oval(water,wy,h*(.28+f*.48),h*f*.175,'#d9f4a4');oval(water,wy,h*(.22+f*.46),h*f*.125,'#477b55')
  }
  for(let i=0;i<41;i++){
    const u=Math.min(1,k*(1+mod(i*.13,.72)));
    if(u>=1)continue;
    C.globalAlpha=1-u*u;
    const a=water+Math.sin(i*231)*h*u*.68;
    const b=wy-h*Math.sin(u*Math.PI)*(.22+.55*mod(i*.28,1))+h*.07*Math.cos(i*7);
    scatter(a,b,h*(.021+.047*(1-u)),['#193e38','#76ae48','#d0ed86','#3c7c4d','#aece58'][i%5]);
  }
  C.globalAlpha=1;
}
function paint(){
  if(!width)return;
  scene();
  const drawRows=(from,to)=>{for(const row of rows)if(row.y>=from&&row.y<to)for(const block of row.blocks)drawBlock(row,block)};
  drawRows(-.02,leadY+.04);drawBike(rival);
  if(mode==='menu'||mode==='help'){
    // The cutouts replace the rear-view scooter on the title screen.
    if(width/height>.92)drawRows(leadY+.04,1.22);
    return;
  }
  drawRows(leadY+.04,PLAYER+.075);
  if(mode==='crash'||mode==='over')fall();else drawBike(kid);
  drawRows(PLAYER+.075,1.22);
}
function frame(now){
  let dt=clamp(0,(now-lastFrame)/1000,.08);lastFrame=now;
  if(!document.hidden&&mode!=='loading'){
    // Small fixed upper bound on each physics step even on slow phones.
    while(dt>.000001){let sub=Math.min(dt,1/120);advance(sub);dt-=sub}
    if(mode==='race')sfx.engine(speed);
    paint();
  }
  requestAnimationFrame(frame);
}
