"""Shared actor presence and target callouts; fresh plans opt in by checkpoint."""
import json
from pathlib import Path
from autoshorts.library_archive import write_json

MARKER = 'presentation-v1.json'
ASSETS = Path(__file__).with_name('assets')

WRITING_CUES = (
    ' FALA E IMAGEM: antes de escrever cada explicação importante, escolha a peça que '
    'permite ver a causa e a ação que o modelo realmente realiza. Use detalhe para '
    'movimento pequeno e conjunto quando for preciso ver a ligação entre peças. '
    'Na cena que mostra a prova, marque em events a palavra exata e única que diz '
    'o que acontece. Faça a marcação quando a evidência entra na explicação, de '
    'preferência na primeira metade da fala. O label diz em poucas palavras o que '
    'a pessoa deve perceber. Use um event por mudança e mantenha o alvo da cena. '
    'Marque a mudança da peça na demonstração. A saudação, o convite ao like e '
    'uma analogia só falada podem seguir sem destaque mecânico. '
)
REVIEW_CUES = (
    ' Confira cada explicação central contra o alvo, o enquadramento e a ação admitida '
    'daquela cena. Um destaque precisa apontar para a peça que sustenta a fala, na '
    'palavra que introduz a mudança. Ajuste o alvo, a câmera ou a frase quando ela '
    'descrever uma ação invisível, um estado indisponível ou um detalhe pequeno num '
    'plano aberto. Preserve a ordem e os controles das demonstrações verificadas. '
)
EDITORIAL_CUES = (
    ' Faça a etiqueta dizer o que observar, em duas a cinco palavras, como PASTILHAS '
    'TOCAM O DISCO. Quando o manual confirmar uma medida ou relação, a etiqueta pode '
    'mostrá-la com a unidade. Marque a mudança na palavra em que ela fica visível. '
    'Se uma etapa começar com pergunta, marque o verbo da ação na resposta. '
)


def version(out):
    marker = Path(out) / MARKER if out is not None else None
    if marker and marker.is_file():
        value = json.loads(marker.read_text()).get('version')
        if value in (1, 2, 3):
            return value
    return 0


def prepare(out):
    out = Path(out)
    if (out / MARKER).exists():
        return version(out)
    if any(out.glob('writer-*.json')) or (out / 'plan-reviewed.json').exists():
        return 0
    from autoshorts.library_runtime_policy import settings

    value = 3 if settings().get('editorial_overlays') is True else 2
    write_json(out / MARKER, {'version': value})
    return value


def timed_cues(source, *, assembly_clock=False):
    start = source.index('  const terms=norm(displayTarget(s.target))')
    end = source.index('  if(cue&&', start)
    source = source[:start] + (
        '  const cue=s.cues.findLast(event=>event.inicio<=tc);\n'
    ) + source[end:]
    changes = (
        (' anchors.clear();', ' for(const s of segments)s.cues=window.AutoShortsSpokenCues.resolve(s,s.words)'
         '.filter(event=>event.inicio!==null);\n anchors.clear();'),
        ('&&dt>1&&dt<duration-.5', '&&dt<duration-.16'),
        ('caption.textContent=displayTarget(s.target).slice(0,32);', 'caption.textContent=cue.label;'),
    )
    for anchor, replacement in changes:
        if source.count(anchor) != 1:
            raise ValueError('Spoken cue presentation anchor changed')
        source = source.replace(anchor, replacement, 1)
    if assembly_clock:
        source = source.replace(
            " anchors.clear();",
            " for(const s of segments){\n"
            "  const at=window.AUTOSHORTS_ASSEMBLY_CUES?.[s.action];\n"
            "  if(Number.isFinite(at)&&s.cues.length===1)s.cues[0].inicio=at;\n"
            " }\n anchors.clear();",
            1,
        )
        source = source.replace(
            "CENA.objetosNarrativos?.[s.target]",
            "CENA.objetosNarrativos?.[window.AUTOSHORTS_ASSEMBLY_CONTACT?.[s.action] ?? s.target]",
        )
    return (ASSETS / 'library-spoken-cues.js').read_text() + '\n;\n' + source


