function bind(id,fn){
  $(id).addEventListener('click',()=>{sfx.unlock();fn()});
}
bind('#start',play);bind('#again',play);bind('#go',play);
bind('#help',()=>{sfx.tap();switchTo('help')});
bind('.close',()=>{sfx.tap();menu()});
bind('#pause',pauseGame);bind('#resume',resume);
$('#sound').addEventListener('click',()=>sfx.toggle());
$('#soundHint').addEventListener('click',sfx.unlock);
stage.addEventListener('click',e=>{
  if(mode==='menu'&&!e.target.closest('button'))sfx.unlock();
});
for(let button of all('[data-home]'))button.addEventListener('click',()=>{sfx.tap();menu()});
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await stage.requestFullscreen({navigationUI:'hide'});
  }catch{
    $('#full').hidden=true;
  }
}
if(!document.fullscreenEnabled)$('#full').hidden=true;
bind('#full',fullscreen);
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  icon($('#full canvas'),full?'collapse':'expand');
  $('#full').title=full?'退出全屏 (F)':'全屏 (F)';
  $('#full').setAttribute('aria-label',full?'退出全屏':'全屏');
});
function direction(key){return ({ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1})[key]||0}
window.addEventListener('keydown',e=>{
  const key=e.code;
  if(mode==='loading'||e.metaKey||e.altKey||e.ctrlKey)return;
  const action=key==='Space'||key==='Enter'||key==='NumpadEnter';
  if(e.repeat){if(action||direction(key))e.preventDefault();return}
  if(action&&document.activeElement.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return;
  if(key==='KeyF'&&!$('#full').hidden){fullscreen();return}
  if(key==='KeyM'){sfx.toggle();return}
  if(mode==='menu'&&!action)sfx.unlock();
  if(action||direction(key)||key==='Escape'||key==='KeyP')e.preventDefault();
  if(key==='Escape'&&document.fullscreenElement)return;
  if(mode==='help'&&key==='Escape'){menu();return}
  if(action&&['menu','help','over'].includes(mode)){play();return}
  if(key==='Escape'||key==='KeyP'||key==='Space'){
    if(mode==='race')pauseGame();else if(mode==='pause')resume();
    return;
  }
  if(mode==='race'&&direction(key)){
    held={key,dir:direction(key)};pressedAt=tick;steer(kid,held.dir);
  }
});
window.addEventListener('keyup',e=>{if(e.code===held?.key)held=null});
for(let side of [-1,1]){
  const btn=$(side<0?'#left':'#right');
  btn.addEventListener('pointerdown',e=>{
    if(mode==='race'){e.preventDefault();steer(kid,side)}
  });
  btn.addEventListener('click',e=>{if(e.detail===0&&mode==='race')steer(kid,side)});
}
stage.addEventListener('pointerdown',e=>{
  if(mode!=='race'||e.target.closest('button')||!e.isPrimary||e.button!==0)return;
  movePointer={id:e.pointerId,x:e.clientX,y:e.clientY,swiped:false};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
  if(!movePointer||mode!=='race'||movePointer.id!==e.pointerId)return;
  const dx=e.clientX-movePointer.x;
  if(Math.abs(dx)>Math.min(50,stage.clientWidth*.085)){
    steer(kid,Math.sign(dx));movePointer.x=e.clientX;movePointer.swiped=true;
  }
});
stage.addEventListener('pointerup',e=>{
  if(!movePointer||movePointer.id!==e.pointerId)return;
  if(mode==='race'&&!movePointer.swiped&&Math.abs(e.clientY-movePointer.y)<42)
    steer(kid,e.clientX<stage.clientWidth*.5?-1:1);
  movePointer=null;
});
stage.addEventListener('pointercancel',()=>movePointer=null);
stage.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',pauseGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
async function boot(){
  for(const img of all('img[data-art]'))img.src=resources[img.dataset.art];
  await Promise.all(['village','villageB','kid','rival','logo'].map(async name=>{
    const img=new Image();img.src=resources[name];art[name]=img;await img.decode();
  }));
  menu();resize();paint();
  window.addEventListener('resize',resize);
  requestAnimationFrame(frame);
}
boot().catch(e=>{$('#loading').textContent='载入失败，请使用新版浏览器重新打开';console.error(e)});
