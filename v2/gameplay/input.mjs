export const Action = Object.freeze({
  Move:"Move",Look:"Look",Jump:"Jump",Sprint:"Sprint",Interact:"Interact",
  SummonCompanion:"SummonCompanion",Explore:"Explore",OpenInventory:"OpenInventory",
  OpenMap:"OpenMap",OpenQuestLog:"OpenQuestLog",Pause:"Pause",Recenter:"Recenter",Fullscreen:"Fullscreen",
});

const directions = {
  w:[0,-1],ArrowUp:[0,-1],s:[0,1],ArrowDown:[0,1],
  a:[-1,0],ArrowLeft:[-1,0],d:[1,0],ArrowRight:[1,0],
};
const shortcuts = {
  " ":Action.Jump,e:Action.Interact,q:Action.SummonCompanion,f:Action.Explore,
  b:Action.OpenInventory,m:Action.OpenMap,j:Action.OpenQuestLog,Escape:Action.Pause,
  r:Action.Recenter,F11:Action.Fullscreen,
};
const keyFor=event=>event.key.length===1?event.key.toLowerCase():event.key;

export function createInput({canvas,blocked,onAction,onReset,onStudioLook}) {
  const keys=new Set(), pointers=new Map(), queued=new Set();
  let drag=null,stickX=0,stickZ=0,dx=0,dy=0,zoom=0,clearStick=()=>{};
  const frame={x:0,z:0,dx:0,dy:0,zoom:0,jump:false,sprint:false};
  function clear() {
    keys.clear();pointers.clear();queued.clear();
    drag=null;stickX=stickZ=dx=dy=zoom=0;
    clearStick();
    onReset();
  }
  function press(action) {
    if(action===Action.Pause||!blocked()) {
      if(action===Action.Jump)queued.add(action);
      else return onAction(action);
    }
  }
  window.addEventListener("keydown",event=>{
    const element=event.target,key=keyFor(event);
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey)return;
    if(key==="Escape"&&!event.repeat){if(press(Action.Pause))event.preventDefault();return}
    if(blocked()||element.closest?.("input, textarea, select, [contenteditable=true]")||
       (key===" "&&element.closest?.("button, a")))return;
    if(directions[key]||key==="Shift"){event.preventDefault();keys.add(key)}
    else if(shortcuts[key]){event.preventDefault();if(!event.repeat)press(shortcuts[key])}
  });
  window.addEventListener("keyup",event=>keys.delete(keyFor(event)));
  window.addEventListener("blur",clear);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear()});
  canvas.addEventListener("contextmenu",event=>event.preventDefault());
  canvas.addEventListener("pointerdown",event=>{
    const studio=blocked()==="studio";
    if(drag||(!studio&&blocked())||(event.pointerType==="mouse"&&event.button!==(studio?0:2)))return;
    if(!studio&&event.pointerType==="touch"&&event.clientX<canvas.getBoundingClientRect().width*.48)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,studio};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId)return;
    const mx=event.clientX-drag.x,my=event.clientY-drag.y;
    if(drag.studio)onStudioLook(mx);
    else{dx+=mx;dy+=my}
    drag.x=event.clientX;drag.y=event.clientY;
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"]){
    canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null});
  }
  canvas.addEventListener("wheel",e=>{
    if(blocked())return;
    e.preventDefault();
    zoom+=Math.max(-1,Math.min(1,e.deltaY*(e.deltaMode===1?.05:.006)));
  },{passive:false});

  function bindHold(button,value) {
    button.addEventListener("pointerdown",e=>{
      if(blocked())return;
      e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,value);
    });
    for(const event of ["pointerup","pointercancel","lostpointercapture"]){
      button.addEventListener(event,e=>pointers.delete(e.pointerId));
    }
  }
  function bindJoystick(base,thumb) {
    let owner=null,cx=0,cy=0,radius=0;
    clearStick=()=>{
      owner=null;stickX=stickZ=0;
      thumb.style.transform="";
      base.removeAttribute("data-active");
    };
    function move(event) {
      if(event.pointerId!==owner)return;
      const x=(event.clientX-cx)/radius,z=(event.clientY-cy)/radius;
      const length=Math.hypot(x,z),clamp=Math.max(1,length);
      const dead=.17,power=length>dead?Math.min(1,(length-dead)/(1-dead))/length:0;
      stickX=x*power;stickZ=z*power;
      thumb.style.transform=`translate(${x/clamp*radius}px,${z/clamp*radius}px)`;
    }
    base.addEventListener("pointerdown",event=>{
      if(owner!==null||blocked())return;
      event.preventDefault();
      const bounds=base.getBoundingClientRect();
      radius=bounds.width*.33;cx=bounds.left+bounds.width/2;cy=bounds.top+bounds.height/2;
      owner=event.pointerId;base.setPointerCapture(owner);base.dataset.active="true";move(event);
    });
    base.addEventListener("pointermove",move);
    for(const event of ["pointerup","pointercancel","lostpointercapture"]){
      base.addEventListener(event,e=>{if(e.pointerId===owner)clearStick()});
    }
  }
  function sample() {
    frame.x=stickX;frame.z=stickZ;
    frame.sprint=keys.has("Shift");
    frame.x+=Number(keys.has("d")||keys.has("ArrowRight"))-Number(keys.has("a")||keys.has("ArrowLeft"));
    frame.z+=Number(keys.has("s")||keys.has("ArrowDown"))-Number(keys.has("w")||keys.has("ArrowUp"));
    for(const value of pointers.values()){
      if(value===Action.Sprint)frame.sprint=true;
      else if(directions[value]){frame.x+=directions[value][0];frame.z+=directions[value][1]}
    }
    frame.dx=dx;frame.dy=dy;frame.zoom=zoom;frame.jump=queued.delete(Action.Jump);
    dx=dy=zoom=0;
    return frame;
  }
  return {clear,press,sample,bindHold,bindJoystick};
}
