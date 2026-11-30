import { chromium } from "playwright";
import { mkdir,writeFile } from "node:fs/promises";

const base=process.env.PHOENIX_URL??"http://127.0.0.1:8767/v2/";
const output=process.argv[2]??"qa-output/profile.json";
const browser=await chromium.launch({channel:"chrome",headless:false, args:["--disable-background-timer-throttling"]});
const results=[];
async function sample(page,seconds){
  return page.evaluate(seconds=>new Promise(resolve=>{
    let last;const deltas=[];
    function frame(now){
      if(last!==undefined)deltas.push(now-last);
      last=now;
      if(now-start<seconds*1000){requestAnimationFrame(frame);return}
      deltas.sort((a,b)=>a-b);
      const total=deltas.reduce((sum,delta)=>sum+delta,0);
      const value=p=>Number(deltas[Math.floor((deltas.length-1)*p)].toFixed(1));
      resolve({frames:deltas.length,fps:Number((deltas.length*1000/total).toFixed(1)),medianMs:value(.5),p95Ms:value(.95),
        longFrames:deltas.filter(d=>d>50).length});
    }
    const start=performance.now();
    requestAnimationFrame(frame);
  }),seconds);
}
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage(mobile?
      {viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1}:
      {viewport:{width:1280,height:720},deviceScaleFactor:1});
    await page.goto(base+"?qa=1");
    await page.waitForFunction(()=>document.querySelector("#world").dataset.environment==="millstream");
    await page.locator("#nameform button").click();
    // Warm the visible scene and identify the actual renderer backing WebGL.
    await sample(page,3);
    const device=await page.evaluate(()=>{
      const gl=document.querySelector("#world canvas").getContext("webgl2");
      const info=gl.getExtension("WEBGL_debug_renderer_info");
      return {renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
        viewport:[innerWidth,innerHeight],touch:matchMedia("(pointer:coarse)").matches};
    });
    const idle=await sample(page,6);
    await page.keyboard.down("w");
    let moving;
    try{moving=await sample(page,6)}finally{await page.keyboard.up("w")}
    const renderScale=await page.evaluate(()=>{
      const c=document.querySelector("#world canvas");
      return Number((c.width/c.clientWidth).toFixed(2));
    });
    const row={kind:mobile?"Mobile viewport (desktop hardware)":"Desktop",device,idle,moving,renderScale};
    results.push(row);console.log(JSON.stringify(row));
    await page.close();
  }
  await mkdir("qa-output",{recursive:true});
  await writeFile(output,JSON.stringify(results,null,2)+"\n");
}finally{await browser.close()}
