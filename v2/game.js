import {Action,createInput} from "./gameplay/input.mjs";
import {createMovement,tuning} from "./gameplay/motion.mjs";
import {createFollowCamera} from "./gameplay/camera.mjs";
import {createHud} from "./gameplay/hud.mjs";
import {loadPreferences} from "./gameplay/preferences.mjs";
import {createCompanion} from "./gameplay/companion.mjs";
import {createGameAudio,createGameParticles} from "./gameplay/feedback.mjs";

(function(){
"use strict";
const $=id=>document.getElementById(id), T=window.THREE, C=window.PhoenixCore, t=(key,params)=>window.phoenixI18n.t(key,params);
let renderer;try{if(!T||!C)throw Error("Missing engine");renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){$("fallback").hidden=false;return}
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)};
let state=C.load(storage);
const preferences=loadPreferences(storage);
const audio=createGameAudio(preferences.state);
window.addEventListener("pointerdown",audio.unlock,{once:true});
window.addEventListener("keydown",audio.unlock,{once:true});
const world=$("world"), canvas=renderer.domElement;
const qa=new URLSearchParams(location.search).has("qa"), touchDevice=matchMedia("(pointer: coarse)").matches, lowQuality=touchDevice||new URLSearchParams(location.search).get("quality")==="low";
let qualityWindow=0,qualityFrames=0,qualityWarmup=.7;
const systemMotion=matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion={get matches(){return preferences.state.reduce||systemMotion.matches}};
const report=(key,value)=>{if(qa)world.dataset[key]=String(value)};
world.append(canvas); renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowQuality?1:1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=!lowQuality;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene();scene.background=new T.Color(0xd4e1df);scene.fog=new T.Fog(0xd4e1df,21,77);

