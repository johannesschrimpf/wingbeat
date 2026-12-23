import wave
from datetime import date, datetime, timedelta, timezone

import numpy as np
import pytest

from signals import RATE, tone
from wing.storage import DetectionStore

VIENNA = timezone(timedelta(hours=1))
NOON = datetime(2026, 12, 23, 12, 0, 0, 123_000, tzinfo=VIENNA)


@pytest.fixture
def store(tmp_path):
    return DetectionStore(tmp_path)


def add(store, time=NOON, frequency=230.0, **changes):
    values = dict(
        frequency_hz=frequency,
        amplitude=0.42,
        clarity=0.93,
        duration_ms=90.0,
        temperature_c=21.5,
        gain=2.0,
    )
    return store.add(time=time, **(values | changes))


def csv_file(store, day="2026-12-23"):
    return store.folder / "detections" / f"{day}.csv"


def test_detections_are_there_after_a_restart(store):
    added = add(store)

    assert DetectionStore(store.folder).find() == [added]


def test_keeps_time_zone_and_missing_temperature(store):
    add(store, temperature_c=None)

    found = DetectionStore(store.folder).find()[0]

    assert found.time == NOON
    assert found.time.utcoffset() == timedelta(hours=1)
    assert found.temperature_c is None


def test_writes_one_readable_file_per_day(store):
    add(store)
    add(store, NOON + timedelta(days=1))

    assert sorted(f.name for f in (store.folder / "detections").iterdir()) == [
        "2026-12-23.csv",
        "2026-12-24.csv",
    ]
    header, row = csv_file(store).read_text().splitlines()
    assert header == (
        "id,time,utc_offset,frequency_hz,amplitude,clarity,duration_ms,temperature_c,gain,recording"
    )
    assert (
        row == "20261223-120000-123,2026-12-23 12:00:00.123,+01:00,230.0,0.42,0.93,90.0,21.5,2.0,"
    )


def test_recording_is_a_playable_wav_file(store):
    audio = tone(230, 0.2, amplitude=0.5)

    detection = add(store, recording=(audio, RATE))

    path = store.recording_path(detection)
    assert path.name == "20261223-120000-123.wav"
    with wave.open(str(path)) as file:
        assert (file.getframerate(), file.getnchannels(), file.getsampwidth()) == (RATE, 1, 2)
        samples = np.frombuffer(file.readframes(file.getnframes()), dtype=np.int16) / 32768
    np.testing.assert_allclose(samples, audio, atol=1e-4)


def test_load_recording_returns_the_saved_audio(store):
    audio = tone(230, 0.2, amplitude=0.5)
    detection = add(store, recording=(audio, RATE))

    samples, rate = store.load_recording(detection)

    assert rate == RATE
    np.testing.assert_allclose(samples, audio, atol=1e-4)


def test_missing_recording_is_none(store):
    kept_without = add(store)
    deleted_by_hand = add(store, NOON + timedelta(seconds=1), recording=(tone(230, 0.1), RATE))
    store.recording_path(deleted_by_hand).unlink()

    assert store.load_recording(kept_without) is None
    assert store.load_recording(deleted_by_hand) is None


def test_two_detections_in_the_same_millisecond_are_both_kept(store):
    first, second = add(store), add(store, frequency=450.0)

    assert first.id != second.id
    assert [d.frequency_hz for d in DetectionStore(store.folder).find()] == [230.0, 450.0]


def test_finds_by_day_and_frequency_oldest_first(store):
    add(store, NOON + timedelta(days=2), 450.0)
    add(store, NOON, 230.0)
    add(store, NOON + timedelta(days=1), 180.0)

    def frequencies(**query):
        return [d.frequency_hz for d in store.find(**query)]

    assert frequencies() == [230.0, 180.0, 450.0]
    assert frequencies(first_day=date(2026, 12, 24)) == [180.0, 450.0]
    assert frequencies(last_day=date(2026, 12, 24)) == [230.0, 180.0]
    assert frequencies(min_hz=200, max_hz=300) == [230.0]


def test_deleting_removes_the_row_and_the_recording_only(store):
    gone = add(store, recording=(tone(230, 0.1), RATE))
    stays = add(store, NOON + timedelta(seconds=5), recording=(tone(450, 0.1), RATE))
    path = store.recording_path(gone)

    assert store.delete(gone.id) is True

    assert store.find() == [stays]
    assert not path.exists()
    assert store.recording_path(stays).exists()


def test_deleting_something_unknown_changes_nothing(store):
    add(store)

    assert store.delete("20261223-120000-999") is False
    assert store.delete("../../settings") is False
    assert len(store.find()) == 1


def test_get_returns_one_detection(store):
    detection = add(store)

    assert store.get(detection.id) == detection
    assert store.get("20261223-120000-999") is None
    assert store.get("nonsense") is None


def test_reads_a_file_that_was_edited_and_saved_with_a_german_excel(store):
    add(store)
    csv_file(store).write_text(
        "id;time;utc_offset;frequency_hz;amplitude;clarity;duration_ms;temperature_c;gain;recording\n"
        "20261223-120000-123;23.12.2026 12:00;+01:00;231,5;0,42;0,93;90;21,5;2;\n",
        encoding="utf-8-sig",
    )

    add(store, NOON + timedelta(seconds=1), 450.0)

    found = store.find()
    assert [d.frequency_hz for d in found] == [231.5, 450.0]
    assert found[0].time == NOON


def test_sees_changes_made_to_the_file_while_running(store):
    add(store)
    add(store, NOON + timedelta(seconds=1), 450.0)
    assert len(store.find()) == 2

    lines = csv_file(store).read_text().splitlines(keepends=True)
    csv_file(store).write_text("".join(lines[:2]))

    assert [d.frequency_hz for d in store.find()] == [230.0]


def test_a_damaged_row_is_skipped_but_never_thrown_away(store):
    first = add(store)
    with csv_file(store).open("a") as file:
        file.write("20261223-120001-000,half a ro\n")
    second = add(store, NOON + timedelta(seconds=2), 450.0)

    assert store.find() == [first, second]
    store.delete(first.id)
    assert "half a ro" in csv_file(store).read_text()


def test_a_row_cut_off_by_a_power_failure_does_not_swallow_the_next_one(store):
    first = add(store)
    with csv_file(store).open("a") as file:
        file.write("20261223-120001-000,2026-12")
    second = add(store, NOON + timedelta(seconds=2), 450.0)

    assert store.find() == [first, second]
