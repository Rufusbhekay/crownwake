<?php
// Short-lived public match queues. Keep only anonymous tickets and moves.
header('Content-Type: application/json');
header('Cache-Control: no-store');
function failMatch($code) { http_response_code($code); echo '{"error":true}'; exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') failMatch(405);
$data=json_decode(file_get_contents('php://input',false,null,0,513),true);
$mode=$data['mode'] ?? '';
$key=$data['token'] ?? '';
$op=$data['action'] ?? '';
$hero=$data['hero'] ?? 0;
if (!in_array($mode,['campaign','gem','showdown'],true) || !is_string($key) || !preg_match('/^[a-f0-9]{32}$/D',$key)
    || !in_array($op,['queue','sync','leave'],true) || !is_int($hero) || $hero<1 || $hero>40) failMatch(400);
$level=json_decode(@file_get_contents(__DIR__.'/levels/current-level.json'),true);
// Only match players on the same published rules. Keep active rooms pinned.
$revision=$data['releaseVersion']??0;
if (!is_int($revision) || $revision<0) failMatch(400);
if ($op==='queue') {
    require_once __DIR__.'/published-settings.php';
    $private=hordePrivatePath();
    $release=$private?hordeRelease($private):null;
    if ($revision!==($release['version']??0)) failMatch(409);
    $level=$release['level']??$level;
}
$requested=$revision?null:($data['capacity']??null);
$configured=is_int($requested)&&$requested>=2&&$requested<=10?$requested:($level['settings']['multiplayerHordeCount']??10);
$cap=$mode==='campaign'?(is_int($configured)&&$configured>=2&&$configured<=10?$configured:10):($mode==='gem'?6:10);
$dir=sys_get_temp_dir().'/horde-count-v2-'.sha1(__DIR__);
if (!is_dir($dir) && !@mkdir($dir,0700) && !is_dir($dir)) failMatch(503);
$file=fopen($dir.'/'.$mode.'.json','c+');
if (!$file || !flock($file,LOCK_EX)) failMatch(503);
$rooms=json_decode(stream_get_contents($file),true) ?: [];
$now=(int)floor(microtime(true)*1000);
$id=null;
$open=null;
foreach($rooms as $i=>&$q){
    if(!$q['start']){
        foreach($q['players'] as $k=>$p) if($now-$p['seen']>5500) unset($q['players'][$k]);
        if($mode==='showdown' && isset($q['waves'])){
            while($q['waves'] && $now >= $q['waves'][0][0]){
                $wave=array_shift($q['waves']);
                $q['ai']+=$wave[1];
            }
            if(count($q['players'])+$q['ai'] >= $cap) $q['start']=$now;
        }
        if($mode==='campaign'){
            while($q['waves'] && $now >= $q['waves'][0] && count($q['players'])+$q['ai']<$q['cap']){array_shift($q['waves']);$q['ai']++;}
            if($now >= $q['end']) $q['ai']=$q['cap']-count($q['players']);
            if(count($q['players'])+$q['ai']>=$q['cap'])$q['start']=min($now,$q['end']);
        }
        if($now >= $q['end']) $q['start']=$q['end'];
    }
    if(!$q['players'] || $now-max(array_column($q['players'],'seen'))>12000 || $now>$q['end']+($mode==='campaign'?3630000:330000)){
        unset($rooms[$i]);continue;
    }
    if(isset($q['players'][$key])) $id=$i;
    if(($q['revision']??0)===$revision && !$q['start'] && count($q['players'])+$q['ai']<$q['cap']) $open=$i;
}
unset($q);
if($id===null && $op==='queue'){
    if($open===null){
        if(count($rooms)>=64) failMatch(503);
        $second=$now+random_int(22000,23800);
        $rooms[]=['revision'=>$revision,'cap'=>$cap,'ai'=>0,'waves'=>[[$now+15000,random_int(2,3)],[$second,random_int(2,4)],[$second+random_int(5000,$now+28900-$second),random_int(1,3)]],'end'=>$now+($mode==='campaign'?25000:29000),'start'=>0,'players'=>[],'moves'=>[]];
        $open=array_key_last($rooms);
    }
    $id=$open;
    $cap=$rooms[$id]['cap'];
    $rooms[$id]['players'][$key]=['hero'=>$hero,'seen'=>$now];
    if($mode==='campaign'){
        $r=&$rooms[$id];
        $r['waves']=[];
        $n=count($r['players'])+$r['ai'];
        $t=$now;
        $rush=$r['end']-5000;
        while($n<$cap && $t<$rush){
            [$lo,$hi,$max,$chance]=[[5,8,3,85],[4,7,3,75],[3,6,2,70],[3,5,2,65],[2,4,1,80]][intdiv($n-1,2)];
            $t=max($r['end']-20000,$t+random_int($lo*1000,$hi*1000));
            if(random_int(1,100)>$chance+(100-$chance)*($t-$r['end']+25000)/25000)continue;
            $count=random_int(1,$max);
            for($j=0;$j<$count && $n<$cap;$j++){
                if($j)$t+=random_int(400,1800);
                if($t>=$rush)break;
                $r['waves'][]=$t;$n++;
            }
        }
        $from=max($now,$rush);
        for($j=0;$j<$cap-$n;$j++)$r['waves'][]=$from+($j+random_int(1,999)/1000)*($r['end']-$from)/($cap-$n);
        unset($r);
    }
    if(count($rooms[$id]['players'])+($rooms[$id]['ai']??0)>=$cap) $rooms[$id]['start']=$now;
}
if($id===null) failMatch(404);
$q=&$rooms[$id];
$me=array_search($key,array_keys($q['players']),true);
$tick=$q['start']?(int)floor(($now-$q['start'])/100):0;
$q['players'][$key]['seen']=$now;
if($op==='leave'){
    if(!$q['start']) unset($q['players'][$key]);
    else $q['players'][$key]['seen']=0;
}
if($q['start']){
    foreach($q['players'] as $k=>$p){
        if($now-$p['seen']>5500 && empty($p['bot'])){
            $q['players'][$k]['bot']=true;
            $q['moves'][]=[$tick+($mode==='campaign'?3:1),array_search($k,array_keys($q['players']),true)];
        }
    }
    $m=$data['move']??null;
    if($op==='sync' && is_array($m) && is_int($m[0]??null) && is_int($m[1]??null)
        && (count($m)===2 || ($mode==='campaign' && count($m)===4 && in_array($m[2]??null,[1,2,3,4],true) && is_int($m[3]??null) && $m[3]>=0 && $m[3]<count($q['players'])+$q['ai']))
        && abs($m[0])<=($mode==='gem'?150:($mode==='campaign'?851:450)) && abs($m[1])<=($mode==='gem'?150:($mode==='campaign'?851:450)) && ($q['players'][$key]['last']??-1)<$tick){
        $q['players'][$key]['last']=$tick;
        $q['moves'][]=array_merge([$tick+($mode==='campaign'?3:1),$me],$m);
    }
}
$offset=max(0,(int)($data['offset']??0));
$reply=['cap'=>$q['cap'],'ai'=>($q['ai']??0),'seed'=>$q['start'],'me'=>$me,'players'=>array_column($q['players'],'hero'),'ready'=>!!$q['start'],
    'wait'=>max(0,$q['end']-$now),'tick'=>$tick,'moves'=>array_slice($q['moves'],$offset)];
rewind($file);
ftruncate($file,0);
fwrite($file,json_encode(array_values($rooms)));
fclose($file);
echo json_encode($reply);
