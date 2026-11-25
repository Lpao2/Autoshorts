"""Two local opt-in test episodes. No delivery, upload or scheduler invocation."""
import json
import os
import subprocess
import time
from pathlib import Path

repo=Path('/home/lpao/Documents/ChatGPT/Autoshorts')
report=repo/'reports/testes-lotes-20261107'
topics=[('polias','Por que duas polias de tamanhos diferentes mudam a velocidade de uma correia?'),('pistao','Como a biela e a manivela transformam o vai e vem de um pistão em rotação?')]
results=[]
for slug,topic in topics:
    command=[str(repo/'.venv/bin/python'),'-m','autoshorts.main','criar','--canal','engenharia-em-3d','--tema',topic,'--model','gpt-6.1-sol','--reasoning-effort','high','--codex-timeout','1800','--revision',f'lotes-{slug}-20261107-01','--render']
    started=time.time()
    (report/'status.json').write_text(json.dumps({'state':'RUNNING','current':slug,'started_at':started,'results':results},indent=2))
    with (report/(slug+'.log')).open('a') as log:
        try:
            result=subprocess.run(command,cwd=repo,stdout=log,stderr=subprocess.STDOUT,timeout=14400)
            code=result.returncode
        except subprocess.TimeoutExpired:
            code=124
    results.append({'test':slug,'returncode':code,'elapsed_seconds':time.time()-started})
    (report/'status.json').write_text(json.dumps({'state':'BETWEEN_TESTS','results':results},indent=2))
(report/'status.json').write_text(json.dumps({'state':'FINISHED','results':results},indent=2))
