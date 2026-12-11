import pytest

from autoshorts.library_spoken_numbers_v1 import por_extenso


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        ("", ""),
        ("A peça já está aí.\n— Certo!", "A peça já está aí.\n— Certo!"),
        ("0, 14, 16, 17 e 19.", "zero, catorze, dezesseis, dezessete e dezenove."),
        ("100 e 101", "cem e cento e um"),
        ("1000; 1.001; 1.500; 1500", "mil; mil e um; mil e quinhentos; mil e quinhentos"),
        ("2.000.000", "dois milhões"),
        ("2.001.003.105", "dois bilhões um milhão três mil cento e cinco"),
        ("999.000.000.000", "novecentos e noventa e nove bilhões"),
        ("1.000.000.000.000", "1.000.000.000.000"),
        ("Em 1969, foi assim.", "Em mil novecentos e sessenta e nove, foi assim."),
        ("2 pás, 200 peças, 1 hora e 2 motores", "duas pás, duzentas peças, uma hora e dois motores"),
        ("202 chaves e 221 válvulas", "duzentas e duas chaves e duzentas e vinte e uma válvulas"),
        ("2.002 peças e 200.000 peças", "duas mil e duas peças e duzentas mil peças"),
        ("1 mil pessoas e 2 mil placas", "mil pessoas e duas mil placas"),
        ("200 milhões de peças", "duzentos milhões de peças"),
        ("1 câmera, 2 mãos e 2 vozes", "uma câmera, duas mãos e duas vozes"),
        ("2 gaiolas e 2 amplitudes", "duas gaiolas e duas amplitudes"),
        ("2 dias, 2 problemas, 2 gramas e 2 calções", "dois dias, dois problemas, dois gramas e dois calções"),
        ("1 sensor, 2 artistas e 2 zorks", "um sensor, dois artistas e dois zorks"),
        ("1,5 e 0.5", "um vírgula cinco e zero vírgula cinco"),
        ("0,005; 4,80; 1.500,02", "zero vírgula zero zero cinco; quatro vírgula oito zero; mil e quinhentos vírgula zero dois"),
        ("-1,5 m e +2 °C", "menos um vírgula cinco metros e mais dois graus Celsius"),
        ("0,5 mm e 2,5 km", "zero vírgula cinco milímetros e dois vírgula cinco quilômetros"),
        ("1,0 kg", "um vírgula zero quilo"),
        ("88%, 2,5% e 1 %", "oitenta e oito por cento, dois vírgula cinco por cento e um por cento"),
        ("90° e 25 °C", "noventa graus e vinte e cinco graus Celsius"),
        ("1° e 1 ° C", "um grau e um grau Celsius"),
        ("3x, 10 vezes, 400x mais", "três vezes, dez vezes, quatrocentas vezes mais"),
        ("1x, 2X e 21×", "uma vez, duas vezes e vinte e uma vezes"),
        ("2 vezes e 2 x 3 m", "duas vezes e dois por três metros"),
        ("1º, 1ª, 2º e 21ª", "primeiro, primeira, segundo e vigésima primeira"),
        ("105º e 203ª", "centésimo quinto e ducentésima terceira"),
        ("14h30 e 01h05", "catorze e trinta e uma e cinco"),
        ("00h00, 01h00 e 15h00", "zero horas, uma hora e quinze horas"),
        ("14h75; 25h30; 14h305", "14h75; 25h30; 14h305"),
        ("3 a 5, 3-5 minutos", "três a cinco, três a cinco minutos"),
        ("2  -\t21 horas", "duas  a\tvinte e uma horas"),
        ("2 A\t5 t", "duas A\tcinco toneladas"),
        ("1,5-2,5 km", "um vírgula cinco a dois vírgula cinco quilômetros"),
        ("1/2, 1/3, 3/4", "um meio, um terço, três quartos"),
        ("1/2 hora, 1/2 kg e 3/4 h", "meia hora, meio quilo e três quartos de hora"),
        ("M033, R2-D2, COVID-19, A4, 3D e BR-101.", "M033, R2-D2, COVID-19, A4, 3D e BR-101."),
        ("M-033, V2.0, 3-D, 1920x1080 e HP-200", "M-033, V2.0, 3-D, 1920x1080 e HP-200"),
        ("11/12/2026, 2026-12-11 e 1.2.3", "11/12/2026, 2026-12-11 e 1.2.3"),
        ("‘2  m’ — (3mm)!\r\n\t4\tpeças.", "‘dois  metros’ — (três milímetros)!\r\n\tquatro\tpeças."),
        ("Separa 2—5; use 1 kg, depois 2kg.", "Separa dois—cinco; use um quilo, depois dois quilos."),
    ],
)
def test_por_extenso(entrada, esperado):
    assert por_extenso(entrada) == esperado


