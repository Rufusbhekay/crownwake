<?php
// Only the current release is public. Keep credentials and history out of the web root.
function hordePrivatePath() {
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if (!$root || $root !== realpath(__DIR__) || dirname($root) === $root) return null;
    $dir = dirname($root).'/horde-private';
    if (is_link($dir)) return null;
    return $dir;
}

// The first slot preserves existing releases and older clients. Null is the original level.
const HISTORY_SLOTS = ['previous','previous2','previous3'];
function settingsHistory($state) {
    $history=[];
    foreach (HISTORY_SLOTS as $i=>$slot) {
        if (!array_key_exists($slot,$state) || $i >= $state['version']) break;
        $history[$state['version']-1-$i]=$slot;
    }
    return $history;
}
function hordeRelease($dir,$levelId=1) {
    $file = $dir.($levelId===2?'/release-2.json':'/release.json');
    if (!file_exists($file)) return ['version'=>0, 'level'=>null, 'updated'=>null];
    $data = json_decode((string)@file_get_contents($file), true);
    if (!is_int($data['version'] ?? null) || !array_key_exists('level',$data)) return null;
    // Adopt the old fixed preview as an editable model in pre-grate releases.
    // A layout published with grate controls can intentionally contain none.
    foreach (array_merge(['level'],HISTORY_SLOTS) as $slot) {
        if (!isset($data[$slot]['models'])) continue;
        $spawn = $data[$slot]['scene']['player'];
        $data[$slot]['models'] = array_values(array_filter($data[$slot]['models'], static function ($model) {
            return ($model['key'] ?? null) !== 'builtin:octagonal-grate';
        }));
        // Persist the old fixed panel's scale reference before replacing its
        // level settings. A settings-only global publish must not lose resize
        // progress, even when all its isolated panels stay in the same place.
        $size=$data[$slot]['settings']['grateSize']??1;
        if (!is_numeric($size) || $size<.1 || $size>8) $size=1;
        foreach ($data[$slot]['models'] as &$model) {
            if (($model['key']??null)!=='builtin:fixed-grate' || isset($model['adjustment']['cellReferenceSize'])) continue;
            $model['adjustment']['cells']=$model['adjustment']['cells']??[24,24];
            $model['adjustment']['cellReferenceSize']=$size;
        }
        unset($model);
        if (!isset($data[$slot]['settings']['grateSize']) && !in_array('builtin:gunmetal-grate',array_column($data[$slot]['models'],'key'),true)) {
            $data[$slot]['models'][] = ['key'=>'builtin:gunmetal-grate',
                'x'=>(floor($spawn['x']/1.8)-2.5)*1.8, 'z'=>(floor($spawn['z']/1.8)+1.5)*1.8];
        }
    }
    return $data;
}

