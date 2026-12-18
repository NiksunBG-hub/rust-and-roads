(function(root){
'use strict';
const kinds=['gas','brake','left','right'];
const keyMap={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',w:'gas',s:'brake',a:'left',d:'right'};
function keyInput(e){
 const code=keyMap[e.code]?e.code:(e.key?.length===1?e.key.toLowerCase():e.key);
 return keyMap[code]?{kind:keyMap[code],id:'key:'+code}:null;
}
function editable(e){return !!e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');}
function create(onSteer,onChange=()=>{}){
 const held=Object.fromEntries(kinds.map(k=>[k,new Set()])),sources=new Map();
 let serial=0,nextRepeat=Infinity;
 function direction(){
  let best=null;for(const value of sources.values())if((value.kind==='left'||value.kind==='right')&&(!best||value.order>best.order))best=value;
  return best?.kind||null;
 }
 function sync(){onChange(held);}
 function press(kind,id,now){
  if(!held[kind]||sources.has(id))return false;
  sources.set(id,{kind,order:++serial});held[kind].add(id);
  if(kind==='left'||kind==='right'){onSteer(kind==='left'?-1:1);nextRepeat=now+350;}
  sync();return true;
 }
 function release(id,now){
  const value=sources.get(id);if(!value)return false;
  const before=direction();sources.delete(id);held[value.kind].delete(id);
  const after=direction();if(!after)nextRepeat=Infinity;else if(before!==after)nextRepeat=now+350;
  sync();return true;
 }
 function clear(){sources.clear();for(const k of kinds)held[k].clear();nextRepeat=Infinity;sync();}
 function tick(now){const d=direction();if(d&&now>=nextRepeat){onSteer(d==='left'?-1:1);nextRepeat=now+180;}}
 return {held,press,release,clear,tick};
}
function bind({buttons,active,onSteer}){
 const now=()=>performance.now(),state=create(onSteer,held=>{for(const kind of kinds)buttons[kind].setAttribute('aria-pressed',String(held[kind].size>0));});
 const end=e=>state.release('pointer:'+e.pointerId,now());
 for(const kind of kinds){
  const button=buttons[kind];
  button.addEventListener('pointerdown',e=>{
   // Non-primary touch pointers are real independent inputs, not mouse clicks.
   if((e.pointerType==='mouse'&&e.button!==0)||!active()||button.disabled)return;
   e.preventDefault();
   const id='pointer:'+e.pointerId;
   if(state.press(kind,id,now()))try{button.setPointerCapture(e.pointerId);}catch(err){}
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,end);
  button.addEventListener('contextmenu',e=>e.preventDefault());
  // Native keyboard/button activation remains available, but don't double-step
  // on the compatibility click following a physical pointer press.
  if(kind==='left'||kind==='right')button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&active()&&!button.disabled)onSteer(kind==='left'?-1:1);});
 }
 window.addEventListener('pointerup',end);
 window.addEventListener('pointercancel',end);
 window.addEventListener('keydown',e=>{
  const k=keyInput(e);if(!k||editable(e)||e.ctrlKey||e.altKey||e.metaKey||!active())return;
  e.preventDefault();state.press(k.kind,k.id,now());
 });
 window.addEventListener('keyup',e=>{const k=keyInput(e);if(k)state.release(k.id,now());});
 window.addEventListener('blur',state.clear);
 window.addEventListener('pagehide',state.clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)state.clear();});
 return state;
}
root.RRControls={create,bind,keyInput,editable};
})(typeof window==='undefined'?globalThis:window);
