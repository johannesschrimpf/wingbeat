import base64
import io
import time
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from signals import RATE, passage, slow_insect
from wing import app as app_module
from wing.app import create_app
from wing.audio.source import AudioError
from wing.recorder import Recorder
from wing.settings import Settings

NOW = datetime.now().astimezone()


@pytest.fixture
def recorder(tmp_path):
    return Recorder(tmp_path, Settings(simulator_passages_per_minute=0))


@pytest.fixture
def client(recorder):
    with TestClient(create_app(recorder)) as client:
        yield client


def add(recorder, days_ago=0, frequency=230.0, with_recording=False):
    return recorder.store.add(
        time=NOW - timedelta(days=days_ago),
        frequency_hz=frequency,
        amplitude=0.4,
        clarity=0.9,
        duration_ms=100,
        temperature_c=20,
        gain=1,
        recording=(passage(frequency, 0.2), RATE) if with_recording else None,
    )


def wait_for(client, condition):
    for _ in range(200):
        if condition():
            return
        time.sleep(0.02)
    pytest.fail("did not happen in time")


def test_lists_detections_newest_first_in_pages(client, recorder):
    old, new = add(recorder, days_ago=1), add(recorder)

    everything = client.get("/api/detections").json()
    second_page = client.get("/api/detections", params={"limit": 1, "offset": 1}).json()

    assert everything["total"] == 2
    assert [d["id"] for d in everything["detections"]] == [new.id, old.id]
    assert second_page["total"] == 2
    assert [d["id"] for d in second_page["detections"]] == [old.id]


def test_filters_by_day_and_frequency(client, recorder):
    add(recorder, days_ago=3)
    add(recorder, frequency=450)
    wanted = add(recorder)

    found = client.get(
        "/api/detections",
        params={"first_day": NOW.date().isoformat(), "min_hz": 200, "max_hz": 300},
    ).json()

    assert [d["id"] for d in found["detections"]] == [wanted.id]


def test_detail_shows_waveform_and_spectrum(client, recorder):
    detection = add(recorder, with_recording=True)

    detail = client.get(f"/api/detections/{detection.id}").json()

    assert detail["detection"]["frequency_hz"] == 230
    strongest = max(detail["closeup"]["spectrum"], key=lambda point: point[1])
    assert strongest[0] == pytest.approx(230, abs=5)
    milliseconds = [point[0] for point in detail["closeup"]["waveform"]]
    assert milliseconds[0] == 0
    assert milliseconds[-1] == pytest.approx(100, abs=2)


def test_detail_of_a_slow_insect_shows_several_wingbeats(client, recorder):
    client.patch("/api/settings", json={"min_frequency": 2})
    detection = recorder.store.add(
        time=NOW,
        frequency_hz=8,
        amplitude=0.4,
        clarity=0.9,
        duration_ms=1000,
        temperature_c=20,
        gain=1,
        recording=(slow_insect(8, 1), RATE),
    )

    shown = client.get(f"/api/detections/{detection.id}").json()["closeup"]

    strongest = max(shown["spectrum"], key=lambda point: point[1])
    assert strongest[0] == pytest.approx(8, abs=1)
    assert shown["waveform"][-1][0] / 1000 * 8 > 4  # wing beats


def test_detail_without_recording(client, recorder):
    detection = add(recorder)

    assert client.get(f"/api/detections/{detection.id}").json()["closeup"] is None


def test_spectrogram_reaches_as_high_as_fits_or_as_possible(client, recorder):
    detection = add(recorder, frequency=60, with_recording=True)
    path = f"/api/detections/{detection.id}/spectrogram"

    fitting = client.get(path).json()
    full = client.get(path, params={"full": True}).json()

    assert (fitting["highest_hz"], full["highest_hz"]) == (1200, 5000)
    assert fitting["seconds"] == full["seconds"] == 0.2
    for shown in (fitting, full):
        assert len(base64.b64decode(shown["strengths"])) == shown["columns"] * shown["rows"]


def test_spectrogram_without_recording(client, recorder):
    response = client.get(f"/api/detections/{add(recorder).id}/spectrogram")

    assert (response.status_code, response.json()["code"]) == (404, "no_recording")


def test_downloads_the_recording(client, recorder):
    detection = add(recorder, with_recording=True)

    response = client.get(f"/api/detections/{detection.id}/recording")

    assert response.headers["content-type"] == "audio/wav"
    assert response.content.startswith(b"RIFF")


def test_deletes_a_detection(client, recorder):
    detection = add(recorder)

    assert client.delete(f"/api/detections/{detection.id}").status_code == 204
    assert client.get("/api/detections").json()["total"] == 0
    assert client.delete(f"/api/detections/{detection.id}").status_code == 404


def test_unknown_detection_is_not_found(client):
    response = client.get("/api/detections/20260101-000000-000")
    assert response.status_code == 404
    assert response.json() == {
        "detail": "This detection does not exist any more.",
        "code": "detection_gone",
        "values": {},
    }
    assert client.get("/api/detections/20260101-000000-000/recording").status_code == 404


