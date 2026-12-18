(()=>{'use strict';
const id='playgama',key='rust_roads_portal_playgama_v1',keys=[key,'rr_lang'],cache=Object.create(null),pending=new Map();
let initPromise,initialized=false,loaded=false,paused=false,silent=false,ad=false,saveOK=false,write=Promise.resolve(true),writing=0,timer=0,hook={mute(){},inert(){}},readyResolve,playing=false,authBusy=false,needsSync=false,guestSnapshot=null,guestStored=null,authPending=false;
const readyPromise=new Promise(r=>readyResolve=r),sdk=()=>window.bridge;
const string=v=>v==null?null:typeof v==='string'?v:JSON.stringify(v);
function changed(){window.dispatchEvent(new Event('rr-profile-change'));}
function label(ok){const el=document.getElementById('hsave');if(el)el.textContent=window.RR_LANG==='bg'?(ok?'✓ Запазено':'Само текуща сесия'):(ok?'✓ Progress saved':'Session only');}
function sync(){hook.mute();hook.inert(paused||ad||authBusy);changed();}
async function read(){const values=await sdk().storage.get(keys);if(!Array.isArray(values)||values.length!==keys.length)throw Error('Storage returned unexpected format');return values.map(string);}
async function init(){if(initPromise)return initPromise;initPromise=(async()=>{sdk().gameVersion='1.4.3';await sdk().initialize();initialized=true;const p=sdk().platform;silent=p.isAudioEnabled===false;paused=!!p.isPaused;window.RR_LANG=/^bg(?:-|$)/i.test(String(p.language||''))?'bg':'en';
p.on(sdk().EVENT_NAME.PAUSE_STATE_CHANGED,v=>{paused=!!v;sync();});p.on(sdk().EVENT_NAME.AUDIO_STATE_CHANGED,v=>{silent=!v;sync();});
sdk().advertisement.on(sdk().EVENT_NAME.INTERSTITIAL_STATE_CHANGED,v=>{if(v==='opened')ad=true;else if(v==='closed'||v==='failed')ad=false;sync();});
try{const values=await read();keys.forEach((k,i)=>{if(values[i]!=null)cache[k]=values[i];});saveOK=true;}catch(e){console.warn('Bridge storage unavailable',e);}
if(cache.rr_lang==='bg'||cache.rr_lang==='en')window.RR_LANG=cache.rr_lang;document.documentElement.lang=window.RR_LANG;
})();return initPromise;}
function set(k,v){if(authBusy)return;v=String(v);if(cache[k]===v&&!pending.has(k))return;cache[k]=v;if(!saveOK||needsSync)return;pending.set(k,v);changed();if(!timer)timer=setTimeout(()=>{timer=0;flush();},300);}
function flush(){if(timer){clearTimeout(timer);timer=0;}if(authBusy||needsSync)return Promise.resolve(false);const entries=[...pending];pending.clear();if(!saveOK)return Promise.resolve(false);if(!entries.length)return write;writing++;changed();write=write.catch(()=>false).then(async()=>{try{await sdk().storage.set(entries.map(x=>x[0]),entries.map(x=>x[1]));label(true);return true;}catch(e){for(const [k,v] of entries)if(!pending.has(k)&&cache[k]===v)pending.set(k,v);label(false);console.warn('Bridge save failed',e);return false;}finally{writing--;changed();}});return write;}
function identity(){try{const p=sdk().player;return {supported:p.isAuthorizationSupported===true,authorized:p.isAuthorized===true&&p.isGuest!==true,name:typeof p.name==='string'?p.name.trim():'',id:p.id||''};}catch(e){return {supported:false,authorized:false,name:'',id:''};}}
function profile(){return {...identity(),busy:authBusy,waiting:authPending,needsSync,canLogin:initialized&&!playing&&!paused&&!ad&&!authBusy&&!authPending&&!writing&&!pending.size&&saveOK};}
function validSave(x){if(x==null)return true;try{const o=JSON.parse(x);return o&&Array.isArray(o.owned)&&o.daily&&Number.isFinite(o.cash);}catch{return false;}}
function hasProgress(x){if(!x)return false;const o=JSON.parse(x);return (o.xp||0)>0||(o.jobs||0)>0||o.cash!==100||o.owned.length>1||o.engine>0||o.tires>0||o.tank>0||o.checkpoint||o.drivers>0||o.depot>0||o.garage>0||o.lot?.length||o.ach?.length||o.found>0||o.skins?.length>1;}
// Authorize immediately in the click call stack. No outstanding guest writes may cross the identity change.
async function login(liveState){const p=profile();if(authBusy||authPending||playing||paused||ad||(!needsSync&&(!p.supported||p.authorized||!p.canLogin)))return 'unavailable';
if(!needsSync){guestStored=cache[key]??null;guestSnapshot=liveState||guestStored;}
else if(validSave(liveState))guestSnapshot=liveState;
authBusy=true;sync();
try{if(!needsSync){
 let timeout;const auth=Promise.resolve(sdk().player.authorize({})).then(()=>true,()=>false);const result=await Promise.race([auth,new Promise(r=>timeout=setTimeout(()=>r('timeout'),20000))]);clearTimeout(timeout);
 if(result==='timeout'){authPending=true;needsSync=true;saveOK=false;label(false);auth.then(()=>{authPending=false;if(!identity().authorized){needsSync=false;saveOK=true;for(const k of keys)if(cache[k]!=null)pending.set(k,cache[k]);flush();}changed();});return 'waiting';}
 if(!identity().authorized)return 'failed';needsSync=true;saveOK=false;
}
const [account,language]=await read();if(!validSave(account)||!validSave(guestSnapshot))throw Error('Unrecognized saved progress');
// Retain the account's own progress, never overwrite it with another identity's guest save.
if(account!=null&&account!==guestStored&&account!==guestSnapshot&&hasProgress(account)){
 if(guestSnapshot&&hasProgress(guestSnapshot)){const backupKey=key+'_guest_backup_'+Date.now();await sdk().storage.set([backupKey,key+'_latest_guest_backup'],[guestSnapshot,backupKey]);}
 cache[key]=account;if(language!=null)cache.rr_lang=language;needsSync=false;saveOK=true;guestSnapshot=guestStored=null;return 'reload';
}
const next=guestSnapshot||account;if(next!=null){const ks=[key],vs=[next];if(language==null&&cache.rr_lang){ks.push('rr_lang');vs.push(cache.rr_lang);}await sdk().storage.set(ks,vs);cache[key]=next;}if(language!=null)cache.rr_lang=language;
needsSync=false;saveOK=true;guestSnapshot=guestStored=null;lastScoreKey='';label(true);return 'ok';
}catch(e){console.warn('Playgama profile sync',e);if(identity().authorized){needsSync=true;saveOK=false;label(false);return 'sync_failed';}return 'failed';}
finally{authBusy=false;sync();}}
function ready(){if(!loaded){loaded=true;readyResolve();}}
function message(m){if(initialized)try{sdk().platform.sendMessage(m);}catch(e){console.warn('Bridge lifecycle',e);}}
function boardType(){return initialized?sdk().leaderboards.type:'not_available';}
function afterTrip(){if(!initialized||authBusy||!sdk().advertisement.isInterstitialSupported)return;try{const p=sdk().advertisement.showInterstitial('delivery_finished');if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(e){console.warn('Ad unavailable',e);}}
let lastScoreKey='';function score(v){const n=Math.floor(Number(v));if(!Number.isFinite(n)||n<=0||needsSync||authBusy||boardType()==='not_available')return;const p=identity(),k=String(p.id)+':'+p.authorized+':'+n;if(k===lastScoreKey)return;lastScoreKey=k;try{Promise.resolve(sdk().leaderboards.setScore('total_xp',n)).catch(()=>{if(lastScoreKey===k)lastScoreKey='';});}catch(e){if(lastScoreKey===k)lastScoreKey='';}}
document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>flush());
window.RRPortal={id,init,get:k=>cache[k]??null,set,flush,ready,readyPromise,message,beforeStart:async()=>{},afterTrip,gameplay:v=>{if(playing!==!!v){playing=!!v;changed();}},blocked:()=>ad||paused||authBusy,muted:()=>ad||paused||silent||authBusy,canSave:()=>saveOK&&!needsSync,authBusy:()=>authBusy,profile,login,mobile:()=>['mobile','tablet'].includes(sdk().device.type),hooks:h=>{hook=h;sync();},boardType,hasBoard:()=>['in_game','native_popup'].includes(boardType()),board:()=>sdk().leaderboards.getEntries('total_xp'),nativeBoard:()=>Promise.resolve(sdk().leaderboards.showNativePopup('total_xp')).catch(()=>{}),score};
})();
