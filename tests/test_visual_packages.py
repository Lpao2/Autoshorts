import pytest

from autoshorts.visual_packages import guidance


def test_missing_visual_package_does_not_advertise_unavailable_api(tmp_path):
    assert guidance(tmp_path) == ""


def test_installed_package_has_compact_interface_and_source_identity(tmp_path):
    import hashlib

    source = tmp_path / "canal/pecas/mp-oficina-v1.js"
    source.parent.mkdir(parents=True)
    source.write_text("// locally installed package")
    text = guidance(tmp_path)
    assert hashlib.sha256(source.read_bytes()).hexdigest() in text
    assert "oficina.mecanismo.g.visible = false" in text
    assert len(text.encode()) < 4000


@pytest.mark.parametrize(
    ("topic", "channel", "expected"),
    [
        (
            "Como os ailerons fazem o avião fazer uma curva?",
            "Voo por Dentro",
            "estudio",
        ),
        (
            "Formação do bulbo úmido na irrigação por gotejamento",
            "Campo em Camadas",
            "fazenda",
        ),
        ("Por que a água da caixa chega à torneira?", "Casa em Corte", "casa"),
        ("Como a maquininha imprime comprovantes?", "Grana Clara", "escritorio"),
        ("Como o calor cozinha o alimento?", "Prato Limpo", "cozinha"),
        ("Como a viga distribui o peso?", "Estrutura Viva", "construcao"),
        ("Como o semáforo organiza o trânsito?", "Cidade por Dentro", "cidade"),
        ("Como o satélite se mantém em órbita?", "Voo por Dentro", "espaco"),
        ("Como as polias alteram a rotação?", "Motor Aberto", "oficina"),
    ],
)
def test_subject_selects_real_context_instead_of_universal_workshop(
    tmp_path, topic, channel, expected
):
    from autoshorts.visual_packages import selection

    selected = selection(tmp_path, topic, {"name": channel})
    assert selected["scenario"] == expected
    assert selected == selection(tmp_path, topic, {"name": channel})
    assert selected["package"] is None  # no uninstalled custom API advertised


def test_only_relevant_installed_package_contract_is_sent(tmp_path):
    from autoshorts.visual_packages import selection

    pieces = tmp_path / "canal/pecas"
    pieces.mkdir(parents=True)
    for name in ["oficina", "optica", "eletronica"]:
        (pieces / f"mp-{name}-v1.js").write_text("// installed")
    assert selection(tmp_path, "Refração da luz em uma lente")["package"] == "optica"
    optical = guidance(tmp_path, "Refração da luz em uma lente")
    assert "optica = K.MPOpticaV1.criar" in optical
    assert "oficina = K.MPOficinaV1.criar" not in optical
    farm = guidance(tmp_path, "Irrigação por gotejamento")
    assert "K.cenario('fazenda')" in farm
    assert "oficina = K.MPOficinaV1.criar" not in farm
    electronic = guidance(tmp_path, "Como funciona um resistor?")
    assert "lab=K.MPEletronicaV1.criar" in electronic
    assert selection(tmp_path, "Como um câmbio funciona?")["package"] == "oficina"


def test_channel_context_only_applies_when_subject_has_no_better_match(tmp_path):
    from autoshorts.visual_packages import selection

    assert (
        selection(tmp_path, "Um tema específico", {"name": "Colheita 3D"})["scenario"]
        == "fazenda"
    )
    assert (
        selection(tmp_path, "O eixo da Lua", {"name": "Canal desconhecido"})["scenario"]
        == "estudio"
    )
    assert (
        selection(tmp_path, "Como uma panela cozinha?", {"name": "Motor Aberto"})[
            "scenario"
        ]
        == "cozinha"
    )
