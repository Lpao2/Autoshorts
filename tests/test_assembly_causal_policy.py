import copy
import pytest
from autoshorts.assembly_policy import validate
from test_assembly_policy import fixture


def test_required_machine_causality():
    script=fixture()
    del script['montagemGuiada']['causalChecks']
    with pytest.raises(ValueError,match='causalChecks'):
        validate(script,required=True)
    spec=script['montagemGuiada']
    spec['causalChecks']=[{
      'id':'giro_eixo','object_id':'eixo_observavel',
      'observable':'rotation','requires':['motor']}]
    assert validate(script,required=True)==spec
    bad=copy.deepcopy(script)
    bad['montagemGuiada']['causalChecks'][0]['requires']=['nao_existe']
    with pytest.raises(ValueError,match='causal'):
        validate(bad,required=True)
    bad=copy.deepcopy(script)
    bad['montagemGuiada']['causalChecks'][0]['observable']='inventado'
    with pytest.raises(ValueError,match='causal'):
        validate(bad,required=True)


def test_legacy_without_causal_check_is_not_rejected():
    script=fixture()
    del script['montagemGuiada']['causalChecks']
    assert validate(script,required=False)