def test_exports_the_filtered_detections(client, recorder):
    add(recorder, frequency=450)
    add(recorder)

    csv = client.get("/api/export.csv", params={"max_hz": 300})
    excel = client.get("/api/export.xlsx", params={"max_hz": 300})

    assert len(csv.text.splitlines()) == 2
    assert "attachment" in csv.headers["content-disposition"]
    assert load_workbook(io.BytesIO(excel.content)).active.max_row == 2
    assert ".xlsx" in excel.headers["content-disposition"]


def test_analysis_without_dates_covers_everything_so_far(client, recorder):
    add(recorder, days_ago=9)
    add(recorder)

    result = client.get("/api/analysis").json()

    assert result["total"] == 2
    assert result["time_unit"] == "day"
    assert len(result["over_time"]) == 10


def test_changes_one_setting_and_keeps_the_others(client, recorder):
    response = client.patch("/api/settings", json={"gain": 5})

    assert response.json()["gain"] == 5
    assert client.get("/api/settings").json()["simulator_passages_per_minute"] == 0
    assert recorder.settings.gain == 5


@pytest.mark.parametrize(
    ("change", "message", "code", "values"),
    [
        (
            {"min_frequency": 900, "max_frequency": 300},
            "lowest wing beat must be below",
            "lowest_above_highest",
            {},
        ),
        ({"gain": 1000}, "gain", "too_large", {"setting": "gain", "limit": 100}),
        ({"gain": 0}, "gain", "too_small", {"setting": "gain", "limit": 0.1}),
        ({"gain": "loud"}, "gain", "invalid_setting", {"setting": "gain"}),
        ({"nonsense": 1}, "nonsense", "unknown_setting", {"setting": "nonsense"}),
    ],
)
def test_explains_settings_that_make_no_sense(client, recorder, change, message, code, values):
    before = recorder.settings

    response = client.patch("/api/settings", json=change)

    assert response.status_code == 422
    assert message in response.json()["detail"]
    assert (response.json()["code"], response.json()["values"]) == (code, values)
    assert recorder.settings == before


def test_lists_sound_cards(client, monkeypatch):
    monkeypatch.setattr(app_module, "list_input_devices", lambda: ["USB Audio"])

    assert client.get("/api/devices").json() == ["USB Audio"]


def test_live_stream_delivers_levels_status_and_detections(client, recorder):
    wait_for(client, lambda: recorder.simulator)

    with client.websocket_connect("/api/live") as live:
        first = live.receive_json()
        client.post("/api/simulator/insect", json={"frequency": 230})
        detections = []
        while not detections:
            message = live.receive_json()
            detections = message["detections"]

    assert first["status"]["state"] in ("starting", "listening")
    assert detections[0]["detection"]["frequency_hz"] == pytest.approx(230, rel=0.02)
    assert detections[0]["at"] < message["position"]


def test_live_stream_delivers_the_raw_signal_with_every_level(client, recorder):
    wait_for(client, lambda: recorder.live.position > 0)

    with client.websocket_connect("/api/live") as live:
        message = live.receive_json()

    assert len(message["raw_low"]) == len(message["raw_high"]) == len(message["levels"]) > 0
    assert min(message["raw_low"]) < 0 < max(message["raw_high"])


def test_live_stream_says_why_a_signal_was_ignored(client, recorder):
    wait_for(client, lambda: recorder.simulator)
    client.post("/api/simulator/knock")
    wait_for(client, lambda: recorder.status().last_ignored)

    with client.websocket_connect("/api/live") as live:
        message = live.receive_json()

    (ignored,) = message["status"]["last_ignored"]
    assert ignored["reason"] in ("irregular", "no_wingbeat")  # not every knock is the same
    assert 0 <= ignored["at"] < message["position"]
    assert datetime.fromisoformat(ignored["time"]) - NOW < timedelta(minutes=5)
    assert message["detections"] == []


def test_simulator_can_knock(client, recorder):
    wait_for(client, lambda: recorder.simulator)

    client.post("/api/simulator/knock")

    wait_for(client, lambda: recorder.status().ignored == 1)


def test_simulator_adds_sample_data(client):
    wait_for(client, lambda: client.get("/api/status").json()["state"] == "listening")

    added = client.post("/api/simulator/sample-data", json={"days": 3}).json()["added"]

    assert added == client.get("/api/detections").json()["total"] > 0


def test_simulator_controls_are_refused_while_a_sound_card_is_used(tmp_path):
    def no_card(settings):
        raise AudioError("not connected")

    recorder = Recorder(tmp_path, Settings(source="soundcard"), open_source=no_card)
    with TestClient(create_app(recorder)) as client:
        for path, body in (("insect", {"frequency": 230}), ("knock", {}), ("sample-data", {})):
            response = client.post(f"/api/simulator/{path}", json=body)
            assert (response.status_code, response.json()["code"]) == (409, "simulator_off")
        assert client.get("/api/detections").json()["total"] == 0


def test_lists_the_simulated_species(client):
    species = client.get("/api/simulator/species").json()

    assert {"name": "Honeybee", "frequency": 230} in species
