"""OpenRouter transport for AutoShorts experiments. Explicit free models only."""
import http.client
import json, os, stat, time, urllib.request, urllib.error
from decimal import Decimal, InvalidOperation
from pathlib import Path
BASE = 'https://openrouter.ai/api/v1'
KEY = Path.home()/'.config/autoshorts/openrouter/api.key'
MAX_BYTES = 16*1024*1024
DEFAULT_PRIMARY_MAX_TOKENS = 32_768
UPSTREAM_LIMIT = 'upstream_provider_shared_pool'
MINUTE_LIMIT = 'openrouter_free_tier_per_minute'
DAILY_LIMIT = 'openrouter_free_tier_daily'
EMPTY_OUTPUT_FALLBACK = 'completed_empty_length_zero_cost'

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class RateLimited(RuntimeError):
    def __init__(self, source=None, retry_after=None):
        self.source = source
        self.retry_after = retry_after
        detail = f' {source}' if source else ''
        super().__init__(f'OpenRouter HTTP 429{detail}; nenhuma repetição automática.')


class StreamIncomplete(RuntimeError):
    def __init__(self, detail):
        super().__init__(f"OpenRouter stream incompleto: {detail}; sem retry.")


class EmptyOutputBudget(StreamIncomplete):
    """The provider closed a free stream at its token limit without an answer."""


def rate_limit(metadata, headers):
    source = metadata.get('limit_source')
    if source is None and metadata.get('provider_error_code') in (
        'tpm_rate_limit_exceeded', 'rpm_rate_limit_exceeded',
    ):
        source = UPSTREAM_LIMIT
    if source not in (UPSTREAM_LIMIT, MINUTE_LIMIT, DAILY_LIMIT):
        return RateLimited()
    if source != MINUTE_LIMIT:
        return RateLimited(source)
    metadata_headers = metadata.get('headers')
    if not isinstance(metadata_headers, dict):
        metadata_headers = {}
    reset = headers.get('X-RateLimit-Reset') or metadata_headers.get('X-RateLimit-Reset')
    try:
        retry_after = headers.get('Retry-After')
        if retry_after is not None:
            delay = float(retry_after) + 1
        elif reset is not None:
            delay = max(0, int(reset) / 1000 - time.time()) + 1
        else:
            return RateLimited(source)
    except (ValueError, TypeError, OverflowError):
        return RateLimited(source)
    return RateLimited(source, delay if 1 <= delay <= 62 else None)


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
        with e:
            if e.code == 429 and route == '/chat/completions':
                try:
                    metadata = json.loads(e.read(32000)).get('error', {}).get('metadata')
                except (ValueError, OSError, AttributeError):
                    metadata = None
                raise rate_limit(metadata if isinstance(metadata, dict) else {}, e.headers) from None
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
    rows = []
    for model in models:
        if not is_free(model):
            continue
        architecture = model['architecture']
        top_provider = model.get('top_provider') or {}
        reasoning = model.get('reasoning')
        rows.append({
            'id': model['id'],
            'name': model.get('name'),
            'context_length': model.get('context_length'),
            'max_completion_tokens': top_provider.get('max_completion_tokens'),
            'input_modalities': architecture.get('input_modalities', []),
            'output_modalities': architecture.get('output_modalities', []),
            'supported_parameters': model.get('supported_parameters') or [],
            'pricing': model['pricing'],
            'reasoning': reasoning if isinstance(reasoning, dict) else {},
        })
    return sorted(rows, key=lambda row: row['id'])


