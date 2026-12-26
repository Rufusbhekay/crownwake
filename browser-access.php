<?php
const ACCESS_HASH='58db6a4bbb5e204e1290c154fb0b5e145aca2f2bb4f6d89686e92ba28a47e81a';
const ACCESS_SALT='f3d7f76a04b242fb9e7ff682c61501be';
const ACCESS_COOKIE='__Host-horde-access';
const ACCESS_TTL=604800;

function accessDirectory(){
    $dir=hordePrivatePath();
    if(!$dir || (!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir)) || realpath($dir)!==$dir)
        hordeReject(503,'Access storage unavailable.');
    return $dir;
}

function accessFile($token){
    $dir=accessDirectory();
    $path=$dir.'/session-generation';
    $generation=is_file($path)?@file_get_contents($path):'';
    if($generation===false)hordeReject(503,'Cannot verify session.');
    return $dir.'/browser-'.hash('sha256',ACCESS_HASH.$generation.$token);
}

function browserAllowed(){
    $token=$_COOKIE[ACCESS_COOKIE]??'';
    if(!is_string($token)||!preg_match('/^[a-f0-9]{64}$/D',$token))return false;
    $file=accessFile($token);
    return is_file($file)&&filemtime($file)>time()-ACCESS_TTL;
}

if(realpath($_SERVER['SCRIPT_FILENAME']??'')!==__FILE__)return;
require_once __DIR__.'/api-guard.php';
require_once __DIR__.'/published-settings.php';
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
$path=rawurldecode(explode('?',$_SERVER['REQUEST_URI'],2)[0]);
$entry=in_array($path,['/','/index.html','/browser-access.php'],true);
if($path==='/browser-access.php' && isset($_GET['check'])){
    http_response_code(browserAllowed()?204:401);
    exit;
}
$error=false;
if($entry && $_SERVER['REQUEST_METHOD']==='POST'){
    hordeGuard(1024);
    hordeLimit(accessDirectory(),'browser',6,1/15);
    $password=$_POST['password']??'';
    if(is_string($password)&&hash_equals(ACCESS_HASH,hash_pbkdf2('sha256',$password,ACCESS_SALT,600000,64))){
        $token=bin2hex(random_bytes(32));
        if(!touch(accessFile($token)))hordeReject(503,'Cannot save sign-in.');
        foreach(glob(accessDirectory().'/browser-*')?:[] as $file){
            if(filemtime($file)<=time()-ACCESS_TTL)@unlink($file);
        }
        setcookie(ACCESS_COOKIE,$token,['expires'=>time()+ACCESS_TTL,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
        header('Location: /',true,303);
        exit;
    }
    $error=true;
}
if(browserAllowed()){
    if(preg_match('~^/Models/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+[.]glb$~iD',$path)&&is_file(__DIR__.$path)){
        header('Content-Type: model/gltf-binary');
        readfile(__DIR__.$path);
        exit;
    }
    if($entry){readfile(__DIR__.'/index.html');exit;}
    if(!preg_match('~^/(?:[a-zA-Z0-9_-]+[.]js|levels/current-level[.]json)$~D',$path)||!is_file(__DIR__.$path))
        hordeReject(404,'Missing file.');
    header('Content-Type: '.(substr($path,-3)==='.js'?'text/javascript':'application/json'));
    readfile(__DIR__.$path);
    exit;
}
if(!$entry)hordeReject(401,'Sign in to play.');
if($error)http_response_code(401);
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
?>
<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HORDE · Private access</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:linear-gradient(145deg,#a0cabe 0 14%,#d7e6df 14% 24%,#f4f5ef 24% 78%,#bfdcd2 78% 89%,#79b3a6 89%);color:#123e40;font:16px system-ui}
form{width:min(85vw,340px)}h1{font:1000 64px/1 system-ui;letter-spacing:-3px;margin:0 0 32px}h1:after{content:'';display:block;width:52px;height:5px;background:#d57532;margin-top:12px}
label,button{font-weight:750}input,button{display:block;width:100%;padding:15px;font-size:17px;border-radius:8px;margin:10px 0 16px;border:1px solid #69918a}button{background:#115e57;color:white;cursor:pointer;border:0}p{color:#a22}small{display:block;text-align:center}
</style>
<form method="post" action="/browser-access.php"><h1>HORDE</h1>
<label for="password">Game password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required maxlength="128">
<?php if($error): ?><p role="alert">Incorrect password. Try again.</p><?php endif; ?>
<button>Enter game</button><small>Remember this browser for 7 days</small></form></html>
