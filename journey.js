
(function(){
'use strict';
const profiles={
 village:{en:'Village lanes',bg:'Селски път',amp:5,speed:.93,kind:'safe',land:0x849765,road:0x666762,sky:0xb8cecc},
 fields:{en:'Open fields',bg:'Открити поля',amp:3,speed:1,kind:'safe',land:0x9ca66a,road:0x555d5b,sky:0xc2d6d6},
 forest:{en:'Forest trail',bg:'Горски път',amp:13,speed:.88,kind:'explore',land:0x526d49,road:0x756d58,sky:0xa3bcb0},
 coast:{en:'Coastal road',bg:'Крайморски път',amp:10,speed:.91,kind:'explore',land:0xc7b886,road:0x5d6260,sky:0x91c6d9},
 mountain:{en:'Mountain pass',bg:'Планински проход',amp:19,speed:1.04,kind:'risk',land:0x7d8b7b,road:0x4e5357,sky:0x9db6c3},
 industrial:{en:'Industrial bypass',bg:'Индустриален обход',amp:7,speed:1.06,kind:'risk',land:0x8c8f76,road:0x55585a,sky:0xc4bba7}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),choose=(a,n)=>a[n%a.length];
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function plan(ri,jobs,seconds,seed){const r=rng(seed),first=jobs===0?'village':choose(Object.keys(profiles),ri+Math.floor(r()*6));return {seed:seed>>>0,phase:r()*6.283,profile:first,stage:0,choices:[],contract:jobs===0?'fragile':choose(['express','fragile','scout'],Math.floor(r()*3)),goal:Math.max(3,Math.floor(seconds/8)),elapsed:0,bonusRate:0,speed:1,waiting:false,points:[.31,.67,1]};}
function options(j,ri){const n=j.seed%31+ri+j.stage;return [
 {id:'safe',profile:choose(['village','fields'].filter(x=>x!==j.profile),n),bonus:0,fuel:0},
 {id:'risk',profile:choose(['mountain','industrial'].filter(x=>x!==j.profile),n+1),bonus:.22,fuel:0},
 {id:'explore',profile:choose(['forest','coast'].filter(x=>x!==j.profile),n+2),bonus:.12,fuel:5}
];}
const trafficPalette=['#5b6f8a','#8a5b5b','#6f7d5a','#b5b1a3','#aa824e','#585c66'];function trafficColor(e,j){if(typeof e.color==='string'&&/^#[0-9a-f]{6}$/i.test(e.color))return e.color;const id=(Math.imul(Math.round(e.at*1000000),2654435761)^Math.imul(e.startLane??e.lane??0,2246822519)^(j?.seed||0))>>>0;return e.color=trafficPalette[id%trafficPalette.length];}
function segment(j,from,to,seconds,ri,kind=j.stage?profiles[j.profile].kind:'intro'){
 const R=rng((j.seed+Math.imul(j.stage+1,0x9e3779b9)+ri*37)>>>0),ev=[],span=to-from,secondsHere=seconds*span,
 n=Math.max(3,Math.floor(secondsHere/(kind==='risk'?1.30:kind==='explore'?1.75:kind==='safe'?2.0:1.72))),L=()=>Math.floor(R()*3),good=()=>{let x=R();return x<.53?'part':x<.77?'cash':x<.92?'fuel':'nitro';},bad=()=>['hole','cone','barrier','car'][Math.floor(R()*4)];
 let gap=L();
 function add(at,lane,type,extra={}){const e={at,lane,type,done:false,taken:false,...extra};if(type==='car')trafficColor(e,j);ev.push(e);}
 for(let i=0;i<n;i++){
   const at=from+span*(.14+.72*(i+.5)/n),p=R();gap=clamp(gap+(R()<.52?(R()<.5?-1:1):0),0,2);
   if(kind==='risk'&&i>0&&i%3===0){let a=L(),b=(a+1+Math.floor(R()*2))%3;add(at,b,'car',{startLane:a,targetLane:b,drawLane:a,moving:true});if(R()<.8)add(at,choose([0,1,2].filter(l=>l!==b),i),good());}
   else if(kind==='risk'&&(i%2===1||p<.35)){for(let l=0;l<3;l++)if(l!==gap)add(at,l,i%3===1?'barrier':bad());if(R()<.78)add(at,gap,good());}
   else if(kind==='explore'&&i===Math.floor(n/2)){add(at,gap,'part',{rare:true});add(at,(gap+1)%3,'hole');}
   else if(kind==='intro'&&i===0){add(at,gap,'part');}
   else if(kind==='safe'||p<.49){let l=L();add(at,l,kind==='safe'&&i===0?'fuel':good());if(R()<(kind==='safe'?.32:.60))add(at,(l+1+Math.floor(R()*2))%3,kind==='safe'?'cone':bad());}
   else{let l=L();add(at,l,bad());if(R()<.67)add(at,(l+1+Math.floor(R()*2))%3,good());}
 }
 return ev.sort((a,b)=>a.at-b.at);
}

// Continuous journeys use the old pickup budget; extra road rows contain hazards only.
const LONG_TRIP=2,LEGS=['intro','explore','risk'],LEG_BONUSES=[0,.12,.22];
function continuousLeg(j,stage,seconds,ri){
 const from=stage?j.points[stage-1]:0,to=j.points[stage],copy={...j,stage};
 const ev=segment(copy,from,to,seconds,ri,LEGS[stage]);
 // Shorten the normalized lane-change animation on longer roads so traffic
 // still behaves in real travel time rather than sliding across several rows.
 for(const e of ev)if(e.moving){e.moveLead=.070/(j.durationScale||1);e.moveSpan=.048/(j.durationScale||1);}
 if(stage===0||j.durationScale===1)return ev;
 const rows=[...new Set(ev.map(e=>e.at))],R=rng((j.seed+Math.imul(stage+5,0x85ebca6b)+ri*71)>>>0);
 for(let i=0;i<rows.length-1;i++){
   if(stage===1&&i%2!==0)continue;
   const at=(rows[i]+rows[i+1])/2,lane=Math.floor(R()*3),type=stage===1?(R()<.6?'cone':'hole'):['cone','hole','barrier','car'][Math.floor(R()*4)];
   const e={at,lane,type,done:false,taken:false};if(type==='car')trafficColor(e,j);ev.push(e);
 }
 return ev.sort((a,b)=>a.at-b.at);
}
function prepareContinuous(j,seconds,ri,events=[],legacy=false){
 if(j.continuous)return events;
 j.continuous=true;j.durationScale=legacy?1:LONG_TRIP;
 const first=legacy?j.stage+1:0;
 const out=events.slice();
 for(let stage=first;stage<j.points.length;stage++)out.push(...continuousLeg(j,stage,seconds,ri));
 return out.sort((a,b)=>a.at-b.at);
}
function advance(j,p){
 let changed=false;
 while(j.stage<j.points.length-1&&p>=j.points[j.stage]){
  j.stage++;j.choices.push(LEGS[j.stage]);j.bonusRate+=LEG_BONUSES[j.stage];changed=true;
 }
 return changed;
}
// Gradual acceleration on a single, visually continuous road. Brake and gas
// remain under the player's control; difficulty also rises through hazard rows.
function pace(p){return .91+.22*clamp(p,0,1);}

function moving(e,p){if(!e.moving)return;const u=clamp((p-(e.at-(e.moveLead??.070)))/(e.moveSpan??.048),0,1),v=u*u*(3-2*u);e.drawLane=e.startLane+(e.targetLane-e.startLane)*v;e.lane=u>=.5?e.targetLane:e.startLane;}
function bend(j,d,travel){if(!j)return 0;const a=profiles[j.profile]?.amp||0,x=travel/48+j.phase,w=d/48;return a*(Math.sin(x+w)-Math.sin(x)-w*Math.cos(x)*Math.exp(-Math.abs(d)/40));}
function contract(j,trip){if(j.contract==='fragile')return trip.holes<=1;if(j.contract==='express')return j.elapsed<=trip.length*1.06;return trip.got>=j.goal;}

const hazardTypes=['hole','cone','barrier','car'],hazard=e=>hazardTypes.includes(e.type);
function distance(e,trip,p=trip.prog){return (e.at-p)*trip.length*.018;}
function laneAt(e,p){if(!e.moving)return Number(e.drawLane??e.lane);const u=clamp((p-(e.at-(e.moveLead??.070)))/(e.moveSpan??.048),0,1);return e.startLane+(e.targetLane-e.startLane)*u*u*(3-2*u);}
function overlaps(e,player,p=e.at){const width=({hole:.39,cone:.36,barrier:.64,car:.54})[e.type]??.48;return Number.isFinite(player)&&Math.abs(laneAt(e,p)-player)<=width;}
function warnings(trip){const lanes=[null,null,null];if(!trip)return lanes;for(const e of trip.events){if(e.done||e.taken||!hazard(e))continue;const d=distance(e,trip);if(d<0||d>42)continue;const i=clamp(Math.round(laneAt(e,trip.prog)),0,2);if(!lanes[i]||distance(lanes[i],trip)>d)lanes[i]=e;}return lanes;}
function canHit(e,player,seen,oldProg,newProg){return !e.done&&!e.taken&&Number.isFinite(e.at)&&e.at>=oldProg-1e-8&&e.at<=newProg&&overlaps(e,player,e.at)&&(!hazard(e)||seen>=220);}

window.RRJourney={profiles,plan,options,segment,continuousLeg,prepareContinuous,advance,pace,LONG_TRIP,moving,bend,contract,clamp,trafficColor,hazard,distance,laneAt,overlaps,warnings,canHit};
})();