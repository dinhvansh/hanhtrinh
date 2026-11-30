import assert from "node:assert/strict";
import {createNavigator,createCompanion} from "../gameplay/companion.mjs";

const floor=()=>0;
const obstacles=[{x:0,z:0,r:1.8}];
const nav=createNavigator(floor,obstacles);
const destination=[0,-5];
let last=[0,5];
assert.equal(nav.segment(...last,...destination),false);
const route=nav.route(...last,...destination);
assert(route.length>1);
for(const point of route){
  assert(nav.segment(...last,...point),JSON.stringify({last,point}));
  last=point;
}
assert.deepEqual(last,destination);

const pos={x:1.4,y:.65,z:8,set(x,y,z){Object.assign(this,{x,y,z})}};
const player={x:0,y:0,z:9};
const companion=createCompanion(pos,floor,obstacles,{x:0,z:-10});
const state={player,yaw:0,guide:true,walking:false,interaction:false,celebrate:false,paused:false};
for(let i=0;i<300;i++)companion.update(1/60,state);
assert.equal(companion.state.name,"Guide");
assert.equal(companion.state.waiting,true);
assert(Math.hypot(pos.x-player.x,pos.z-player.z)<5.2);
const before=pos.z;
player.z-=3;
for(let i=0;i<60;i++)companion.update(1/60,{...state,walking:true});
assert(pos.z<before-.4,"Phoenix resumes leading when Kenny catches up");
companion.update(1/60,{...state,guide:false,interaction:true});
assert.equal(companion.state.name,"Interact");
console.log("PASS navigation avoids obstacles, Phoenix waits, resumes guidance and reacts at station");
