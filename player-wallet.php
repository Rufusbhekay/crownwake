<?php
require_once __DIR__.'/api-guard.php';
require_once __DIR__.'/published-settings.php';

function walletHome() {
    $root=hordePrivatePath();
    if (!$root) hordeReject(503,'Player storage unavailable.');
    $dir=$root.'/players';
    if ((!is_dir($dir) && !@mkdir($dir,0700,true) && !is_dir($dir)) || realpath($dir)!==$dir)
        hordeReject(503,'Player storage unavailable.');
    return $dir;
}

function walletId() {
    $cookie=$_COOKIE['__Host-HordePlayer']??'';
    return is_string($cookie) && preg_match('/^[0-9a-f]{64}$/D',$cookie) ? hash('sha256',$cookie) : null;
}

// Serialize purchases and match rewards against the same record. File names
// use the digest only. The actual session secret stays in an HttpOnly cookie.
function walletChange($id,$operation,$hero=0,$now=0) {
    $dir=walletHome();
    $lock=@fopen($dir.'/lock-'.substr($id,0,2),'c');
    if (!$lock || !flock($lock,LOCK_EX)) hordeReject(503,'Wallet is busy.');
    $file=$id.'.json';
    $data=json_decode((string)@file_get_contents($dir.'/'.$file),true);
    if ($operation==='create') {
        $data=['coins'=>0,'choice'=>1,'owned'=>[1,2],'lastAward'=>0];
    } elseif (!is_array($data)) {
        hordeReject(401,'Open multiplayer to reconnect your player.');
    } elseif ($operation==='choose') {
        if (!is_int($hero) || $hero<1 || $hero>40) hordeReject(400,'Invalid hero.');
        if (!in_array($hero,$data['owned'],true)) {
            $price=($hero-2)*50;
            if ($data['coins']<$price) hordeReject(403,'Not enough multiplayer coins.');
            $data['coins']-=$price;
            $data['owned'][]=$hero;
        }
        $data['choice']=$hero;
    } elseif ($operation==='reward') {
        if ($now-$data['lastAward']<10000) { fclose($lock); return null; }
        $data['lastAward']=$now;
        $data['coins']++;
    }
    if ($operation!=='read') saveReleaseFile($dir,$file,json_encode($data));
    fclose($lock);
    unset($data['lastAward']);
    return $data;
}

if (realpath($_SERVER['SCRIPT_FILENAME']??'')!==__FILE__) return;
hordeGuard(256);
header('Cache-Control: no-store, private');
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD']!=='POST' || ($_SERVER['CONTENT_TYPE']??'')!=='application/json') hordeReject(405,'Use a JSON POST.');
$dir=walletHome();
hordeLimit($dir,'wallet',40,4);
$body=file_get_contents('php://input',false,null,0,257);
if (strlen($body)>256) hordeReject(413,'Request too large.');
$data=json_decode($body,true,4);
$action=$data['action']??null;
if (!in_array($action,['open','choose'],true)) hordeReject(400,'Unknown wallet action.');
$id=walletId();
if (!$id || !file_exists($dir.'/'.$id.'.json')) {
    if ($action!=='open') hordeReject(401,'Please reopen multiplayer.');
    hordeLimit($dir,'new-player',12,1/60);
    $secret=bin2hex(random_bytes(32));
    $id=hash('sha256',$secret);
    $wallet=walletChange($id,'create');
    setcookie('__Host-HordePlayer',$secret,['expires'=>time()+31536000,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
} else {
    $wallet=walletChange($id,$action==='open'?'read':'choose',$data['hero']??0);
}
settingsReply(200,$wallet);
