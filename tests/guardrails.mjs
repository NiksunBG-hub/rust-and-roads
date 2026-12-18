import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from 'three';
const window={};vm.runInNewContext(fs.readFileSync(new URL('../journey.js',import.meta.url),'utf8'),{window});
const RJ=window.RRJourney,src=fs.readFileSync(new URL('../road3d.js',import.meta.url),'utf8');

const scene=new T.Scene(),cube=new T.BoxGeometry(1,1,1);
const fn=src.slice(src.indexOf('const guardrail=(()=>{'),src.indexOf(' const dashes=[]'));
const {update}=new Function('T','scene','cube','RJ',fn+';return guardrail;')(T,scene,cube,RJ);
const [beam,posts,reflectors]=scene.children;
assert.equal(scene.children.length,3,'only three draw objects');
assert.equal(beam.visible,false);
const A=beam.geometry.attributes.position.array, normals=beam.geometry.attributes.normal.array, F=9,N=100,step=2.35,first=-14,edge=6.65, matrix=new T.Matrix4(),v=new T.Vector3(),p=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion();
const offsets=[-.025,-.13,-.17,-.08,-.17,-.13,-.025,.045,.045];
let checks=0;
for(const profile of ['mountain','coast'])for(const phase of [0,.17,1.57,3.14,4.7,6.1])for(const travel of [0,.01,3.99,4,4.01,100.13,205.999,209.99,210,210.01,1000,1234.567]){
 const j={profile,phase};
 update(j,travel,true);
 assert.equal(beam.visible,true);
 assert(beam.geometry.index.count===F*N*6);
 assert(A.every(Number.isFinite)&&normals.every(Number.isFinite),'finite vertices and normals');
 for(let i=0;i<=N;i++){
  const d=first+i*step,expected=edge+RJ.bend(j,d,travel);
  for(let f=0;f<F;f++){
   const k=(f*(N+1)+i)*6;
   assert(Math.abs(A[k]-expected-offsets[f])<1e-5,'curve and shoulder alignment');
   assert(Math.abs(A[k+2]+d)<1e-5);
   const next=(((f+1)%F)*(N+1)+i)*6;
   assert(Math.abs(A[k+3]-A[next])<1e-6&&A[k+4]===A[next+1]&&A[k+5]===A[next+2],'no cracks between cross section faces');
   assert(Math.abs(Math.hypot(...normals.slice(k,k+3))-1)<1e-6);
  }
 }
 assert(posts.count===reflectors.count&&posts.count>=58&&posts.count<=60);
 let prev=null;
 for(let i=0;i<posts.count;i++){
  posts.getMatrixAt(i,matrix);matrix.decompose(p,quat,scale);
  assert(Number.isFinite(p.x)&&Number.isFinite(p.z));
  const d=-p.z,u=(d-first)/step,n=Math.min(N-1,Math.max(0,Math.floor(u))),q=Math.max(0,Math.min(1,u-n));
  const expected=edge+.1+(1-q)*RJ.bend(j,first+n*step,travel)+q*RJ.bend(j,first+(n+1)*step,travel);
  assert(Math.abs(p.x-expected)<1e-4,'posts stay attached to beam');
  if(prev!==null)assert(Math.abs(prev-p.z-4)<1e-4,'consistent support spacing');
  prev=p.z;
 }
 checks++;
}
update(null,0,false);assert.equal(posts.visible,false);assert.equal(reflectors.visible,false);
console.log('PASS '+checks+' mountain/coast curve and travel combinations: continuous profile, aligned posts, correct spacing, finite geometry, visibility, constant draw calls.');
