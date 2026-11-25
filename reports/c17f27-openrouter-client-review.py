"""OpenRouter transport for AutoShorts experiments. Explicit free models only."""
import json, os, stat, time, urllib.request, urllib.error
from decimal import Decimal, InvalidOperation
from pathlib import Path
BASE = 'https://openrouter.ai/api/v1'
KEY = Path.home()/'.config/autoshorts/openrouter/api.key'
MAX_BYTES = 16*1024*1024

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def read_key(path=None):
    path = KEY if path is None else Path(path)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as f:
        s = os.fstat(f.fileno())
        if not stat.S_ISREG(s.st_mode) or s.st_uid != os.getuid() or s.st_mode & 0o077:
            raise PermissionError('Chave deve ser arquivo privado do usuário do servidor (600).')
        key = f.read(1025).decode().strip()
    if not key or len(key)>1024 or any(c.isspace() for c in key):
        raise ValueError('Formato da chave inválido.')
    return key


def request(route, payload=None, timeout=45):
    if route not in ('/key','/models','/chat/completions') or (route=='/chat/completions') != (payload is not None):
        raise ValueError('Endpoint ou método não autorizado.')
    key=read_key()
    req=urllib.request.Request(BASE+route, data=None if payload is None else json.dumps(payload,ensure_ascii=False,allow_nan=False).encode(), headers={'Authorization':'Bearer '+key,'Content-Type':'application/json','Accept':'application/json' if payload is None else 'text/event-stream'}, method='GET' if payload is None else 'POST')
    try:
        return urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(req,timeout=timeout)
    except urllib.error.HTTPError as e:
        e.close()
        raise RuntimeError(f'OpenRouter HTTP {e.code}; nenhuma repetição automática.') from None
    except urllib.error.URLError as e:
        raise RuntimeError('Falha de rede: '+type(e.reason).__name__) from None


def get(route):
    with request(route) as res:
        raw=res.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES: raise ValueError('Resposta GET muito grande.')
    return json.loads(raw)['data']


def is_free(model):
    try:
        p=model['pricing']; identifier=model['id']
        if not isinstance(identifier,str) or not identifier.endswith(':free'): return False
        if not {'prompt','completion'}<=set(p): return False
        if not all(Decimal(str(v)).is_finite() and Decimal(str(v))==0 for v in p.values()): return False
        return 'text' in model['architecture']['output_modalities']
        # Unknown or nonzero price fields fail closed.
    except (KeyError,TypeError,ValueError,InvalidOperation): return False


def free_catalog(models):
    rows=[]
    for m in models:
        if not is_free(m): continue
        a=m['architecture']; top=m.get('top_provider') or {}
        rows.append({'id':m['id'],'name':m.get('name'),'context_length':m.get('context_length'),'max_completion_tokens':top.get('max_completion_tokens'),'input_modalities':a.get('input_modalities',[]),'output_modalities':a.get('output_modalities',[]),'supported_parameters':m.get('supported_parameters') or [],'pricing':m['pricing']})
    return sorted(rows,key=lambda x:x['id'])


def make_payload(model_record, messages, max_tokens=4096):
    if not is_free({'id':model_record.get('id'),'pricing':model_record.get('pricing'),'architecture':{'output_modalities':model_record.get('output_modalities',[])}}):
        raise ValueError('Bloqueado: apenas ID explícito :free com tarifas verificadas em zero.')
    if not isinstance(max_tokens,int) or not 1<=max_tokens<=131072: raise ValueError('max_tokens inválido')
    return {'model':model_record['id'],'messages':messages,'stream':True,'max_tokens':max_tokens,'usage':{'include':True},'provider':{'allow_fallbacks':False,'max_price':{'prompt':0,'completion':0}},'plugins':[]}


