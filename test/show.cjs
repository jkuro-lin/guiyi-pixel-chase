const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try {
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())});
    p.on('pageerror',err=>console.error('pageerror',err));
    await p.goto(pathToFileURL(path.resolve('index.html')).href);
    await p.waitForSelector('#stage[data-mode="menu"]',{timeout:4500});
    const shot=async(name,w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);await p.screenshot({path:'test/'+name+'.png'})};
    await shot('large',1440,900);
    await shot('mobile',390,844);
    await shot('desktop',1366,768);
    await p.click('#help');await shot('help',1200,720);
    await p.click('#go');await p.waitForTimeout(980);await shot('playing',1200,720);
    await p.keyboard.press('p');await shot('pause',1200,720);
    await p.click('#resume');await p.waitForSelector('#over',{timeout:11000});await shot('gameover',1200,720);
    await shot('lostsmall',390,844);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
