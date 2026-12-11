"""Normaliza números e unidades para narração em português brasileiro."""

import re
import unicodedata
from dataclasses import dataclass


_UNIDADES = (
    "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito",
    "nove", "dez", "onze", "doze", "treze", "catorze", "quinze", "dezesseis",
    "dezessete", "dezoito", "dezenove",
)
_DEZENAS = ("", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta",
            "setenta", "oitenta", "noventa")
_CENTENAS = ("", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos",
             "seiscentos", "setecentos", "oitocentos", "novecentos")
_ESCALAS = (("", ""), ("mil", "mil"), ("milhão", "milhões"), ("bilhão", "bilhões"))

_ORDINAIS = (
    ("", "primeiro", "segundo", "terceiro", "quarto", "quinto", "sexto", "sétimo",
     "oitavo", "nono"),
    ("", "décimo", "vigésimo", "trigésimo", "quadragésimo", "quinquagésimo",
     "sexagésimo", "septuagésimo", "octogésimo", "nonagésimo"),
    ("", "centésimo", "ducentésimo", "tricentésimo", "quadringentésimo",
     "quingentésimo", "sexcentésimo", "septingentésimo", "octingentésimo",
     "nongentésimo"),
)
_DENOMINADORES = {
    "2": "meio", "3": "terço", "4": "quarto", "5": "quinto", "6": "sexto",
    "7": "sétimo", "8": "oitavo", "9": "nono", "10": "décimo",
}
_SINAIS = {"+": "mais", "-": "menos", "−": "menos", "±": "mais ou menos"}


@dataclass(frozen=True)
class _Medida:
    singular: str
    plural: str
    feminina: bool = False


_MEDIDAS = {
    "mm": _Medida("milímetro", "milímetros"),
    "cm": _Medida("centímetro", "centímetros"),
    "m": _Medida("metro", "metros"),
    "km": _Medida("quilômetro", "quilômetros"),
    "m²": _Medida("metro quadrado", "metros quadrados"),
    "m³": _Medida("metro cúbico", "metros cúbicos"),
    "g": _Medida("grama", "gramas"),
    "kg": _Medida("quilo", "quilos"),
    "t": _Medida("tonelada", "toneladas", True),
    "ml": _Medida("mililitro", "mililitros"),
    "l": _Medida("litro", "litros"),
    "W": _Medida("watt", "watts"),
    "kW": _Medida("quilowatt", "quilowatts"),
    "MW": _Medida("megawatt", "megawatts"),
    "kWh": _Medida("quilowatt-hora", "quilowatts-hora"),
    "V": _Medida("volt", "volts"),
    "A": _Medida("ampere", "amperes"),
    "Hz": _Medida("hertz", "hertz"),
    "rpm": _Medida("rotação por minuto", "rotações por minuto", True),
    "km/h": _Medida("quilômetro por hora", "quilômetros por hora"),
    "m/s": _Medida("metro por segundo", "metros por segundo"),
    "h": _Medida("hora", "horas", True),
    "min": _Medida("minuto", "minutos"),
    "s": _Medida("segundo", "segundos"),
    "bar": _Medida("bar", "bares"),
    "psi": _Medida("libra por polegada quadrada", "libras por polegada quadrada", True),
    "cv": _Medida("cavalo-vapor", "cavalos-vapor"),
    "hp": _Medida("cavalo de potência", "cavalos de potência"),
    "kPa": _Medida("quilopascal", "quilopascais"),
    "L/min": _Medida("litro por minuto", "litros por minuto"),
    "mg/L": _Medida("miligrama por litro", "miligramas por litro"),
    "°": _Medida("grau", "graus"),
}
_MEDIDAS.update({"L": _MEDIDAS["l"], "mL": _MEDIDAS["ml"], "l/min": _MEDIDAS["L/min"]})

_FEMININOS = frozenset("""
    água agulha alavanca alta altura amplitude arruela asa base bateria biela boca
    bucha caixa câmera camisa camada carga carcaça célula chave chapa correia corrente
    coisa coluna concha curva descarga diminuição distância dimensão dose dobra dupla
    engrenagem entrada escada esfera espada espessura espiga estação esteira etapa
    fábrica faixa fatia ferramenta fita flange flecha folha fonte força forma fração
    frequência gota grade grua guia haste hélice hora junta janela lâmina lata largura
    lente libra linha lixa luz luzes mão mãos máquina manivela margem massa medida mesa mola moeda
    montagem morte muda noite obra onda ordem pá página parede parte passagem peça
    pedra pele pessoa pilha pinça pista placa planta polia ponte ponta porta pressão
    profundidade queda rede régua renda roda rosca rotação rótula saca saída semente serra série
    superfície tampa tarde taxa tela tomada tonelada torre trena trava turbina unidade
    válvula variação vazão vazões velocidade vedação vez vezes vida visita volta voz vozes xícara
""".split())
_MASCULINOS_OU_OUTRAS_PALAVRAS = frozenset("""
    a agora ainda alerta cada calção calções cinema clima cometa começa coração
    corações da dá deixa delta dia diagrama dilema emblema enigma entra esquema
    essa esta fala falta fecha fica funciona gira grama idioma indica levará leva
    liga mapa miligrama mostra na nada nenhuma nessa nunca para passa pesa personagem
    personagens planeta poeta precisa problema programa puxa quilograma resta
    sobra sua tema termina tira toda toma trabalha troca usa vaza vibra vira
""".split())

