import { angleDelta, damp, tuning } from "./motion.mjs";

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function createFollowCamera(T,camera,{floor,obstacles}) {
  const look=new T.Vector3(), offset=new T.Vector3();
  let yaw=0,pitch=tuning.pitch,desiredYaw=0,desiredPitch=pitch;
  let distance=tuning.cameraDistance,desiredDistance=distance,clearance=1;
  function reset(position) {
    look.set(position.x,position.y+floor(position.x,position.z)+tuning.cameraHeight,position.z);
    clearance=1;
  }
  function stopOrbit(){desiredYaw=yaw;desiredPitch=pitch;desiredDistance=distance}
  function recenter(heading){
    desiredYaw=yaw+angleDelta(yaw,heading);
    desiredPitch=tuning.pitch;
  }
  function orbit(input,dt,sensitivity=1) {
    desiredYaw-=input.dx*tuning.lookRate*sensitivity;
    desiredPitch=clamp(desiredPitch+input.dy*tuning.lookRate*.68*sensitivity,tuning.minPitch,tuning.maxPitch);
    desiredDistance=clamp(desiredDistance+input.zoom,tuning.minZoom,tuning.maxZoom);
    yaw=damp(yaw,desiredYaw,.14,dt);
    pitch=damp(pitch,desiredPitch,.14,dt);
    distance=damp(distance,desiredDistance,.20,dt);
  }
  function follow(position,height,dt) {
    look.x=damp(look.x,position.x,.12,dt);
    look.y=damp(look.y,height+tuning.cameraHeight,.22,dt);
    look.z=damp(look.z,position.z,.12,dt);
    const horizontal=Math.cos(pitch)*distance,hx=Math.sin(yaw)*horizontal,hz=Math.cos(yaw)*horizontal;
    offset.set(hx,Math.sin(pitch)*distance,hz);
    const a=hx*hx+hz*hz;
    let open=1;
    for(const {x,z,r} of obstacles){
      const dx=look.x-x,dz=look.z-z;
      const b=dx*hx+dz*hz,c=dx*dx+dz*dz-(r+.22)**2;
      const discriminant=b*b-a*c;
      if(discriminant<0)continue;
      const t=(-b-Math.sqrt(discriminant))/a;
      if(t>.07&&t<open&&look.y+offset.y*t<floor(x,z)+Math.max(2.3,2*r+2.1)){
        open=Math.max(.11,t-.045);
      }
    }
    for(let t=.15;t<open;t+=.12){
      if(look.y+offset.y*t<floor(look.x+hx*t,look.z+hz*t)+.24){open=Math.max(.1,t-.09);break}
    }
    clearance=Math.min(open,damp(clearance,open,.38,dt));
    camera.position.copy(look).addScaledVector(offset,clearance);
    camera.lookAt(look);
  }
  return {reset,orbit,follow,stopOrbit,recenter,get yaw(){return yaw},get distance(){return distance},get clearance(){return clearance}};
}
