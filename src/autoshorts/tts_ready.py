"""Readiness guard for the existing serialized local narration path."""
import json,time,urllib.request,subprocess,sys
from pathlib import Path
PORTS={'chatterbox':3910,'kokoro':3911}

def probe(engine):
    try:
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(f'http://127.0.0.1:{PORTS[engine]}/health',timeout=3) as r:
            raw=r.read(8193)
            if r.status!=200 or len(raw)>8192:return None
            if not raw.strip():return {'http':200}
            try: info=json.loads(raw)
            except ValueError:return {'http':200} if raw.strip().lower() in (b'ok',b'healthy') else None
            return info if isinstance(info,dict) and info else None
    except (OSError,ValueError):return None

def ready(info,voice):
    if not info:return False
    if isinstance(info.get('engine'),str) and info['engine']!=voice['motor']:raise RuntimeError('TTS engine mismatch; no restart')
    if voice.get('modelo')=='chatterbox-ptbr-v03' and isinstance(info.get('backend'),str) and info['backend']!='ptbr-v03':raise RuntimeError('TTS backend mismatch; no restart')
    if any(info.get(k) is False for k in ('ok','ready','healthy')):return False
    if str(info.get('status','')).lower() in ('loading','starting','error','failed','not_ready','unhealthy','busy'):return False
    return True

def ensure(voice,timeout=360,allow_start=True,check=None,start=None,clock=time.monotonic,sleep=time.sleep):
    engine=voice.get('motor')
    if engine not in PORTS:raise ValueError('Unsupported local TTS')
    check=check or probe
    info=check(engine);started=False
    if not ready(info,voice) and info is None and allow_start:
        if start is None:
            def start():
                ctl=Path.home()/'tts-lab/ttsctl.py'
                if not ctl.is_file():raise RuntimeError('ttsctl.py missing')
                cmd=[sys.executable,str(ctl),'start','--engine',engine,'--timeout','300','--threads','4']
                if voice.get('modelo')=='chatterbox-ptbr-v03':cmd+=['--backend','ptbr-v03']
                subprocess.run(cmd,check=True,timeout=420)
        start();started=True
    deadline=clock()+timeout
    while not ready(info,voice):
        if clock()>=deadline:raise TimeoutError(f'{engine} /health not ready after {timeout}s')
        sleep(min(2,max(0,deadline-clock())));info=check(engine)
    return {'engine':engine,'started':started,'health':{k:info[k] for k in ('engine','backend','status','ready','ok','http') if k in info}}