def make_payload(model_record, messages, max_tokens=4096, *, bounded_reasoning=False):
    if not is_free({'id':model_record.get('id'),'pricing':model_record.get('pricing'),'architecture':{'output_modalities':model_record.get('output_modalities',[])}}):
        raise ValueError('Bloqueado: apenas ID explícito :free com tarifas verificadas em zero.')
    if not isinstance(max_tokens,int) or not 1<=max_tokens<=131072: raise ValueError('max_tokens inválido')
    payload={'model':model_record['id'],'messages':messages,'stream':True,'max_tokens':max_tokens,'usage':{'include':True},'provider':{'allow_fallbacks':False,'max_price':{'prompt':0,'completion':0}},'plugins':[]}
    if bounded_reasoning and "reasoning" in model_record.get("supported_parameters", ()):
        reasoning = model_record.get("reasoning", {})
        if reasoning.get("mandatory") is True:
            payload["reasoning"] = {"exclude": True}
        elif reasoning.get("default_enabled") is not False:
            payload["reasoning"] = {"effort": "low", "exclude": True}
    return payload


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
        if event.get('error'):
            code = event['error'].get('code') if isinstance(event['error'], dict) else None
            raise StreamIncomplete(f"erro após início da resposta (código {code if type(code) is int else 'indefinido'})")
        ident=event.get('id') or ident; model=event.get('model') or model; provider=event.get('provider') or provider
        if event.get('usage') is not None: usage=event['usage']
        for c in event.get('choices') or []:
            delta=c.get('delta') or {}; text=delta.get('content')
            if isinstance(text,str): chunks.append(text)
            if c.get('finish_reason') is not None: finish=c['finish_reason']
        count+=1
        if count==1 or time.monotonic()-last>=5:
            emit(f'SSE: {count} eventos, {sum(map(len,chunks))} caracteres de resposta');last=time.monotonic()
    content = ''.join(chunks)
    finish_label = finish if finish in ("stop", "length", "error", "content_filter", "tool_calls") else "indefinido"
    evidence = f"fim={finish_label}, eventos={count}, caracteres={len(content)}"
    if not done:
        raise StreamIncomplete(f"conexão terminou antes de [DONE] ({evidence})")
    if not isinstance(usage,dict): usage={}
    reported=usage.get('cost')
    if reported is not None and Decimal(str(reported))!=0: raise RuntimeError('Custo inesperado informado pela API; interromper testes.')
    if finish == "length" and not content.strip() and reported is not None:
        raise EmptyOutputBudget(f"limite de saída atingido sem texto e com custo zero ({evidence})")
    if finish != "stop":
        raise StreamIncomplete(f"resposta terminou sem conclusão válida ({evidence})")
    if not content.strip():
        raise StreamIncomplete(f"resposta sem texto ({evidence})")
    summary = {k: usage[k] for k in ('prompt_tokens', 'completion_tokens', 'total_tokens', 'cost') if k in usage}
    breakdown = usage.get("completion_tokens_details")
    if isinstance(breakdown, dict) and type(breakdown.get("reasoning_tokens")) is int:
        summary["reasoning_tokens"] = breakdown["reasoning_tokens"]
    return {'id':ident,'model':model,'provider':provider,'finish_reason':finish,'content':content,'usage':summary,'cost_confirmed_zero':reported is not None,'events':count,'elapsed_seconds':round(time.monotonic()-start,2)}


def complete_free(model_id, messages, max_tokens=4096, emit=lambda x:None, *, bounded_reasoning=False):
    # Recheck live catalog before each POST. Never route to auto or paid fallback.
    rows=free_catalog(get('/models'))
    record=next((m for m in rows if m['id']==model_id),None)
    if record is None: raise ValueError('Modelo gratuito indisponível; nenhuma geração iniciada.')
    payload=make_payload(record,messages,max_tokens,bounded_reasoning=bounded_reasoning)
    emit('POST gratuito: '+model_id)
    with request('/chat/completions',payload,timeout=120) as res:
        if 'text/event-stream' not in res.headers.get('Content-Type','').lower(): raise RuntimeError('Resposta não SSE; sem retry.')
        emit('Stream aberto')
        try:
            result=collect_sse(iter(lambda:res.readline(MAX_BYTES+1),b''),emit)
        except (OSError, http.client.HTTPException, ValueError) as error:
            raise StreamIncomplete(f"leitura interrompida ({type(error).__name__})") from None
    result['requested_model']=model_id
    return result


def complete_with_capacity_recovery(
    model_id, fallback_ids, messages, *, max_tokens=DEFAULT_PRIMARY_MAX_TOKENS
):
    """Use at most two free alternatives for confirmed capacity or empty output failures."""
    if isinstance(fallback_ids, str):
        fallback_ids = (fallback_ids,)
    routes = tuple(dict.fromkeys((model_id, *fallback_ids)))[:3]
    fallback_reason = None
    recovered_empty_output = False
    for index, route in enumerate(routes):
        options = {"max_tokens": 8192 if index else max_tokens, "bounded_reasoning": True}
        try:
            try:
                result = complete_free(route, messages, **options)
            except RateLimited as error:
                if index or error.source != MINUTE_LIMIT or error.retry_after is None:
                    raise
                time.sleep(error.retry_after)
                result = complete_free(route, messages, **options)
        except RateLimited as error:
            if error.source == UPSTREAM_LIMIT and index + 1 < len(routes):
                fallback_reason = fallback_reason or str(error)
                continue
            raise
        except EmptyOutputBudget:
            if recovered_empty_output or index + 1 == len(routes):
                raise
            recovered_empty_output = True
            fallback_reason = fallback_reason or EMPTY_OUTPUT_FALLBACK
            continue
        if index:
            result['primary_model'] = model_id
            result['capacity_fallback_reason'] = fallback_reason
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