def collect_sse(lines, emit=lambda x:None):
    chunks=[]; usage=None; ident=None; model=None; provider=None; finish=None; done=False; count=0; size=0; last=time.monotonic(); start=last
    for raw in lines:
        size+=len(raw)
        if size>MAX_BYTES or time.monotonic()-start>1800: raise RuntimeError('Limite técnico do stream excedido.')
        line=raw.decode('utf-8').strip()
        if not line.startswith('data:'): continue
        data=line[5:].strip()
        if data=='[DONE]': done=True;break
        if not data: continue
        event=json.loads(data)
        if event.get('error'): raise RuntimeError('Evento de erro da OpenRouter.')
        ident=event.get('id') or ident; model=event.get('model') or model; provider=event.get('provider') or provider
        if event.get('usage') is not None: usage=event['usage']
        for c in event.get('choices') or []:
            delta=c.get('delta') or {}; text=delta.get('content')
            if isinstance(text,str): chunks.append(text)
            if c.get('finish_reason') is not None: finish=c['finish_reason']
        count+=1
        if count==1 or time.monotonic()-last>=5:
            emit(f'SSE: {count} eventos, {sum(map(len,chunks))} caracteres de resposta');last=time.monotonic()
    if not done or finish!='stop': raise RuntimeError('Stream incompleto ou finalização diferente de stop; sem retry.')
    if not isinstance(usage,dict): usage={}
    reported=usage.get('cost')
    if reported is not None and Decimal(str(reported))!=0: raise RuntimeError('Custo inesperado informado pela API; interromper testes.')
    return {'id':ident,'model':model,'provider':provider,'finish_reason':finish,'content':''.join(chunks),'usage':{k:usage[k] for k in ('prompt_tokens','completion_tokens','total_tokens','cost') if k in usage},'cost_confirmed_zero':reported is not None,'events':count,'elapsed_seconds':round(time.monotonic()-start,2)}


def complete_free(model_id, messages, max_tokens=4096, emit=lambda x:None):
    # Recheck live catalog before each POST. Never route to auto or paid fallback.
    rows=free_catalog(get('/models'))
    record=next((m for m in rows if m['id']==model_id),None)
    if record is None: raise ValueError('Modelo gratuito indisponível; nenhuma geração iniciada.')
    payload=make_payload(record,messages,max_tokens)
    emit('POST gratuito: '+model_id)
    with request('/chat/completions',payload,timeout=120) as res:
        if 'text/event-stream' not in res.headers.get('Content-Type','').lower(): raise RuntimeError('Resposta não SSE; sem retry.')
        emit('Stream aberto')
        result=collect_sse(iter(lambda:res.readline(MAX_BYTES+1),b''),emit)
    result['requested_model']=model_id
    return result


def selftest():
    r={'id':'test/model:free','pricing':{'prompt':'0','completion':'0','request':'0'},'architecture':{'output_modalities':['text']}}
    assert is_free(r)
    assert not is_free({**r,'id':'test/model'})
    assert not is_free({**r,'pricing':{'prompt':'0','completion':'0.001'}})
    assert not is_free({**r,'pricing':{'prompt':'0'}})
    assert not is_free({**r,'pricing':{'prompt':'0','completion':'0','request':'1'}})
    rec=free_catalog([r])[0]; p=make_payload(rec,[],128)
    assert p['provider']['max_price']=={'prompt':0,'completion':0} and not p['provider']['allow_fallbacks'] and 'models' not in p
    chunks=[b'data: {"id":"g1","choices":[{"delta":{"content":"OK"},"finish_reason":null}]}\n',b'data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"cost":0,"total_tokens":2}}\n',b'data: [DONE]\n']
    assert collect_sse(chunks)['content']=='OK'
    for bad in (chunks[:-1],[b'data: {"error":{"message":"bad"}}\n'],[chunks[0],chunks[1].replace(b'"cost":0',b'"cost":1'),chunks[2]]):
        try: collect_sse(bad)
        except RuntimeError: pass
        else: raise AssertionError('Falha não bloqueada')
    return 10
