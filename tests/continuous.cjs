const assert=require('node:assert/strict'); global.window=global;require('../journey.js');require('../encounters.js');const J=RRJourney,E=RREncounters;
let runs=0,rows=0,counts=[0,0,0], old=[25,32,39,46,53,60,68,76];
for(let r=0;r<8;r++)for(let engine=0;engine<=3;engine++)for(let seed=0;seed<400;seed++){
 const dur=old[r]/(1+engine*.13),j=J.plan(r,1,dur,seed*9157),ev=J.prepareContinuous(j,dur,r),base=[];
 for(let stage=0;stage<3;stage++)base.push(...J.segment({...j,stage},stage?j.points[stage-1]:0,j.points[stage],dur,r,['intro','explore','risk'][stage]));
 const goods=x=>x.filter(e=>!J.hazard(e)).map(e=>[e.at,e.lane,e.type,e.rare]);
 assert.deepEqual(goods(ev),goods(base));assert.ok(ev.every(e=>e.at>0&&e.at<1));
 assert.equal(j.stage,0);assert.equal(j.durationScale,2);
 const grouped=Map.groupBy(ev,e=>e.at);
 for(const [p,group] of grouped){
   const bad=group.filter(J.hazard);assert.ok([0,1,2].some(l=>bad.every(e=>!J.overlaps(e,l,p))));
   for(const e of bad){assert.equal(J.canHit(e,J.laneAt(e,p),0,p-.001,p+.001),false);assert.equal(J.canHit(e,J.laneAt(e,p),300,p-.001,p+.001),true); if(e.type==='car')assert.equal(J.trafficColor(e,j),J.trafficColor(e,j));}
   counts[p<.31?0:p<.67?1:2]+=bad.length;rows++;
 }
 J.advance(j,.31);assert.equal(j.stage,1);assert.equal(j.bonusRate,.12);J.advance(j,.67);assert.equal(j.stage,2);assert.ok(Math.abs(j.bonusRate-.34)<1e-8);J.advance(j,1);assert.equal(j.stage,2);assert.ok(Math.abs(j.bonusRate-.34)<1e-8);assert.ok(J.pace(.8)>J.pace(.2));assert.ok(E.schedule(j,1,0,0,.31));assert.ok(E.schedule(j,1,1,.31,.67));runs++;
}
console.log({runs,rows,aggregateHazardsBySection:counts});

// An interrupted v1.3.x run retains all already-earned resources and progress.
{
 const j=J.plan(0,0,25,1234),e=J.segment(j,0,.31,25,0,'intro');
 e[0].done=true;e[0].taken=true;j.waiting=true;
 const out=J.prepareContinuous(j,25,0,e,true);
 assert.ok(out.length>e.length);assert.equal(j.durationScale,1);
 assert.equal(out[0],e[0]);assert.equal(out[0].taken,true);
 J.advance(j,.31);assert.equal(j.stage,1);assert.equal(j.bonusRate,.12);
 assert.deepEqual(J.prepareContinuous(j,25,0,out,true),out);
}
// Dismissing a discovery after a breakdown must not magically repair the car.
{
 const s={cash:0,fuel:0,hp:0,parts:[0,0,0,0,0],owned:[0],lot:[],found:0};
 const trip={j:{profile:'village',elapsed:0},partsGot:0,deferred:true};
 assert.ok(E.apply({done:false,type:'help'},{id:'skip',allowed:true,cash:0,fuel:0,hp:0,part:-1,delay:0},s,trip,100));
 assert.equal(s.hp,0);
}
console.log('Checkpoint migration and deferred encounter tests passed.');