const camera=new T.PerspectiveCamera(55,1,.1,160);
const portraitCamera=new T.PerspectiveCamera(40,1,.06,20);
const portraitLayer=1;
portraitCamera.layers.set(portraitLayer);
const studioStand=new T.Group();
const studioLights=new T.Group();
const studioFill=new T.HemisphereLight(0xfffaf3,0xe0d5ea,1.55);
const studioKey=new T.DirectionalLight(0xffead4,2.25);
studioKey.position.set(-2.7,4,3);
studioKey.target.position.set(0,.8,0);
studioKey.castShadow=true;
studioKey.shadow.mapSize.set(1024,1024);
Object.assign(studioKey.shadow.camera,{left:-1.65,right:1.65,top:1.65,bottom:-1.65,near:.5,far:9});
studioKey.shadow.normalBias=.008;
studioKey.shadow.bias=-.00008;
studioKey.shadow.radius=2;
studioKey.shadow.intensity=.7;
const studioRim=new T.DirectionalLight(0xdbe8ff,.85);
studioRim.position.set(2,2.2,-2.2);
studioLights.add(studioFill,studioKey,studioKey.target,studioRim,studioRim.target);
studioLights.traverse(node=>node.layers.set(portraitLayer));
const standBase=new T.Mesh(new T.CylinderGeometry(.78,.85,.15,64),new T.MeshStandardMaterial({color:0xe4cbed,roughness:.84}));
standBase.position.y=-.095;
standBase.receiveShadow=true;
const standTrim=new T.Mesh(new T.TorusGeometry(.69,.011,8,64),new T.MeshBasicMaterial({color:0xaf84c7}));
standTrim.rotation.x=-Math.PI/2;
standTrim.position.y=-.018;
studioStand.add(standBase,standTrim);
studioStand.traverse(node=>node.layers.set(portraitLayer));
studioStand.visible=false;
scene.add(studioStand);
scene.add(new T.HemisphereLight(0xe1f3ff,0x8c7454,2));
const sun=new T.DirectionalLight(0xfff0d1,2.7);sun.position.set(-15,25,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:70});sun.shadow.normalBias=.035;scene.add(sun);
sun.shadow.autoUpdate=false;
sun.shadow.needsUpdate=true;
studioKey.shadow.autoUpdate=false;
studioKey.shadow.needsUpdate=true;
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.85,...extra});
const M={grass:mat(0x86ba6c),soil:mat(0xc59b6b),sand:mat(0xf3d5a0),water:mat(0x54b5d1,{roughness:.3}),wood:mat(0x9c6d49),leaf:mat(0x4e9c70),leaf2:mat(0xa1c773),roof:mat(0x8064ad),wall:mat(0xffe5b6),cream:mat(0xfff2d9),purple:mat(0x8c64cc),dark:mat(0x44384d),skin:mat(0xffcaa4),light:mat(0xd7c0ff,{emissive:0x9664ff,emissiveIntensity:1.1}),stone:mat(0xa7a7bd)};
function mesh(parent,geo,material,x=0,y=0,z=0,shadow=true){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
const sphere=(p,r,m,x,y,z,s=14)=>mesh(p,new T.SphereGeometry(r,s,10),m,x,y,z);
const box=(p,w,h,d,m,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,r1,r2,h,m,x,y,z,n=16)=>mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
// Lightweight original procedural textures: no external downloads.
function terrainTexture(base,colors,seedValue){const c=document.createElement("canvas");c.width=c.height=128;const ctx=c.getContext("2d");ctx.fillStyle=base;ctx.fillRect(0,0,128,128);let v=seedValue;const random=()=>((v=(v*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<1700;i++){ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=.13+random()*.17;ctx.fillRect(random()*128,random()*128,1+random()*3,1+random()*2)}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(16,16);return tex}
M.grass.map=terrainTexture("#ffffff",["#93a56d","#d4e4a0","#a5c98d"],25);M.grass.needsUpdate=true;
const land=new T.Group();scene.add(land);
cyl(land,22,20,2,M.soil,0,-1.65,0,64);cyl(land,22,22,.65,M.grass,0,-.325,0,64);
const ocean=mesh(scene,new T.CircleGeometry(100,80),M.water,0,-2.7,0,false);ocean.rotation.x=-Math.PI/2;
const path=box(land,2.5,.035,30,M.sand,0,.02,0);path.castShadow=false;
const cross=box(land,24,.035,2.2,M.sand,0,.022,4);cross.castShadow=false;
const modelTargets=[];const obstacles=[];function block(x,z,r){obstacles.push({x,z,r})}
function tree(x,z,s=1){let g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);land.add(g);cyl(g,.18,.3,1.65,M.wood,0,.82,0,8);for(const [dx,dy,dz,r] of [[0,2,0,.95],[-.6,1.55,.12,.65],[.55,1.7,-.15,.7]])sphere(g,r,dx===0?M.leaf2:M.leaf,dx,dy,dz,10);block(x,z,.47*s);modelTargets.push(["tree-meadow",g])}
[[-7,9,1.15],[8,10,1.1],[-13,4,1],[13,3,1.1],[-12,-10,1.3],[12,-11,1.15],[-5,-17,1],[6,-17,1],[-17,-2,1],[17,0,1],[-10,15,.85],[9,16,.9]].forEach(a=>tree(...a));
function cottage(x,z){const g=new T.Group();g.position.set(x,0,z);land.add(g);box(g,4,2.8,3.6,M.wall,0,1.4,0);const roof=mesh(g,new T.ConeGeometry(3.15,1.8,4),M.roof,0,3.45,0);roof.rotation.y=Math.PI/4;box(g,.9,1.6,.12,M.wood,0,.8,1.86);for(const dx of [-1.3,1.3])box(g,.65,.7,.12,M.light,dx,1.65,1.86);box(g,.55,1.5,.55,M.stone,1.3,3.65,-.55);block(x,z,2.75);modelTargets.push(["cottage-lavender",g])}
cottage(-7,3);cottage(7,3);
const pond=mesh(land,new T.CircleGeometry(2.7,40),M.water,8,.035,-8,false);pond.rotation.x=-Math.PI/2;block(8,-8,2.5);
let seed=29;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const flowerMats=[mat(0xffb2bd),mat(0xffd569),mat(0xbca0ee)];for(let i=0;i<80;i++){let x=(rand()-.5)*40,z=(rand()-.5)*40;if(Math.hypot(x,z)>20||Math.abs(x)<2||Math.abs(z-4)<2||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.5))continue;const f=sphere(land,.11,flowerMats[i%3],x,.15,z,6);f.castShadow=false}
// Decorative grass patches, small stepping stones and clouds, kept independent of collision.
const tuftGeometry=new T.ConeGeometry(.12,.42,3);const tuftMat=mat(0x5f9852);const tufts=new T.InstancedMesh(tuftGeometry,tuftMat,360);const dummy=new T.Object3D();let count=0;
for(let i=0;i<580&&count<360;i++){const x=(rand()-.5)*40,z=(rand()-.5)*40;if(Math.hypot(x,z)>20||Math.abs(x)<2||Math.abs(z-4)<2||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.7))continue;dummy.position.set(x,.12,z);dummy.scale.set(.7+rand()*.7,.5+rand()*.7,.7+rand()*.7);dummy.rotation.set((rand()-.5)*.55,rand()*6.28,(rand()-.5)*.55);dummy.updateMatrix();tufts.setMatrixAt(count++,dummy.matrix)}tufts.count=count;tufts.instanceMatrix.needsUpdate=true;land.add(tufts);
const stepping=mat(0xe8d7b8);for(let z=-7.7;z<13;z+=2.3){const stone=mesh(land,new T.BoxGeometry(1.7,.035,.8),stepping,(rand()-.5)*.3,.047,z,false);stone.rotation.y=(rand()-.5)*.12}
const cloudMat=mat(0xffffff,{roughness:1});const clouds=[];for(const [x,y,z] of [[-25,13,-24],[15,16,-30],[30,12,0],[-27,15,13]]){const g=new T.Group();for(const [a,b,c,r] of [[0,0,0,2.1],[-1.8,-.2,0,1.5],[1.7,-.15,.2,1.6],[.4,.6,0,1.6]]){const puff=sphere(g,r,cloudMat,a,b,c,10);puff.castShadow=false;puff.scale.y=.6}g.position.set(x,y,z);scene.add(g);clouds.push({g,x})}
const stationRoot=new T.Group();scene.add(stationRoot);
const station={x:0,z:-10};cyl(stationRoot,1.55,1.7,.3,M.stone,station.x,.15,station.z,12);const crystal=mesh(stationRoot,new T.OctahedronGeometry(.9),M.light,station.x,1.6,station.z);const beacon=mesh(stationRoot,new T.TorusGeometry(1.38,.055,8,40),M.light,station.x,.35,station.z,false);beacon.rotation.x=Math.PI/2;
const marker=new T.Group();stationRoot.add(marker);const diamond=mesh(marker,new T.OctahedronGeometry(.24),mat(0xffd65f,{emissive:0xffb22f,emissiveIntensity:.8}));marker.position.set(station.x,3.4,station.z);
function playerModel(){
const p=new T.Group(),body=new T.Group();p.add(body);
const capsule=(g,r,len,m,x,y,z)=>mesh(g,new T.CapsuleGeometry(r,len,4,10),m,x,y,z);
const shirt=mat(0x876bc6),collar=mat(0xf7e7c9),leather=mat(0x99683f),boots=mat(0x54445a),hair=mat(0x493846);
const torso=capsule(body,.31,.38,shirt,0,1.02,0);torso.scale.set(1.08,1,.76);
const scarf=mesh(body,new T.TorusGeometry(.22,.064,8,20),collar,0,1.35,0);scarf.rotation.x=Math.PI/2;
const head=new T.Group();head.position.set(0,1.65,0);body.add(head);
const face=sphere(head,.34,M.skin,0,0,-.035,18);face.scale.set(1,1.04,.94);
const cap=mesh(head,new T.SphereGeometry(.355,18,12,0,Math.PI*2,0,Math.PI*.56),hair,0,.055,.04);cap.scale.z=.98;
const tuft=sphere(head,.19,hair,.13,.19,-.12,12);tuft.scale.set(1,.65,.85);
for(const x of [-.32,.32])sphere(head,.087,M.skin,x,-.035,-.015,10);
for(const x of [-.12,.12]){sphere(head,.038,M.dark,x,.025,-.34,8);sphere(head,.014,M.cream,x-.008,.035,-.371,6)}
const pack=capsule(body,.24,.25,leather,0,1.02,.27);pack.scale.set(1.2,1,.67);const flap=box(body,.47,.19,.13,M.wood,0,1.22,.4);box(body,.105,.12,.06,collar,0,1.13,.49);
for(const x of [-.2,.2]){box(body,.075,.62,.065,leather,x,1.04,-.235)}
const legs=[],arms=[];
for(const x of [-.17,.17]){const leg=new T.Group();leg.position.set(x,.67,0);p.add(leg);capsule(leg,.112,.32,boots,0,-.23,0);const boot=capsule(leg,.13,.14,leather,0,-.49,-.06);boot.rotation.x=Math.PI/2;boot.scale.y=1.05;legs.push(leg)}
for(const x of [-.36,.36]){const arm=new T.Group();arm.position.set(x,1.27,0);p.add(arm);capsule(arm,.115,.23,collar,0,-.18,0);sphere(arm,.115,M.skin,0,-.4,0,10);arms.push(arm)}
return {p,body,head,legs,arms};
}
const avatar=playerModel(),player=avatar.p;scene.add(player);player.position.set(0,0,10);
const phoenix=new T.Group();scene.add(phoenix);
// Keep a matching friendly fallback even when the network model cannot load.
const plushFace=mat(0xfff8ed),plushHood=mat(0xf2dec2),plushPink=mat(0xefb3ba);
function plush(parent,m,x,y,z,sx,sy,sz){const o=sphere(parent,.5,m,x,y,z,24);o.scale.set(sx,sy,sz);return o}
plush(phoenix,M.cream,0,.43,.035,.83,.76,.71);
plush(phoenix,plushHood,0,.94,.035,1.09,.98,.88);
plush(phoenix,plushFace,0,.91,-.27,.93,.80,.41);
for(const sign of [-1,1]){plush(phoenix,plushHood,sign*.36,1.42,.04,.29,.49,.27).rotation.z=-sign*.42;plush(phoenix,plushPink,sign*.36,1.43,-.096,.17,.33,.067).rotation.z=-sign*.42;plush(phoenix,M.dark,sign*.19,.98,-.466,.185,.225,.10);plush(phoenix,plushFace,sign*.19-.035,1.035,-.516,.060,.064,.027);plush(phoenix,plushPink,sign*.30,.817,-.426,.143,.067,.045);plush(phoenix,M.cream,sign*.385,.43,-.055,.27,.39,.30);plush(phoenix,M.cream,sign*.25,.13,-.19,.29,.21,.41)}
plush(phoenix,plushPink,0,.865,-.482,.067,.045,.047);for(let i=-3;i<=3;i++)plush(phoenix,M.dark,i*.017,.786+.00095*i*i,-.477,.025,.022,.022);
plush(phoenix,M.light,0,.37,-.47,.30,.30,.30);
phoenix.position.set(1.5,.65,8.5);modelTargets.push(["phoenix-companion",phoenix]);
for(const [x,z,s] of [[-11,12,.85],[12,13,.9],[-9,-9,.9],[11,-14,.7]]){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);land.add(g);sphere(g,.45,M.stone,0,.3,0,7);block(x,z,.7*s);modelTargets.push(["rock-moss",g])}
function loadLegacyAssets(){if(window.PhoenixAssets&&T.GLTFLoader){const assets=window.PhoenixAssets.create(T);Promise.all(modelTargets.map(([name,g])=>assets.mount(name,g))).then(results=>{const count=results.filter(Boolean).length;report("assets",count+"/"+results.length)});}else report("assets","fallback")}
land.visible=false;ocean.visible=false;player.visible=false;phoenix.visible=false;
clouds.forEach(({g})=>g.visible=false);
function discard(group){group.traverse(node=>{if(node.isMesh)node.geometry.dispose()});scene.remove(group)}
let valley;
const floor=(x,z)=>valley?.floor(x,z)??0;
const movement=createMovement(player.position,{floor,obstacles});
const follow=createFollowCamera(T,camera,{floor,obstacles});
const hud=createHud(T,{get:$,t,floor,obstacles,station});
const companion=createCompanion(phoenix.position,floor,obstacles,station);
const particles=createGameParticles(T,scene);
follow.reset(player.position);
import("./art-slice/world.js").then(async ({buildValley})=>{
  const environment=new T.Group();
  valley=await buildValley(T,scene,undefined,environment);
  scene.add(environment);
  valley.hero.traverse(node=>{if(node.isMesh)node.layers.enable(portraitLayer)});
  scene.add(studioLights);
  $("viewKenny").hidden=false;
  discard(land);discard(player);discard(phoenix);discard(ocean);
  clouds.forEach(({g})=>discard(g));
  M.grass.map.dispose();
  stationRoot.position.y=valley.floor(station.x,station.z);
  obstacles.splice(0,obstacles.length,...valley.obstacles);
  companion.refreshNavigation();
  companion.reset(player.position);
  movement.reset();
  follow.reset(player.position);
  hud.rebuild();
  report("environment","millstream");
}).catch(error=>{console.warn("Valley assets unavailable",error);land.visible=true;ocean.visible=true;player.visible=true;phoenix.visible=true;clouds.forEach(({g})=>g.visible=true);loadLegacyAssets()});
let guide=false,step=0,lit=false,quizIndex=0,waiting=false,saveFailed=false;
let celebrationTime=0,celebrationTurn=0;
let inspectingKenny=false;
let studioBackground=null,studioHeading=0,studioYaw=0,studioYawGoal=0,studioZoom=0,studioCloseup=false;
const displayName=()=>state.defaultName?t("defaultName"):state.name;
function refresh(){
  const done=C.stars(state);
  $("stars").textContent=done;
  $("playerName").textContent=displayName();
  $("questProgress").value=done;
  $("objective").textContent=t(done?"done":"objective");
  $("objective").parentElement.toggleAttribute("data-complete",Boolean(done));
  $("hint").textContent=t(done?"hintDone":guide?"hintGuide":"hint")+` (${done}/1)`+(saveFailed?" · "+t("saveError"):"");
  $("guide").setAttribute("aria-pressed",String(guide));
  $("mobileGuide").setAttribute("aria-pressed",String(guide));
  for(const id of ["guide","mobileGuide"])$(id).setAttribute("aria-label",t(guide?"stopGuide":"guide"));
  $("journalStatus").textContent=t(done?"journalDone":"journalActive");
}
function persist(){saveFailed=!C.save(storage,state);refresh()}
const dialogIds=["welcome","lesson","pause","settings","mapPanel","journal"];
const dialogs=dialogIds.map($);
function isModal(){return dialogs.some(dialog=>dialog.open)}
const input=createInput({
  canvas, blocked:()=>inspectingKenny?"studio":isModal(),
  onAction:handleAction,onReset:()=>{movement.stop();follow.stopOrbit()},
  onStudioLook:dx=>{studioYawGoal-=dx*.012},
});
function clearInput(){input.clear()}
function toggleFullscreen(){
  const request=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
  request?.catch(()=>{});
}
function openPanel(id,from){
  if(from)$(from).close();
  clearInput();
  audio.play("menu");
  if(id==="mapPanel")hud.prepareMap(player.position,movement.state.heading);
  $(id).showModal();
}
function applyQuality(){
  const low=preferences.state.quality==="low"||(preferences.state.quality==="auto"&&lowQuality);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.6));
  renderer.shadowMap.enabled=!low;
  sun.shadow.needsUpdate=studioKey.shadow.needsUpdate=true;
  qualityWindow=qualityFrames=0;qualityWarmup=.7;
}
applyQuality();
document.body.toggleAttribute("data-hud-reduced-motion",preferences.state.reduce);
for(const field of document.querySelectorAll("[data-pref]")){
  const key=field.dataset.pref;
  if(field.type==="checkbox")field.checked=preferences.state[key];else field.value=preferences.state[key];
  field.addEventListener("input",()=>{
    preferences.update(key,field.type==="checkbox"?field.checked:field.value);
    if(key==="quality")applyQuality();
    if(key==="reduce")document.body.toggleAttribute("data-hud-reduced-motion",preferences.state.reduce);
    if(key==="master"||key==="music"||key==="sfx")audio.sync();
  });
}
function handleAction(action){
  if(action===Action.Pause){
    if($("pause").open){$("pause").close();return true}
    if(!isModal()&&!inspectingKenny){openPanel("pause");return true}
    return false;
  }
  if(action===Action.Interact)interact();
  if(action===Action.SummonCompanion){
    guide=!guide;audio.play("call");refresh();
    if(guide)hud.notice("guideCalled");
  }
  if(action===Action.Explore){follow.recenter(Math.atan2(player.position.x-station.x,player.position.z-station.z));hud.notice("trailFound")}
  if(action===Action.OpenMap)openPanel("mapPanel");
  if(action===Action.OpenQuestLog)openPanel("journal");
  if(action===Action.Recenter)follow.recenter(movement.state.heading);
  if(action===Action.Fullscreen)toggleFullscreen();
}
$("resume").onclick=()=>$("pause").close();
$("fullscreen").hidden=!document.fullscreenEnabled;
$("fullscreen").onclick=toggleFullscreen;
$("pauseButton").onclick=()=>input.press(Action.Pause);
$("mapButton").onclick=()=>input.press(Action.OpenMap);
$("journalButton").onclick=()=>input.press(Action.OpenQuestLog);
$("explore").onclick=()=>{input.press(Action.Explore);canvas.focus({preventScroll:true})};
$("worldInteract").onclick=()=>input.press(Action.Interact);
$("pauseMap").onclick=()=>openPanel("mapPanel","pause");
$("pauseJournal").onclick=()=>openPanel("journal","pause");
$("settingsButton").onclick=()=>openPanel("settings","pause");
$("closeSettings").onclick=()=>openPanel("pause","settings");
for(const button of document.querySelectorAll("[data-close]"))button.onclick=()=>$(button.dataset.close).close();
const viewKenny=$("viewKenny");
const kennyStudio=$("kennyStudio"),closeKennyStudio=$("closeKennyStudio");
const fullBodyButton=$("kennyFull"),closeupButton=$("kennyFace");
function setStudioCloseup(active){
  if(active&&!studioCloseup){
    const turn=-valley.faceHeading();
    studioYawGoal=studioYaw+Math.atan2(Math.sin(turn),Math.cos(turn));
  }
  studioCloseup=active;
  fullBodyButton.setAttribute("aria-pressed",String(!active));
  closeupButton.setAttribute("aria-pressed",String(active));
}
function setKennyView(active){
  inspectingKenny=active;
  clearInput();
  celebrationTime=0;
  document.body.classList.toggle("inspecting-kenny",active);
  kennyStudio.hidden=!active;
  viewKenny.setAttribute("aria-expanded",String(active));
  studioStand.visible=active;
  if(active){
    studioBackground=scene.background;
    scene.background=null;
    studioHeading=valley.hero.rotation.y;
    studioYaw=studioYawGoal=-valley.faceHeading();
    studioZoom=0;
    setStudioCloseup(false);
    studioKey.shadow.needsUpdate=true;
    closeKennyStudio.focus({preventScroll:true});
  }else{
    scene.background=studioBackground;
    sun.shadow.needsUpdate=true;
    canvas.focus({preventScroll:true});
  }
}
viewKenny.addEventListener("click",()=>{
  if(!valley||!$("pause").open)return;
  $("pause").close();
  setKennyView(true);
});
closeKennyStudio.addEventListener("click",()=>setKennyView(false));
fullBodyButton.addEventListener("click",()=>setStudioCloseup(false));
closeupButton.addEventListener("click",()=>setStudioCloseup(true));
$("kennyLeft").addEventListener("click",()=>{studioYawGoal-=Math.PI/4});
$("kennyRight").addEventListener("click",()=>{studioYawGoal+=Math.PI/4});
addEventListener("keydown",e=>{
  if(!inspectingKenny)return;
  if(e.key==="Escape"){e.preventDefault();setKennyView(false)}
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
    e.preventDefault();
    studioYawGoal+=(e.key==="ArrowLeft"?-1:1)*Math.PI/8;
  }
});
function showWelcome(){$("name").value=state.defaultName?"":state.name;clearInput();$("welcome").showModal()}
for(const id of dialogIds)$(id).addEventListener("close",()=>{
  if(!isModal()&&!inspectingKenny){clearInput();canvas.focus({preventScroll:true})}
});
canvas.tabIndex=0;
$("nameform").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("name").value.trim().slice(0,24);
  state.defaultName=!name;
  state.name=name||t("defaultName");
  persist();
  $("welcome").close();
});
$("profile").onclick=()=>{$("settings").close();showWelcome()};
$("reset").onclick=()=>{if(confirm(t("resetConfirm"))){C.reset(storage);state=C.fresh();persist();movement.reset(0,10);companion.reset(player.position);follow.reset(player.position);guide=false;refresh();$("settings").close();showWelcome()}};
$("guide").onclick=()=>{input.press(Action.SummonCompanion);canvas.focus({preventScroll:true})};
$("mobileGuide").onclick=()=>input.press(Action.SummonCompanion);
$("jump").addEventListener("pointerdown",e=>{
  if(e.pointerType==="touch"){e.preventDefault();input.press(Action.Jump)}
});
$("jump").onclick=e=>{if(e.pointerType!=="touch")input.press(Action.Jump)};
const distance=()=>Math.hypot(player.position.x-station.x,player.position.z-station.z);
function interact(){
  if(isModal()||distance()>tuning.interactDistance)return;
  valley?.react("thinking",1.6);
  audio.play("interact");
  clearInput();guide=false;refresh();quizIndex=0;lit=false;waiting=false;
  $("experiment").hidden=false;
  $("experimentResult").hidden=true;
  $("experimentResult").textContent=t("lessonLit");
  $("rays").setAttribute("opacity","0");$("light").disabled=false;
  $("answers").replaceChildren();$("feedback").textContent="";
  $("lessonTitle").textContent=t("lessonTitle");$("lessonText").textContent=t("lessonIntro");
  $("lesson").showModal();
}
$("interact").onclick=()=>input.press(Action.Interact);
$("close").onclick=()=>$("lesson").close();
const spectrum=$("spectrum");
["#fd6a65","#ffa74f","#ffe46d","#88d37b","#6ed9f5","#748ef9","#c487f4"].forEach((color,i)=>{
  const ray=document.createElementNS("http://www.w3.org/2000/svg","path");
  ray.setAttribute("d","M148 101 L"+(42+i*12)+" 132");
  ray.setAttribute("stroke",color);ray.setAttribute("stroke-width","3");ray.setAttribute("fill","none");
  spectrum.append(ray);
});
function showQuestion(){
  const item=C.quiz[quizIndex],answers=$("answers");
  $("lessonText").textContent=t(item.q);
  answers.replaceChildren();$("feedback").textContent="";
  for(const [i,key] of item.options.entries()){
    const option=document.createElement("button");
    option.textContent=t(key);
    option.onclick=()=>{
      if(waiting)return;
      const correct=i===item.answer;
      audio.play(correct?"correct":"retry");
      $("feedback").textContent=t(correct?"correct":"retry")+" "+t(item.explain);
      $("feedback").dataset.correct=String(correct);
      if(!correct)return;
      waiting=true;
      for(const button of answers.children)button.disabled=true;
      const next=document.createElement("button");
      next.textContent=t(quizIndex+1<C.quiz.length?"next":"claim");
      next.className="primary";
      next.onclick=()=>{
        waiting=false;$("experiment").hidden=true;
        if(++quizIndex<C.quiz.length)showQuestion();else finish();
      };
      answers.append(next);next.focus({preventScroll:true});
    };
    answers.append(option);
  }
}
$("light").onclick=()=>{
  if(lit)return;
  lit=true;
  audio.play("interact");
  $("rays").setAttribute("opacity","1");
  $("light").disabled=true;
  $("experimentResult").hidden=false;
  showQuestion();
};
function finish(){
  const fresh=C.complete(state);
  persist();
  $("experiment").hidden=true;
  $("lessonTitle").textContent=t("badge");
  $("lessonText").textContent=fresh?t("earned",{name:displayName()}):t("already");
  $("feedback").textContent="";
  $("answers").replaceChildren();
  const back=document.createElement("button");
  back.textContent=t("back");
  back.onclick=()=>{
    $("lesson").close();
    valley?.react("delighted",2.2);
    if(fresh){
      rewardTime=2.2;
      audio.play("reward");
      hud.notice("rewardToast");
      if(!reducedMotion.matches){
        if(valley)celebrationTime=2.2;
        particles.emit(player.position.x,movement.state.ground+1.1,player.position.z,16,1.3,1.7);
      }
    }
  };
  $("answers").append(back);
}
input.bindJoystick($("joystick"),$("joystickThumb"));
input.bindHold($("mobileSprint"),Action.Sprint);
const portraitTarget=new T.Vector3();
function resize(){
  const w=world.clientWidth,h=world.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  hud.resize(w,h);
  camera.aspect=portraitCamera.aspect=w/h;
  camera.fov=w/h<1?64:55;
  camera.updateProjectionMatrix();
  portraitCamera.updateProjectionMatrix();
}
addEventListener("resize",resize);resize();
function renderKennyStudio(dt){
  const instant=reducedMotion.matches;
  studioYaw=instant?studioYawGoal:damp(studioYaw,studioYawGoal,17,dt);
  const zoomTarget=studioCloseup?1:0;
  studioZoom=instant?zoomTarget:damp(studioZoom,zoomTarget,13,dt);
  const fullRange=3.68*Math.max(1,.70/portraitCamera.aspect);
  const closeRange=1.54*Math.max(1,.89/portraitCamera.aspect);
  const range=T.MathUtils.lerp(fullRange,closeRange,studioZoom);
  // Turn Kenny under a stationary key light, as on a real display stand.
  valley.hero.rotation.y=studioHeading+studioYaw;
  studioStand.position.copy(valley.hero.position);
  studioLights.position.copy(valley.hero.position);
  portraitTarget.copy(valley.hero.position);
  portraitTarget.y+=T.MathUtils.lerp(.76,1.33,studioZoom);
  portraitCamera.position.set(portraitTarget.x,
    portraitTarget.y+T.MathUtils.lerp(.41,.04,studioZoom),portraitTarget.z+range);
  portraitCamera.lookAt(portraitTarget);
  renderer.render(scene,portraitCamera);
  if(qa){
    report("studioYaw",studioYaw.toFixed(2));
    report("studioZoom",studioZoom.toFixed(2));
    report("studioFace",valley.faceHeading().toFixed(3));
  }
}
const damp=T.MathUtils.damp;
const fallbackLimbs=[...avatar.legs,...avatar.arms];
let last=performance.now(),time=0,nearPrev=null;
let rewardTime=0,stepDistance=0,trailTime=0,companionStatus="";
let shadowClock=0;
function monitorQuality(elapsed){
  if(preferences.state.quality!=="auto"||lowQuality||!valley||document.hidden||elapsed>.25)return;
  if(qualityWarmup>0){qualityWarmup-=elapsed;return}
  qualityWindow+=elapsed;qualityFrames++;
  if(qualityWindow<.9)return;
  const ratio=renderer.getPixelRatio();
  if(qualityFrames/qualityWindow<56&&ratio>.68){
    renderer.setPixelRatio(Math.max(.68,ratio*.84));
    qualityWarmup=.25;
  }
  qualityFrames=qualityWindow=0;
}
function tick(now){
const elapsed=(now-last)/1000;
const dt=Math.min(.15,elapsed);
last=now;
monitorQuality(elapsed);
time+=dt;requestAnimationFrame(tick);
const paused=isModal()||inspectingKenny;
const controls=input.sample();
if(!paused)follow.orbit(controls,dt,preferences.state.sensitivity);
const yaw=follow.yaw;
const motion=paused?movement.state:movement.update(dt,controls,yaw);
player.rotation.y=motion.heading;
const moving=!paused&&motion.speed>.18,grounded=motion.grounded;
if(paused||controls.x||controls.z||!grounded)celebrationTime=0;
else celebrationTime=Math.max(0,celebrationTime-dt);
if(!paused){
  audio.update(time,false);
  rewardTime=Math.max(0,rewardTime-dt);
  if(motion.jumped){audio.play("jump");stepDistance=0}
  if(motion.landed){
    audio.play("land");
    if(!reducedMotion.matches)particles.emit(player.position.x,motion.ground+.08,player.position.z,5);
  }
  if(grounded&&moving){
    stepDistance+=motion.distance;
    if(stepDistance>(motion.speed>3.5?1.04:.76)){
      audio.play("step");stepDistance=0;
    }
  }
}
if(!valley){
  step+=motion.distance*2.6;
  const swing=moving&&grounded?Math.sin(step)*.62:0,ease=1-Math.exp(-dt*12);
  const poses=grounded?[swing,-swing,-swing*.8,swing*.8]:[-.42,.29,-.65,-.65];
  fallbackLimbs.forEach((limb,i)=>{limb.rotation.x+=(poses[i]-limb.rotation.x)*ease});
  avatar.body.position.y=grounded?(moving?Math.abs(Math.sin(step))*.042:Math.sin(time*2)*.012):.025;
}
clouds.forEach(({g,x},i)=>g.position.x=x+Math.sin(time*.09+i)*1.8);
const companionState=companion.update(dt,{
  player:player.position,yaw,guide,walking:moving,interaction:$("lesson").open,
  celebrate:rewardTime>0,paused,
});
if(!paused&&guide){
  const status=companionState.waiting?"guideWait":distance()<=tuning.interactDistance?"guideArrive":"";
  if(status!==companionStatus){companionStatus=status;if(status)hud.notice(status)}
  trailTime-=dt;
  if(companionState.moving&&trailTime<=0&&!reducedMotion.matches){
    particles.emit(phoenix.position.x,companionState.ground+phoenix.position.y+.4,phoenix.position.z,1,.18,.11);
    trailTime=.135;
  }
}else companionStatus="";
const facing=Math.atan2(phoenix.position.x-camera.position.x,phoenix.position.z-camera.position.z);const turn=Math.atan2(Math.sin(facing-phoenix.rotation.y),Math.cos(facing-phoenix.rotation.y));phoenix.rotation.y+=turn*(1-Math.exp(-dt*7));
crystal.rotation.y+=dt*.65;crystal.position.y=1.5+Math.sin(time*2)*.13;marker.position.y=3.3+Math.sin(time*3)*.19;diamond.rotation.y+=dt;
if(valley){
  if(!paused&&!reducedMotion.matches)valley.animateEnvironment(dt);
  valley.hero.position.copy(player.position);
  valley.hero.position.y+=motion.ground;
  const heading=player.rotation.y+Math.PI;
  valley.hero.rotation.y=heading+celebrationTurn;
  const stationOpen=$("lesson").open;
  valley.pose(inspectingKenny?"Idle":stationOpen?"Interact":celebrationTime>0?"Celebrate":motion.animation,
    paused&&!inspectingKenny&&!stationOpen?0:dt,motion.speed);
  // Turn the visible model for the smile without changing movement or camera.
  const difference=celebrationTime>0?yaw-valley.faceHeading():-celebrationTurn;
  celebrationTurn+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-dt*12));
  celebrationTurn=Math.atan2(Math.sin(celebrationTurn),Math.cos(celebrationTurn));
  valley.hero.rotation.y=heading+celebrationTurn;
  if(qa){
    report("celebrating",celebrationTime>0);
    report("facingCamera",Math.cos(valley.faceHeading()-yaw).toFixed(2));
  }
  valley.mascot.position.copy(phoenix.position);
  valley.mascot.position.y+=companionState.ground;
  valley.mascot.rotation.y=phoenix.rotation.y+Math.PI;
  valley.animateCompanion(dt);
}
particles.update(dt,!paused&&!reducedMotion.matches);
const near=distance()<=tuning.interactDistance;
if(near!==nearPrev){
  nearPrev=near;
  if(near)valley?.react("thinking",1.3);
  $("interact").hidden=!near;
}
follow.follow(player.position,player.position.y+motion.ground,dt);
hud.update(dt,{camera,yaw,position:player.position,heading:motion.heading,near,paused,done:C.stars(state)});
if(renderer.shadowMap.enabled){
  shadowClock+=dt;
  // Keep contact shadows, but skip redundant full shadow passes between updates.
  const rate=inspectingKenny||moving||!grounded?30:18;
  if(shadowClock>=1/rate&&(!paused||inspectingKenny)){
    const light=inspectingKenny?studioKey:sun;
    light.shadow.needsUpdate=true;
    shadowClock%=1/rate;
  }
}
if(inspectingKenny)renderKennyStudio(dt);else renderer.render(scene,camera);
if(qa){report("ready","true");report("x",player.position.x.toFixed(2));report("y",player.position.y.toFixed(2));report("z",player.position.z.toFixed(2));report("yaw",yaw.toFixed(2));report("cameraDistance",follow.distance.toFixed(2));report("cameraClearance",follow.clearance.toFixed(2));report("motion",motion.animation);report("near",near);report("guide",guide);report("companion",companionState.name);report("guideWaiting",companionState.waiting);report("companionGap",Math.hypot(phoenix.position.x-player.position.x,phoenix.position.z-player.position.z).toFixed(2))}}
document.addEventListener("phoenix:locale",()=>{refresh();hud.localize();nearPrev=null;if(!isModal()&&!inspectingKenny)canvas.focus({preventScroll:true})});
refresh();if(!state.name)showWelcome();requestAnimationFrame(tick);
})();
