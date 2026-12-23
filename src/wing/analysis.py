"""Turns a list of detections into the numbers behind the plots."""

from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Literal

import numpy as np

from wing.storage import Detection

MOST_POINTS = 2000  # more dots than this only slow the plots down
MOST_HISTOGRAM_STEPS = 40
HISTOGRAM_STEP_SIZES = (5, 10, 20, 50, 100, 200)
FEWEST_FOR_TREND = 10

TimeUnit = Literal["hour", "day", "week"]


@dataclass(frozen=True)
class TimeBucket:
    start: datetime
    count: int


@dataclass(frozen=True)
class HistogramStep:
    from_hz: float
    to_hz: float
    count: int


@dataclass(frozen=True)
class Trend:
    """The straight line that fits best: frequency = at_zero + hz_per_degree * temperature."""

    hz_per_degree: float
    at_zero: float
    correlation: float
    """Pearson's r: 1 or -1 = all points on the line, 0 = no connection."""


@dataclass(frozen=True)
class Analysis:
    total: int
    per_day: float
    median_frequency: float | None
    busiest_hour: int | None
    time_unit: TimeUnit
    over_time: list[TimeBucket]
    by_hour: list[int]
    """Detections in each hour of the day, 0 to 23."""
    histogram: list[HistogramStep]
    by_temperature: list[tuple[float, float]]
    """Temperature (°C) and wing beat (Hz)."""
    temperature_trend: Trend | None
    by_time_of_day: list[tuple[float, float]]
    """Hour of the day (12.5 = half past twelve) and wing beat (Hz)."""


def analyse(detections: list[Detection], first_day: date, last_day: date) -> Analysis:
    frequencies = [d.frequency_hz for d in detections]
    hours = Counter(d.time.hour for d in detections)
    with_temperature = [
        (d.temperature_c, d.frequency_hz) for d in detections if d.temperature_c is not None
    ]
    days = (last_day - first_day).days + 1
    unit = _time_unit(days)
    return Analysis(
        total=len(detections),
        per_day=len(detections) / days,
        median_frequency=float(np.median(frequencies)) if frequencies else None,
        busiest_hour=hours.most_common(1)[0][0] if hours else None,
        time_unit=unit,
        over_time=_count_over_time(detections, first_day, last_day, unit),
        by_hour=[hours[hour] for hour in range(24)],
        histogram=_histogram(frequencies),
        by_temperature=_thin_out(with_temperature),
        temperature_trend=_trend(with_temperature),
        by_time_of_day=_thin_out(
            [(d.time.hour + d.time.minute / 60, d.frequency_hz) for d in detections]
        ),
    )


def _time_unit(days: int) -> TimeUnit:
    if days <= 3:
        return "hour"
    return "day" if days <= 100 else "week"


def _count_over_time(
    detections: list[Detection], first_day: date, last_day: date, unit: TimeUnit
) -> list[TimeBucket]:
    start = datetime.combine(first_day, time.min)
    end = datetime.combine(last_day, time.min) + timedelta(days=1)
    step = timedelta(**{f"{unit}s": 1})
    # The local time as it was recorded, so clock changes do not shift anything.
    counts = Counter((d.time.replace(tzinfo=None) - start) // step for d in detections)
    return [TimeBucket(start + i * step, counts[i]) for i in range(-((start - end) // step))]


def _histogram(frequencies: list[float]) -> list[HistogramStep]:
    if not frequencies:
        return []
    lowest, highest = min(frequencies), max(frequencies)
    size = next(
        (s for s in HISTOGRAM_STEP_SIZES if (highest - lowest) / s < MOST_HISTOGRAM_STEPS - 1),
        HISTOGRAM_STEP_SIZES[-1],
    )
    counts = Counter(int(f // size) for f in frequencies)
    return [
        HistogramStep(step * size, (step + 1) * size, counts[step])
        for step in range(int(lowest // size), int(highest // size) + 1)
    ]


def _trend(points: list[tuple[float, float]]) -> Trend | None:
    if len(points) < FEWEST_FOR_TREND:
        return None
    temperatures, frequencies = np.array(points).T
    if np.ptp(temperatures) == 0 or np.ptp(frequencies) == 0:
        return None
    slope, intercept = np.polyfit(temperatures, frequencies, 1)
    correlation = np.corrcoef(temperatures, frequencies)[0, 1]
    return Trend(float(slope), float(intercept), float(correlation))


def _thin_out(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """Keeps an evenly spread selection if there are too many points to draw."""
    every = -(-len(points) // MOST_POINTS) or 1
    return points[::every]
