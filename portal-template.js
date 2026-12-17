
(function(){
'use strict';
const id=PORTAL_ID,key='rust_roads_portal_'+id+'_v1',keys=[key,'rr_lang'],cache=Object.create(null),pending=new Map();
let sdk=null,initialized=false,ad=false,paused=false,silent=false,playing=false,reported=false,loaded=false,hook={mute(){},inert(){}},write=Promise.resolve(),first=true,timer=0;
const urls={crazygames:'https://sdk.crazygames.com/crazygames-sdk-v3.js',poki:'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',playgama:'https://bridge.playgama.com/v2/stable/playgama-bridge.js'};
const timeout=(p,ms=4500)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('SDK timeout')),ms);Promise.resolve(p).then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)});});
function script(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function localGet(k){try{return localStorage.getItem(id+':'+k)}catch(e){return null}}
function localSet(k,v){try{localStorage.setItem(id+':'+k,v)}catch(e){}}
function signal(on){if(!initialized||id==='playgama'||reported===on)return;try{if(id==='crazygames')sdk.game[on?'gameplayStart':'gameplayStop']();else sdk[on?'gameplayStart':'gameplayStop']();reported=on;}catch(e){console.warn('Portal event',e);}}
function sync(){signal(playing&&!ad&&!paused&&!document.hidden);hook.mute();hook.inert(ad||paused);}
async function init(){try{await timeout(script(urls[id]),4000);sdk=id==='crazygames'?window.CrazyGames.SDK:id==='poki'?window.PokiSDK:window.bridge;
await timeout(id==='playgama'?sdk.initialize():sdk.init(),5000);initialized=true;
if(id==='playgama'){const p=sdk.platform;paused=!!p.isPaused;silent=p.isAudioEnabled===false;const lang=p.language;if(lang)window.RR_LANG=/^bg/i.test(lang)?'bg':'en';document.documentElement.lang=window.RR_LANG;
p.on(sdk.EVENT_NAME?.PAUSE_STATE_CHANGED||'pause_state_changed',v=>{paused=!!v;sync()});p.on(sdk.EVENT_NAME?.AUDIO_STATE_CHANGED||'audio_state_changed',v=>{silent=!v;hook.mute()});
for(const k of keys){try{const v=await timeout(sdk.storage.get(k),2500);if(v!=null)cache[k]=typeof v==='string'?v:JSON.stringify(v);}catch(e){console.warn('Bridge load',e);}}
}else if(id==='crazygames'){for(const k of keys){try{let v=sdk.data.getItem(k);if(v!=null)cache[k]=v;}catch(e){const v=localGet(k);if(v!=null)cache[k]=v;}}try{const settings=sdk.game.settings;silent=!!settings?.muteAudio;sdk.game.addSettingsChangeListener?.(v=>{silent=!!v.muteAudio;hook.mute()});}catch(e){}}
else{for(const k of keys){const v=localGet(k);if(v!=null)cache[k]=v;}}
if(cache.rr_lang==='bg'||cache.rr_lang==='en'){window.RR_LANG=cache.rr_lang;document.documentElement.lang=cache.rr_lang;}
}catch(e){console.warn('SDK unavailable in standalone preview',e);if(id!=='playgama')for(const k of keys){const v=localGet(k);if(v!=null)cache[k]=v;}}}
function get(k){return cache[k]??null;}
function set(k,v){cache[k]=String(v);if(id==='crazygames'&&initialized){try{sdk.data.setItem(k,String(v));return;}catch(e){}}if(id!=='playgama'){localSet(k,v);return;}if(initialized){pending.set(k,String(v));if(!timer)timer=setTimeout(()=>{timer=0;flush();},1000);}}
function flush(){if(timer){clearTimeout(timer);timer=0;}const entries=[...pending];pending.clear();if(id==='playgama'&&initialized&&entries.length)write=write.catch(()=>{}).then(async()=>{for(const [k,v] of entries){try{await timeout(sdk.storage.set(k,v),5000);}catch(e){console.warn('Bridge save',e);if(!pending.has(k))pending.set(k,v);}}});return write;}
function ready(){if(loaded)return;loaded=true;if(initialized)try{if(id==='poki')sdk.gameLoadingFinished();if(id==='playgama')sdk.platform.sendMessage(sdk.PLATFORM_MESSAGE?.GAME_READY||'game_ready');}catch(e){console.warn('Ready event',e)}}
async function beforeStart(){if(ad||paused)return;if(!first&&initialized&&(id==='poki'||id==='playgama')){ad=true;sync();try{await flush();if(id==='poki')await sdk.commercialBreak();else if(sdk.advertisement.isInterstitialSupported!==false)await sdk.advertisement.showInterstitial();}catch(e){console.warn('Ad break',e);}finally{ad=false;sync();}}first=false;}
function gameplay(v){v=!!v;if(v===playing)return;playing=v;sync();if(!v)flush();}
document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{gameplay(false);flush();});
window.RRPortal={id,init,get,set,flush,ready,beforeStart,gameplay,blocked:()=>ad||paused,muted:()=>ad||paused||silent,hooks:h=>{hook=h;sync();},status:()=>({id,initialized,loaded,playing,ad,paused})};
})();