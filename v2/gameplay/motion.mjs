export const tuning = Object.freeze({
  walk: 3, run: 5.5, acceleration: .15, braking: .12, turn: .13,
  step: 1/120, frameLimit: .12, gravity: 14, jumpSpeed: 5.5,
  jumpBuffer: .15, coyote: .10, maxStep: .42, drop: .17,
  playerRadius: .28, islandRadius: 20.9, floorLimit: -.30,
  cameraDistance: 6.5, minZoom: 4, maxZoom: 7, cameraHeight: 1.12,
  pitch: .35, minPitch: .20, maxPitch: .77, lookRate: .005, blend: .18,
  interactDistance: 2.2,
});

export function damp(value, target, seconds, dt) {
  return target + (value - target) * Math.exp(-dt * 3 / seconds);
}

export function angleDelta(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function canOccupy(x, z, floor, obstacles, radius = tuning.playerRadius) {
  if (x*x + z*z > (tuning.islandRadius-radius)**2 || floor(x,z) <= tuning.floorLimit) return false;
  return !obstacles.some(o => (x-o.x)**2+(z-o.z)**2 < (o.r+radius)**2);
}

// position.y is the height relative to the current ground, for the existing
// scene and HUD. This controller integrates an absolute height while airborne.
export function createMovement(position, { floor, obstacles }) {
  let vx=0, vz=0, vy=0, ground=0, height=0, heading=0, accumulator=0;
  let onGround=true, coyote=0, jumpBuffer=0, airTime=0, landTime=0;
  const state={ground,heading,grounded:true,speed:0,animation:"Idle",jumped:false,landed:false,distance:0};

  function reset(x=position.x,z=position.z) {
    position.set(x,0,z);
    height=ground=floor(x,z);
    vx=vz=vy=heading=accumulator=coyote=jumpBuffer=airTime=landTime=0;
    onGround=true;
    Object.assign(state,{ground,heading,grounded:true,speed:0,distance:0,animation:"Idle",jumped:false,landed:false});
  }

  function stop() {
    vx=vz=accumulator=jumpBuffer=0;
    state.speed=0;
  }

  function tryAxis(dx,dz) {
    const x=position.x+dx,z=position.z+dz;
    if (!canOccupy(x,z,floor,obstacles)) return false;
    const next=floor(x,z);
    if(next > height+tuning.maxStep) return false;
    position.x=x;position.z=z;
    return true;
  }

  function update(dt, input, yaw) {
    accumulator += Math.min(dt,tuning.frameLimit);
    if(input.jump) jumpBuffer=tuning.jumpBuffer;
    state.jumped=state.landed=false;
    state.distance=0;
    const magnitude=Math.min(1,Math.hypot(input.x,input.z));
    const normalization=Math.max(1,Math.hypot(input.x,input.z));
    const speed=(input.sprint?tuning.run:tuning.walk)/normalization;
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const gx=(input.x*cos+input.z*sin)*speed,gz=(-input.x*sin+input.z*cos)*speed;
    let movedTime=0;
    for (;accumulator+1e-8>=tuning.step;accumulator-=tuning.step) {
      const h=tuning.step,x=position.x,z=position.z;
      const ease=magnitude?tuning.acceleration:tuning.braking;
      vx=damp(vx,gx,ease,h);vz=damp(vz,gz,ease,h);
      if(!magnitude&&Math.abs(vx)<.012)vx=0;
      if(!magnitude&&Math.abs(vz)<.012)vz=0;
      if(vx&&!tryAxis(vx*h,0))vx=0;
      if(vz&&!tryAxis(0,vz*h))vz=0;
      state.distance+=Math.hypot(position.x-x,position.z-z);
      movedTime+=h;
      if(magnitude)heading+=angleDelta(heading,Math.atan2(-gx,-gz))*(1-Math.exp(-3*h/tuning.turn));
      const nextGround=position.x!==x||position.z!==z?floor(position.x,position.z):ground;
      if(onGround && ground-nextGround>tuning.drop) {
        onGround=false;coyote=tuning.coyote;airTime=0;
      }
      ground=nextGround;
      if(jumpBuffer>0 && (onGround||coyote>0)) {
        vy=tuning.jumpSpeed;onGround=false;airTime=0;coyote=jumpBuffer=0;state.jumped=true;
      }
      jumpBuffer=Math.max(0,jumpBuffer-h);
      coyote=Math.max(0,coyote-h);
      landTime=Math.max(0,landTime-h);
      if (onGround) height=ground;
      else {
        height+=vy*h-.5*tuning.gravity*h*h;
        vy-=tuning.gravity*h;airTime+=h;
        if(vy<=0 && height<=ground) {
          height=ground;vy=airTime=0;onGround=true;landTime=.15;state.landed=true;
        }
      }
    }
    position.y=Math.max(0,height-ground);
    if(movedTime)state.speed=state.distance/movedTime;
    state.ground=ground;state.heading=heading;state.grounded=onGround;
    state.animation=!onGround?(vy<0?"Fall":airTime<.15?"JumpStart":"JumpLoop"):
      landTime>0?"Land":state.speed>.18?(state.speed>tuning.walk+.45?"Run":"Walk"):"Idle";
    return state;
  }

  reset();
  return {state,update,reset,stop};
}
