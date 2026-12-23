import numpy as np
import pytest

from signals import (
    RATE,
    knock,
    noise,
    overloaded_movement,
    passage,
    slow_insect,
    slow_movement,
    sweep,
    through_sound_card,
    tone,
)
from wing.detection.detector import LAST_IGNORED, WingbeatDetector
from wing.settings import Settings


def with_passages(seconds, *passages, level=0.005):
    """Background noise with (start_second, samples) added on top."""
    audio = noise(seconds, level)
    for start, samples in passages:
        first = int(start * RATE)
        audio[first : first + len(samples)] += samples
    return audio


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


@pytest.mark.parametrize("start", [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9])
def test_detects_a_steady_wingbeat_that_swells_and_fades_within_three_beats(start):
    audio = with_passages(2, (0.503, sweep(65, 65, 0.05, start=start)), level=0.0005)

    found, _ = run(WingbeatDetector(RATE, Settings(gain=5, threshold=0.04)), audio)

    assert [p.frequency for p in found] == [pytest.approx(65, rel=0.03)]


@pytest.mark.parametrize(("frequency", "seconds"), [(66, 0.046), (70, 0.045), (100, 0.03)])
def test_the_default_clarity_is_low_enough_for_three_wingbeats(frequency, seconds):
    for start in np.arange(0, 1, 0.1):
        insect = sweep(frequency, frequency, seconds, start=start)
        audio = with_passages(1.5, (0.5, insect), level=0.0005)

        found, _ = run(WingbeatDetector(RATE, Settings(gain=5, threshold=0.04)), audio)

        assert [p.frequency for p in found] == [pytest.approx(frequency, rel=0.03)]


@pytest.mark.parametrize("min_frequency", [50, 5, 2])
def test_irregular_waving_that_overloads_the_sound_card_is_hardly_ever_an_insect(min_frequency):
    settings = Settings(gain=5, threshold=0.04, min_frequency=min_frequency)

    saved = [
        seed
        for seed in range(20)
        if run(WingbeatDetector(RATE, settings), overloaded_movement(seed))[0]
    ]

    # Below 50 Hz, a few waves can happen to be as regular as a slow wing beat.
    assert len(saved) <= (0 if min_frequency == 50 else 2)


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


# Wing beats below 50 Hz are looked for separately, if the lower limit allows them.
SLOW = Settings(gain=5, threshold=0.04, min_frequency=2)


@pytest.mark.parametrize("shadow", [0, 0.1])
@pytest.mark.parametrize(
    ("frequency", "seconds"), [(3, 2), (5, 1), (10, 1), (20, 0.3), (30, 0.3), (45, 0.3), (45, 2)]
)
def test_measures_slow_wingbeats(frequency, seconds, shadow):
    detector = WingbeatDetector(RATE, SLOW)

    found, _ = run(detector, slow_insect(frequency, seconds, shadow=shadow))

    assert [p.frequency for p in found] == [pytest.approx(frequency, rel=0.05)]
    assert found[0].start_sample / RATE == pytest.approx(0.5, abs=0.4 * seconds)
    assert detector.ignored == 0


@pytest.mark.parametrize(
    ("frequency", "harmonics"), [(30, (0.5, 1, 0.2)), (45, (0.5, 1, 0.2)), (45, (1,)), (48, (1,))]
)
def test_a_slow_wingbeat_is_not_taken_for_a_faster_one(frequency, harmonics):
    audio = with_passages(3, (0.5, passage(frequency, 0.5, 0.1, harmonics)), level=0.0015)

    found, _ = run(WingbeatDetector(RATE, SLOW), through_sound_card(audio))

    assert [p.frequency for p in found] == [pytest.approx(frequency, rel=0.05)]


@pytest.mark.parametrize(("frequency", "seconds"), [(3, 0.5), (5, 0.3), (10, 0.2)])
def test_does_not_guess_from_fewer_than_three_wingbeats(frequency, seconds):
    detector = WingbeatDetector(RATE, SLOW)

    found, _ = run(detector, slow_insect(frequency, seconds, amplitude=0.2))

    assert found == []
    assert detector.ignored == 1