function settingsReply($status, $body) {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}
function settingsError($status,$message) { settingsReply($status,['error'=>$message]); }
// HUD presentation is shared between maps, while layout and gameplay rules
// remain independent. Store the common revision alongside each atomic release
// rather than coordinating two file writes. The newest revision always wins.
function sharedHudSettings($settings) {
    $keys=['hordeHudSize','hordeHudOffset','showEnemyHordeHud','arrowHudSize','daggerArrowHudSize',
        'chHealthBarSize','enHealthBarSize','chHealthBarOffset','enHealthBarOffset',
        'squareHealthBarSize','tallHealthBarSize','chHealthColor','enHealthColor','enHealthColorVersion',
        'chShieldColor','enShieldColor','healthDelayColor','homeHeader','homeSide'];
    $out=[];
    foreach ($settings??[] as $name=>$value) {
        if (strpos($name,'inventory')===0 || in_array($name,$keys,true)) $out[$name]=$value;
    }
    return $out;
}
function sharedHudRelease($states) {
    $latest=['hudRevision'=>0,'globalHud'=>[]];
    foreach ($states as $state) {
        if (($state['hudRevision']??0)>$latest['hudRevision'] && is_array($state['globalHud']??null))
            $latest=['hudRevision'=>$state['hudRevision'],'globalHud'=>$state['globalHud']];
    }
    return $latest;
}
function settingsWithHud($state,$hud) {
    if (!$hud['hudRevision']) return array_replace($state,$hud);
    if (isset($state['level']['settings'])) $state['level']['settings']=array_replace($state['level']['settings'],$hud['globalHud']);
    return array_replace($state,$hud);
}
function settingsPublic($state) {
    $history=settingsHistory($state);
    return ['version'=>$state['version'],'updated'=>$state['updated'],'level'=>$state['level'],
            'canRestore'=>!empty($history),'history'=>array_keys($history)] + ['hudRevision'=>$state['hudRevision']??0,'globalHud'=>$state['globalHud']??[]];
}
function saveReleaseFile($dir,$name,$contents) {
    $temp = @tempnam($dir,'write-');
    if (!$temp || dirname($temp)!==$dir || !@chmod($temp,0600) ||
        @file_put_contents($temp,$contents)!==strlen($contents) || !@rename($temp,$dir.'/'.$name)) {
        if ($temp) @unlink($temp);
        settingsError(503,'Private settings storage is unavailable.');
    }
}
function validPosition($p) {
    foreach (['x','z'] as $key) {
        $n=$p[$key]??null;
        if ((!is_int($n) && !is_float($n)) || abs($n)>=1e7) return false;
    }
    return true;
}
function checkPublishedLevel($level,$base) {
    $settings=$level['settings']??null;
    if (($level['format']??null)!=='crownwake-level' || ($level['version']??null)!==1 ||
        !is_array($settings) || count($settings)>3000) settingsError(422,'Invalid settings.');
    foreach ($settings as $name=>$value) {
        if (!preg_match('/^[a-zA-Z][a-zA-Z0-9_]*$/D',$name) ||
            (!is_bool($value) && !is_int($value) && !is_float($value)) ||
            (!is_bool($value) && abs($value)>1e9)) settingsError(422,'Invalid setting value.');
    }
    foreach ($base['settings'] as $name=>$value) {
        if (!isset($settings[$name]) || is_bool($settings[$name])!==is_bool($value))
            settingsError(422,'Incomplete settings. Refresh the editor.');
    }
    foreach (['arrowSpeed'=>[4,50],'arrowDamage'=>[1,150],'arrowArc'=>[0,15],
              'arrowStrength'=>[0,100],'multiplayerHordeCount'=>[2,10]] as $key=>[$min,$max]) {
        $n=$settings[$key]??null;
        if ((!is_float($n)&&!is_int($n)) || $n<$min || $n>$max) settingsError(422,'Invalid match or arrow properties.');
    }
    foreach (['enArrowDamage'=>[1,150],'arrowWaves'=>[1,4],'enArrowWaves'=>[1,4],
              'arrowWaveDelay'=>[.1,5],'enArrowWaveDelay'=>[.1,5]] as $key=>[$min,$max]) {
        if (!array_key_exists($key,$settings)) continue;
        $n=$settings[$key];
        if (!is_numeric($n) || $n<$min || $n>$max || (strpos($key,'Waves')!==false && floor($n)!=$n))
            settingsError(422,'Invalid arrow volley settings.');
    }
    $scene=$level['scene']??null;
    if (!validPosition($scene['player']??null) || !is_array($scene['enemies']??null) ||
        count($scene['enemies'])>100 || !is_array($level['models']??null) || count($level['models'])>5000)
        settingsError(422,'Invalid level layout.');
    foreach (['sun','sky'] as $key) {
        $n=$scene[$key]??null;
        if ((!is_float($n)&&!is_int($n)) || $n<0 || $n>100) settingsError(422,'Invalid lighting.');
    }
    foreach ($scene['enemies'] as $p) if (!validPosition($p)) settingsError(422,'Invalid spawn point.');
    foreach ($level['models'] as $model) {
        if (!validPosition($model) || !is_string($model['key']??null)) settingsError(422,'Invalid object.');
        if (preg_match('/^builtin:[a-z0-9-]+$/iD',$model['key'])) continue;
        $file=$model['file']??null;
        if (!preg_match('/^imported:[a-z0-9-]+$/iD',$model['key']) || !is_string($file) ||
            !preg_match('/^[^\/\\\\:?#\x00-\x1f]+\.glb$/iD',$file) || !is_file(__DIR__.'/Models/'.$file))
            settingsError(422,'Upload custom GLB files to Models before publishing the layout.');
    }
}

// The matchmaking endpoint also reads the current revision.
if (realpath($_SERVER['SCRIPT_FILENAME']??'')!==__FILE__) return;
require_once __DIR__.'/api-guard.php';
hordeGuard(8388608);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
$dir=hordePrivatePath();
if (!$dir || (!is_dir($dir) && !@mkdir($dir,0700) && !is_dir($dir)) || realpath($dir)!==$dir)
    settingsError(503,'Private settings storage is unavailable.');
