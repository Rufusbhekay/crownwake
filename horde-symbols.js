import * as THREE from "./vendor/three.module.js";

// Stable ordering: saved levels use one-based symbol IDs.
export const symbols=[
 ["Rotor","M0 0H50V-50Q0 -50 0 0Z",4],
 ["Current","M-50 0A50 50 0 0 1 0 -50V-25A25 25 0 0 0 -25 0Z",2],
 ["Eclipse","M-50 -50A50 50 0 0 0 50 -50H25A25 25 0 0 1 -25 -50Z",2],
 ["Spark","M0 -50Q0 -25 25 -25Q25 0 50 0Q0 0 0 -50Z",4],
 ["Vector","M-49 -49H-24L0 -25V-49H25L49 -25V25L25 49H0V25L-24 49H-49L-1 0ZM0 -25V25L25 0Z"],
 ["Surge","M-50 -45H-26L0 -19V19L-26 45H-50L-12 0ZM0 -45H24L50 -19V19L24 45H0L38 0Z"],
 ["Relay","M-50 -50H-6V-29H-29V-6H-50Z",4],
 ["Crosswind","M-5 -7L-46 -48H-16L-5 -37ZM-48 -46L-7 -5H-37L-48 -16Z",4],
 ["Orbit","M0 -50A50 50 0 1 0 .1 -50ZM0 -26A26 26 0 1 0 .1 -26Z"],
 ["Scope","M-5 -50A50 50 0 0 0 -50 -5H-30A30 30 0 0 1 -5 -30ZM0 -10A10 10 0 0 0 -10 0H0Z",4],
 ["Bloom","M0 0Q-50 0 -50 -50Q0 -50 0 0Z",4],
 ["Clover","M0 0V-22Q0 -50 28 -50H50V-28Q50 0 22 0Z",4],
 ["Scatter","M-4 -27A23 23 0 1 1 -50 -27A23 23 0 1 1 -4 -27Z",4],
 ["Beacon","M-50 50V-50H50V50ZM0 -48A48 48 0 1 0 .1 -48ZM0 -12A12 12 0 1 0 .1 -12Z"],
 ["Step","M-50 -50H50V50H30V-30H-50ZM-50 -10H10V50H-10V10H-50ZM-50 30H-30V50H-50Z"],
 ["Flash","M-50 -50H0L50 0H0ZM-50 0H0L50 50H0Z"],
 ["Nova","M-11 -50H11V-27L28 -44L44 -28L27 -11H11V0H0V-11H-11Z",4],
 ["Arrowhead","M-50 -28L-28 -50H50V28L28 50V-12L-34 50H-50V34L12 -28Z"],
 ["Petal","M0 0Q-14 -35 0 -50Q38 -35 0 0Z",4],
 ["Split","M-50 -50L0 0L-50 50ZM50 -50L0 0L50 50Z"],
 ["Apex","M-50 50V0L0 -50L50 0V50L0 0Z"],
 ["Pulse","M-50 -50H-30V20A10 10 0 0 0 -10 20V-20A30 30 0 0 1 50 -20V50H30V-20A10 10 0 0 0 10 -20V20A30 30 0 0 1 -50 20Z"],
 ["Lens","M-50 -50H0Q50 -50 50 0V50H0Q-50 50 -50 0ZM-20 -20Q20 -20 20 20Q-20 20 -20 -20Z"],
 ["Horizon","M-50 0A50 50 0 0 1 50 0H25A25 25 0 0 1 -25 0ZM-50 0A50 50 0 0 0 50 0V50H-50Z"],
 ["Checkmate","M-50 -50H-25V-25H-50ZM0 -50H25V-25H0ZM-25 -25H0V0H-25ZM25 -25H50V0H25ZM-50 0H-25V25H-50ZM0 0H25V25H0ZM-25 25H0V50H-25ZM25 25H50V50H25Z"],
 ["Prism","M-50 -50H0L-50 0ZM0 -50H50L0 0ZM-50 0H0L-50 50ZM0 0H50L0 50Z"],
 ["Tile","M-3 -3H-49V-12Q-49 -49 -12 -49H-3Z",4],
 ["Vortex","M0 0H50V25Q50 50 25 50H0A25 25 0 0 0 0 0Z",4],
 ["Knot","M-50 -25H-25V-50H25Q50 -50 50 -25V25H25V50H-25Q-50 50 -50 25ZM-25 0V25H0Q0 0 25 0V-25H0Q0 0 -25 0Z"],
 ["Hammer","M-25 -50H25V-25H50V0H25Q0 0 0 -25Q0 0 -25 0H-50V-25H-25Z",2],
 ["Quad","M-50 -50H-20L0 -30L20 -50H50V-20L30 0L50 20V50H20L0 30L-20 50H-50V20L-30 0L-50 -20Z"],
 ["Ripple","M0 -50A50 50 0 1 0 50 0H36A36 36 0 1 1 0 -36ZM0 -26A26 26 0 1 0 26 0H12A12 12 0 1 1 0 -12Z"]
];
function draw(ctx,id,x,y,size){
 const [,path,count=1]=symbols[id-1];
 ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);
 const shape=new Path2D(path);
 for(let i=0;i<count;i++){ctx.fill(shape,"evenodd");ctx.rotate(2*Math.PI/count)}
 ctx.restore();
}
const thumbs=new Map();
export function symbolThumbnail(id){
 if(thumbs.has(id))return thumbs.get(id);
 const c=document.createElement("canvas");c.width=c.height=72;
 const ctx=c.getContext("2d");ctx.fillStyle="#fff";draw(ctx,id,36,36,64);
 const url=c.toDataURL();thumbs.set(id,url);return url;
}
// One lazily allocated atlas per active horde, shared by all its soldiers.
const atlases=new Map();
export function symbolTexture(key,id,top,bottom,ink){
 let t=atlases.get(key);
 if(!t){
   const canvas=document.createElement("canvas");canvas.width=604;canvas.height=600;
   t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
   atlases.set(key,t);
 }
 const p=t.userData;
 if(p.id===id&&p.top===top&&p.bottom===bottom&&p.ink===ink)return t;
 Object.assign(p,{id,top,bottom,ink});
 const c=t.image.getContext("2d"),hex=n=>"#"+n.toString(16).padStart(6,"0");
 const g=c.createLinearGradient(0,0,0,600);
 g.addColorStop(0,hex(top));g.addColorStop(1,hex(bottom));
 c.fillStyle=g;c.fillRect(0,0,604,600);
 c.fillStyle=hex(top);c.fillRect(302,0,151,600);
 c.fillStyle=hex(ink);
 draw(c,id,151,300,288);
 c.drawImage(t.image,0,0,151,600,453,0,151,600);
 t.needsUpdate=true;
 return t;
}
