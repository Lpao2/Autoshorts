"""Normalize Portuguese number spelling for QA, without changing caption timing."""

import re
import unicodedata

ONES = {
    "zero": 0,
    "um": 1,
    "uma": 1,
    "dois": 2,
    "duas": 2,
    "tres": 3,
    "quatro": 4,
    "cinco": 5,
    "seis": 6,
    "sete": 7,
    "oito": 8,
    "nove": 9,
    "dez": 10,
    "onze": 11,
    "doze": 12,
    "treze": 13,
    "quatorze": 14,
    "catorze": 14,
    "quinze": 15,
    "dezesseis": 16,
    "dezasseis": 16,
    "dezessete": 17,
    "dezoito": 18,
    "dezenove": 19,
}
TENS = {
    "vinte": 20,
    "trinta": 30,
    "quarenta": 40,
    "cinquenta": 50,
    "sessenta": 60,
    "setenta": 70,
    "oitenta": 80,
    "noventa": 90,
}
HUNDREDS = {
    "cento": 100,
    "duzentos": 200,
    "duzentas": 200,
    "trezentos": 300,
    "trezentas": 300,
    "quatrocentos": 400,
    "quatrocentas": 400,
    "quinhentos": 500,
    "quinhentas": 500,
    "seiscentos": 600,
    "seiscentas": 600,
    "setecentos": 700,
    "setecentas": 700,
    "oitocentos": 800,
    "oitocentas": 800,
    "novecentos": 900,
    "novecentas": 900,
}


# Conservative written/spoken equivalents. No synonyms or fuzzy matching.
EQUIVALENCE_VERSION = 7
CONTRACTIONS = {
    # Exact orthographic ASR variants; preserve timing sources for both spellings.
    "semieixo": ("semi", "eixo"),
    "semieixos": ("semi", "eixos"),
    # Acoustic homophones and the exact expansion already used by texto-voz.js.
    "porque": ("por", "que"),
    "rpm": ("rotacoes", "por", "minuto"),
    "pra": ("para",),
    "pras": ("para", "as"),
    "pro": ("para", "o"),
    "pros": ("para", "os"),
    "num": ("em", "um"),
    "numa": ("em", "uma"),
    "nuns": ("em", "uns"),
    "numas": ("em", "umas"),
    "pelo": ("por", "o"),
    "pela": ("por", "a"),
    "pelos": ("por", "os"),
    "pelas": ("por", "as"),
}


def raw_words(text):
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"\b(?:zigue[\s-]*zague|zig[\s-]*zag)\b", "ziguezague", text)
    return re.findall(r"[a-z0-9]+", text)


def units(items):
    """Canonical tokens with source indices; permits many-to-many alignment."""
    # Exact ASR word-boundary homophone; preserve source indices for captions.
    # Both sides canonicalize to the same tokens, without edit-distance guesses.
    tokens = []
    for index, item in enumerate(items):
        for raw in raw_words(item["text"]):
            expanded = CONTRACTIONS.get(raw, (raw,))
            for word in expanded:
                tokens.append({"text": word, "sources": [index]})

    merged = []
    i = 0
    while i < len(tokens):
        if i + 1 < len(tokens) and [t["text"] for t in tokens[i : i + 2]] == [
            "com",
            "ter",
        ]:
            merged.append(
                {
                    "text": "conter",
                    "sources": sorted(
                        set(tokens[i]["sources"] + tokens[i + 1]["sources"])
                    ),
                }
            )
            i += 2
        else:
            merged.append(tokens[i])
            i += 1
    tokens = merged

    def spoken_number(start):
        """Return the end index and numeric value of one conservative PT number."""
        word = tokens[start]["text"]
        if word == "cem":
            return start + 1, 100
        if word in HUNDREDS:
            value = HUNDREDS[word]
            if start + 2 < len(tokens) and tokens[start + 1]["text"] == "e":
                end, tail = spoken_number(start + 2)
                if end > start + 2 and 0 < tail < 100:
                    return end, value + tail
            return start + 1, value
        if word in TENS:
            value = TENS[word]
            if (
                start + 2 < len(tokens)
                and tokens[start + 1]["text"] == "e"
                and tokens[start + 2]["text"] in ONES
                and 1 <= ONES[tokens[start + 2]["text"]] <= 9
            ):
                return start + 3, value + ONES[tokens[start + 2]["text"]]
            return start + 1, value
        if word in ONES:
            return start + 1, ONES[word]
        return start, None

    result = []
    i = 0
    while i < len(tokens):
        item = tokens[i]
        word = item["text"]
        end, value = spoken_number(i)
        if end > i:
            result.append(
                {
                    "text": str(value),
                    "sources": sorted({s for t in tokens[i:end] for s in t["sources"]}),
                }
            )
            i = end
        else:
            result.append({**item, "text": str({**ONES, **TENS}.get(word, word))})
            i += 1
    return result


def words(text):
    return [item["text"] for item in units([{"text": text}])]
