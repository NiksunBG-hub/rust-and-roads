
(function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rare=[{id:20,name:'Forest 1600',price:850,repair:130,color:'#6e8055'},{id:21,name:'Coastal GT',price:1800,repair:260,color:'#5297a1'},{id:22,name:'Alpine Ghost',price:4200,repair:520,color:'#c4b8db'}];
const kinds=['help','barn','workshop','breakdown','scrap'];
const schedule=(j,jobs,stage,from,to)=>{let n=((j.seed>>>0)%997+jobs*3+stage*11)%5;let type=jobs===0&&stage===0?'help':kinds[n];if(stage===0||stage===1&&(j.continuous||j.choices.at(-1)==='explore'))return {id:j.seed+'-'+stage,type,at:from+(to-from)*.55,done:false};return null;};
function rareCandidate(s,profile){let ids=profile==='forest'?[20,22,21]:profile==='coast'?[21,20,22]:[22,20,21];return ids.find(i=>!s.owned.includes(i)&&!s.lot.some(d=>d.i===i));}
function choices(e,s,trip,maxFuel,slots,base){
let factor=1+Math.min(3,Math.floor(s.jobs/18)),candidate=rareCandidate(s,trip.j.profile),r=rare.find(x=>x.id===candidate),out=[];
const add=(id,cash=0,fuel=0,hp=0,part=-1,delay=0,extra={})=>out.push({id,cash,fuel,hp,part,delay,...extra});
if(e.type==='help'){add('tow',Math.max(20,Math.round(base*.22)),-5,0,-1,1800,{needFuel:5});add('tool',0,0,0,1,1000,{gift:true});}
if(e.type==='barn'){if(r)add('recover',-Math.round(r.price*.22),-3,0,-1,2400,{rare:r,needFuel:3,needSlot:true});else add('salvage',0,0,0,2,1000);add('search',0,0,0,2,1600);}
if(e.type==='workshop'){add('service',-20*factor,0,35,-1,1400);add('refuel',-12*factor,Math.min(30,maxFuel-s.fuel),0,-1,800);}
if(e.type==='breakdown'){add('repairkit',0,0,12,-1,1000,{needPart:0});add('mechanic',-18*factor,0,20,-1,1200);add('limp',0,0,-8,-1,0,{slow:true});}
if(e.type==='scrap'){add('scavenge',-8*factor,0,0,2,1500);add('trade',Math.max(10,Math.round(base*.12)),0,0,-1,700,{needPart:0});}
if(e.type!=='breakdown')add('skip');
return out.map(o=>({...o,allowed:s.cash+o.cash>=0&&s.fuel>=(o.needFuel||0)&&(!o.needSlot||s.lot.length<slots)&& (o.needPart===undefined||s.parts[o.needPart]>0)}));
}
function apply(e,o,s,trip,maxFuel){if(e.done||!o.allowed)return false;e.done=true;s.cash+=o.cash;s.fuel=clamp(s.fuel+o.fuel,0,maxFuel);s.hp=clamp(s.hp+o.hp,trip.deferred?0:1,100);trip.j.elapsed+=o.delay;trip.j.encounterNet=(trip.j.encounterNet||0)+o.cash;
if(o.needPart!==undefined)s.parts[o.needPart]--;
if(o.part>=0){s.parts[o.part]++;s.found++;trip.partsGot++;}
if(o.rare){const r=o.rare;s.lot.push({id:'find-'+e.id,i:r.id,hp:30,cost:-o.cash,repair:r.repair,sale:Math.round(r.price*.85),fixed:false,found:true});}
if(o.slow)trip.j.slowUntil=Math.min(1,trip.prog+.12);
s.encounters=(s.encounters||0)+(o.id!=='skip'?1:0);s.logbook=[{type:e.type,choice:o.id,profile:trip.j.profile,car:o.rare?.id??null,cash:o.cash},...(s.logbook||[])].slice(0,20);
return true;}
window.RREncounters={rare,kinds,schedule,choices,apply};
})();