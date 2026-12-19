
(function(){
'use strict';
const id=PORTAL_ID,key='rust_roads_portal_'+id+'_v1',keys=[key,'rr_lang'],cache=Object.create(null),pending=new Map();
let sdk=null,initialized=false,ad=false,paused=false,silent=false,playing=false,reported=false,loaded=false,hook={mute(){},inert(){}},write=Promise.resolve(),first=true,timer=0,mode='none',lastSave=false,writing=false;
const urls={crazygames:'https://sdk.crazygames.com/crazygames-sdk-v3.js',poki:'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',playgama:'https://bridge.playgama.com/v2/stable/playgama-bridge.js'};
const timeout=(p,ms=4500)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('SDK timeout')),ms);Promise.resolve(p).then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)});});
function script(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function localGet(k){try{return localStorage.getItem(id+':'+k)}catch(e){return null}}
function localSet(k,v){try{localStorage.setItem(id+':'+k,v);return true}catch(e){return false}}
function loadLocal(){mode='local';for(const k of keys){const v=localGet(k);if(v!=null)cache[k]=v;}lastSave=true;}
function valid(k,v){if(v==null)return true;if(k==='rr_lang')return v==='bg'||v==='en';try{const x=JSON.parse(v);return x&&Array.isArray(x.owned)&&x.daily&&Number.isFinite(x.cash);}catch{return false;}}
function label(ok){const el=document.getElementById('hsave');if(el)el.textContent=window.RR_LANG==='bg'?(ok?'✓ Запазено':'Само текуща сесия'):(ok?'✓ Progress saved':'Session only');}
function signal(on){if(!initialized||id==='playgama'||reported===on)return;try{if(id==='crazygames')sdk.game[on?'gameplayStart':'gameplayStop']();else sdk[on?'gameplayStart':'gameplayStop']();reported=on;}catch(e){console.warn('Portal event',e);}}
function sync(){signal(playing&&!ad&&!paused&&!document.hidden);hook.mute();hook.inert(ad||paused);}
async function init(){try{await timeout(script(urls[id]),4000);sdk=id==='crazygames'?window.CrazyGames.SDK:id==='poki'?window.PokiSDK:window.bridge;
await timeout(id==='playgama'?sdk.initialize():sdk.init(),5000);initialized=true;
if(id==='playgama'){const p=sdk.platform;paused=!!p.isPaused;silent=p.isAudioEnabled===false;const lang=p.language;if(lang)window.RR_LANG=/^bg/i.test(lang)?'bg':'en';document.documentElement.lang=window.RR_LANG;
p.on(sdk.EVENT_NAME?.PAUSE_STATE_CHANGED||'pause_state_changed',v=>{paused=!!v;sync()});p.on(sdk.EVENT_NAME?.AUDIO_STATE_CHANGED||'audio_state_changed',v=>{silent=!v;hook.mute()});
const vs=await timeout(sdk.storage.get(keys),5000);if(!Array.isArray(vs)||vs.length!==keys.length)throw Error('Storage read failed');for(let i=0;i<keys.length;i++){const v=vs[i],k=keys[i],str=v==null?null:typeof v==='string'?v:JSON.stringify(v);if(!valid(k,str))throw Error('Invalid stored progress');if(str!=null)cache[k]=str;}mode='bridge';lastSave=true;
}else if(id==='crazygames'){try{const vs=keys.map(k=>sdk.data.getItem(k));if(vs.some((v,i)=>!valid(keys[i],v)))throw Error('Invalid saved progress');mode='sdk';lastSave=true;for(let i=0;i<keys.length;i++){const k=keys[i],v=vs[i],old=localGet(k);if(v!=null)cache[k]=String(v);else if(old!=null&&valid(k,old)){cache[k]=old;pending.set(k,old);}}if(pending.size)flush();}catch(e){if(/dataModuleDisabled|data.module.*disabled/i.test(String(e?.message||e)))loadLocal();else{mode='none';console.warn('Refusing to overwrite unread progress',e);}}try{const settings=sdk.game.settings;silent=!!settings?.muteAudio;sdk.game.addSettingsChangeListener?.(v=>{silent=!!v.muteAudio;hook.mute()});}catch(e){}}
else loadLocal();
if(cache.rr_lang==='bg'||cache.rr_lang==='en'){window.RR_LANG=cache.rr_lang;document.documentElement.lang=cache.rr_lang;}
}catch(e){console.warn('SDK unavailable in standalone preview',e);if(id!=='playgama'&&!initialized)loadLocal();}}
function get(k){return cache[k]??null;}
function set(k,v,immediate=true){v=String(v);if(cache[k]!==v){cache[k]=v;pending.set(k,v);}if(immediate||mode!=='bridge')flush();else if(!timer)timer=setTimeout(()=>{timer=0;flush();},300);}
function flush(){if(timer){clearTimeout(timer);timer=0;}if(mode==='none'){lastSave=false;return Promise.resolve(false);}if(mode!=='bridge'){let ok=true;for(const [k,v] of [...pending]){try{if(mode==='sdk')sdk.data.setItem(k,v);else if(!localSet(k,v))throw Error('Storage unavailable');pending.delete(k);}catch(e){ok=false;console.warn('Save failed',e);}}lastSave=ok&&!pending.size;return Promise.resolve(lastSave);}if(writing)return write;if(!pending.size)return Promise.resolve(lastSave);writing=true;const drain=async()=>{while(pending.size){const entries=[...pending];pending.clear();try{await sdk.storage.set(entries.map(x=>x[0]),entries.map(x=>x[1]));}catch(e){for(const [k,v] of entries)if(!pending.has(k)&&cache[k]===v)pending.set(k,v);console.warn('Bridge save failed',e);return false;}}return true;};write=drain().then(ok=>{lastSave=ok;label(ok);return ok;}).finally(()=>{writing=false;if(pending.size&&!timer)timer=setTimeout(()=>{timer=0;flush();},1500);});return write;}
function ready(){if(loaded)return;loaded=true;if(initialized)try{if(id==='poki')sdk.gameLoadingFinished();if(id==='playgama')sdk.platform.sendMessage(sdk.PLATFORM_MESSAGE?.GAME_READY||'game_ready');}catch(e){console.warn('Ready event',e)}}
async function beforeStart(){if(ad||paused)return;if(!first&&initialized&&(id==='poki'||id==='playgama')){ad=true;sync();try{await flush();if(id==='poki')await sdk.commercialBreak();else if(sdk.advertisement.isInterstitialSupported!==false)await sdk.advertisement.showInterstitial();}catch(e){console.warn('Ad break',e);}finally{ad=false;sync();}}first=false;}
function gameplay(v){v=!!v;if(v===playing)return;playing=v;sync();if(!v)flush();}
document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{gameplay(false);flush();});
window.RRPortal={id,init,get,set,flush,canSave:()=>mode!=='none'&&lastSave,ready,beforeStart,gameplay,blocked:()=>ad||paused,muted:()=>ad||paused||silent,hooks:h=>{hook=h;sync();},status:()=>({id,initialized,loaded,playing,ad,paused})};
})();