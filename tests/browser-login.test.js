import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

test("browser login counts failures by IP and holds a fixed 30 minute lock",{
  skip:spawnSync("php",["-v"]).status!==0
},()=>{
  const dir=mkdtempSync(join(tmpdir(),"horde-login-"));
  try {
    const run=spawnSync("php",["-r",`
      require "api-guard.php";
      require "published-settings.php";
      require "browser-access.php";
      function attempt($t,$valid=false,$ip="192.0.2.1"){
        return browserLogin(getenv("TEST_DIR"),$ip,fn()=>$valid,$t);
      }
      $checks=[];
      for($i=0;$i<5;$i++)$checks[]=attempt(100+$i)===[false,0];
      $checks[]=attempt(105)===[false,1800];
      $checks[]=attempt(106,true,"192.0.2.2")===[true,0];
      $checks[]=attempt(1904,true)===[false,1];
      $checks[]=attempt(1905,true)===[true,0];
      for($i=0;$i<5;$i++)attempt(2000+$i);
      $checks[]=attempt(2005,true)===[true,0];
      $checks[]=attempt(2006)===[false,0];
      for($i=0;$i<4;$i++)attempt(2100+$i);
      $checks[]=attempt(3806)===[false,0];
      echo json_encode($checks);
    `],{encoding:"utf8",env:{...process.env,TEST_DIR:dir}});
    assert.equal(run.status,0,run.stderr);
    assert.deepEqual(JSON.parse(run.stdout),Array(12).fill(true));
  } finally {rmSync(dir,{recursive:true,force:true})}
});
