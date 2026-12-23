import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";

// The host caches JS for a week. A changed child must also invalidate every
// importing module, all the way up to the game URL in index.html.
export function versionAssets({write=false}={}){
  const versions=new Map();
  const visiting=new Set();
  function version(file){
    if(versions.has(file))return versions.get(file);
    if(visiting.has(file))throw new Error("Circular app import at "+file);
    visiting.add(file);
    const source=readFileSync(file,"utf8");
    // Only top-level game files. The vendored Three.js tree is pinned separately.
    const refs=file==="index.html"
      ? /((?:import\(|href=)["']\.\/)(game\.js|styles\.css)(?:\?v=[\w.-]+)?(?=["'])/g
      : /(^import\s+(?:[^'"\n]*?\s+from\s*)?["']\.\/)([\w.-]+\.js)(?:\?v=[\w.-]+)?(?=["'])/gm;
    const updated=source.replace(refs,(_,prefix,child)=>prefix+child+"?v="+version(child));
    if(updated!==source){
      if(!write)throw new Error("Stale game file URLs in "+file+". Run npm run build.");
      writeFileSync(file,updated);
    }
    const tag=createHash("sha256").update(updated.replace(/\r\n/g,"\n")).digest("hex").slice(0,12);
    visiting.delete(file);
    versions.set(file,tag);
    return tag;
  }
  version("index.html");
  if(!versions.has("enemy-objectives.js"))throw new Error("Missing enemy logic in game imports");
  return versions;
}
