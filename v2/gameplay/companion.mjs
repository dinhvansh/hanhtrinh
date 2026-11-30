import {canOccupy,damp,tuning} from "./motion.mjs";

const size=43, cell=1, half=(size-1)*cell/2;
const gridPoint=id=>[id%size*cell-half,Math.floor(id/size)*cell-half];
const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

export function createNavigator(floor,obstacles) {
  let walkable;
  const valid=(x,z)=>canOccupy(x,z,floor,obstacles,.38);
  function segment(a,b,c,d){
    const steps=Math.ceil(Math.hypot(c-a,d-b)/.32);
    for(let i=1;i<=steps;i++){
      const f=i/steps;
      if(!valid(a+(c-a)*f,b+(d-b)*f))return false;
    }
    return true;
  }
  function rebuild(){
    walkable=new Uint8Array(size*size);
    for(let id=0;id<walkable.length;id++)walkable[id]=Number(valid(...gridPoint(id)));
  }
  function nearest(x,z){
    let closest=-1,best=Infinity;
    for(let id=0;id<walkable.length;id++){
      if(!walkable[id])continue;
      const [gx,gz]=gridPoint(id);
      const distance=(gx-x)**2+(gz-z)**2;
      if(distance<best){closest=id;best=distance}
    }
    return closest;
  }
  function route(x,z,targetX,targetZ){
    if(segment(x,z,targetX,targetZ))return [[targetX,targetZ]];
    if(!walkable)rebuild();
    const from=nearest(x,z),goal=nearest(targetX,targetZ);
    if(from<0||goal<0)return [];
    const parents=new Int16Array(size*size).fill(-1);
    const queue=[from];parents[from]=from;
    for(let head=0;head<queue.length&&parents[goal]===-1;head++){
      const id=queue[head], col=id%size,row=Math.floor(id/size);
      for(const [dx,dz] of steps){
        const nx=col+dx,nz=row+dz,next=nz*size+nx;
        if(nx<0||nz<0||nx>=size||nz>=size||!walkable[next]||parents[next]!==-1)continue;
        if(dx&&dz&&(!walkable[row*size+nx]||!walkable[nz*size+col]))continue;
        parents[next]=id;queue.push(next);
      }
    }
    if(parents[goal]===-1)return [];
    const path=[];
    for(let node=goal;node!==from;node=parents[node])path.push(gridPoint(node));
    path.reverse();
    if(segment(...(path.at(-1)??[x,z]),targetX,targetZ))path.push([targetX,targetZ]);
    const result=[];
    let currentX=x,currentZ=z;
    for(let i=0;i<path.length;i++){
      const point=path[i],next=path[i+1];
      if(next&&segment(currentX,currentZ,...next))continue;
      result.push(point);[currentX,currentZ]=point;
    }
    return result;
  }
  return {route,segment,valid,invalidate:()=>{walkable=null}};
}

export function createCompanion(position,floor,obstacles,station) {
  const nav=createNavigator(floor,obstacles);
  let path=[],repath=0,wasGuiding=false,ground=floor(position.x,position.z),idle=0,lastTargetX=Infinity,lastTargetZ=Infinity;
  const state={name:"Hover",ground,waiting:false,moving:false};
  const angleOffsets=[0,.7,-.7,1.35,-1.35,Math.PI];
  function park(x,z,angle) {
    for(const offset of angleOffsets){
      const a=angle+offset,tx=x+Math.cos(a)*1.85,tz=z+Math.sin(a)*1.85;
      if(nav.valid(tx,tz))return [tx,tz];
    }
    return [x,z];
  }
  function reset(player) {
    const [x,z]=park(player.x,player.z,-.55);
    position.set(x,.65,z);
    ground=floor(x,z);state.ground=ground;path=[];repath=0;wasGuiding=false;
  }
  function update(dt,{player,yaw,guide,walking,interaction,celebrate,paused}) {
    const gap=Math.hypot(position.x-player.x,position.z-player.z);
    if(paused&&!interaction)return state;
    if(guide!==wasGuiding){path=[];repath=0;wasGuiding=guide}
    idle=walking?0:idle+dt;
    repath=Math.max(0,repath-dt);
    let tx,tz;
    state.waiting=false;
    if(interaction||celebrate){
      state.name=interaction?"Interact":"Celebrate";
      [tx,tz]=park(player.x,player.z,-yaw-.42);
    }else if(guide && gap<=12){
      state.name="Guide";
      state.waiting=gap>4.8;
      tx=station.x+.9;tz=station.z+1.05;
      if(state.waiting){tx=position.x;tz=position.z}
    }else{
      state.name=gap>6||guide?"ReturnToPlayer":walking?"Follow":idle>2?"Idle":"Hover";
      [tx,tz]=park(player.x,player.z,-yaw-.52);
    }
    if(gap>16&&!interaction){
      reset(player);
      state.name="ReturnToPlayer";
      state.moving=false;
      return state;
    }
    if(state.waiting){path=[];repath=0}
    else if(!repath){
      if(nav.segment(position.x,position.z,tx,tz))path=[];
      else if(path.length===0||Math.hypot(tx-lastTargetX,tz-lastTargetZ)>.8){
        path=nav.route(position.x,position.z,tx,tz);
        lastTargetX=tx;lastTargetZ=tz;
      }
      repath=.24;
    }
    if(path.length){
      if(Math.hypot(position.x-path[0][0],position.z-path[0][1])<.22)path.shift();
      if(path.length)[tx,tz]=path[0];
    }
    const dx=tx-position.x,dz=tz-position.z,distance=Math.hypot(dx,dz);
    const limit=state.name==="ReturnToPlayer"?6:state.name==="Guide"?3.35:5.4;
    const factor=distance>.04?Math.min(1-Math.exp(-dt*5.5),limit*dt/distance):0;
    const nx=position.x+dx*factor,nz=position.z+dz*factor;
    state.moving=factor>0&&nav.valid(nx,nz);
    if(state.moving){position.x=nx;position.z=nz}
    else if(distance>.22&&!state.waiting)repath=Math.min(repath,.10);
    ground=damp(ground,floor(position.x,position.z),.24,dt);
    state.ground=ground;
    position.y=damp(position.y,interaction?1.12:celebrate?1.14:.65+Math.min(.24,player.y*.3),.28,dt);
    return state;
  }
  return {update,state,reset,refreshNavigation:nav.invalidate};
}
