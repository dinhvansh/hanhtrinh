const sounds={
  step:[{hz:98,volume:.035,time:.043,type:"triangle"}],
  jump:[{hz:280,to:430,volume:.055,time:.13,type:"sine"}],
  land:[{hz:127,to:76,volume:.07,time:.12,type:"triangle"}],
  call:[{hz:480,to:635,volume:.062,time:.16,type:"sine"},{hz:725,volume:.041,time:.16,at:.10}],
  interact:[{hz:392,volume:.048,time:.15},{hz:523,volume:.036,time:.21,at:.09}],
  correct:[{hz:587,volume:.043,time:.16},{hz:784,volume:.04,time:.20,at:.10}],
  retry:[{hz:294,to:262,volume:.035,time:.15,type:"sine"}],
  reward:[{hz:523,time:.25},{hz:659,time:.23,at:.12},{hz:784,time:.30,at:.24},{hz:1047,volume:.042,time:.43,at:.38}],
  menu:[{hz:330,volume:.025,time:.085}],
};
const melody=[392,0,523,587,0,523,440,0,349,0,440,523,0,440,392,0];

export function createGameAudio(preferences) {
  let ctx,music,sfx,lastNote=-1;
  function sync(){
    if(!ctx)return;
    music.gain.setTargetAtTime(preferences.master*preferences.music,ctx.currentTime,.035);
    sfx.gain.setTargetAtTime(preferences.master*preferences.sfx,ctx.currentTime,.035);
  }
  function unlock(){
    const Context=window.AudioContext??window.webkitAudioContext;
    if(!ctx&&Context){
      try{ctx=new Context()}catch{return}
      music=ctx.createGain();sfx=ctx.createGain();
      music.gain.value=sfx.gain.value=0;
      music.connect(ctx.destination);sfx.connect(ctx.destination);
      sync();
    }
    if(ctx?.state==="suspended")ctx.resume().catch(()=>{});
  }
  function note({hz,to=hz,volume=.055,time=.18,type="sine",at=0},channel){
    const start=ctx.currentTime+at,osc=ctx.createOscillator(),envelope=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,start);
    if(to!==hz)osc.frequency.exponentialRampToValueAtTime(to,start+time);
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(volume,start+.018);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+time);
    osc.connect(envelope);envelope.connect(channel);
    osc.onended=()=>{osc.disconnect();envelope.disconnect()};
    osc.start(start);osc.stop(start+time+.005);
  }
  function play(name){
    if(ctx?.state!=="running"||!preferences.master||!preferences.sfx)return;
    for(const sound of sounds[name]??[])note(sound,sfx);
  }
  function update(time,paused){
    if(paused||ctx?.state!=="running"||!preferences.master||!preferences.music)return;
    const index=Math.floor(time/.58);
    if(index!==lastNote){
      lastNote=index;const hz=melody[index%melody.length];
      if(hz)note({hz,volume:.032,time:.49},music);
    }
  }
  return {unlock,play,update,sync};
}

export function createGameParticles(T,scene) {
  const grid=document.createElement("canvas");
  grid.width=grid.height=24;
  const paint=grid.getContext("2d"),glow=paint.createRadialGradient(12,12,0,12,12,12);
  glow.addColorStop(0,"#fff6c8");glow.addColorStop(.35,"#ffdc88");glow.addColorStop(1,"#ffdc8800");
  paint.fillStyle=glow;paint.fillRect(0,0,24,24);
  const texture=new T.CanvasTexture(grid);texture.colorSpace=T.SRGBColorSpace;
  const count=26,geometry=new T.BufferGeometry();
  const buffer=new T.Float32BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position",buffer);
  const points=new T.Points(geometry,new T.PointsMaterial({size:.13,map:texture,transparent:true,opacity:.83,depthWrite:false}));
  points.frustumCulled=false;points.visible=false;scene.add(points);
  const particles=Array.from({length:count},()=>({life:0}));
  let index=0;
  function emit(x,y,z,amount,spread=.45,lift=.55){
    for(let i=0;i<amount;i++){
      const particle=particles[index];index=(index+1)%count;
      const angle=(index*.618+i*.377)*Math.PI*2;
      Object.assign(particle,{x,y,z,vx:Math.cos(angle)*spread,vz:Math.sin(angle)*spread,vy:lift,life:.38+(index%4)*.07});
    }
  }
  function update(dt,enabled){
    let visible=false;
    particles.forEach((p,i)=>{
      p.life=Math.max(0,p.life-dt);
      if(p.life){
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=.65*dt;
        if(enabled){buffer.setXYZ(i,p.x,p.y,p.z);visible=true;return}
      }
      buffer.setXYZ(i,0,-1000,0);
    });
    points.visible=visible;
    if(visible)buffer.needsUpdate=true;
  }
  return {emit,update};
}
