
(function(){
const samples={},urls={cone:'audio/plastic.mp3',barrier:'audio/steel.mp3',car:'audio/crush.mp3',hole:'audio/plastic.mp3'};let loading=false;
async function load(ctx){if(loading)return;loading=true;await Promise.all(Object.entries(urls).map(async([k,url])=>{try{let r=await fetch(url);if(!r.ok)return;let b=await r.arrayBuffer();samples[k]=await ctx.decodeAudioData(b);}catch(e){}}));}
function play(ctx,destination,kind,intensity,pan){const strength=Math.max(.35,Math.min(1.3,intensity)),rate=ctx.sampleRate,duration={hole:.42,cone:.48,barrier:.85,car:1.04}[kind]||.6,n=Math.floor(rate*duration),b=ctx.createBuffer(1,n,rate),data=b.getChannelData(0);let low=0,last=0;
const modes={hole:[48,83,115],cone:[130,260,480],barrier:[96,310,730,1390],car:[42,110,210,520,1700]}[kind]||[80,200];
for(let i=0;i<n;i++){let t=i/rate,white=Math.random()*2-1;low=.91*low+.09*white;let high=white-last;last=white;let body=0;for(let j=0;j<modes.length;j++)body+=Math.sin(2*Math.PI*modes[j]*t*(1-.16*t))*Math.exp(-t*(8+j*4))/(j+1);
let noise=(kind==='hole'?low*2.7:kind==='cone'?white*.55:low*1.1+high*.3)*Math.exp(-t*(kind==='car'?6:12));let debris=0;for(let k=1;k<=4;k++){let d=t-k*.066;if(d>=0)debris+=(Math.sin(d*(900+k*530)*Math.PI)+white*.3)*Math.exp(-d*38)*.09;}
data[i]=Math.tanh((body*.55+noise+debris)*(Math.min(1,t*900)));}
const g=ctx.createGain();g.gain.value=.45*strength;let out=g;if(ctx.createStereoPanner){let p=ctx.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan||0));g.connect(p);out=p;}out.connect(destination);const src=ctx.createBufferSource();src.buffer=b;src.connect(g);src.start();src.onended=()=>{try{src.disconnect();g.disconnect();if(out!==g)out.disconnect()}catch(e){}};
if(samples[kind]){const sample=ctx.createBufferSource(),sg=ctx.createGain();sample.buffer=samples[kind];sample.playbackRate.value=(kind==='hole'?.65:kind==='car'?.80:1)*(.92+Math.random()*.16);sg.gain.value=.48*strength;sample.connect(sg);sg.connect(destination);sample.start(0,0,Math.min(sample.buffer.duration,kind==='car'?1.5:1.15));sample.onended=()=>{try{sample.disconnect();sg.disconnect()}catch(e){}};}return !!samples[kind];}
window.RRImpact={load,play,loaded:()=>Object.keys(samples)};
})();