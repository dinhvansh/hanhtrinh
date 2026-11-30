import assert from "node:assert/strict";
import { createMovement, tuning } from "../gameplay/motion.mjs";

const input = (x=0,z=0,extra={})=>({x,z,sprint:false,jump:false,...extra});
function simulation(floor=()=>0, obstacles=[]) {
  const pos={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}};
  const move=createMovement(pos,{floor,obstacles});
  return {pos,move,perform:(seconds,fps,controls)=>{
    for(let i=0;i<seconds*fps;i++)move.update(1/fps,controls,0);
  }};
}
const straight=simulation(),diagonal=simulation(),slow=simulation();
straight.perform(2,60,input(0,-1));
diagonal.perform(2,60,input(1,-1));
slow.perform(2,30,input(0,-1));
assert(Math.abs(Math.hypot(diagonal.pos.x,diagonal.pos.z)-Math.abs(straight.pos.z))<.001);
assert(Math.abs(slow.pos.z-straight.pos.z)<.001);
straight.perform(.5,60,input());
assert.equal(straight.move.state.animation,"Idle");
const wall=simulation(undefined,[{x:0,z:-1,r:.3}]);
wall.perform(1,60,input(0,-1));
assert(wall.pos.z>=-1+.3+tuning.playerRadius-.001&&wall.pos.z<-.39);
const gap=simulation((x)=>x>.16?-.20:0);
gap.perform(.16,120,input(1,0));
assert.equal(gap.move.state.grounded,false);
gap.move.update(1/60,input(1,0,{jump:true}),0);
assert.equal(gap.move.state.jumped,true);
const buffer=simulation();
buffer.move.update(1/60,input(0,0,{jump:true}),0);
buffer.perform(.69,120,input());
buffer.move.update(1/60,input(0,0,{jump:true}),0);
let rebound=false;
for(let i=0;i<24;i++){
  if(buffer.move.update(1/120,input(),0).jumped)rebound=true;
}
assert(rebound);
console.log("PASS fixed step, diagonal normalization, stopping, collision, coyote time, jump buffer");
