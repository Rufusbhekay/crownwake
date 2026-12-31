<?php
require_once __DIR__.'/player-wallet.php';
hordeGuard(512);
// Short-lived public match queues. Keep only anonymous tickets and moves.
header('Content-Type: application/json');
header('Cache-Control: no-store');
function failMatch($code) { http_response_code($code); echo '{"error":true}'; exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') failMatch(405);
$dir=sys_get_temp_dir().'/horde-count-v2-'.sha1(__DIR__);
if (is_link($dir) || (!is_dir($dir) && !@mkdir($dir,0700) && !is_dir($dir))) failMatch(503);
// Allow several players on one home network. A normal sync runs at most 16 times/s.
hordeLimit($dir,'game',300,180);
$raw=file_get_contents('php://input',false,null,0,513);
if (strlen($raw)>512) failMatch(413);
$data=json_decode($raw,true,6);
if (!is_array($data)) failMatch(400);
$mode=$data['mode'] ?? '';
$key=$data['token'] ?? '';
$op=$data['action'] ?? '';
$hero=$data['hero'] ?? 0;
if (!in_array($mode,['campaign','gem','showdown'],true) || !is_string($key) || !preg_match('/^[a-f0-9]{32}$/D',$key)
    || !in_array($op,['queue','sync','leave'],true) || !is_int($hero) || $hero<1 || $hero>40) failMatch(400);
$offset=$data['offset']??0;
if (!is_int($offset) || $offset<0) failMatch(400);
hordeLimit($dir,'ticket',48,25,$key);
$player=walletId();
if (!$player && $op==='queue') failMatch(401);
$level=null;
// Only match players on the same published rules. Keep active rooms pinned.
$revision=$data['releaseVersion']??0;
if (!is_int($revision) || $revision<0) failMatch(400);
if ($op==='queue') {

    $private=hordePrivatePath();
    $release=$private?hordeRelease($private):null;
    if ($revision!==($release['version']??0)) failMatch(409);
    $level=$release['level']??json_decode(@file_get_contents(__DIR__.'/levels/current-level.json'),true);
}
$configured=$level['settings']['multiplayerHordeCount']??10;
$cap=$mode==='campaign'?(is_int($configured)&&$configured>=2&&$configured<=10?$configured:10):($mode==='gem'?6:10);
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
    if ($op==='queue') foreach ($q['players'] as $otherKey=>$member) {
        if ($otherKey!==$key && ($member['player']??null)===$player && $now-$member['seen']<5500 && empty($member['bot'])) failMatch(423);
    }
    if(isset($q['duration']) && ($q['revision']??0)===$revision && !$q['start'] && count($q['players'])+$q['ai']<$q['cap']) $open=$i;
}
unset($q);
if($id===null && $op==='queue'){
    hordeLimit($dir,'join',24,0.5);
    $wallet=walletChange($player,'read');
    if (!in_array($hero,$wallet['owned'],true)) failMatch(403);
    if($open===null){
        if(count($rooms)>=64) failMatch(503);
        $second=$now+random_int(22000,23800);
        $rooms[]=['duration'=>max(1,min(3600,(int)($level['settings']['roundSeconds']??300)))*1000,'revision'=>$revision,'cap'=>$cap,'ai'=>0,'waves'=>[[$now+15000,random_int(2,3)],[$second,random_int(2,4)],[$second+random_int(5000,$now+28900-$second),random_int(1,3)]],'end'=>$now+($mode==='campaign'?25000:29000),'start'=>0,'players'=>[],'moves'=>[]];
        $open=array_key_last($rooms);
    }
    $id=$open;
    $cap=$rooms[$id]['cap'];
    $rooms[$id]['players'][$key]=['player'=>$player,'hero'=>$hero,'seen'=>$now,'earned'=>0,'activeMs'=>0,'balance'=>$wallet['coins']];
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
// Pre-deployment rounds may finish, but cannot join new rooms or earn credits.
$legacy=!isset($q['duration']);
if ($legacy && $op==='queue') failMatch(409);
if (!$legacy && (!$player || $q['players'][$key]['player']!==$player)) failMatch(403);
if (($q['revision']??0)!==$revision || $q['players'][$key]['hero']!==$hero) failMatch(409);
if ($op==='sync' && (!$q['start'] || $offset>count($q['moves']))) failMatch(400);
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
    // Only count intervals with two distinct, recently syncing wallets.
    // Never accept client scores, coin counts or client clocks as rewards.
    $member=&$q['players'][$key];
    if (!$legacy && $op==='sync' && empty($member['bot']) && $now<=$q['start']+$q['duration']) {
        $elapsed=$now-($member['syncAt']??$now);
        $member['syncAt']=$now;
        foreach ($q['players'] as $other) {
            if ($other['player']===$player || !empty($other['bot']) || $now-($other['syncAt']??0)>2000) continue;
            if ($elapsed>0 && $elapsed<=2000) $member['activeMs']+=$elapsed;
            if ($member['activeMs']>=10000) {
                $updated=walletChange($player,'reward',0,$now);
                if ($updated) {
                    $member['activeMs']-=10000;
                    $member['earned']++;
                    $member['balance']=$updated['coins'];
                }
            }
            break;
        }
    }
    unset($member);
    $m=$data['move']??null;
    if($op==='sync' && empty($q['players'][$key]['bot']) && is_array($m)
        && array_keys($m)===range(0,count($m)-1) && is_int($m[0]??null) && is_int($m[1]??null)
        && (count($m)===2 || ($mode==='campaign' && count($m)===4 && in_array($m[2]??null,[1,2,3,4],true) && is_int($m[3]??null) && $m[3]>=0 && $m[3]<count($q['players'])+$q['ai'] && ($m[2]!==3 || $m[3]!==$me)))
        && abs($m[0])<=($mode==='gem'?150:($mode==='campaign'?1890:450)) && abs($m[1])<=($mode==='gem'?150:($mode==='campaign'?851:450)) && ($q['players'][$key]['last']??-1)<$tick){
        $q['players'][$key]['last']=$tick;
        $q['moves'][]=array_merge([$tick+($mode==='campaign'?3:1),$me],$m);
    }
}

$reply=['balance'=>$q['players'][$key]['balance']??0,'earned'=>$q['players'][$key]['earned']??0,'cap'=>$q['cap'],'ai'=>($q['ai']??0),'seed'=>$q['start'],'me'=>$me,'players'=>array_column($q['players'],'hero'),'ready'=>!!$q['start'],
    'wait'=>max(0,$q['end']-$now),'tick'=>$tick,'moves'=>array_slice($q['moves'],$offset)];
rewind($file);
ftruncate($file,0);
fwrite($file,json_encode(array_values($rooms)));
fclose($file);
echo json_encode($reply);
