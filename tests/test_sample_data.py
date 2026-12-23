from datetime import datetime, timedelta, timezone

from wing.analysis import analyse
from wing.sample_data import add_sample_data
from wing.storage import DetectionStore

NOW = datetime(2026, 6, 15, 12, 0, tzinfo=timezone(timedelta(hours=2)))


def test_fills_the_past_days_up_to_now(tmp_path):
    store = DetectionStore(tmp_path)

    count = add_sample_data(store, days=5, now=NOW, seed=1)

    found = store.find()
    assert len(found) == count > 100
    assert len({d.time.date() for d in found}) == 5
    assert found[-1].time <= NOW


def test_wing_beats_rise_with_temperature_within_one_species(tmp_path):
    store = DetectionStore(tmp_path)
    add_sample_data(store, days=14, now=NOW, seed=1)

    mosquitoes = store.find(min_hz=330)

    trend = analyse(mosquitoes, NOW.date(), NOW.date()).temperature_trend
    assert 2 < trend.hz_per_degree < 7
