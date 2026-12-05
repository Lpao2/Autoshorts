"""Didactic clarity for the writer and the reviewer.

Human review of 2026-12-04: the cell video narrated the animation ("acompanhe a esfera zero", "o percurso sobe de
zero vírgula quatorze para zero vírgula quarenta e dois", "a base sustenta o conjunto") instead of teaching what
the cytoplasm, the Golgi apparatus and the mitochondria are; the press video quoted the piston's box height in the
scene as "1,469 m de curso"; the elevator kept the same camera on the same target for most of the video and the
presenter only appeared in the call to action.
"""

PORTE = (("grande", .5), ("médio", .18))

WRITING = (
    " CLAREZA DIDÁTICA: o público nunca estudou o assunto. "
    "Propósito: logo no começo (no gancho ou na cena seguinte), diga para que a máquina ou a estrutura serve e "
    "onde ela aparece na vida de quem assiste, ligando a um objeto ou a uma situação do dia a dia (o carro que "
    "leva à escola, o pão da padaria, a água da torneira); no fim, volte a essa situação. "
    "Na primeira vez que citar um termo que pouca gente conhece (por exemplo citoplasma, complexo de Golgi, "
    "mitocôndria, êmbolo, contrapeso, manômetro), diga na mesma frase ou na seguinte o que ele é e para que serve, "
    "em palavras simples e de preferência com uma comparação do dia a dia. "
    "Ensine como a coisa funciona de verdade; a maquete é a prova do que você explica, não o assunto. "
    "O manual e a animação limitam o que você diz que a cena mostra, não o que você ensina: explique a função real "
    "de cada parte com conhecimento escolar consolidado (por exemplo, o complexo de Golgi embala proteínas e as "
    "despacha em vesículas) e, quando a maquete simplificar, diga isso numa frase curta. "
    "Não narre posições, fases, contagens de peças ou valores da animação que não sejam uma grandeza real, nem a "
    "base ou o suporte da maquete, como se fossem parte do fenômeno. "
    "Números: cite só medidas reais do manual, arredondadas e numa unidade fácil de ouvir (de 25 a 90 centímetros, "
    "quase um metro e meio). O porte dos alvos descreve o tamanho na maquete e nunca vira medida falada. "
    "Cada frase traz uma informação nova; não use frases genéricas como \"o padrão fica evidente\", "
    "\"você vê o resultado\" ou \"simples assim\"."
)

# Only where the writer chooses the cameras (the build loop's skeleton fixes them).
FREE_CAMERAS = (
    " O apresentador faz parte da explicação: além da cena final, use ao menos uma cena ator no meio do vídeo, em que "
    "ele explica com palavras simples a ideia central ou um termo difícil. "
    "Varie o olhar: não repita a mesma camera com o mesmo target em mais de duas cenas seguidas e acompanhe a peça "
    "que se move."
)

REVIEW = (
    " Antes de devolver o plano, reescreva o que falhar nesta conferência: para que a máquina serve e onde ela "
    "aparece no dia a dia ficam claros no começo e voltam no fim; a fala ensina o que cada parte faz de "
    "verdade, e não só o que a maquete mostra; todo termo pouco conhecido explicado na primeira menção (o que é e "
    "para que serve); nenhuma medida tirada do porte, de coordenadas, de contagens ou de "
    "valores da animação; medidas reais do manual arredondadas numa unidade fácil; nenhuma frase genérica sem "
    "informação nova. Mantenha o total de palavras dentro do limite trocando enchimento por explicação."
)

REVIEW_FREE_CAMERAS = (
    " Se o apresentador só aparecer na abertura ou no CTA, transforme uma explicação central em cena ator. "
    "Se a mesma camera e o mesmo target se repetirem em mais de duas cenas seguidas, varie o plano ou o alvo "
    "admitido que mostra o que a fala explica."
)


def porte(targets):
    """Size words relative to the largest target, for the model; the numbers stay in the context."""
    sizes = {t["id"]: max(t.get("size") or [0]) for t in targets}
    largest = max(sizes.values(), default=0) or 1
    return [
        {**{k: v for k, v in t.items() if k != "size"},
         "porte": next((name for name, ratio in PORTE if sizes[t["id"]] >= ratio * largest), "pequeno")}
        for t in targets
    ]


def for_model(context):
    """Copy of the writer context without the scene sizes, which the writer read as real measurements."""
    if not isinstance(context.get("targets"), list) or not any("size" in t for t in context["targets"]):
        return context
    return {**context, "targets": porte(context["targets"])}
