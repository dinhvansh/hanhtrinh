import {makeActors} from "./actors.js";
import {createEnvironmentMotion} from "./environment-motion.js";

export async function buildValley(T,scene,onLoad=()=>{},root=scene){
const {MeshoptDecoder}=await import("./meshopt_decoder.module.js");
await MeshoptDecoder.ready;
const loader=new T.GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const urls=["../storybook/Millstream.glb","../storybook/kenny-soft-smile-meshy-web.glb","../storybook/phoenix-meshy-web.glb"];
let loaded=0;
const [landscape,kenny,phoenix]=await Promise.all(urls.map(async path=>{
  const model=await loader.loadAsync(new URL(path,import.meta.url).href);
  onLoad(++loaded,urls.length);
  return model;
}));
root.add(landscape.scene);
landscape.scene.traverse(node=>{
  if(!node.isMesh)return;
  const name=node.name;
  // Distant silhouettes and the thin stream/flower details stay visible in
  // the main pass. Only nearby solid scenery needs to enter the shadow map.
  node.castShadow=!/^(Bluebell ridge|Millstream|Silver in the current|Meadow embroidery)/.test(name);
  node.receiveShadow=!name.startsWith("Bluebell ridge");
  for(const material of [].concat(node.material)){
    if(/^Haze [0-2]$/.test(material.name)){
      material.color.set([0x86b4cc,0xaacbd7,0xd0e2de][Number(material.name.at(-1))]);
    }
    if(material.name.startsWith("Stream")){
      material.roughness=.32;
      material.metalness=.04;
    }
  }
});
const sky=document.createElement("canvas");
sky.width=2;sky.height=256;
const paint=sky.getContext("2d"),gradient=paint.createLinearGradient(0,0,0,256);
gradient.addColorStop(0,"#71bfff");
gradient.addColorStop(.54,"#b3dffc");
gradient.addColorStop(1,"#edf4dc");
paint.fillStyle=gradient;paint.fillRect(0,0,2,256);
scene.background=new T.CanvasTexture(sky);
scene.background.colorSpace=T.SRGBColorSpace;
scene.fog=new T.Fog(0xdce9d8,34,84);
scene.traverse(node=>{
  if(node.isHemisphereLight){node.color.set(0xeaf5ff);node.groundColor.set(0x819d7b);node.intensity=1.8;}
  else if(node.isDirectionalLight&&node.castShadow){node.color.set(0xffecc4);node.intensity=2.65;node.position.set(-13,24,11);}
  else if(node.isDirectionalLight){node.color.set(0xa7d6ff);node.intensity=.55;}
});
const {heights,count,width,obstacles}=landscape.scene.getObjectByName("Meadow").userData;
const bridge=landscape.scene.getObjectByName("building_bridge_B");
const ray=new T.Raycaster();
const down=new T.Vector3(0,-1,0);
landscape.scene.updateMatrixWorld(true);
const bridgeBounds=new T.Box3().setFromObject(bridge);
function floor(x,z){
  if(x>=bridgeBounds.min.x && x<=bridgeBounds.max.x && z>=bridgeBounds.min.z && z<=bridgeBounds.max.z){
    ray.ray.origin.set(x,20,z);
    ray.ray.direction.copy(down);
    const hit=ray.intersectObject(bridge,true)[0];
    if(hit)return hit.point.y;
  }
  const u=T.MathUtils.clamp((x/width+.5)*(count-1),0,count-1.001);
  const v=T.MathUtils.clamp((.5-z/width)*(count-1),0,count-1.001);
  const i=Math.floor(u),j=Math.floor(v),t=u-i,r=v-j;
  const k=j*count+i;
  return (1-r)*((1-t)*heights[k]+t*heights[k+1])+r*((1-t)*heights[k+count]+t*heights[k+count+1]);
}
const actors=makeActors(T,kenny,phoenix);
const {hero,mascot}=actors;
root.add(hero,mascot);
hero.position.set(.7,floor(.7,4.2),4.2);
hero.rotation.y=.18;
mascot.position.set(2.06,floor(2.06,4)+.63,4);
const animateEnvironment=createEnvironmentMotion(T,landscape.scene,floor);
return {...actors,floor,obstacles,animateEnvironment};
}