def editorial_callouts(source):
    start = source.index(" const ns='http://www.w3.org/2000/svg';overlay=")
    end = source.index(' window.AUTOSHORTS_PRESENTATION_SETUP', start)
    source = source[:start] + (
        ' const construction=segments.filter(shot=>cfg.assemblySteps.includes(shot.action));\n'
        ' overlay=window.AutoShortsEditorialOverlays.mount(K,construction);\n'
    ) + source[end:]
    source = source.replace('segments=[],overlay,line,caption,previous=[]', 'segments=[],overlay,previous=[]', 1)
    hide = "restore();const result=oldFrame.apply(this,arguments);overlay.style.display='none';"
    if source.count(hide) != 1:
        raise ValueError('Editorial overlay frame anchor changed')
    source = source.replace(hide, 'restore();const result=oldFrame.apply(this,arguments);'
                            'const rewinding=overlay.frame(tc,cover);', 1)
    source = source.replace('CENA.capa=function(){', 'CENA.capa=function(){\n overlay.frame(0,true);', 1)
    start = source.index(' let arrow=false;')
    end = source.index(' actor?.g?.updateWorldMatrix(true,true);', start)
    source = source[:start] + """ let arrow=false;
 if(center&&!onActor&&!rewinding&&!cfg.focusShots.includes(s.id)){
  const cue=s.cues.findLast(event=>event.inicio<=tc+.16);
  if(cue){
   const next=s.cues.find(event=>event.inicio>cue.inicio);
   const limit=Math.min(s.end-.16,(next?.inicio??Infinity)-.16);
   arrow=overlay.callout(center.clone().project(K.camera),cue,tc,limit);
  }
 }
""" + source[end:]
    return (ASSETS / 'library-editorial-overlays.js').read_text() + '\n;\n' + source


def attach(value, baseline, *, suppress_arrow_shots=(), cover_portrait=False, presentation_version=1,
           assembly_clock=False, assembly_steps=()):
    source = (ASSETS / 'library-presentation-v1.js').read_text()
    if cover_portrait:
        from autoshorts.library_cover import portrait_source
        source = portrait_source(source, min(int(cover_portrait), 3))
    if value.get("presenterHookV1"):
        anchor = " const s=segments.find(s=>tc>=s.start&&tc<s.end);if(!s||cover)return result;"
        if source.count(anchor) != 1:
            raise ValueError("Presenter hook animation anchor changed")
        source = source.replace(
            anchor,
            " const segment=segments.find(s=>tc>=s.start&&tc<s.end);if(!segment||cover)return result;\n"
            " const hook=window.AUTOSHORTS_HOOK_FRAME;\n"
            " const s=hook?{...segment,camera:hook.camera,target:hook.target}:segment;",
            1,
        )
    if presentation_version >= 2:
        source = timed_cues(source, assembly_clock=assembly_clock)
        anchor = "  if(s.camera!=='cta'){"
        if baseline.count(anchor) != 1:
            raise ValueError('Spoken cue label anchor changed')
        baseline = baseline.replace(
            anchor,
            "  if(s.camera!=='cta'&&(!events.length||!['conjunto','detalhe'].includes(s.camera))){",
            1,
        )
    if presentation_version == 3:
        source = editorial_callouts(source)
    config = {'shots': value['shots'], 'native': value.get('native'), 'channelName': value.get('channelName'), 'focusShots': [e['shot_id'] for e in value.get('expandedEffects', []) if e.get('kind') == 'focus']}
    config["focusShots"].extend(suppress_arrow_shots)
    if presentation_version == 3:
        config['assemblySteps'] = list(assembly_steps)
    return baseline + '\n;\n' + source.replace('__PRESENTATION_CONFIG__', json.dumps(config, ensure_ascii=True))
