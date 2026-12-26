// Deterministic playthroughs of the same simulation as the embedded game.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const sfx=new Proxy({}, {get(){return ()=>{}}});
const ui={dataset:{},style:{},firstChild:{},focus(){},getContext(){}};
const env={console,assert,sfx,load:()=>0,save(){},meter(){},$:()=>ui,all:()=>[],stage:ui,document:{querySelector:()=>({getContext(){}})},performance,matchMedia:()=>({matches:false})};
const run=fs.readFileSync('src/game.js','utf8')+`
let seed=1327;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let waves=0,hazards=0;
for(const aspect of [1.778,1,.75,.46]){
  height=800;width=aspect*height;
  track=Math.min(aspect*.57,Math.max(.545,aspect*.374));
  stride=track*.309;bikeH=Math.min(.195,track*.42);
  for(let run=0;run<6;run++){
    play();let prev=null;
    for(let i=0;i<120*80;i++){
      const next=rows.find(row=>row.y<PLAYER+.17*bikeH+.26*bikeH);
      if(next&&next!==prev&&next.y>PLAYER-.16){
        assert.ok(Math.abs(next.clear-kid.target)<=1);
        assert.ok(next.blocks.every(b=>b.lane!==next.clear));
        steer(kid,next.clear-kid.target);prev=next;waves++;hazards+=next.blocks.length;
      }
      advance(1/120);
      assert.equal(mode,'race','safe path blocked after '+meters+' m');
      for(const row of rows){
        if(Math.abs(row.y-(leadY+bikeH*.12))<bikeH*.18)
          for(const b of row.blocks)assert.ok(Math.abs(rival.pos-b.lane)*stride>bikeH*(.12+blockWidth(b.type)*.395),'leader clipped hazard');
      }
    }
    assert.ok(meters>1000);
  }
}
console.log('24 runs over 1000 m. Avoided',hazards,'hazards in',waves,'rows.');
`;
vm.runInNewContext(run,env);
