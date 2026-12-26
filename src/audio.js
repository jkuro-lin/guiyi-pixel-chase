function load(key,fallback){
  try{return localStorage.getItem('guiyi.v1.'+key)??fallback}catch{return fallback}
}
function save(key,value){
  try{localStorage.setItem('guiyi.v1.'+key,String(value))}catch{}
}
// Both original video soundtracks and the effects share one output and mute button.
const sfx=(()=>{
  let ctx,gain,motor,level,noise,on=load('sfx','1')!=='0';
  const tracks={menu:{gap:5},race:{gap:7}};
  let current=null,paused=false,player=null,offset=0,started=0;
  const blocked=()=>on&&ctx&&ctx.state!=='running';
  async function prepare(name){
    const slot=tracks[name];
    if(slot.loading||slot.buffer)return;
    slot.loading=true;
    try{
      const bytes=Uint8Array.from(atob(clips[name]),c=>c.charCodeAt(0));
      const audio=await ctx.decodeAudioData(bytes.buffer);
      // An AudioBuffer starts zero-filled. Keep precisely N silent seconds after
      // the last sample, so a slow animation frame cannot change a loop's timing.
      const loop=ctx.createBuffer(audio.numberOfChannels,audio.length+slot.gap*audio.sampleRate,audio.sampleRate);
      for(let i=0;i<audio.numberOfChannels;i++)loop.getChannelData(i).set(audio.getChannelData(i));
      slot.buffer=loop;
      if(current===slot)sync();
    }catch(err){console.error('无法播放音轨',name,err)}
    finally{slot.loading=false}
  }
  function stop(){
    if(!player)return;
    offset=(ctx.currentTime-started)%player.buffer.duration;
    player.stop();player.disconnect();player=null;
  }
  function sync(){
    if(!ctx||!on||!current||paused||document.hidden){stop();return}
    if(!current.buffer||player||blocked())return;
    player=ctx.createBufferSource();player.buffer=current.buffer;player.loop=true;
    player.connect(gain);started=ctx.currentTime-offset;
    player.start(0,offset);
  }
  function scene(mode){
    const target=mode==='menu'||mode==='help'?tracks.menu:
      mode==='race'||mode==='pause'?tracks.race:null;
    if(target!==current){stop();offset=0;current=target}
    paused=mode==='pause';
    if(!ctx&&current&&on)unlock();
    sync();
  }
  function unlock(){
    if(!on)return;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        gain=ctx.createGain();gain.gain.value=.45;gain.connect(ctx.destination);
        ctx.onstatechange=()=>{drawButton();sync()};
        prepare('menu');prepare('race');
        noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        level=ctx.createGain();level.gain.value=0;level.connect(gain);
        motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=72;motor.connect(level);motor.start();
      }
      if(blocked())ctx.resume().then(()=>{drawButton();sync()}).catch(drawButton);
      drawButton();
    }catch{on=false;drawButton()}
  }
  function sweep(from,to,t,vol,wave='square',delay=0){
    if(!on||!gain)return;
    let start=ctx.currentTime+delay;
    const out=ctx.createGain(),n=wave==='noise',src=n?ctx.createBufferSource():ctx.createOscillator();
    let f;
    if(n){
      src.buffer=noise;
      let filter=ctx.createBiquadFilter();filter.type='lowpass';src.connect(filter);filter.connect(out);f=filter.frequency;
    }else{src.type=wave;src.connect(out);f=src.frequency}
    f.setValueAtTime(from,start);f.exponentialRampToValueAtTime(to,start+t);
    out.connect(gain);
    out.gain.setValueAtTime(.0001,start);out.gain.linearRampToValueAtTime(vol,start+.009);
    out.gain.exponentialRampToValueAtTime(.0001,start+t);
    src.start(start);src.stop(start+t+.01);
  }
  function drawButton(){
    const waiting=!!blocked();
    $('#soundHint').hidden=!waiting;
    icon($('#sound canvas'),on&&!waiting?'volume':'mute');
    $('#sound').title=waiting?'点击开启声音':on?'关闭音效':'开启音效';
    $('#sound').setAttribute('aria-label',$('#sound').title);
  }
  function engine(speed){
    if(!level)return;
    level.gain.setTargetAtTime(on&&speed>0?.068:0,ctx.currentTime,.04);
    motor.frequency.setTargetAtTime(50+speed*105,ctx.currentTime,.05);
  }
  drawButton();
  document.addEventListener('visibilitychange',sync);
  return {unlock,engine,scene,toggle(){
    if(blocked()){unlock();return}
    on=!on;save('sfx',+on);unlock();drawButton();
    if(gain)gain.gain.setTargetAtTime(on?.45:0,ctx.currentTime,.015);
    sync();
    if(!on)offset=0;
    if(on)sweep(410,710,.13,.2);
  },
  go(){sweep(130,780,.55,.15,'triangle');sweep(1400,110,.2,.08,'noise')},
  steer(){sweep(790,170,.14,.13,'noise');sweep(190,90,.075,.13,'triangle')},
  tap(){sweep(440,320,.09,.09)},
  crash(){sweep(2400,80,.34,.55,'noise');sweep(165,26,.4,.29,'sawtooth')},
  splash(){
    sweep(600,3900,.18,.5,'noise');sweep(4200,190,.56,.45,'noise',.1);
    for(let i=0;i<7;i++)sweep(100+i*17,270+i*55,.12,.25,'sine',.08+i*.065)
  },
  score(){sweep(700,1420,.26,.18,'triangle')}};
})();
