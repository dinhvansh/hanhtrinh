import { cp, mkdir, mkdtemp, readdir, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, relative, resolve } from "node:path";
import assert from "node:assert/strict";

const root = resolve(import.meta.dirname, "../..");
const vendor = join(root, "v2/vendor");
const runtime = new Set([".html",".css",".js",".mjs",".glb",".gltf",".bin",".wasm",".webp",".png",".jpg",".svg",".json",".txt",".woff2",".md"]);
const included = name => runtime.has(name.slice(name.lastIndexOf(".")).toLowerCase());

async function verifyScripts(dir) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const path = join(dir,entry.name);
    if(entry.isDirectory()&&path!==vendor) await verifyScripts(path);
    else if(entry.isFile()&&/\.m?js$/.test(entry.name)) {
      const result=spawnSync(process.execPath,["--check",path],{stdio:"inherit"});
      assert.equal(result.status,0,relative(root,path)+" failed syntax check");
    }
  }
}

await verifyScripts(join(root,"v2"));
const out=join(root,"qa-output");
await mkdir(out,{recursive:true});
const release=await mkdtemp(join(out,"web-build-"));
await cp(join(root,"index.html"),join(release,"index.html"));
await cp(join(root,"v2"),join(release,"v2"),{recursive:true,filter:async source=>{
  if(source===join(root,"v2/tools"))return false;
  return (await stat(source)).isDirectory()||included(source);
}});
for(const name of ["Millstream.glb","kenny-soft-smile-meshy-web.glb","phoenix-meshy-web.glb"]){
  assert((await stat(join(release,"v2/storybook",name))).size>0);
}
console.log("PASS static Web build:",release);
