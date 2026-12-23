import numpy as np
import pytest

from signals import RATE, noise, passage, slow_movement, tone
from wing.detection.detector import WingbeatDetector
from wing.settings import Settings


def with_passages(seconds, *passages, level=0.005):
    """Background noise with (start_second, samples) added on top."""
    audio = noise(seconds, level)
    for start, samples in passages:
        first = int(start * RATE)
        audio[first : first + len(samples)] += samples
    return audio


def knock(amplitude=0.6):
    """Someone bumps the box: a dull thump that dies away without a wing beat."""
    seconds = 0.12
    decay = np.exp(-np.linspace(0, 8, int(seconds * RATE)))
    return noise(seconds, amplitude / 2, seed=3) * decay


def run(detector, audio, block=2205):
    found, levels = [], []
    for start in range(0, len(audio), block):
        result = detector.process(audio[start : start + block])
        found += result.passages
        levels += result.levels
    return found, levels


def test_background_noise_is_not_a_detection():
    found, _ = run(WingbeatDetector(RATE, Settings()), noise(10))

    assert found == []


def test_detects_one_insect_with_its_frequency_time_and_strength():
    audio = with_passages(3, (1.5, passage(230, 0.1, amplitude=0.5)))

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert len(found) == 1
    assert found[0].frequency == pytest.approx(230, rel=0.01)
    assert found[0].start_sample / RATE == pytest.approx(1.5, abs=0.03)
    assert found[0].duration_ms == pytest.approx(100, abs=30)
    assert found[0].amplitude == pytest.approx(0.5, rel=0.25)


def test_detects_insects_that_follow_each_other():
    audio = with_passages(4, (1.0, passage(230, 0.1)), (1.5, passage(450, 0.1)))

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert [round(p.frequency, -1) for p in found] == [230, 450]


def test_result_does_not_depend_on_how_the_audio_is_cut_into_blocks():
    audio = with_passages(3, (1.5, passage(230, 0.1)))

    in_even_blocks, _ = run(WingbeatDetector(RATE, Settings()), audio)
    in_odd_blocks, _ = run(WingbeatDetector(RATE, Settings()), audio, block=777)

    assert in_odd_blocks[0].start_sample == in_even_blocks[0].start_sample
    assert in_odd_blocks[0].frequency == pytest.approx(in_even_blocks[0].frequency)


def test_gain_lifts_a_quiet_insect_over_the_threshold():
    audio = with_passages(3, (1.5, passage(230, 0.1, amplitude=0.03)), level=0.0005)

    without_gain, _ = run(WingbeatDetector(RATE, Settings(gain=1, threshold=0.1)), audio)
    with_gain, _ = run(WingbeatDetector(RATE, Settings(gain=10, threshold=0.1)), audio)

    assert len(without_gain) == 0
    assert len(with_gain) == 1


def test_a_knock_on_the_box_is_ignored_and_counted():
    detector = WingbeatDetector(RATE, Settings())

    found, _ = run(detector, with_passages(3, (1.5, knock())))

    assert found == []
    assert detector.ignored == 1


@pytest.mark.parametrize("dip", [0.03, 0.05, 0.1, 0.2, 0.4])
@pytest.mark.parametrize("edge", [0.002, 0.005, 0.01, 0.02])
@pytest.mark.parametrize("depth", [0.05, 0.2, 0.8, 2])
def test_a_slow_movement_such_as_a_hand_is_not_an_insect(dip, edge, depth):
    for seed in range(5):
        detector = WingbeatDetector(RATE, Settings(gain=5, threshold=0.04))

        found, _ = run(detector, slow_movement(dip, edge, depth, seed=seed))

        assert found == []


@pytest.mark.parametrize("level", [0.0001, 0.0003, 0.005])
def test_a_slow_movement_is_not_an_insect_however_quiet_the_sensor_is(level):
    for edge in [0.002, 0.005, 0.01, 0.02]:
        detector = WingbeatDetector(RATE, Settings(gain=5, threshold=0.04))

        found, _ = run(detector, slow_movement(0.2, edge, 0.8, level))

        assert found == []


@pytest.mark.parametrize(
    ("frequency", "seconds"), [(60, 0.05), (100, 0.05), (200, 0.02), (450, 0.015), (700, 0.015)]
)
def test_detects_very_short_passages(frequency, seconds):
    audio = with_passages(1.5, (0.5, passage(frequency, seconds, amplitude=0.3)), level=0.004)

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert [p.frequency for p in found] == [pytest.approx(frequency, rel=0.03)]