_ESPACO = r"[^\S\r\n]"
_LITERAL = r"[0-9]+(?:[.,][0-9]+)*"
_MILHAR = re.compile(r"[1-9][0-9]{0,2}(?:\.[0-9]{3})+")
_PALAVRA_SEGUINTE = re.compile(rf"{_ESPACO}+([^\W\d_]+)")
_SIMBOLOS = "|".join(sorted(map(re.escape, _MEDIDAS), key=len, reverse=True))
_TOKEN = re.compile(rf"""
    (?<!\w)(?<!\w[./-])
    (?P<sinal>[+−±-])?(?P<primeiro>{_LITERAL})
    (?:
        h(?P<minutos>[0-9]{{2}})
      | /(?P<denominador>{_LITERAL}(?:/{_LITERAL})*)
      | (?P<ordinal>[ºª])
      | (?P<separador>{_ESPACO}+[aA]{_ESPACO}+|{_ESPACO}*-{_ESPACO}*)
        (?P<sinal_final>[+−±-])?(?P<ultimo>{_LITERAL})
    )?
    (?:
        (?P<espaco>{_ESPACO}*)
        (?P<sufixo>°{_ESPACO}*C|{_SIMBOLOS}|[%xX×]|(?<=\s)mil)
    )?
    (?!\w|[./-]\w|,[0-9])
""", re.VERBOSE)
_OUTRO_FATOR = re.compile(rf"{_ESPACO}*[+−±-]?{_LITERAL}(?!\w|[.,][0-9])")


def _ate_999(numero: int, feminino: bool) -> str:
    if numero == 100:
        return "cem"

    centenas, resto = divmod(numero, 100)
    partes = []
    if centenas:
        centena = _CENTENAS[centenas]
        if feminino and centenas >= 2:
            centena = centena[:-2] + "as"
        partes.append(centena)

    if resto >= 20:
        dezenas, resto = divmod(resto, 10)
        partes.append(_DEZENAS[dezenas])
    if resto or not partes:
        if feminino and resto in (1, 2):
            partes.append("uma" if resto == 1 else "duas")
        else:
            partes.append(_UNIDADES[resto])
    return " e ".join(partes)


def _cardinal(numero: int, feminino: bool = False) -> str:
    if numero == 0:
        return "zero"

    partes = []
    for escala, (singular, plural) in enumerate(_ESCALAS):
        numero, grupo = divmod(numero, 1000)
        if grupo == 0:
            continue
        if escala == 1 and grupo == 1:
            palavras = "mil"
        else:
            palavras = _ate_999(grupo, feminino and escala < 2)
            if escala:
                palavras += " " + (singular if grupo == 1 else plural)
        partes.append((grupo, palavras))

    ultimo, palavras = partes[0]
    anteriores = " ".join(palavras for _, palavras in reversed(partes[1:]))
    if not anteriores:
        return palavras
    conjuncao = " e " if ultimo < 100 or ultimo % 100 == 0 else " "
    return anteriores + conjuncao + palavras


@dataclass(frozen=True)
class _Numero:
    inteiro: int
    decimais: str = ""
    sinal: str = ""

    @classmethod
    def ler(cls, literal: str, sinal: str = "") -> "_Numero | None":
        inteiro, virgula, decimais = literal.partition(",")
        if "." in inteiro:
            if _MILHAR.fullmatch(inteiro):
                inteiro = inteiro.replace(".", "")
            elif not virgula:
                inteiro, _, decimais = inteiro.partition(".")

        inteiro = inteiro.lstrip("0") or "0"
        if not inteiro.isdigit() or len(inteiro) > 12:
            return None
        if decimais and not decimais.isdigit():
            return None
        return cls(int(inteiro), decimais, sinal)

    @property
    def singular(self) -> bool:
        return self.inteiro == 1 and not self.decimais.strip("0")

    def fala(self, feminino: bool) -> str:
        palavras = _cardinal(self.inteiro, feminino)
        if self.decimais:
            palavras += " vírgula " + " ".join(_UNIDADES[int(d)] for d in self.decimais)
        if self.sinal:
            palavras = _SINAIS[self.sinal] + " " + palavras
        return palavras


