import {angleDelta, tuning} from "./motion.mjs";

const radius=tuning.islandRadius;
const scale=(v,size)=>(v/(2*radius)+.5)*size;
const terrainBands=["#bfc797","#adc38a","#95b278","#829e6e","#718e68"];

export function createHud(T,{get,t,floor,obstacles,station}) {
  const mini=get("miniMap"),map=get("valleyMap"),compass=get("compass");
  const mapButton=get("mapButton");
  const compassLabels=Array.from(compass.children).slice(0,5);
  const mapPanel=get("mapPanel"),mapNorth=get("mapNorth"),pin=get("compassPin"),noticeLabel=get("notice");
  const mapBackground=document.createElement("canvas");
  mapBackground.width=mapBackground.height=192;
  const marker=get("questMarker"),prompt=get("worldInteract"),distanceLabel=get("questDistance"),rangeLabel=get("questRange");
  const goal=new T.Vector3(),projected=new T.Vector3();
  const direction=new T.Vector3();
  let mapDirty=true,miniDirty=true,largeMapDirty=true,clock=0,interval=0,viewportWidth=1,viewportHeight=1;
  let noticeUntil=0,noticeKey="",markerX,markerY,lastMapX,lastMapZ,lastMapHeading,stationHeight=0;
  let range=-1,cardinals=[],compassState,hudBounds=[];
  const reservedHud=[compass,get("objective").parentElement,mini.closest(".game-corner")];
  const measureHud=()=>{hudBounds=reservedHud.map(node=>node.getBoundingClientRect())};
  const hudObserver=new ResizeObserver(measureHud);
  reservedHud.forEach(node=>hudObserver.observe(node));
  mini.addEventListener("contextlost",()=>{mapButton.disabled=true});
  mini.addEventListener("contextrestored",()=>{miniDirty=true});
  map.addEventListener("contextrestored",()=>{largeMapDirty=true});
  mapBackground.addEventListener("contextrestored",()=>{mapDirty=true});
  const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value};

  function rebuildMap() {
    const w=mapBackground.width,ctx=mapBackground.getContext("2d");
    if(!ctx||ctx.isContextLost?.())return false;
    const water=ctx.createLinearGradient(0,0,w,w);
    water.addColorStop(0,"#3c7781");
    water.addColorStop(1,"#224653");
    ctx.fillStyle=water;ctx.fillRect(0,0,w,w);
    for(let j=0;j<w;j+=2)for(let i=0;i<w;i+=2){
      const x=2*radius*(i/w-.5), z=2*radius*(j/w-.5);
      if(x*x+z*z>radius*radius)continue;
      const height=floor(x,z);
      const band=Math.max(0,Math.min(4,Math.floor((height+.3)*3)));
      ctx.fillStyle=height<tuning.floorLimit?"#55949c":terrainBands[band];
      ctx.fillRect(i,j,2,2);
    }
    ctx.fillStyle="#466b59";
    for(const {x,z,r} of obstacles){
      ctx.beginPath();ctx.arc(scale(x,w),scale(z,w),Math.max(1,scale(r,w)-w/2),0,Math.PI*2);ctx.fill();
    }
    stationHeight=floor(station.x,station.z);
    miniDirty=largeMapDirty=true;
    mapDirty=false;
    return true;
  }

  function drawMap(canvas,x,z,heading) {
    const w=canvas.width,ctx=canvas.getContext("2d");
    if(!ctx||ctx.isContextLost?.())return false;
    ctx.drawImage(mapBackground,0,0,w,w);
    const gx=scale(station.x,w),gz=scale(station.z,w),size=w/96;
    ctx.save();ctx.translate(gx,gz);ctx.rotate(Math.PI/4);
    ctx.fillStyle="#f7d77e";ctx.fillRect(-3*size,-3*size,6*size,6*size);
    ctx.lineWidth=size;ctx.strokeStyle="#56402a";ctx.strokeRect(-3*size,-3*size,6*size,6*size);ctx.restore();
    ctx.save();ctx.translate(scale(x,w),scale(z,w));ctx.rotate(-heading);
    ctx.beginPath();ctx.moveTo(0,-6.5*size);ctx.lineTo(4.8*size,4*size);ctx.lineTo(0,2*size);ctx.lineTo(-4.8*size,4*size);ctx.closePath();
    ctx.fillStyle="#453065";ctx.fill();ctx.lineWidth=1.4*size;ctx.strokeStyle="#fff4da";ctx.lineJoin="round";ctx.stroke();ctx.restore();
    return true;
  }

  function notice(key) {
    noticeKey=key;noticeUntil=clock+2.8;
    setText(noticeLabel,t(key));
    noticeLabel.hidden=false;
  }

  function drawMaps(x,z,heading,includeFull=false) {
    if(mapDirty&&!rebuildMap())return;
    const moved=lastMapX!==x||lastMapZ!==z||lastMapHeading!==heading;
    if(moved){
      lastMapX=x;lastMapZ=z;lastMapHeading=heading;
      miniDirty=largeMapDirty=true;
    }
    if(miniDirty&&drawMap(mini,x,z,heading)){
      miniDirty=false;
      mapButton.disabled=false;
    }
    if(includeFull&&largeMapDirty&&drawMap(map,x,z,heading))largeMapDirty=false;
  }

  function localize() {
    const n=t("north"),e=t("east"),s=t("south"),w=t("west");
    cardinals=[n,n+e,e,s+e,s,s+w,w,n+w];
    setText(mapNorth,n);
    if(range>=0){
      setText(rangeLabel,t("distanceMeters",{distance:range}));
      setText(get("mapSummary"),t("mapSummary",{distance:range}));
    }
    if(compassState)updateCompass(...compassState);
    if(noticeKey&&!noticeLabel.hidden)setText(noticeLabel,t(noticeKey));
  }
  localize();

  function prepareMap(position,heading) {
    range=Math.round(Math.hypot(station.x-position.x,station.z-position.z));
    setText(rangeLabel,t("distanceMeters",{distance:range}));
    setText(get("mapSummary"),t("mapSummary",{distance:range}));
    drawMaps(position.x,position.z,heading,true);
  }

  function resize(w,h){
    viewportWidth=w;
    viewportHeight=h;
    measureHud();
  }
  function update(dt,{camera,yaw,position,heading,near,paused,done}) {
    clock+=dt;interval+=dt;
    if(!noticeLabel.hidden&&clock>=noticeUntil)noticeLabel.hidden=true;
    const dx=station.x-position.x,dz=station.z-position.z;
    const nextRange=Math.round(Math.hypot(dx,dz));
    if(nextRange!==range){
      range=nextRange;
      setText(rangeLabel,t("distanceMeters",{distance:range}));
      if(mapPanel.open)setText(get("mapSummary"),t("mapSummary",{distance:range}));
    }
    if(mapDirty||miniDirty||interval>=.10){
      interval=0;
      drawMaps(position.x,position.z,heading,mapPanel.open);
    }
    if(!paused&&(!compassState||yaw!==compassState[0]||dx!==compassState[1]||dz!==compassState[2]||done!==compassState[3])){
      updateCompass(yaw,dx,dz,done);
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
    const x=Math.round((projected.x*.5+.5)*viewportWidth);
    let y=Math.round((.5-projected.y*.5)*viewportHeight);
    if(!near){
      for(const bounds of hudBounds){
        if(bounds.width&&x>bounds.left-36&&x<bounds.right+36)y=Math.max(y,Math.ceil(bounds.bottom)+33);
      }
    }
    if(x!==markerX||y!==markerY){
      marker.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`;
      markerX=x;markerY=y;
    }
    if(prompt.hidden===near)prompt.hidden=!near;
    if(distanceLabel.hidden!==near)distanceLabel.hidden=near;
  }

  function updateCompass(yaw,dx,dz,done){
    compassState=[yaw,dx,dz,done];
    const units=-yaw/(Math.PI/4);
    const nearest=Math.round(units);
    for(let i=0;i<5;i++)setText(compassLabels[i],cardinals[((nearest+i-2)%8+8)%8]);
    compass.style.setProperty("--compass-shift",String((nearest-units)*100)+"%");
    const bearing=angleDelta(yaw,Math.atan2(-dx,-dz));
    compass.style.setProperty("--pin",String(50-Math.max(-1,Math.min(1,bearing/(Math.PI*.58)))*45)+"%");
    pin.hidden=done>0;
  }

  return {update,resize,notice,localize,prepareMap,rebuild:()=>{mapDirty=true}};
}
