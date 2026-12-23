import {versionAssets} from "./version-assets.mjs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
await mkdir("vendor", { recursive: true });
await mkdir("vendor/loaders", { recursive: true });
await mkdir("vendor/utils", { recursive: true });
await copyFile("node_modules/three/build/three.module.js", "vendor/three.module.js");
await copyFile("node_modules/three/build/three.core.js", "vendor/three.core.js");
// Use relative module paths so mobile browsers need no import map.
for (const file of ["loaders/GLTFLoader.js","utils/BufferGeometryUtils.js"]) {
  const source = await readFile("node_modules/three/examples/jsm/"+file,"utf8");
  await writeFile("vendor/"+file, source
    .replace("from 'three';","from '../three.module.js';")
    .replace("from '../utils/BufferGeometryUtils.js';","from '../utils/BufferGeometryUtils.js?v=relative1';"));
}
await copyFile("src/sim.js", "sim-runtime-20260724g.js");
versionAssets({write:true});
console.log("Vendored Three.js and generated the immutable simulation runtime.");