def _feminino_seguinte(texto: str, posicao: int) -> bool:
    seguinte = _PALAVRA_SEGUINTE.match(texto, posicao)
    if not seguinte:
        return False
    palavra = unicodedata.normalize("NFC", seguinte[1].casefold())
    singular = palavra.removesuffix("s")
    if palavra in _FEMININOS or singular in _FEMININOS:
        return True
    if (palavra in _MASCULINOS_OU_OUTRAS_PALAVRAS
            or singular in _MASCULINOS_OU_OUTRAS_PALAVRAS
            or singular.endswith("ista")):
        return False
    return palavra.endswith(("a", "as", "ção", "ções", "são", "sões", "dade",
                             "dades", "agem", "agens", "tude", "tudes"))


def _ler_ordinal(numero: _Numero, marca: str) -> str | None:
    if numero.sinal or numero.decimais or not 1 <= numero.inteiro <= 999:
        return None
    algarismos = reversed(str(numero.inteiro))
    partes = [tabela[int(d)] for d, tabela in zip(algarismos, _ORDINAIS) if d != "0"]
    if marca == "ª":
        partes = [parte[:-1] + "a" for parte in partes]
    return " ".join(reversed(partes))


def _ler_horario(numero: _Numero, minutos: str) -> str | None:
    minuto = int(minutos)
    if numero.sinal or numero.decimais or numero.inteiro >= 24 or minuto >= 60:
        return None
    hora = numero.fala(feminino=True)
    if minuto == 0:
        return hora + (" hora" if numero.singular else " horas")
    return f"{hora} e {_cardinal(minuto)}"


def _ler_fracao(numero: _Numero, literal: str, feminino: bool, tem_medida: bool) -> str | None:
    parte = _DENOMINADORES.get(literal)
    if numero.decimais or parte is None:
        return None
    if literal == "2" and numero.singular and (feminino or tem_medida):
        metade = "meia" if feminino else "meio"
        return f"{_SINAIS[numero.sinal]} {metade}" if numero.sinal else metade
    if not numero.singular:
        parte += "s"
    fala = numero.fala(feminino=False) + " " + parte
    return fala + " de" if tem_medida or feminino else fala


def _substituir(token: re.Match) -> str:
    numero = _Numero.ler(token["primeiro"], token["sinal"] or "")
    if numero is None:
        return token[0]

    sufixo = token["sufixo"] or ""
    celsius = sufixo.startswith("°") and sufixo.endswith("C")
    medida = _MEDIDAS.get("°" if celsius else sufixo)
    escala = sufixo in {"x", "X", "×"}
    dimensao = escala and _OUTRO_FATOR.match(token.string, token.end()) is not None
    if medida is not None:
        feminino = medida.feminina
    elif escala:
        feminino = not dimensao
    else:
        feminino = sufixo in {"", "mil"} and _feminino_seguinte(token.string, token.end())

    ultimo = numero
    separador = token["separador"]
    if separador:
        ultimo = _Numero.ler(token["ultimo"], token["sinal_final"] or "")
        if ultimo is None:
            return token[0]
        if "-" in separador:
            antes, depois = separador.split("-")
            separador = (antes or " ") + "a" + (depois or " ")
        fala = numero.fala(feminino) + separador + ultimo.fala(feminino)
    elif token["ordinal"] or token["minutos"]:
        if sufixo and not token["espaco"]:
            return token[0]
        if token["ordinal"]:
            fala = _ler_ordinal(numero, token["ordinal"])
        else:
            fala = _ler_horario(numero, token["minutos"])
        return fala + (token["espaco"] or "") + sufixo if fala is not None else token[0]
    elif token["denominador"]:
        if sufixo == "mil":
            return token[0]
        fala = _ler_fracao(numero, token["denominador"], feminino, medida is not None)
        if fala is None:
            return token[0]
    elif sufixo == "mil" and numero.inteiro == 1 and not numero.decimais:
        return f"{_SINAIS[numero.sinal]} mil" if numero.sinal else "mil"
    else:
        fala = numero.fala(feminino)

    if not sufixo:
        return fala
    espaco = token["espaco"] or " "
    if medida is not None:
        nome = medida.singular if ultimo.singular else medida.plural
        if token["denominador"]:
            nome = medida.singular
        elif ultimo.inteiro >= 1_000_000 and ultimo.inteiro % 1_000_000 == 0 and not ultimo.decimais:
            nome = "de " + nome
        if celsius:
            nome += (sufixo[1:-1] or " ") + "Celsius"
        return fala + espaco + nome
    if sufixo == "%":
        return fala + espaco + "por cento"
    if sufixo == "mil":
        return fala + espaco + sufixo
    if dimensao:
        return fala + espaco + "por"
    return fala + espaco + ("vez" if ultimo.singular else "vezes")


def por_extenso(texto: str) -> str:
    """Escreve números faláveis por extenso e preserva o texto ao redor."""
    return _TOKEN.sub(_substituir, texto)
