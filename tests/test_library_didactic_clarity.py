from autoshorts.library_build_loop_v1 import chain_messages
from autoshorts.library_didactic_clarity import for_model


CONTEXT = {
    "channel": "Fábrica Aberta",
    "targets": [
        {"id": "base", "size": [4.07, 0.251, 2.56]},
        {"id": "pistao", "size": [0.79, 1.469, 0.79]},
        {"id": "manometro", "size": [0.6, 0.878, 0.753]},
        {"id": "parafuso", "size": [0.05, 0.12, 0.05]},
    ],
}


def test_writer_gets_size_words_instead_of_scene_measurements():
    sent = for_model(CONTEXT)
    assert [t["porte"] for t in sent["targets"]] == ["grande", "médio", "médio", "pequeno"]
    assert all("size" not in t for t in sent["targets"])
    assert "1.469" not in str(sent)
    # The skeleton still reads the numbers from the original context.
    assert CONTEXT["targets"][1]["size"] == [0.79, 1.469, 0.79]


def test_build_chain_request_carries_no_scene_measurements():
    request = chain_messages(CONTEXT)[1]["content"]
    assert "1.469" not in request and "porte" in request


def test_context_without_sizes_is_left_alone():
    context = {"targets": [{"id": "a"}]}
    assert for_model(context) is context
