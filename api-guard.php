<?php
// Shared by the two public game endpoints. Never trust client-supplied proxy headers.
function hordeReject($status,$message) {
    http_response_code($status);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    echo json_encode(['error'=>$message]);
    exit;
}

function hordeGuard($maxBytes) {
    ini_set('display_errors','0');
    if(PHP_SAPI!=='cli-server' && PHP_SAPI!=='cli'){
        require_once __DIR__.'/browser-access.php';
        if(realpath($_SERVER['SCRIPT_FILENAME']??'')!==__DIR__.'/browser-access.php'&&!browserAllowed())
            hordeReject(401,'Sign in to play.');
    }
    header('X-Content-Type-Options: nosniff');
    header('Cross-Origin-Resource-Policy: same-origin');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    if (($_SERVER['CONTENT_LENGTH']??0)>$maxBytes) hordeReject(413,'Request too large.');
    if ($_SERVER['REQUEST_METHOD']==='POST') {
        $site=$_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin';
        $origin=$_SERVER['HTTP_ORIGIN']??null;
        $host=$_SERVER['HTTP_HOST']??'';
        if ($site!=='same-origin' || ($origin!==null && $origin!=='https://'.$host &&
            !($origin==='http://'.$host && in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true))))
            hordeReject(403,'Use the game on its own site.');
    }
}

// Bounded shards, short-lived buckets and file locks work across PHP workers.
function hordeLimit($dir,$name,$burst,$perSecond,$identity=null) {
    $now=microtime(true);
    $id=hash('sha256',$name.'|'.($identity??($_SERVER['REMOTE_ADDR']??'unknown')));
    $path=$dir.'/limit-'.substr($id,0,2).'.json';
    $fp=@fopen($path,'c+');
    if (!$fp || !flock($fp,LOCK_EX)) hordeReject(503,'Please try again later.');
    $buckets=json_decode(stream_get_contents($fp),true)?:[];
    foreach ($buckets as $k=>$entry) if ($entry[2]<=$now) unset($buckets[$k]);
    [$credits,$last]=$buckets[$id]??[$burst,$now];
    $credits=min($burst,$credits+max(0,$now-$last)*$perSecond);
    if ($credits<1 || (!isset($buckets[$id]) && count($buckets)>=256)) {
        fclose($fp);
        header('Retry-After: '.max(1,(int)ceil((1-$credits)/$perSecond)));
        hordeReject(429,'Too many requests. Please wait before trying again.');
    }
    $buckets[$id]=[$credits-1,$now,$now+$burst/$perSecond];
    $bytes=json_encode($buckets);
    rewind($fp);
    if (!ftruncate($fp,0) || fwrite($fp,$bytes)!==strlen($bytes) || !fflush($fp))
        hordeReject(503,'Please try again later.');
    fclose($fp);
}

function hordeAudit($dir,$event,$version) {
    // The settings lock serialises rotation. Never log headers, secrets or payloads.
    $log=$dir.'/settings-audit.jsonl';
    if (is_file($log) && filesize($log)>1048576) @rename($log,$log.'.previous');
    $line=json_encode(['time'=>gmdate('c'),'event'=>$event,'version'=>$version]);
    if (!@file_put_contents($log,$line.PHP_EOL,FILE_APPEND|LOCK_EX)) error_log('Horde audit write failed');
}
