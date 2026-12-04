import pytest

from autoshorts.library_models_v1 import EditorialProofError, editorial_proof


def proof(camera, target):
    return {"answer": "A âncora solta um dente por vez.", "target": target, "camera": camera,
            "visible_change": "O dente fica preso, a âncora oscila e o dente avança."}


NATIVE = {"namespace": "K.MPRelojoariaV1", "targets": [{"id": "escapamento"}, {"id": "mostrador"}]}
EXPANDED = {"expanded_model_id": "mp-colheitadeira-v1.js@abc", "targets": [],
            "detail_targets_sampled": ["separador"], "wide_targets_sampled": ["separador", "esteira"]}


@pytest.mark.parametrize(("camera", "plan"), [
    ("detalhe", "detalhe"), ("detail", "detalhe"), ("detail_targets", "detalhe"),
    ("conjunto", "conjunto"), ("wide", "conjunto"), ("wide_targets", "conjunto"),
])
def test_director_proof_reads_the_list_name_as_its_camera(camera, plan):
    # The reserve model answers with the list name the prompt cites ("detail_targets para detalhe").
    assert editorial_proof(proof(camera, "escapamento"), NATIVE, None)["camera"] == plan
    assert editorial_proof(proof(camera, "separador"), EXPANDED, None)["camera"] == plan


def test_director_proof_still_needs_a_target_admitted_for_that_camera():
    with pytest.raises(EditorialProofError, match="not admitted"):
        editorial_proof(proof("detail_targets", "esteira"), EXPANDED, None)
    with pytest.raises(EditorialProofError, match="not admitted"):
        editorial_proof(proof("detail_targets", "chave"), NATIVE, None)
    with pytest.raises(EditorialProofError, match="not admitted"):
        editorial_proof(proof("close", "escapamento"), NATIVE, None)
