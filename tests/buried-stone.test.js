import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {buriedFloor} from "../buried-stone.js";

function fixture(){
  const tile=new THREE.Mesh(new THREE.PlaneGeometry(18,18));
  tile.position.set(9,.01,9);
  const original=tile.material,bed=buriedFloor(18,original);
  const options={buriedStone:1,gridScale:1,gridSeed:42,slabHeight:70,slabVariation:45,
    slabBevel:60,slabSpacing:20,slabDamage:55,slabCoverage:100,sandCover:30,
    sandRipples:56,slabShadow:65,slabWear:50,floorLight:1,floorRoughness:.8,
    slabColor:0xaaaaaa,slabEdgeColor:0x555555,sandColor:0xffffff,creviceColor:0x111111};
  function sync(changes={},holes=[]){
    Object.assign(options,changes);
    bed.sync([tile],holes,options);
    return tile.userData.paving;
  }
  return {tile,original,sync};
}

test("depth changes the relief while the walk plane and seeded pattern stay fixed",()=>{
  const {sync,tile,original}=fixture();
  const mesh=sync(),matrix=new THREE.Matrix4();
  const before=mesh.instanceMatrix.array.slice();
  assert.ok(mesh.count>0);
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    assert.ok(matrix.elements[13]+matrix.elements[5]<=1e-6);
  }
  assert.equal(sync({slabHeight:0}),mesh);
  assert.notDeepEqual(mesh.instanceMatrix.array,before);
  sync({slabHeight:70});
  assert.deepEqual(mesh.instanceMatrix.array,before);
  assert.equal(sync({sandCover:100}).count,0);
  assert.equal(sync({sandCover:0,slabCoverage:0}).count,0);
  sync({buriedStone:0});
  assert.equal(tile.material,original);
  assert.equal(tile.children.length,0);
});

test("a rotated grate cuts the slabs and removing it restores the layout",()=>{
  const {sync,tile}=fixture();
  const before=sync().instanceMatrix.array.slice();
  const hole={edges:[p=>4+p.x+p.z-18,p=>4-p.x-p.z+18,p=>4+p.x-p.z,p=>4-p.x+p.z]};
  tile.userData.cutKey="grate";
  const mesh=sync({},[hole]);
  assert.ok(mesh.count>0&&mesh.count<64);
  const m=new THREE.Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const x=m.elements[12],z=m.elements[14];
    assert.ok(Math.abs(x)+Math.abs(z)>4);
  }
  delete tile.userData.cutKey;
  assert.deepEqual(sync().instanceMatrix.array,before);
});
