import numpy as np
import pytest

from signals import RATE, noise, passage, sweep, tone
from wing.detection.frequency import _refine_peak, measure_wingbeat, spectrum


@pytest.mark.parametrize("frequency", [60, 110, 187, 233.5, 452, 610, 980])
def test_measures_frequency_of_a_short_passage(frequency):
    signal = passage(frequency, 0.1) + noise(0.1)

    wingbeat = measure_wingbeat(signal, RATE, 50, 1200)

    assert wingbeat.frequency == pytest.approx(frequency, rel=0.01)


def test_clear_wingbeat_has_high_clarity():
    signal = passage(230, 0.1) + noise(0.1)

    assert measure_wingbeat(signal, RATE, 50, 1200).clarity > 0.9


def test_clarity_of_a_short_passage_does_not_depend_on_where_in_the_beat_it_starts():
    starts = np.arange(0, 1, 0.1)

    wingbeats = [measure_wingbeat(sweep(64, 64, 0.05, start=s), RATE, 50, 1200) for s in starts]

    clarities = [wingbeat.clarity for wingbeat in wingbeats]
    assert min(clarities) > 0.59  # low, because it swells and fades within three beats
    assert max(clarities) - min(clarities) < 0.02


@pytest.mark.parametrize("frequency", [60, 150, 400])
def test_a_box_that_rings_and_fades_very_fast_has_low_clarity(frequency):
    beats = np.arange(int(0.1 * RATE)) * frequency / RATE
    ringing = np.sin(2 * np.pi * beats) * 0.25**beats  # a quarter is left after every beat

    assert measure_wingbeat(ringing, RATE, 50, 1200).clarity < 0.6


def test_reports_the_wingbeat_when_its_overtone_is_louder():
    signal = tone(200, 0.15, harmonics=(0.5, 1.0, 0.2))

    assert measure_wingbeat(signal, RATE, 50, 1200).frequency == pytest.approx(200, rel=0.01)


@pytest.mark.parametrize("seed", range(20))
def test_noise_has_low_clarity(seed):
    assert measure_wingbeat(noise(0.1, 0.3, seed=seed), RATE, 50, 1200).clarity < 0.5


def test_returns_nothing_when_too_short_to_contain_a_wingbeat():
    assert measure_wingbeat(tone(200, 0.004), RATE, 50, 1200) is None


def test_returns_nothing_for_silence():
    assert measure_wingbeat(np.zeros(RATE // 10), RATE, 50, 1200) is None


def test_spectrum_peaks_at_the_wingbeat_and_is_scaled_to_one():
    frequencies, strengths = spectrum(tone(300, 0.2), RATE, max_frequency=1000)

    assert frequencies[np.argmax(strengths)] == pytest.approx(300, abs=3)
    assert strengths.max() == pytest.approx(1.0)
    assert frequencies.max() <= 1000


@pytest.mark.parametrize("seed", range(20))
def test_a_slow_movement_has_no_clear_wingbeat(seed):
    bump = 0.5 * np.exp(-(np.linspace(-3, 3, int(0.2 * RATE)) ** 2))

    wingbeat = measure_wingbeat(bump + noise(0.2, 0.0015, seed=seed), RATE, 50, 1200)

    assert wingbeat is None or wingbeat.clarity < 0.5


def test_finds_the_wingbeat_when_the_body_shadow_is_stronger():
    shadow = 0.6 * np.hanning(int(0.1 * RATE))

    wingbeat = measure_wingbeat(passage(200, 0.1, 0.1) - shadow + noise(0.1), RATE, 50, 1200)

    assert wingbeat.frequency == pytest.approx(200, rel=0.03)
    assert wingbeat.clarity > 0.8


@pytest.mark.parametrize("frequency", [50, 50.2, 51, 1199.8, 1200])
def test_measures_wingbeats_at_the_limits_of_the_range(frequency):
    wingbeat = measure_wingbeat(tone(frequency, 0.3), RATE, 50, 1200)

    assert wingbeat.frequency == pytest.approx(frequency, rel=0.01)
    assert wingbeat.clarity > 0.9


@pytest.mark.parametrize(("frequency", "seconds"), [(3, 1), (5, 0.6), (10, 0.3), (25, 0.12)])
def test_a_slow_wingbeat_counts_when_the_lower_limit_allows_it(frequency, seconds):
    signal = passage(frequency, seconds) + noise(seconds)

    wingbeat = measure_wingbeat(signal, RATE, 2, 1200)

    assert wingbeat.frequency == pytest.approx(frequency, rel=0.05)
    assert wingbeat.clarity > 0.6


@pytest.mark.parametrize("strengths", [[9, 5, 4.9], [4.9, 5, 9], [9, 5, 1], [3, 5, 4]])
def test_refining_a_peak_moves_it_by_half_a_step_at_most(strengths):
    frequencies = np.array([100.0, 101.0, 102.0])

    assert abs(_refine_peak(frequencies, np.array(strengths), 1) - 101) <= 0.5
