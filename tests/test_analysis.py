from datetime import date, datetime, timedelta, timezone

import pytest

from wing.analysis import analyse
from wing.storage import Detection

VIENNA = timezone(timedelta(hours=1))
DAY = date(2026, 6, 1)


def detection(day=1, hour=12, frequency=230.0, temperature=20.0):
    time = datetime(2026, 6, day, hour, 30, tzinfo=VIENNA)
    return Detection("", time, frequency, 0.4, 0.9, 90, temperature, 1, None)


def test_no_detections():
    result = analyse([], DAY, DAY)

    assert result.total == 0
    assert result.median_frequency is None
    assert result.busiest_hour is None
    assert result.histogram == []
    assert result.temperature_trend is None


def test_summary_numbers():
    found = [detection(1, 9, 200), detection(1, 9, 210), detection(2, 20, 500)]

    result = analyse(found, date(2026, 6, 1), date(2026, 6, 2))

    assert result.total == 3
    assert result.per_day == 1.5
    assert result.median_frequency == 210
    assert result.busiest_hour == 9


def test_counts_every_hour_when_looking_at_a_few_days():
    result = analyse([detection(1, 9), detection(1, 9), detection(1, 23)], DAY, DAY)

    assert result.time_unit == "hour"
    assert len(result.over_time) == 24
    assert result.over_time[9].start == datetime(2026, 6, 1, 9)
    assert [bucket.count for bucket in result.over_time if bucket.count] == [2, 1]


def test_counts_every_day_when_looking_at_weeks_and_shows_empty_days():
    result = analyse([detection(1), detection(3), detection(3)], DAY, date(2026, 6, 10))

    assert result.time_unit == "day"
    assert [bucket.count for bucket in result.over_time] == [1, 0, 2, 0, 0, 0, 0, 0, 0, 0]


def test_counts_every_week_when_looking_at_a_long_time():
    result = analyse([detection(1), detection(9)], DAY, date(2026, 12, 31))

    assert result.time_unit == "week"
    assert [bucket.count for bucket in result.over_time[:3]] == [1, 1, 0]
    assert sum(bucket.count for bucket in result.over_time) == 2


def test_counts_by_hour_of_day_over_all_days():
    result = analyse([detection(1, 5), detection(2, 5), detection(3, 22)], DAY, date(2026, 6, 3))

    assert len(result.by_hour) == 24
    assert (result.by_hour[5], result.by_hour[22], sum(result.by_hour)) == (2, 1, 3)


def test_histogram_contains_every_detection_in_even_steps():
    found = [detection(frequency=f) for f in (101, 109, 111, 199.9, 450)]

    result = analyse(found, DAY, DAY)

    assert sum(step.count for step in result.histogram) == 5
    widths = {step.to_hz - step.from_hz for step in result.histogram}
    assert widths == {10}
    first = result.histogram[0]
    assert (first.from_hz, first.count) == (100, 2)


def test_finds_the_trend_between_temperature_and_wing_beat():
    found = [detection(temperature=t, frequency=200 + 4 * t) for t in range(10, 30)]

    trend = analyse(found, DAY, DAY).temperature_trend

    assert trend.hz_per_degree == pytest.approx(4)
    assert trend.at_zero == pytest.approx(200)
    assert trend.correlation == pytest.approx(1)


@pytest.mark.parametrize(
    "temperatures", [[None] * 20, [20.0] * 20, [18.0, 22.0]], ids=["none", "constant", "too few"]
)
def test_no_trend_without_enough_different_temperatures(temperatures):
    found = [detection(temperature=t, frequency=200 + i) for i, t in enumerate(temperatures)]

    assert analyse(found, DAY, DAY).temperature_trend is None


def test_points_pair_the_wing_beat_with_temperature_and_time_of_day():
    result = analyse([detection(hour=12, frequency=230, temperature=20)], DAY, DAY)

    assert result.by_temperature == [(20, 230)]
    assert result.by_time_of_day == [(12.5, 230)]


def test_limits_the_number_of_points_but_not_the_totals():
    found = [detection(frequency=100 + i % 300) for i in range(5000)]

    result = analyse(found, DAY, DAY)

    assert len(result.by_time_of_day) <= 2000
    assert result.total == 5000
