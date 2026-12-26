// Smoke tests against the actual single file, with no development server.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('index.html')).href;
const errors=[];
const watch=p=>{
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('unexpected network request')});
};
async function state(p,s,timeout=7500){
  await p.waitForSelector('#stage[data-mode="'+s+'"]',{timeout});
}
async function shot(p,n){
  await p.waitForTimeout(260);
  await p.screenshot({path:'test/'+n+'.png'});
}
async function desktop(b){
  const p=await b.newPage({viewport:{width:1366,height:768}});
  watch(p);p.setDefaultTimeout(3500);
  await p.goto(url);await state(p,'menu');
  assert.equal(await p.title(),'一定要玩鬼一');
  await shot(p,'pc');
  await p.click('#sound');assert.equal(await p.getAttribute('#sound','title'),'开启音效');
  await p.click('#help');await state(p,'help');await p.keyboard.press('Escape');await state(p,'menu');
  await p.click('#sound');
  await p.click('#full');await p.waitForFunction(()=>!!document.fullscreenElement);
  await p.click('#full');await p.waitForFunction(()=>!document.fullscreenElement);
  await p.click('#start');await state(p,'race');await p.keyboard.press('a');
  await p.waitForTimeout(220);await p.keyboard.press('d');
  await p.waitForTimeout(130);await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(300);await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('p');await state(p,'pause');
  const dist=await p.getAttribute('#meters','aria-label');
  await p.waitForTimeout(330);assert.equal(await p.getAttribute('#meters','aria-label'),dist);
  await p.keyboard.press('p');await state(p,'race');
  await state(p,'crash');await p.waitForTimeout(370);await shot(p,'plunge');
  await state(p,'over');const total=await p.innerText('#total');console.log('desktop record',total);
  assert.ok(parseInt(total)>25);
  await p.click('#again');await state(p,'race');
  await p.keyboard.press('Space');await state(p,'pause');await p.click('#break [data-home]');await state(p,'menu');
  await p.reload();await state(p,'menu');
  assert.ok((await p.getAttribute('#best','aria-label')).includes(String(parseInt(total))));
  await p.keyboard.press('Enter');await state(p,'race');
  await p.keyboard.press('ArrowLeft');
  await state(p,'crash');await p.waitForTimeout(270);await p.screenshot({path:'test/jump.png'});
  await state(p,'over');const hit=parseInt(await p.innerText('#total'));
  assert.ok(hit>7&&hit<17);assert.equal(await p.innerText('#record'),total);
  await p.keyboard.press('Enter');await state(p,'race');
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await state(p,'pause');
  console.log('desktop controls, sound, fullscreen, crash, restart, saved record and blur OK');
  await p.close();
}
async function mobile(b){
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  watch(p);p.setDefaultTimeout(4000);
  await p.goto(url);await state(p,'menu');
  await shot(p,'phone');await p.tap('#help');await shot(p,'howmobile');await p.tap('#go');await state(p,'race');
  await p.touchscreen.tap(84,565);await shot(p,'leftside');await state(p,'crash');await state(p,'over');
  assert.ok(parseInt(await p.innerText('#total'))<17);
  await p.tap('#again');await p.tap('#right');await shot(p,'rightside');
  await p.tap('#pause');await p.tap('#break [data-home]');await state(p,'menu');
  await p.setViewportSize({width:844,height:390});await shot(p,'widephone');await p.tap('#help');await shot(p,'widehow');await p.tap('#go');
  await p.tap('#pause');await shot(p,'widepause');await p.tap('#resume');await state(p,'over');await shot(p,'wideend');
  console.log('touch steering, retry, orientation and pause OK');await p.close();
}
async function sizes(b){
  const p=await b.newPage();watch(p);await p.goto(url);await state(p,'menu');
  for(const [width,height] of [[1024,768],[1440,900],[1920,1080],[320,568],[768,1024],[600,600],[640,360]]){
    await p.setViewportSize({width,height});await shot(p,'menu'+width);
    const rects=await p.evaluate(()=>['#scores','#controls','h1','#menuCrew','#start','#guide'].map(s=>document.querySelector(s).getBoundingClientRect().toJSON()));
    for(let r of rects)assert.ok(r.x>=0&&r.right<=width+.5&&r.y>=0&&r.bottom<=height+.5,JSON.stringify(r));
    assert.ok(rects[0].right<rects[1].left);
    for(let i=2;i<5;i++)assert.ok(rects[i].bottom<rects[i+1].top,'overlap at '+width+'x'+height);
    assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#menuCrew img')].every((img,i)=>
      img.naturalWidth>0&&img.src===document.querySelectorAll('#how .crew img')[i].src)));
  }
  console.log('7 menu sizes OK');await p.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{const results=await Promise.allSettled([desktop(b),mobile(b),sizes(b)]);
    assert.deepEqual(errors,[]);for(const r of results)if(r.status==='rejected')throw r.reason;
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
