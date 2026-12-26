const $=sel=>document.querySelector(sel);
const all=sel=>[...document.querySelectorAll(sel)];
const ink='#13132b', cream='#fff9df', yellow='#ffda42';
function surface(w,h,el=document.createElement('canvas')){
  el.width=w;el.height=h;
  const c=el.getContext('2d');
  c.imageSmoothingEnabled=false;
  return c;
}
function stamp(c,rows,palette,x=0,y=0){
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      let color=palette[row[i]];
      if(color){c.fillStyle=color;c.fillRect(x+i,y+j,1,1)}
    }
  });
}
const pictograms={
  flag:['..wwww...www..','..wwbbwwwbbww.','.wbbwwbbbwwbw.','.wbbwwbbbwwbw.','.wwwbbwwwbbww.','.wwwbbwwwbbww.','.wbbwwbbbwwbw.','.wbbwwbbbwwbw.','.wwwbbwwwbbww.','.www.....www..','.ww...........','.ww...........','.ww...........','.ww...........'],
  cup:['..yyyyyyyyyy..','..ywwyyyyyyo..','yyyywyyyyyoyyy','y.yywyyyyyoy.y','y.yywyyyyyoy.y','yo.oyyyyyoo.yy','.yyoyyyyyoyyo.','...ooyyyoo....','....ooooo.....','......yy......','......yo......','....yyyyyy....','...yyyyyyyo...','...oooooooo...'],
  volume:['......ww......','.....www...w..','....wwww....w.','...wwwww.w..w.','wwwwwwww..w..w','wwwwwwww..w..w','wwwwwwww..w..w','wwwwwwww..w..w','wwwwwwww..w..w','wwwwwwww..w..w','...wwwww.w..w.','....wwww....w.','.....www...w..','......ww......'],
  mute:['......ww.......','.....www.......','....wwww.......','...wwwww.......','wwwwwwww.r...r.','wwwwwwww.rr.rr.','wwwwwwww..rrr..','wwwwwwww...r...','wwwwwwww..rrr..','wwwwwwww.rr.rr.','...wwwww.r...r.','....wwww.......','.....www.......','......ww.......'],
  help:['...wwwwww...','..wwwwwwww..','.www....www.','.www....www.','........www.','.......www..','......www...','.....www....','....www.....','....www.....','............','....www.....','....www.....','....www.....'],
  expand:['wwwww....wwwww','wwwww....wwwww','ww..........ww','ww..........ww','ww..........ww','..............','..............','..............','..............','ww..........ww','ww..........ww','ww..........ww','wwwww....wwwww','wwwww....wwwww'],
  collapse:['...ww....ww...','...ww....ww...','...ww....ww...','wwwww....wwwww','wwwww....wwwww','..............','..............','..............','..............','wwwww....wwwww','wwwww....wwwww','...ww....ww...','...ww....ww...','...ww....ww...'],
  pause:['.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.','.wwww..wwww.'],
  play:['kk.........','kkkk.......','kkkkkk.....','kkkkkkkk...','kkkkkkkkkk.','kkkkkkkkkkk','kkkkkkkkkkk','kkkkkkkkkk.','kkkkkkkk...','kkkkkk.....','kkkk.......','kk.........'],
  retry:['....kkkkkk...','...kkkkkkkk..','..kkk....kkk.','.kkk......kkk','.kk.......kkk','kkkkkk....kkk','.kkkk.....kkk','..kk......kkk','.........kkk.','..kk....kkkk.','..kkkkkkkkk..','...kkkkkk....'],
  close:['ww......ww','www....www','.www..www.','..wwwwww..','...wwww...','...wwww...','..wwwwww..','.www..www.','www....www','ww......ww'],
  left:['....kk....','...kkk....','..kkk.....','.kkkkkkkkk','kkkkkkkkkk','.kkkkkkkkk','..kkk.....','...kkk....','....kk....'],
  a:['..kkk..','.kkkkk.','kk...kk','kk...kk','kkkkkkk','kk...kk','kk...kk'],
  d:['kkkkk..','kkkkkk.','kk..kkk','kk...kk','kk..kkk','kkkkkk.','kkkkk..']
};
pictograms.right=pictograms.left.map(r=>[...r].reverse().join(''));
function icon(el,name){
  let rows=pictograms[name];
  stamp(surface(rows[0].length,rows.length,el),rows,{w:cream,k:ink,b:'#999cbb',y:yellow,o:'#ee9023',r:'#ff6949'});
}
const digits=[
  [62,127,99,99,99,99,99,127,62],[12,28,60,12,12,12,12,63,63],
  [62,127,99,7,14,28,56,127,127],[126,127,3,30,30,3,99,127,62],
  [6,14,30,54,102,127,127,6,6],[127,127,96,126,127,3,99,127,62],
  [30,62,112,126,127,99,99,127,62],[127,127,3,7,14,28,24,24,24],
  [62,127,99,62,62,99,99,127,62],[62,127,99,99,127,63,7,62,60]
];
function meter(el,n,isBest=false){
  n=Math.floor(n);
  if(el.value===n)return;
  el.value=n;
  const s=String(n).padStart(5,'0');
  const c=surface(9*s.length+11,9,el);
  c.fillStyle=isBest?yellow:cream;
  [...s].forEach((v,i)=>digits[v].forEach((line,y)=>{
    for(let b=0;b<7;b++)if(line & (64>>b))c.fillRect(i*9+b,y,1,1);
  }));
  stamp(c,['kkkkkkkk.','kkkkkkkkk','kk..kk.kk','kk..kk.kk','kk..kk.kk','kk..kk.kk'],{k:c.fillStyle},s.length*9+2,3);
  el.setAttribute('aria-label',(isBest?'最佳里程':'本次里程')+n+' 米');
}
// Large square strokes keep the main controls legible even with no Chinese system font.
function glyph(c,ch){
  const h=(x,y,w,t=2)=>c.fillRect(x,y,w,t);
  const v=(x,y,t,w=2)=>h(x,y,w,t);
  const d=(x,y,n,dx=1,dy=1,w=2)=>{for(let i=0;i<n;i++)h(x+i*dx,y+i*dy,w,2)};
  switch(ch){
    case '开': h(1,1,14);h(0,7,16);v(4,3,8,2);v(10,3,13,3);d(4,10,5,-1,1,2);break;
    case '始':v(2,0,5);h(0,4,7);v(1,5,5);v(5,5,5);d(2,9,5,1,1);d(5,9,6,-1,1);d(10,0,4,-1,1);h(7,5,8);d(12,2,3);v(14,5,3);v(8,8,8);v(14,8,8);h(8,8,8);h(8,13,8);break;
    case '追':d(1,0,3);h(0,6,4);v(2,6,7);d(2,12,3,-1,1);h(4,13,2);h(5,14,11);v(9,0,3);v(6,2,11);h(6,2,9);v(13,2,5);h(6,5,9);h(6,8,10);v(14,8,5);h(6,11,10);break;
    case '击':h(2,2,12);h(0,6,16);v(7,0,15,3);v(1,9,7);v(13,9,7);h(1,13,14);break;
    case '再':h(0,0,16);v(7,1,10);h(2,4,12);v(2,4,12);v(12,4,12);h(2,7,12);h(0,10,16);h(10,14,4);break;
    case '来':h(1,2,14);v(7,0,16);h(0,7,16);d(2,4,2);d(12,4,2,-1);d(6,8,6,-1,1,3);d(8,8,6,1,1,3);break;
    case '一':h(0,7,16,3);break;
    case '局':v(2,0,11);h(2,0,13);v(13,0,5);h(2,3,13);h(2,6,14);d(2,10,3,-1,2);v(14,7,9);h(12,14,4);v(5,9,6);v(10,9,6);h(5,9,7);h(5,13,7);break;
    case '继':case '续':d(3,0,4,-1);h(0,5,5);d(4,5,5,-1);h(0,10,6);h(0,14,5);
      if(ch==='继'){v(6,0,16);h(6,14,10);v(11,0,13);h(8,5,8);v(8,1,3);v(14,1,3);d(11,7,4,-1);d(12,7,3)}
      else{h(7,2,8);v(10,0,6);h(6,5,10);v(14,6,2);d(7,7,2);h(6,10,10);v(11,7,4);d(10,11,4,-1);d(11,11,4)}break;
    case '左':v(5,0,5);h(0,3,16);d(5,5,6,-1);h(6,7,9);v(9,8,6);h(3,13,13);break;
    case '右':v(6,0,5);h(0,3,16);d(6,4,7,-1);v(4,8,8);v(13,8,8);h(4,8,11);h(4,13,11);break;
    case '换':v(2,0,16);h(0,3,5);h(0,8,5);h(0,14,3);d(8,0,3,-1);h(8,1,6);d(12,2,3,-1);v(6,5,5);h(6,5,9);v(13,5,5);v(9,5,6);h(5,9,11);d(9,11,4,-1);d(11,11,4);break;
    case '道':d(0,0,3);h(0,6,4);v(2,6,7);d(2,12,3,-1);h(4,13,2);h(5,14,11);h(6,0,2);h(13,0,2);h(5,2,11);h(9,4,2);v(6,5,8);v(14,5,8);h(6,5,10);h(6,8,10);h(6,11,10);break;
  }
}
function caption(el){
  const s=el.dataset.type, c=surface(s.length*18-2,16);
  c.fillStyle=s==='左右换道'?cream:ink;
  for(const ch of s){glyph(c,ch);c.translate(18,0)}
  el.setAttribute('aria-label',s);el.replaceChildren(c.canvas);
}
function obstacleArt(){
  const cone=[
    '........kkkk........','.......kyoork.......','.......kyorrk.......','.......kyorrk.......',
    '......kwwwwwbk......','......kwwwwbbk......','......kyooorak......','.....kyyooorrak.....',
    '.....kyooorrrah.....','.....kwooorrrah.....','....kwwwwwwwbbbk....','....kwwwwwwbbbbk....',
    '....kyyooorrrrah....','...kyyyooorrrraah...','...kyyooorrrrraah...','..kkyooorrrrraaahk..',
    '.kookkkraaaaakkkrrk.','kyoorrkkkkkkkkrrrrak','krrrrrrrrrrrrraaaaak','kaaaaaaaaaaaaaaaaahk',
    '.kkkkkkkkkkkkkkkkkk.'
  ];
  const rock=[
    '........kkkkkk.........','......kkwwwllmk........','.....kwwlllllmmkk......',
    '....kwllllllmmmmmkk....','...kwllmmmmlmmmmmmdk...','..kwllmmmmmmlmmmdddk...',
    '..kllmmmmdddllmddddkk..','.klmmdmmdddddmdddsdsk..','.kmmdmddddddmmmddsssk..',
    'kmdddmmddddmddsssssssk.','kdddddmmdddddssssssssk.','ksdddddddddsssssssssk..',
    '.kkssssssssssssskkkk...','...kkkkkkkkkkkkk.......'
  ];
  const barrier=surface(30,20);
  for(let x of [3,22]){
    barrier.fillStyle=ink;barrier.fillRect(x,0,5,19);barrier.fillRect(x-2,17,9,3);
    barrier.fillStyle='#a1999e';barrier.fillRect(x+1,1,3,16);
    barrier.fillStyle='#ece5d2';barrier.fillRect(x+1,1,1,16);
  }
  barrier.fillStyle=ink;barrier.fillRect(0,2,30,11);
  for(let y=3;y<=11;y++)for(let x=1;x<=28;x++){
    barrier.fillStyle=(x+y)%10<5?(y===3?'#fff79f':y>9?'#f18e20':'#ffca17'):(y===3?'#565067':'#2c2633');
    barrier.fillRect(x,y,1,1)
  }
  const palette={k:'#211d2a',h:'#58232b',a:'#aa291e',r:'#ff481a',o:'#fe7820',y:'#ffbb54',w:'#fffbe3',b:'#d0cbd6',l:'#c5bec2',m:'#918d9b',d:'#656272',s:'#423c4c'};
  return [cone,rock].map(rows=>{
    let c=surface(rows[0].length,rows.length);
    stamp(c,rows,palette);
    return c.canvas;
  }).concat(barrier.canvas);
}
all('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
all('[data-type]').forEach(caption);
const obstacles=obstacleArt();
