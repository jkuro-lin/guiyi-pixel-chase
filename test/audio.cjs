const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('index.html')).href;
const sourceLength=name=>{
  const bytes=fs.readFileSync('audio/'+name+'.wav');
  return bytes.readUInt32LE(bytes.indexOf('data')+4)/bytes.readUInt32LE(28);
};
async function testTrack(browser,name,gap){
  const p=await browser.newPage({viewport:{width:980,height:640}});
  p.on('pageerror',e=>console.error(e));
  await p.addInitScript(()=>{
    // Slow only the simulated road so the test driver can listen for a second pass.
    const raf=window.requestAnimationFrame.bind(window);
    let previous=0;
    window.requestAnimationFrame=cb=>raf(t=>{
      if(cb.name!=='frame')return cb(t);
      if(!previous)previous=t;
      previous+=.25;cb(previous);
    });
    const start=AudioBufferSourceNode.prototype.start;
    const stop=AudioBufferSourceNode.prototype.stop;
    window.plays=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop){
        const tap=this.context.createAnalyser();
        tap.fftSize=1024;this.connect(tap);
        const chunk=new Float32Array(tap.fftSize),ctx=this.context;
        const play={duration:this.buffer.duration,at:ctx.currentTime,offset:args[1],levels:[]};
        this.info=play;window.plays.push(play);
        const timer=setInterval(()=>{
          if(play.stopped){clearInterval(timer);return}
          tap.getFloatTimeDomainData(chunk);
          play.levels.push([ctx.currentTime-play.at,Math.max(...chunk)]);
        },35);
      }
      return start.apply(this,args);
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
      if(this.info)this.info.stopped=true;
      return stop.apply(this,args);
    };
  });
  await p.goto(url);
  await p.waitForSelector('#start');
  if(await p.isVisible('#soundHint'))await p.click('#soundHint');
  const count=async n=>p.waitForFunction(n=>window.plays.length===n,n,{timeout:3000});
  await count(1);
  if(name==='race'){await p.click('#start');await count(2)}
  const duration=sourceLength(name)+gap;
  await p.waitForFunction(s=>window.plays.at(-1).stopped||window.plays.at(-1).levels.at(-1)?.[0]>s,duration+.8,{timeout:22000});
  console.log(name,await p.evaluate(()=>[document.querySelector('#stage').dataset.mode,document.querySelector('#meters').getAttribute('aria-label'),window.plays.map(x=>[x.duration,x.stopped,x.levels.at(-1)?.[0]])]));
  const list=await p.evaluate(()=>window.plays);
  const last=list.at(-1);
  assert.equal(list.length,name==='race'?2:1);
  if(name==='race')assert.ok(list[0].stopped);
  assert.ok(Math.abs(last.duration-duration)<.0001);
  const peak=(a,b)=>Math.max(...last.levels.filter(([t])=>t>=a&&t<=b).map(pair=>pair[1]));
  assert.ok(peak(.05,duration-gap)>.01);
  assert.equal(peak(duration-gap+.15,duration-.12),0);
  assert.ok(peak(duration+.07,duration+.8)>.01);
  console.log(name,'clip',sourceLength(name).toFixed(3),'s +',gap,'s silence, repeat verified at',last.duration.toFixed(3),'s');
  if(name==='race'){
    await p.click('#pause');assert.ok(await p.evaluate(()=>window.plays.at(-1).stopped));
    await p.click('#resume');await count(3);
    assert.ok(await p.evaluate(()=>window.plays.at(-1).offset>.35));
    await p.click('#pause');await p.click('#break [data-home]');await count(4);
    assert.ok(await p.evaluate(()=>window.plays.at(-1).offset===0&&window.plays.at(-1).duration>12.87));
  }else{
    await p.click('#sound');assert.ok(await p.evaluate(()=>window.plays.at(-1).stopped));
    await p.click('#sound');await count(2);
  }
  await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{await Promise.all([testTrack(b,'menu',5),testTrack(b,'race',7)])}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