def test_detects_an_insect_whose_body_shadow_is_stronger_than_its_wingbeat():
    shadow = 0.3 * np.hanning(int(0.05 * RATE))
    audio = with_passages(1.5, (0.5, passage(100, 0.05, amplitude=0.1) - shadow), level=0.004)

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert [p.frequency for p in found] == [pytest.approx(100, rel=0.03)]


def test_a_click_shorter_than_the_minimum_duration_is_ignored():
    detector = WingbeatDetector(RATE, Settings(min_duration_ms=40))

    found, _ = run(detector, with_passages(3, (1.5, passage(400, 0.02))))

    assert found == []
    assert detector.ignored == 1


def test_an_insect_that_stays_in_the_beam_is_one_detection():
    audio = with_passages(12, (1.0, tone(230, 10, amplitude=0.5)))

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert len(found) == 1
    assert found[0].frequency == pytest.approx(230, rel=0.01)


def test_detects_again_after_an_insect_that_stayed_has_left():
    audio = with_passages(10, (1.0, tone(230, 6, amplitude=0.5)), (8.0, passage(450, 0.1)))

    found, _ = run(WingbeatDetector(RATE, Settings()), audio)

    assert [round(p.frequency, -1) for p in found] == [230, 450]


def test_a_constant_offset_from_the_sensor_does_not_trigger():
    found, levels = run(WingbeatDetector(RATE, Settings()), noise(3) + 0.4)

    assert found == []
    assert max(levels) < 0.05


def test_recording_is_the_untouched_audio_around_the_insect():
    audio = with_passages(3, (1.5, passage(230, 0.1)))

    found, _ = run(WingbeatDetector(RATE, Settings(gain=2)), audio)

    recording = found[0].recording
    assert len(recording) / RATE == pytest.approx(0.3, abs=0.05)
    first = found[0].recording_start_sample
    np.testing.assert_array_equal(recording, audio[first : first + len(recording)])


def test_reports_one_hundred_levels_per_second_including_gain():
    audio = tone(300, 2, amplitude=0.1)

    _, levels = run(WingbeatDetector(RATE, Settings(gain=3, threshold=1)), audio)

    assert len(levels) == 200
    assert levels[-1] == pytest.approx(0.3, rel=0.05)


def run_raw(detector, audio, block=2205):
    """Lowest and highest raw value of every slice."""
    results = [detector.process(audio[i : i + block]) for i in range(0, len(audio), block)]
    return [x for r in results for x in r.raw_low], [x for r in results for x in r.raw_high]


def test_reports_the_raw_range_of_every_slice_without_filter_or_gain():
    audio = noise(2) + 0.4  # a constant offset, which the filter would remove
    slices = audio.reshape(200, RATE // 100)

    low, high = run_raw(WingbeatDetector(RATE, Settings(gain=10)), audio)

    np.testing.assert_array_equal(low, slices.min(axis=1))
    np.testing.assert_array_equal(high, slices.max(axis=1))


def test_raw_range_does_not_depend_on_how_the_audio_is_cut_into_blocks():
    audio = with_passages(3, (1.5, passage(230, 0.1)))

    in_even_blocks = run_raw(WingbeatDetector(RATE, Settings()), audio)
    in_odd_blocks = run_raw(WingbeatDetector(RATE, Settings()), audio, block=777)

    assert in_odd_blocks == in_even_blocks


def test_measures_the_background_level_without_counting_insects():
    detector = WingbeatDetector(RATE, Settings())
    _, levels = run(detector, with_passages(6, (3.0, passage(230, 0.3))))

    assert detector.background_level == pytest.approx(np.median(levels), rel=0.3)


def test_new_threshold_applies_without_restarting():
    detector = WingbeatDetector(RATE, Settings(threshold=1))
    run(detector, noise(1))

    detector.settings = Settings(threshold=0.05)
    found, _ = run(detector, with_passages(2, (0.5, passage(230, 0.1))))

    assert len(found) == 1


def test_new_frequency_range_applies_without_restarting():
    detector = WingbeatDetector(RATE, Settings())
    run(detector, noise(1))

    detector.settings = Settings(min_frequency=400, max_frequency=1000)
    found, _ = run(detector, with_passages(2, (0.5, passage(100, 0.1, harmonics=(1.0,)))))

    assert found == []