@pytest.mark.parametrize("dip", [0.03, 0.1, 0.4])
@pytest.mark.parametrize("edge", [0.002, 0.01, 0.05])
@pytest.mark.parametrize("depth", [0.05, 0.2, 2])
def test_a_slow_movement_is_not_a_slow_insect(dip, edge, depth):
    movement = slow_movement(dip, edge, depth)

    for audio in (movement, through_sound_card(movement)):
        found, _ = run(WingbeatDetector(RATE, SLOW), np.append(audio, noise(1, 0.0015)))

        assert found == []


def test_movements_at_irregular_intervals_are_not_a_slow_insect():
    pieces = [
        slow_movement(dip, 0.01, 0.5)[: int(seconds * RATE)]
        for dip, seconds in [(0.1, 0.75), (0.25, 1.1), (0.08, 0.7), (0.15, 1.5)]
    ]

    found, _ = run(WingbeatDetector(RATE, SLOW), np.concatenate(pieces))

    assert found == []


@pytest.mark.parametrize("shadow", [0, 0.1, 0.3])
@pytest.mark.parametrize(
    ("frequency", "seconds"),
    [(60, 0.3), (60, 1), (100, 0.06), (100, 1), (200, 0.06), (200, 0.3), (450, 0.06), (450, 1)],
)
def test_a_low_limit_changes_nothing_for_faster_insects(frequency, seconds, shadow):
    body = shadow * np.hanning(int(seconds * RATE))
    insect = passage(frequency, seconds, amplitude=0.06) - body
    audio = with_passages(4, (0.5, insect), (0.7 + seconds, insect), level=0.0015)

    only_fast, _ = run(WingbeatDetector(RATE, Settings(gain=5, threshold=0.04)), audio)
    with_slow, _ = run(WingbeatDetector(RATE, SLOW), audio)

    def summary(found):
        return [(p.start_sample, p.duration_ms, p.frequency, p.clarity, p.amplitude) for p in found]

    assert len(only_fast) == 2
    assert summary(with_slow) == summary(only_fast)


@pytest.mark.parametrize(
    ("frequency", "seconds", "every"), [(100, 0.04, 0.12), (100, 0.04, 0.2), (200, 0.04, 0.2)]
)
def test_fast_insects_in_a_regular_row_are_not_one_slow_insect(frequency, seconds, every):
    insect = passage(frequency, seconds, amplitude=0.06) - 0.1 * np.hanning(int(seconds * RATE))
    audio = with_passages(3, *[(0.5 + i * every, insect) for i in range(4)], level=0.0015)

    only_fast, _ = run(WingbeatDetector(RATE, Settings(gain=5, threshold=0.04)), audio)
    with_slow, _ = run(WingbeatDetector(RATE, SLOW), audio)

    assert len(only_fast) > 0
    assert [p.frequency for p in with_slow] == [p.frequency for p in only_fast]


def test_with_a_low_limit_an_insect_that_stays_in_the_beam_is_still_one_detection():
    audio = with_passages(12, (1.0, tone(230, 10, amplitude=0.5)))

    found, _ = run(WingbeatDetector(RATE, SLOW), audio)

    assert [p.frequency for p in found] == [pytest.approx(230, rel=0.01)]


def test_with_a_low_limit_a_knock_is_still_ignored_and_counted_once():
    detector = WingbeatDetector(RATE, SLOW)

    found, _ = run(detector, with_passages(3, (1.5, knock()), level=0.0015))

    assert found == []
    assert detector.ignored == 1


def test_everything_that_is_found_was_above_the_threshold_in_the_live_view():
    found, levels = run(WingbeatDetector(RATE, SLOW), slow_insect(5, 1))

    assert max(levels) == pytest.approx(found[0].amplitude)
    assert found[0].amplitude > SLOW.threshold