$method=$_SERVER['REQUEST_METHOD'];
if ($method!=='GET' && $method!=='POST') settingsError(405,'Use GET or POST.');
if ($method==='POST') hordeLimit($dir,'publish',12,0.2);
else hordeLimit($dir,'read',120,20);
$lock=@fopen($dir.'/settings.lock','c');
if (!$lock || !flock($lock,LOCK_EX)) settingsError(503,'Could not lock settings.');
$keyFile=$dir.'/admin-key.txt';
if (!file_exists($keyFile)) saveReleaseFile($dir,'admin-key.txt',bin2hex(random_bytes(24))."\n");
$scope=$_GET['level']??'1';
if (!in_array($scope,['1','2'],true)) settingsError(400,'Unknown level.');
$levelId=(int)$scope;
$tag=$levelId===2?['levelId'=>2]:[];
$state=hordeRelease($dir,$levelId);
if (!$state) settingsError(503,'Cannot read the saved release.');
$other=hordeRelease($dir,$levelId===1?2:1);
if (!$other) settingsError(503,'Cannot read the other level release.');
$hud=sharedHudRelease([$state,$other]);
if ($method==='GET') {
    if (isset($_GET['version'])) settingsReply(200,['version'=>$state['version'],'hudRevision'=>$hud['hudRevision']]);
    settingsReply(200,$tag+settingsPublic(settingsWithHud($state,$hud)));
}
$key=trim((string)@file_get_contents($keyFile));
if (strlen($key)<32 || !hash_equals($key,$_SERVER['HTTP_X_HORDE_KEY']??'')) {
    hordeLimit($dir,'denied',5,1/60);
    hordeAudit($dir,'denied',$state['version']);
    settingsError(403,'Check your admin key.');
}
if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') settingsError(415,'Expected JSON.');
$raw=file_get_contents('php://input',false,null,0,8388609);
if (strlen($raw)>8388608) settingsError(413,'The level exceeds 8 MB.');
$data=json_decode($raw,true,32);
if (!is_array($data)) settingsError(400,'Invalid request.');
if (($data['action']??null)==='revokeSessions') {
    saveReleaseFile($dir,'session-generation',bin2hex(random_bytes(32)));
    hordeAudit($dir,'revokeSessions',$state['version']);
    settingsReply(200,['revoked'=>true]);
}
if (($data['levelId']??1)!==$levelId) settingsError(409,'Level mismatch. Reopen the editor.');
if (($data['version']??null)!==$state['version']) settingsError(409,'Another release is live. Save your draft and load published settings first.');
$action=$data['action']??'';
if (isset($data['hudRevision']) && $data['hudRevision']!==$hud['hudRevision']) settingsError(409,'Global HUD settings changed. Save your draft and reload published settings.');
if ($action==='restore') {
    $history=settingsHistory($state);
    $target=array_key_exists('restoreVersion',$data)?$data['restoreVersion']:$state['version']-1;
    if (!is_int($target) || !isset($history[$target])) settingsError(409,'That version is no longer available.');
    $level=$state[$history[$target]];
} elseif ($action==='publish') {
    $base=json_decode((string)@file_get_contents(__DIR__.'/levels/current-level.json'),true);
    if (!is_array($base['settings']??null)) settingsError(503,'Default level is unavailable.');
    // Crossroads is generated in the client. Never initialise it with Level 1 placements.
    if ($levelId===2 && !$state['level'] && !isset($data['layout']))
        settingsError(422,'Missing initial Level 2 layout.');
    $level=$state['level']??$base;
    $level['settings']=$data['settings']??null;
    if (isset($data['layout'])) {
        $level['models']=$data['layout']['models']??null;
        $level['scene']=$data['layout']['scene']??null;
    }
    checkPublishedLevel($level,$base);
    $shared=array_replace($hud['globalHud'],sharedHudSettings($level['settings']));
    if ($shared!=$hud['globalHud']) $hud=['hudRevision'=>$hud['hudRevision']+1,'globalHud'=>$shared];
} else settingsError(400,'Unknown action.');
$next=['version'=>$state['version']+1,'updated'=>gmdate('c'),'level'=>$level,'previous'=>$state['level']];
// Restoring a map must not roll back settings shared with all other maps.
if ($hud['hudRevision']) $next+=$hud;
// Both publishing and restoring create a new revision under the same lock.
foreach (settingsHistory($state) as $version=>$slot) {
    $age=$state['version']-$version;
    if ($age<count(HISTORY_SLOTS)) $next[HISTORY_SLOTS[$age]]=$state[$slot];
}
$json=json_encode($next,JSON_UNESCAPED_SLASHES);
if (!$json) settingsError(422,'Invalid release.');
saveReleaseFile($dir,$levelId===2?'release-2.json':'release.json',$json);
hordeAudit($dir,$action,$next['version']);
settingsReply(200,$tag+settingsPublic(settingsWithHud($next,$hud)));
