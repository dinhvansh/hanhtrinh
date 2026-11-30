import {angleDelta, tuning} from "./motion.mjs";

const radius=tuning.islandRadius;
const scale=(v,size)=>(v/(2*radius)+.5)*size;

export function createHud(T,{get,t,floor,obstacles,station}) {
  const mini=get("miniMap"),map=get("valleyMap"),compass=get("compass");
  const compassLabels=Array.from(compass.children).slice(0,5);
  const mapBackground=document.createElement("canvas");
  mapBackground.width=mapBackground.height=128;
  const marker=get("questMarker"),prompt=get("worldInteract"),distanceLabel=get("questDistance");
  const goal=new T.Vector3(),projected=new T.Vector3();
  const direction=new T.Vector3();
  let mapDirty=true,clock=0,interval=0,lastRange=-1,lastNotice=-1,viewportWidth=1,viewportHeight=1;
  let noticeUntil=0,noticeKey="",markerX,markerY,lastMapX,lastMapZ,lastMapHeading,stationHeight=0;
  const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value};

  function rebuildMap() {
    const w=mapBackground.width,ctx=mapBackground.getContext("2d");
    ctx.fillStyle="#447a85";ctx.fillRect(0,0,w,w);
    for(let j=0;j<w;j+=2)for(let i=0;i<w;i+=2){
      const x=2*radius*(i/w-.5), z=2*radius*(j/w-.5);
      if(x*x+z*z>radius*radius)continue;
      const height=floor(x,z);
      ctx.fillStyle=height<tuning.floorLimit?"#4f929e":height>.9?"#81a56f":"#9eb584";
      ctx.fillRect(i,j,2,2);
    }
    ctx.fillStyle="#52705a";
    for(const {x,z,r} of obstacles){
      ctx.beginPath();ctx.arc(scale(x,w),scale(z,w),Math.max(1,scale(r,w)-w/2),0,Math.PI*2);ctx.fill();
    }
    stationHeight=floor(station.x,station.z);
    lastMapX=lastMapZ=lastMapHeading=undefined;
    mapDirty=false;
  }

  function drawMap(canvas,x,z,heading) {
    const w=canvas.width,ctx=canvas.getContext("2d");
    ctx.drawImage(mapBackground,0,0,w,w);
    const gx=scale(station.x,w),gz=scale(station.z,w),size=w/96;
    ctx.save();ctx.translate(gx,gz);ctx.rotate(Math.PI/4);
    ctx.fillStyle="#f3cf64";ctx.fillRect(-3*size,-3*size,6*size,6*size);ctx.restore();
    ctx.save();ctx.translate(scale(x,w),scale(z,w));ctx.rotate(-heading);
    ctx.beginPath();ctx.moveTo(0,-6*size);ctx.lineTo(4.8*size,4*size);ctx.lineTo(0,2*size);ctx.lineTo(-4.8*size,4*size);ctx.closePath();
    ctx.fillStyle="#2f2247";ctx.fill();ctx.lineWidth=1.2*size;ctx.strokeStyle="#fff4da";ctx.stroke();ctx.restore();
  }

  function notice(key) {
    noticeKey=key;noticeUntil=clock+2.8;lastNotice=-1;
  }

  function resize(w,h){viewportWidth=w;viewportHeight=h}
  function update(dt,{camera,yaw,position,heading,near,paused,done}) {
    clock+=dt;interval+=dt;
    const showNotice=clock<noticeUntil;
    if(Number(showNotice)!==lastNotice){
      lastNotice=Number(showNotice);
      get("notice").hidden=!showNotice;
      if(showNotice)setText(get("notice"),t(noticeKey));
    }
    const dx=station.x-position.x,dz=station.z-position.z;
    const range=Math.round(Math.hypot(dx,dz));
    if(interval>=.10){
      interval=0;
      if(mapDirty)rebuildMap();
      if(!paused&&(lastMapX!==position.x||lastMapZ!==position.z||lastMapHeading!==heading)){
        drawMap(mini,position.x,position.z,heading);
        lastMapX=position.x;lastMapZ=position.z;lastMapHeading=heading;
      }
      if(get("mapPanel").open){
        drawMap(map,position.x,position.z,heading);
        setText(get("mapSummary"),t("mapSummary",{distance:range}));
      }
      if(!paused)updateCompass(yaw,dx,dz,done);
    }
    if(paused){marker.hidden=true;return}
    camera.updateMatrixWorld();
    goal.set(station.x,stationHeight+(near?2.45:3.68),station.z);
    camera.getWorldDirection(direction);
    const inFront=direction.dot(projected.copy(goal).sub(camera.position))>0;
    projected.copy(goal).project(camera);
    const hidden=!inFront||Math.abs(projected.x)>.94||Math.abs(projected.y)>.87||(!near&&done);
    if(marker.hidden!==hidden)marker.hidden=hidden;
    if(hidden)return;
    const x=Math.round((projected.x*.5+.5)*viewportWidth),y=Math.round((.5-projected.y*.5)*viewportHeight);
    if(x!==markerX||y!==markerY){
      marker.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
      markerX=x;markerY=y;
    }
    if(prompt.hidden===near)prompt.hidden=!near;
    if(distanceLabel.hidden!==near)distanceLabel.hidden=near;
    if(range!==lastRange){lastRange=range;setText(distanceLabel,range+" m")}
  }

  function updateCompass(yaw,dx,dz,done){
    const n=t("north"),e=t("east"),s=t("south"),w=t("west");
    const labels=[n,n+e,e,s+e,s,s+w,w,n+w];
    const sector=((Math.round(-yaw/(Math.PI/4))%8)+8)%8;
    for(let i=0;i<5;i++)setText(compassLabels[i],labels[(sector+i+6)%8]);
    const off=angleDelta(yaw,Math.atan2(-dx,-dz));
    compass.style.setProperty("--pin",String(Math.round(-Math.max(-1,Math.min(1,off/(Math.PI*.58)))*63))+"px");
    get("compassPin").hidden=done;
  }

  return {update,resize,notice,rebuild:()=>{mapDirty=true}};
}
