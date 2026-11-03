import fcntl
import json
from datetime import datetime

import pytest

from autoshorts import agenda


@pytest.fixture
def env(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    config = tmp_path / ".config/autoshorts"
    config.mkdir(parents=True)
    (config / "calendario.json").write_text(
        json.dumps(
            {
                "dias": {
                    "4": {"pacotes": ["P1"], "gerar_as": "07:00", "postar_as": "19:00"}
                }
            }
        )
    )
    (config / "pacotes.json").write_text(
        json.dumps({"P1": [{"tipo": "imagem"}, {"tipo": "video"}]})
    )
    monkeypatch.setattr(agenda, "notify_failure", lambda message: "UNAVAILABLE")
    calls = []
    monkeypatch.setattr(agenda, "execute", lambda cmd: calls.append(cmd) or 0)
    return tmp_path, config, calls


def sem_chat(calls):
    return [c for c in calls if c[0] != "chat"]


def at(clock="20:00", day="2026-11-04"):
    return datetime.fromisoformat(day + "T" + clock + ":00-03:00")


def queue(home, count=2):
    folder = home / "autoshorts-fila/01-test"
    folder.mkdir(parents=True, exist_ok=True)
    for i in range(count):
        (folder / f"{i}.mp4").write_bytes(b"fixture")
    (folder / "metadata.txt").write_text("not media")


def state(config):
    path = config / "agenda-estado.json"
    return json.loads(path.read_text()) if path.exists() else {}


def test_nothing_before_time(env):
    _, config, calls = env
    assert agenda.tick(at("06:59"), "01-test") == 0
    assert not sem_chat(calls) and not state(config)


def test_generate_without_posting(env):
    _, config, calls = env
    assert agenda.tick(at("08:00"), "01-test") == 0
    assert len(sem_chat(calls)) == 1
    assert calls[0][0].endswith("dia")
    assert calls[0][-5:] == ["--modelo", "01-test", "--data", "2026-11-04", "--estrito"]
    assert state(config)["01-test|2026-11-04|gerar"]["rc"] == 0



def test_failed_generation_prevents_publication_and_retry(env, monkeypatch):
    home, config, calls = env
    queue(home)
    monkeypatch.setattr(
        agenda, "execute", lambda cmd: calls.append(cmd) or (5 if cmd[0].endswith("dia") else 0)
    )
    for _ in range(agenda.TENTATIVAS):
        assert agenda.tick(at(), "01-test") == 1
    nomes = [c[0].rsplit("/", 1)[-1] for c in calls]
    assert nomes.count("dia") == agenda.TENTATIVAS
    assert "postar" not in nomes


def test_short_queue_blocks_publication(env):
    _, config, calls = env
    assert agenda.tick(at(), "01-test") == 1
    assert state(config)["01-test|2026-11-04|postar"]["error_code"] == "QUEUE_SHORT"
    assert not [c for c in calls if c[0] == "postar"]
    agenda.tick(at(), "01-test")
    assert not [c for c in calls if c[0] == "postar"]

def test_full_queue_publishes_once_across_three_ticks(env):
    home, config, calls = env
    queue(home)
    for _ in range(3):
        assert agenda.tick(at(), "01-test") == 0
    assert len(sem_chat(calls)) == 2
    assert sem_chat(calls)[1] == ["postar", "01-test", "--headless", "--nao-gerar"]
    assert all(v["status"] == "SUCCESS" for v in state(config).values())
    assert (config / "agenda-estado.json").stat().st_mode & 0o777 == 0o600
    assert not list(config.glob(".agenda-*.tmp"))



def test_post_failure_retries_until_limit(env, monkeypatch):
    home, config, calls = env
    queue(home)
    monkeypatch.setattr(
        agenda,
        "execute",
        lambda cmd: calls.append(cmd) or (6 if cmd[0] == "postar" else 0),
    )
    for _ in range(agenda.TENTATIVAS):
        agenda.tick(at(), "01-test")
    assert [c[0] for c in calls].count("postar") == agenda.TENTATIVAS
    assert state(config)["01-test|2026-11-04|postar"]["rc"] == 6

def test_simulation_does_not_execute_or_write_state(env, capsys):
    _, config, calls = env
    assert agenda.tick(at(), "01-test", sim=True) == 0
    assert not sem_chat(calls) and not state(config)
    out = capsys.readouterr().out
    assert "--estrito" in out and "postar 01-test --headless --nao-gerar" in out


def test_nonblocking_lock(env):
    _, config, calls = env
    with (config / "agenda.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        assert agenda.tick(at(), "01-test") == 4
    assert not sem_chat(calls)


def test_current_month_lookback_and_future(env):
    home, config, calls = env
    queue(home)
    rows = {
        str(i): {"pacotes": ["P1"], "gerar_as": "07:00", "postar_as": "23:00"}
        for i in [1, 2, 3, 4, 5, 6]
    }
    (config / "calendario.json").write_text(json.dumps({"dias": rows}))
    assert agenda.tick(at("08:00", day="2026-11-05"), "01-test", atras=3) == 0
    assert [cmd[-2] for cmd in calls if cmd[0] not in ("postar", "chat")] == [
        "2026-11-02",
        "2026-11-03",
        "2026-11-04",
        "2026-11-05",
    ]


def test_empty_packages_no_posting(env):
    _, config, calls = env
    (config / "calendario.json").write_text(
        json.dumps({"dias": {"4": {"pacotes": []}}})
    )
    assert agenda.tick(at(), "01-test") == 0
    assert not sem_chat(calls)



def test_crash_does_not_replay_generation(env):
    home, config, calls = env
    queue(home, 2)
    agenda.save_state(
        config / "agenda-estado.json",
        {"01-test|2026-11-04|gerar": {"status": "RUNNING", "rc": None}},
    )
    assert agenda.tick(at(), "01-test") == 0
    assert [c[0].rsplit("/", 1)[-1] for c in calls].count("dia") == 1
    assert state(config)["01-test|2026-11-04|gerar"]["status"] == "SUCCESS"


def test_fixed_timezone_and_status(env, capsys):
    _, config, calls = env
    assert agenda.main(["--modelo", "01-test", "--status"]) == 0
    assert not sem_chat(calls)
    assert agenda.TZ.utcoffset(datetime(2018, 12, 4)) == agenda.timedelta(hours=-3)
    # 09:59 UTC == 06:59 Brasília.
    assert (
        agenda.tick(datetime.fromisoformat("2026-11-04T09:59:00+00:00"), "01-test") == 0
    )
    assert not sem_chat(calls)


def test_executor_oserror_persisted(env, monkeypatch):
    _, config, _ = env

    def fail(cmd):
        raise FileNotFoundError("command")

    monkeypatch.setattr(agenda, "execute", fail)
    assert agenda.tick(at(), "01-test") == 1
    assert state(config)["01-test|2026-11-04|gerar"]["rc"] == 127


def test_atomic_replace_failure_preserves_previous_state(env, monkeypatch):
    _, config, _ = env
    path = config / "agenda-estado.json"
    agenda.save_state(path, {"old": {}})

    def fail(*args):
        raise OSError("fixture")

    monkeypatch.setattr(agenda.os, "replace", fail)
    with pytest.raises(OSError):
        agenda.save_state(path, {"new": {}})
    assert json.loads(path.read_text()) == {"old": {}}
    assert not list(config.glob(".agenda-*.tmp"))


def test_dia_sem_horario_nao_derruba_o_tick(env, monkeypatch):
    home, config, calls = env
    (config / "calendario.json").write_text(
        json.dumps(
            {
                "dias": {
                    "4": {"pacotes": ["P1"]},
                    "5": {
                        "pacotes": ["P1"],
                        "gerar_as": "07:00",
                        "postar_as": "19:00",
                    },
                }
            }
        )
    )
    agenda.tick(at("07:05", "2026-11-05"), "01-test")
    assert len(sem_chat(calls)) == 1


def test_busy_lock_logs_timestamp(env, capsys):
    _, config, calls = env
    with (config / "agenda.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        assert agenda.tick(at(), "01-test") == 4
    out = capsys.readouterr().out
    assert "2026-11-04T20:00:00-03:00" in out
    assert "outro tick" in out and "lock ocupado" in out
    assert not sem_chat(calls)


def test_empty_day_is_logged_every_tick(env, capsys):
    _, config, calls = env
    (config / "calendario.json").write_text(
        json.dumps({"dias": {"4": {"pacotes": []}}})
    )
    for _ in range(2):
        assert agenda.tick(at(), "01-test") == 0
    assert capsys.readouterr().out.count("sem postagem") == 2
    assert not sem_chat(calls)


def test_default_today_marks_missed_dates_and_explicit_catchup_preserves_success(env):
    home, config, calls = env
    queue(home)
    row = {"pacotes": ["P1"], "gerar_as": "07:00", "postar_as": "19:00"}
    (config / "calendario.json").write_text(json.dumps({"dias": {"3": row, "4": row}}))
    assert agenda.tick(at(), "01-test") == 0
    skipped = state(config)
    assert skipped["01-test|2026-11-03|gerar"]["status"] == "SKIPPED"
    assert "Fora da janela" in skipped["01-test|2026-11-03|gerar"]["reason"]
    assert len(sem_chat(calls)) == 2
    assert agenda.tick(at(), "01-test", atras=1) == 0
    assert len(sem_chat(calls)) == 4  # Only day 3 is recovered; day 4 remains SUCCESS.
    assert sem_chat(calls)[2][-2] == "2026-11-03"
    for _ in range(2):
        assert agenda.tick(at(), "01-test", atras=1) == 0
    assert len(sem_chat(calls)) == 4


def test_successful_post_never_regenerates_even_without_generation_record(env):
    _, config, calls = env
    agenda.save_state(
        config / "agenda-estado.json",
        {"01-test|2026-11-04|postar": {"status": "SUCCESS", "rc": 0}},
    )
    assert agenda.tick(at(), "01-test") == 0
    assert not sem_chat(calls)


def test_recovered_generation_at_14_waits_until_19(env, capsys):
    home, config, calls = env
    queue(home)
    assert agenda.tick(at("14:00"), "01-test") == 0
    assert len(sem_chat(calls)) == 1
    assert "aguardando publicação às 19:00" in capsys.readouterr().out
    assert agenda.tick(at("18:59"), "01-test") == 0
    assert len(sem_chat(calls)) == 1
    assert agenda.tick(at("19:00"), "01-test") == 0
    assert len(sem_chat(calls)) == 2 and sem_chat(calls)[-1][0] == "postar"


def test_future_clock_requires_simulation_and_cannot_pollute_state(env):
    _, config, calls = env
    before = state(config)
    with pytest.raises(SystemExit) as exc:
        agenda.main(["--modelo", "01-test", "--agora", "2026-12-04T20:00:00-03:00"])
    assert exc.value.code == 2
    assert state(config) == before and not calls
    assert (
        agenda.main(
            ["--modelo", "01-test", "--sim", "--agora", "2026-12-04T20:00:00-03:00"]
        )
        == 0
    )
    assert state(config) == before and not calls
    assert agenda.tick(at("14:00"), "01-test") == 0
    assert set(state(config)) == {"01-test|2026-11-04|gerar"}


def test_failed_stage_alert_is_persisted_once_and_visible_in_status(
    env, monkeypatch, capsys
):
    _, config, _ = env
    notifications = []
    monkeypatch.setattr(
        agenda,
        "notify_failure",
        lambda message: notifications.append(message) or "FAILED",
    )
    monkeypatch.setattr(agenda, "execute", lambda argv: 9)
    assert agenda.tick(at(), "01-test") == 1
    assert agenda.tick(at(), "01-test") == 1
    record = state(config)["01-test|2026-11-04|gerar"]
    assert "rc=9" in record["alerta"] and record["notificacao"] == "FAILED"
    assert len(notifications) >= 1
    assert agenda.main(["--modelo", "01-test", "--status"]) == 0
    assert "alerta" in capsys.readouterr().out


def test_queue_short_notifies_and_cannot_publish(env, monkeypatch):
    _, config, calls = env
    notifications = []
    monkeypatch.setattr(
        agenda,
        "notify_failure",
        lambda message: notifications.append(message) or "SENT",
    )
    assert agenda.tick(at(), "01-test") == 1
    record = state(config)["01-test|2026-11-04|postar"]
    assert record["error_code"] == "QUEUE_SHORT" and record["alerta"]
    assert notifications and len(sem_chat(calls)) == 1


def test_notify_is_optional_and_bounded(monkeypatch):
    monkeypatch.setattr(agenda.shutil, "which", lambda name: None)
    assert agenda.notify_failure("test") == "UNAVAILABLE"
    monkeypatch.setattr(agenda.shutil, "which", lambda name: "/fake/notify-send")
    seen = []

    def run(argv, **kwargs):
        seen.append((argv, kwargs))
        return type("Result", (), {"returncode": 0})()

    monkeypatch.setattr(agenda.subprocess, "run", run)
    assert agenda.notify_failure("test") == "SENT"
    assert seen[0][1]["timeout"] == 5


def test_falha_transitoria_retenta_ate_o_limite(env, monkeypatch):
    home, config, calls = env
    queue(home, 2)
    monkeypatch.setattr(agenda, "execute", lambda cmd: calls.append(cmd) or 1)
    agenda.tick(at("07:05"), "01-test")
    agenda.tick(at("07:10"), "01-test")
    agenda.tick(at("07:15"), "01-test")
    agenda.tick(at("07:20"), "01-test")
    assert sum(1 for c in calls if c[0].endswith("dia")) == agenda.TENTATIVAS


def test_chat_apos_post(env, monkeypatch):
    home, config, calls = env
    queue(home, 2)
    agenda.tick(at("19:05"), "01-test")
    nomes = [c[0].rsplit("/", 1)[-1] for c in calls]
    assert "postar" in nomes
    assert nomes[-1] == "chat"
    assert "--modelo" in calls[-1]


def test_chat_nao_repete(env, monkeypatch):
    home, config, calls = env
    queue(home, 2)
    agenda.tick(at("19:05"), "01-test")
    antes = len(calls)
    agenda.tick(at("19:10"), "01-test")
    assert len(calls) == antes


def test_chat_da_noite_no_horario(env, monkeypatch):
    home, config, calls = env
    queue(home, 2)
    dias = json.loads((config / "calendario.json").read_text())
    dias["dias"]["4"]["chat_as"] = "21:30"
    (config / "calendario.json").write_text(json.dumps(dias))
    agenda.tick(at("21:00"), "01-test")
    assert "01-test|2026-11-04|chat-post" in state(config)
    assert "01-test|2026-11-04|chat-noite" not in state(config)
    agenda.tick(at("21:35"), "01-test")
    assert "01-test|2026-11-04|chat-noite" in state(config)


def test_chat_nao_roda_antes_do_horario(env, monkeypatch):
    home, config, calls = env
    queue(home, 2)
    dias = json.loads((config / "calendario.json").read_text())
    dias["dias"]["4"]["chat_as"] = "21:30"
    (config / "calendario.json").write_text(json.dumps(dias))
    agenda.tick(at("19:05"), "01-test")
    nomes = [c[0].rsplit("/", 1)[-1] for c in calls]
    assert nomes.count("chat") == 1