def test_the_range_can_contain_slow_wingbeats_only():
    detector = WingbeatDetector(RATE, Settings(min_frequency=5, max_frequency=40))
    audio = with_passages(4, (0.5, passage(20, 0.5)), (2.5, passage(230, 0.5)))

    found, _ = run(detector, audio)

    assert [p.frequency for p in found] == [pytest.approx(20, rel=0.05)]


# Why a signal was ignored


def why_ignored(audio, **settings):
    """The only ignored signal in the audio."""
    detector = WingbeatDetector(RATE, Settings(gain=5, threshold=0.04, **settings))
    found, _ = run(detector, audio)
    assert found == []
    assert detector.ignored == 1
    (ignored,) = detector.last_ignored
    return ignored


def test_a_knock_is_ignored_because_it_is_irregular():
    ignored = why_ignored(with_passages(3, (1.5, knock(0.1)), level=0.0005))

    assert ignored.reason == "irregular"
    assert 50 <= ignored.frequency <= 1200
    assert ignored.clarity < 0.6
    assert ignored.start_sample / RATE == pytest.approx(1.5, abs=0.02)
    assert ignored.duration_ms == pytest.approx(60, abs=40)
    assert ignored.amplitude > 0.04


def test_a_click_is_ignored_because_it_is_too_short():
    click = passage(400, 0.02, amplitude=0.1)

    ignored = why_ignored(with_passages(3, (1.5, click), level=0.0005), min_duration_ms=40)

    assert ignored.reason == "too_short"
    assert ignored.duration_ms < 40


@pytest.mark.parametrize(
    "signal",
    [
        sweep(48, 20, 0.15),  # a motor that slows down
        sweep(64, 10, 0.3),
        slow_movement(0.05, 0.01, 0.8),  # a hand
        overloaded_movement(1),
        0.1 * np.hanning(RATE // 5) * tone(20, 0.2),  # a slow wing beat
    ],
)
def test_a_signal_slower_than_the_range_is_ignored_because_it_has_no_wingbeat_there(signal):
    audio = with_passages(6, (1.5, signal), level=0.0005)

    ignored = why_ignored(audio)

    assert ignored.reason == "no_wingbeat"
    assert ignored.frequency is None  # whatever was measured would mean nothing
    assert ignored.clarity is None


@pytest.mark.parametrize(("frequency", "seconds"), [(3, 0.5), (5, 0.3), (5, 0.5), (10, 0.2)])
def test_with_a_low_limit_too_few_slow_wingbeats_are_the_reason(frequency, seconds):
    ignored = why_ignored(slow_insect(frequency, seconds, amplitude=0.2), min_frequency=2)

    assert ignored.reason == "irregular"  # stands for too few wing beats as well
    assert ignored.frequency is None or ignored.frequency < 50
    assert ignored.duration_ms == pytest.approx(1000 * seconds, rel=0.25)


def test_with_a_low_limit_a_knock_still_has_one_reason():
    ignored = why_ignored(with_passages(3, (1.5, knock(0.1)), level=0.0005), min_frequency=2)

    assert ignored.reason == "irregular"
    assert ignored.frequency > 50


def test_only_the_last_ignored_signals_are_kept_also_after_a_new_setting():
    knocks = [(0.5 + i * 0.3, knock(0.1)) for i in range(LAST_IGNORED + 5)]
    detector = WingbeatDetector(RATE, Settings(gain=5, threshold=0.04))
    run(detector, with_passages(9, *knocks, level=0.0005))

    detector.settings = Settings(gain=5, threshold=0.04, min_frequency=100)

    assert detector.ignored == LAST_IGNORED + 5
    assert len(detector.last_ignored) == LAST_IGNORED
    assert detector.last_ignored[-1].start_sample / RATE == pytest.approx(7.7, abs=0.02)


def test_an_insect_is_not_among_the_ignored_signals():
    detector = WingbeatDetector(RATE, SLOW)
    run(detector, with_passages(3, (1.5, passage(230, 0.1)), level=0.0015))

    assert detector.ignored == 0
    assert list(detector.last_ignored) == []
