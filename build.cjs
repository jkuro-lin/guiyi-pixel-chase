// Run with Node.js. The finished game can be opened directly from disk.
const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync('src/'+file,'utf8');
const images={};
for(const file of fs.readdirSync('art/web').filter(f=>f.endsWith('.webp'))){
  images[file.split('.')[0]]='data:image/webp;base64,'+fs.readFileSync('art/web/'+file).toString('base64');
}
const clips={};
for(const name of ['menu','race'])clips[name]=fs.readFileSync('audio/'+name+'.wav').toString('base64');
const page=read('screen.html')
  .replace('/* STYLE */',()=>read('screen.css'))
  .replace('/* GAME */',()=>['"use strict";','const resources='+JSON.stringify(images)+';',
    'const clips='+JSON.stringify(clips)+';',read('pixels.js'),read('audio.js'),read('game.js'),read('input.js')].join('\n'));
fs.writeFileSync('index.html',page);
console.log('index.html · '+Math.ceil(Buffer.byteLength(page)/1024)+' KiB');
