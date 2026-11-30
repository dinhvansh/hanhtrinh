import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const url=process.env.PHOENIX_URL||"http://127.0.0.1:8000/v2/";
await mkdir("qa-output",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
const results=[];
async function test(label,fn){await fn();results.push(label);console.log("PASS",label)}
async function assertMapPainted(page,id){
  const painted=await page.locator(id).evaluate(canvas=>{
    const {width,height}=canvas;
    const {data}=canvas.getContext("2d").getImageData(0,0,width,height);
    const colors=new Set();
    for(let i=0;i<data.length;i+=16){
      if(data[i+3]===255)colors.add(data.slice(i,i+3).join(","));
    }
    return colors.size>4;
  });
  assert(painted,id+" should paint terrain and markers");
}

try{
 const page=await browser.newPage({viewport:{width:1024,height:576}});page.setDefaultTimeout(45000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const actorResponses=new Set();
 page.on("response",response=>{
   const path=new URL(response.url()).pathname;
   if(response.ok()&&path.endsWith("-meshy-web.glb"))actorResponses.add(path.split("/").at(-1));
 });
 await page.goto(url+"?qa=1&quality=low");
 const world=page.locator("#world"),dataset=()=>world.evaluate(el=>({...el.dataset}));
 await test("WebGL frame and Blender environment",async()=>{await page.waitForFunction(()=>document.querySelector("#world").dataset.ready==="true");await page.waitForFunction(()=>document.querySelector("#world").dataset.environment==="millstream");assert.equal(await page.locator("#fallback").isVisible(),false)});
 await test("Both Meshy actors are loaded",async()=>{
   assert.deepEqual([...actorResponses].sort(),["kenny-soft-smile-meshy-web.glb","phoenix-meshy-web.glb"]);
 });
 await test("Minimap paints before the welcome dialog closes",async()=>{
   assert.equal(await page.locator("#welcome").isVisible(),true);
   await assertMapPainted(page,"#miniMap");
   assert.equal(await page.locator("#mapNorth").textContent(),"B");
 });
 await test("English onboarding",async()=>{await page.locator("#welcome [data-locale]").selectOption("en");await page.locator("#name").fill("Explorer");await page.locator("#nameform button").click();assert.equal(await page.locator("html").getAttribute("lang"),"en");assert.equal(await page.locator("#welcome").isVisible(),false)});
 await page.screenshot({path:"qa-output/island-desktop.png"});
 assert.equal(await page.locator("#worldInteract").isVisible(),false);
 await test("Guide and jump",async()=>{await page.locator("#guide").click();await page.waitForFunction(()=>document.querySelector("#world").dataset.guide==="true");await page.keyboard.press("Space");await page.waitForFunction(()=>Number(document.querySelector("#world").dataset.y)>.15);await page.waitForFunction(()=>Number(document.querySelector("#world").dataset.y)===0)});
 await test("Phoenix waits along the route and does not leave Kenny behind",async()=>{
   await page.waitForFunction(()=>document.querySelector("#world").dataset.guideWaiting==="true");
   const status=await dataset();
   assert.equal(status.companion,"Guide");
   assert(Number(status.companionGap)<5.6);
 });
 await test("Keyboard movement to station",async()=>{await page.keyboard.down("w");try{await page.waitForFunction(()=>document.querySelector("#world").dataset.near==="true",{},{timeout:60000})}finally{await page.keyboard.up("w")}assert(Number((await dataset()).z)<-7)});
 await page.locator("#worldInteract").waitFor({state:"visible"});
 await page.screenshot({path:"qa-output/desktop-station.png"});
 async function finishQuest(wrong=false){await page.keyboard.press("e");await page.locator("#lesson").waitFor({state:"visible"});await page.locator("#light").click();if(wrong){await page.locator("#answers button").nth(0).click();assert.match(await page.locator("#feedback").innerText(),/Try again/)}await page.locator("#answers button").nth(1).click();await page.locator("#answers button").last().click();await page.locator("#answers button").nth(0).click();await page.locator("#answers button").last().click();assert.equal(await page.locator("#stars").innerText(),"1");await page.locator("#answers button").click()}
 await test("Rainbow experiment, retry and reward",async()=>{await finishQuest(true)});
 await test("Reward smile faces the camera and movement takes over",async()=>{
   await page.waitForFunction(()=>{
     const state=document.querySelector("#world").dataset;
     return state.celebrating==="true"&&Number(state.facingCamera)>.98;
   });
   await page.screenshot({path:"qa-output/kenny-reward-smile.png"});
   const startZ=Number((await dataset()).z);
   await page.keyboard.down("w");
   try{
     await page.waitForFunction(z=>{
       const state=document.querySelector("#world").dataset;
       return state.celebrating==="false"&&Number(state.z)<z-.15;
     },startZ);
   }finally{await page.keyboard.up("w")}
   await finishQuest();
 });
 await test("Locale switch and persistence",async()=>{
   await page.keyboard.press("Escape");
   await page.locator("#settingsButton").click();
   await page.locator("#settings [data-locale]").selectOption("vi");
   assert.equal(await page.locator("html").getAttribute("lang"),"vi");
   assert.equal(await page.locator("#mapNorth").textContent(),"B");
   assert.match(await page.locator("#objective").textContent(),/Huy hiệu/);
   await page.locator("#settings [data-pref=quality]").selectOption("low");
   await page.reload();
   await page.waitForFunction(()=>document.querySelector("#world").dataset.ready==="true");
   assert.equal(await page.locator("#stars").innerText(),"1");
   assert.equal(await page.locator("html").getAttribute("lang"),"vi");
   assert.equal(await page.locator("#settings [data-pref=quality]").inputValue(),"low");
   assert.equal(await page.locator("#welcome").isVisible(),false);
 });
 await test("Map and journal open from gameplay and reflect saved quest",async()=>{
   await page.keyboard.press("m");
   await page.locator("#mapPanel").waitFor({state:"visible"});
   await assertMapPainted(page,"#valleyMap");
   const faces=await page.evaluate(()=>document.fonts.load("700 30px Lora","Thung lũng Cối Xay").then(loaded=>loaded.length));
   assert.equal(faces,2);
   await page.screenshot({path:"qa-output/refinement-map.png"});
   await page.locator("#mapSummary").filter({hasText:"20 m"}).waitFor({state:"visible"});
   await page.keyboard.press("Escape");
   await page.locator("#mapPanel").waitFor({state:"hidden"});
   await page.keyboard.press("j");
   assert.match(await page.locator("#journalStatus").innerText(),/Đã nhận Huy hiệu/);
   await page.locator("#journal [data-close]").click();
 });
 await test("Mouse orbit settles after release",async()=>{
   await page.mouse.move(600,410);
   await page.mouse.down({button:"right"});
   await page.mouse.move(700,420,{steps:4});
   await page.mouse.up({button:"right"});
   await page.waitForFunction(()=>Math.abs(Number(document.querySelector("#world").dataset.yaw)+.5)<.02);
   await page.mouse.wheel(0,-200);
   await page.waitForFunction(()=>Number(document.querySelector("#world").dataset.cameraDistance)<6);
 });
 await test("Kenny viewer returns focus to gameplay",async()=>{
   await page.keyboard.press("Escape");
   await page.locator("#viewKenny").click();
   await page.locator("#kennyStudio").waitFor({state:"visible"});
   await page.locator("#kennyFace").click();
   await page.waitForFunction(()=>Number(document.querySelector("#world").dataset.studioZoom)>.95);
   await page.keyboard.press("Escape");
   assert.equal(await page.locator("#kennyStudio").isVisible(),false);
   assert.equal(await page.evaluate(()=>document.activeElement.tagName),"CANVAS");
   await assertMapPainted(page,"#miniMap");
 });
 await test("Pause and blur reset held movement",async()=>{
   await page.keyboard.down("w");
   await page.keyboard.press("Escape");
   await page.locator("#pause").waitFor({state:"visible"});
   const paused=await dataset();
   await page.keyboard.press("Escape");
   await page.locator("#pause").waitFor({state:"hidden"});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal((await dataset()).z,paused.z);
   await page.keyboard.up("w");
   await page.keyboard.down("w");
   await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
   const stopped=await dataset();
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal((await dataset()).z,stopped.z);
   await page.keyboard.up("w");
 });
 await test("No uncaught desktop page errors",async()=>assert.deepEqual(errors,[]));
 await page.close();
 const mobile=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const mobileErrors=[];mobile.on("pageerror",e=>mobileErrors.push(e.message));await mobile.goto(url+"?qa=1&quality=low",{waitUntil:"domcontentloaded",timeout:60000});
 await test("Landscape joystick, camera and jump with simultaneous touch",async()=>{
   const value=key=>mobile.locator("#world").getAttribute("data-"+key);
   await mobile.waitForFunction(()=>document.querySelector("#world").dataset.environment==="millstream");
   await mobile.locator("#nameform button").tap();
   const pad=await mobile.locator("#joystick").boundingBox();
   const jump=await mobile.locator("#jump").boundingBox();
   const client=await mobile.context().newCDPSession(mobile);
   const center={x:pad.x+pad.width/2,y:pad.y+pad.height/2,id:1};
   const forward={...center,y:center.y-38};
   const look={x:575,y:205,id:2}, swipe={...look,x:630};
   const hop={x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:3};
   const dispatch=(type,...touchPoints)=>client.send("Input.dispatchTouchEvent",{type,touchPoints});
   await dispatch("touchStart",center);
   await dispatch("touchMove",forward);
   try{
     await mobile.waitForFunction(()=>Number(document.querySelector("#world").dataset.z)<9.5);
     await dispatch("touchStart",forward,look);
     await dispatch("touchMove",forward,swipe);
     await dispatch("touchStart",forward,swipe,hop);
     await dispatch("touchEnd",forward,swipe);
     await mobile.waitForFunction(()=>{
       const world=document.querySelector("#world").dataset;
       return Number(world.y)>.12&&Math.abs(Number(world.yaw))>.08;
     });
   }finally{await dispatch("touchEnd")}
   await mobile.waitForFunction(()=>document.querySelector("#world").dataset.motion==="Idle");
   assert.equal(await mobile.locator("#joystick").getAttribute("data-active"),null);
   const stop=await value("z");
   await mobile.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert(Math.abs(Number(await value("z"))-Number(stop))<=.03);
   await assertMapPainted(mobile,"#miniMap");
   await mobile.evaluate(()=>document.fonts.ready.then(()=>true));
   await mobile.screenshot({path:"qa-output/island-mobile.png"});
   await mobile.locator("#pauseButton").tap();
   await mobile.locator("#settingsButton").tap();
   await mobile.locator("#settings [data-locale]").selectOption("en");
   assert.equal(await mobile.locator("#playerName").textContent(),"Explorer");
   assert.equal(await mobile.locator("#mapNorth").textContent(),"N");
   assert.match(await mobile.locator("#mobileGuide").getAttribute("aria-label"),/Follow Phoenix/);
   await mobile.locator("#closeSettings").tap();
   await mobile.locator("#resume").tap();
   await mobile.setViewportSize({width:390,height:844});
   await mobile.waitForFunction(()=>{
     const range=document.querySelector("#questDistance").getBoundingClientRect();
     const quest=document.querySelector(".quest-tracker").getBoundingClientRect();
     return range.height>0&&(range.left>=quest.right||range.top>=quest.bottom);
   });
   await assertMapPainted(mobile,"#miniMap");
   await mobile.screenshot({path:"qa-output/refinement-mobile-portrait.png"});
   assert.deepEqual(mobileErrors,[]);
 });
 console.log(JSON.stringify({passed:results.length,results},null,2));
}finally{await browser.close()}
