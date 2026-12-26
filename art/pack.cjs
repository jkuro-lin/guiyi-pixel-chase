// Repack the ImageGen sheets for the offline edition. Requires sharp only at this step.
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
process.chdir(__dirname);
fs.mkdirSync('web',{recursive:true});
async function pack(name,source,region,width,quality=95){
  let image=sharp(source+'.png');
  if(region){
    const [left,top,w,h]=region;
    image=image.extract({left,top,width:w,height:h});
  }
  if(width)image=image.resize({width});
  const info=await image.webp({quality,alphaQuality:100,smartSubsample:true,effort:5}).toFile('web/'+name+'.webp');
  console.log(name, info.width,info.height,info.size);
}
(async()=>{
  await pack('village','village',null,1536,94);
  await pack('villageB','village-b',null,1536,94);
  await pack('logo','logo',[6,77,2164,600],1082,98);
  await pack('kid','atlas',[244,5,280,500],140,99);
  await pack('rival','atlas',[1012,5,280,500],140,99);
  await pack('portrait','atlas',[166,535,420,484],210,98);
  await pack('boy','cutouts',[28,22,490,1000],245,97);
  await pack('bike','cutouts',[524,64,536,954],268,97);
  // The final cutout's lower edge extends left of the handlebars in the middle slot.
  const raw=await sharp('cutouts.png').extract({left:986,top:48,width:518,height:960}).ensureAlpha().raw().toBuffer();
  for(let y=0;y<200;y++)for(let x=0;x<90;x++)raw[(y*518+x)*4+3]=0;
  await sharp(raw,{raw:{width:518,height:960,channels:4}}).resize(259).webp({quality:98,alphaQuality:100}).toFile('web/ending.webp');
})();