@pytest.mark.parametrize(
    ("simbolo", "singular", "plural"),
    [
        ("mm", "um milímetro", "dois milímetros"),
        ("cm", "um centímetro", "dois centímetros"),
        ("m", "um metro", "dois metros"),
        ("km", "um quilômetro", "dois quilômetros"),
        ("m²", "um metro quadrado", "dois metros quadrados"),
        ("m³", "um metro cúbico", "dois metros cúbicos"),
        ("g", "um grama", "dois gramas"),
        ("kg", "um quilo", "dois quilos"),
        ("t", "uma tonelada", "duas toneladas"),
        ("ml", "um mililitro", "dois mililitros"),
        ("mL", "um mililitro", "dois mililitros"),
        ("L", "um litro", "dois litros"),
        ("l", "um litro", "dois litros"),
        ("W", "um watt", "dois watts"),
        ("kW", "um quilowatt", "dois quilowatts"),
        ("MW", "um megawatt", "dois megawatts"),
        ("kWh", "um quilowatt-hora", "dois quilowatts-hora"),
        ("V", "um volt", "dois volts"),
        ("A", "um ampere", "dois amperes"),
        ("Hz", "um hertz", "dois hertz"),
        ("rpm", "uma rotação por minuto", "duas rotações por minuto"),
        ("km/h", "um quilômetro por hora", "dois quilômetros por hora"),
        ("m/s", "um metro por segundo", "dois metros por segundo"),
        ("h", "uma hora", "duas horas"),
        ("min", "um minuto", "dois minutos"),
        ("s", "um segundo", "dois segundos"),
        ("bar", "um bar", "dois bares"),
        ("psi", "uma libra por polegada quadrada", "duas libras por polegada quadrada"),
        ("cv", "um cavalo-vapor", "dois cavalos-vapor"),
        ("hp", "um cavalo de potência", "dois cavalos de potência"),
        ("mg/L", "um miligrama por litro", "dois miligramas por litro"),
    ],
)
def test_medidas(simbolo, singular, plural):
    assert por_extenso(f"1 {simbolo}") == singular
    assert por_extenso(f"2 {simbolo}") == plural


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        # 2026-12-02/biomecanica-em-foco-library-ai/plan-reviewed.json, shots[1]
        (
            "Quando você engole, as treze partículas deixam a boca e seguem pela primeira trajetória; "
            "o progresso vai de zero a 0.875, sem fragmentação física. A mandíbula só oscila de leve, "
            "e a etapa ainda não mudou.",
            "Quando você engole, as treze partículas deixam a boca e seguem pela primeira trajetória; "
            "o progresso vai de zero a zero vírgula oito sete cinco, sem fragmentação física. "
            "A mandíbula só oscila de leve, e a etapa ainda não mudou.",
        ),
        # 2026-12-02/canos-e-fluxos-library-ai/plan-reviewed.json, shots[1]
        (
            "Nesta carcaça, nada se move por fora. Com 12 L/min, o filtro limpo marca 4 kPa de perda "
            "de carga. Guarde esse número.",
            "Nesta carcaça, nada se move por fora. Com doze litros por minuto, o filtro limpo marca "
            "quatro quilopascais de perda de carga. Guarde esse número.",
        ),
        # 2026-12-03/campo-em-camadas-18h-library-ai/plan-reviewed.json, shots[0]
        (
            "1 hectare com 18 cm entre sementes e 45 cm entre linhas dá 123.456 sementes; "
            "se o disco falha uma em cada quatro, você perde mais de 30 mil e ainda pisa nelas "
            "no seu próprio campo?",
            "um hectare com dezoito centímetros entre sementes e quarenta e cinco centímetros entre "
            "linhas dá cento e vinte e três mil quatrocentas e cinquenta e seis sementes; "
            "se o disco falha uma em cada quatro, você perde mais de trinta mil e ainda pisa nelas "
            "no seu próprio campo?",
        ),
        # 2026-12-03/campo-em-camadas-library-ai/plan-reviewed.json, shots[13]
        (
            "É por isso que o eixo mantém a água em movimento: ele leva as 2900 voltas até o rotor, "
            "que empurra a água do poço para o reservatório. Você montaria sem a carcaça?",
            "É por isso que o eixo mantém a água em movimento: ele leva as duas mil e novecentas "
            "voltas até o rotor, que empurra a água do poço para o reservatório. Você montaria "
            "sem a carcaça?",
        ),
        # 2026-12-03/voo-por-dentro-library-ai/plan-reviewed.json, shots[8]
        (
            "O aileron move a borda de fuga para um lado e faz a asa rolar na direção certa; "
            "ele tem 0,46 m de comprimento e desloca ±25°. Esse é o aileron.",
            "O aileron move a borda de fuga para um lado e faz a asa rolar na direção certa; "
            "ele tem zero vírgula quatro seis metros de comprimento e desloca mais ou menos "
            "vinte e cinco graus. Esse é o aileron.",
        ),
        # 2026-12-04/tropa-pixel-library-ai/plan-written.json, shots[6]
        (
            "Você monta firme o tabuleiro em degraus, com bordas amarelas e guarda-corpo, "
            "sobre o pivo; agora a folha existe e pode subir. O tabuleiro mede 2,4 x 0,5 x 1,8 m. "
            "Esse é o tabuleiro.",
            "Você monta firme o tabuleiro em degraus, com bordas amarelas e guarda-corpo, "
            "sobre o pivo; agora a folha existe e pode subir. O tabuleiro mede dois vírgula quatro "
            "por zero vírgula cinco por um vírgula oito metros. Esse é o tabuleiro.",
        ),
        # 2026-12-05/motor-aberto-library-ai/plan-written.json, shots[2]
        (
            "Então você encaixa o eixo de entrada atravessando a base e ligado à manivela. Agora "
            "a rotação entra na caixa. O manual usa 1500 rpm como exemplo. Esse é o eixo de entrada.",
            "Então você encaixa o eixo de entrada atravessando a base e ligado à manivela. Agora "
            "a rotação entra na caixa. O manual usa mil e quinhentas rotações por minuto como "
            "exemplo. Esse é o eixo de entrada.",
        ),
        # 2026-12-05/prato-limpo-library-ai/plan-written.json, shots[0]
        (
            "Você fecha a autoclave sem chama: o ponteiro sobe de 90 a 3600 segundos.",
            "Você fecha a autoclave sem chama: o ponteiro sobe de noventa a três mil e seiscentos segundos.",
        ),
        # 2026-12-10/colheita-3d-library-ai/plan-reviewed.json, shots[15]
        (
            "Siga o canal Colheita 3D pra mais engenharia do campo.",
            "Siga o canal Colheita 3D pra mais engenharia do campo.",
        ),
    ],
)
def test_frases_reais_dos_roteiros(entrada, esperado):
    assert por_extenso(entrada) == esperado
