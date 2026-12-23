import logging
import shutil
import time
from collections import namedtuple
from datetime import datetime, timedelta

import numpy as np
import pytest

from signals import knock, noise, tone
from wing import storage
from wing.audio.source import AudioError
from wing.detection.detector import DetectorResult
from wing.recorder import HISTORY_SECONDS, LiveFeed, Recorder
from wing.settings import Settings, load_settings

RATE = 44_100


def wait_until(condition, seconds=4):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        result = condition()
        if result:
            return result
        time.sleep(0.02)
    pytest.fail("did not happen in time")


class ConstantSource:
    """Delivers the same value for ever."""

    name = "Test card"
    sample_rate = RATE

    def __init__(self, value=0.0):
        self.value = value

    def read(self):
        time.sleep(0.002)
        return np.full(2205, self.value)

    def close(self):
        pass


class Playback:
    """Delivers this audio much faster than in real time, then silence."""

    name = "Test card"
    sample_rate = RATE

    def __init__(self, audio):
        self.audio = audio

    def read(self):
        time.sleep(0.0005)
        block, self.audio = self.audio[:2205], self.audio[2205:]
        return np.append(block, np.zeros(2205 - len(block)))

    def close(self):
        pass


@pytest.fixture
def start(tmp_path):
    running = []

    def start(settings=None, **options):
        recorder = Recorder(tmp_path, settings or quiet(), **options)
        running.append(recorder)
        recorder.start()
        return recorder

    yield start
    for recorder in running:
        recorder.stop()


def quiet(**changes):
    return Settings(simulator_passages_per_minute=0, **changes)


def is_listening(recorder):
    return recorder.status().state == "listening"


def test_saves_an_insect_that_passes(start):
    recorder = start(quiet(gain=2))
    wait_until(lambda: is_listening(recorder))

    recorder.simulator.send_insect(230)
    detection = wait_until(recorder.store.find)[0]

    assert detection.frequency_hz == pytest.approx(230, rel=0.02)
    assert detection.gain == 2
    assert 10 < detection.temperature_c < 30
    assert abs(datetime.now().astimezone() - detection.time) < timedelta(seconds=3)
    assert recorder.store.load_recording(detection) is not None
    assert recorder.status().detections_today == 1


def test_keeps_no_recordings_when_switched_off(start):
    recorder = start(quiet(save_recordings=False))
    wait_until(lambda: is_listening(recorder))

    recorder.simulator.send_insect(230)
    detection = wait_until(recorder.store.find)[0]

    assert detection.recording is None


def test_live_feed_marks_the_detection_on_the_level_curve(start):
    recorder = start()
    wait_until(lambda: is_listening(recorder))
    recorder.simulator.send_insect(230)
    wait_until(recorder.store.find)

    update = recorder.live.since(0)

    (at, detection), *others = update.detections
    first_level = update.position - len(update.levels)
    assert others == []
    assert detection.frequency_hz == pytest.approx(230, rel=0.02)
    assert max(update.levels[at - first_level : at - first_level + 25]) == max(update.levels)


def test_an_ignored_signal_is_explained_but_never_saved(start, tmp_path):
    signals = noise(3, level=0.0005)
    signals[RATE:][: RATE * 12 // 100] += knock(0.1)
    recorder = start(quiet(gain=5, threshold=0.04), open_source=lambda settings: Playback(signals))

    (ignored,) = wait_until(lambda: recorder.status().last_ignored)

    assert ignored.reason == "irregular"
    assert ignored.clarity < 0.6
    assert ignored.frequency_hz > 50
    assert ignored.duration_ms > 0
    assert ignored.amplitude > recorder.settings.threshold
    assert recorder.status().ignored == 1
    assert list(tmp_path.rglob("*.wav")) == list(tmp_path.rglob("*.csv")) == []


def test_time_and_place_on_the_curve_belong_to_the_same_ignored_signal(start):
    recorder = start()
    wait_until(lambda: is_listening(recorder))

    recorder.simulator.knock()
    (ignored,) = wait_until(lambda: recorder.status().last_ignored)
    update, now = recorder.live.since(0), datetime.now().astimezone()

    first_level = update.position - len(update.levels)
    passing = update.levels[ignored.at - first_level :][: int(ignored.duration_ms / 10)]
    assert max(passing) == max(update.levels) == ignored.amplitude
    age = timedelta(seconds=(update.position - ignored.at) / 100)
    assert abs(now - age - ignored.time) < timedelta(seconds=0.5)


def test_ignored_signals_stay_listed_longer_than_the_curve(start):
    """A page that is opened later should still say why."""
    signals = noise(HISTORY_SECONDS + 5, level=0.0005)
    for second in (1, 2):  # both are a single movement, far slower than a wing beat
        signals[second * RATE :][: RATE // 5] += 0.5 * np.hanning(RATE // 5) * tone(20, 0.2)
    recorder = start(open_source=lambda settings: Playback(signals))

    wait_until(lambda: recorder.live.position > (HISTORY_SECONDS + 4) * 100)

    listed = recorder.status().last_ignored
    assert [ignored.reason for ignored in listed] == ["no_wingbeat", "no_wingbeat"]
    assert [ignored.frequency_hz for ignored in listed] == [None, None]
    assert listed[0].at < listed[1].at


def test_an_ignored_signal_keeps_the_limits_that_it_did_not_meet(start):
    before = quiet(min_clarity=0.7, min_duration_ms=30, min_frequency=60, max_frequency=900)
    recorder = start(before)
    wait_until(lambda: is_listening(recorder))
    recorder.simulator.knock()
    wait_until(lambda: recorder.status().last_ignored)

    recorder.apply(quiet())

    (ignored,) = recorder.status().last_ignored
    assert (ignored.min_clarity, ignored.min_duration_ms) == (0.7, 30)
    assert (ignored.min_frequency, ignored.max_frequency) == (60, 900)


def test_ignored_signals_of_another_source_are_no_longer_listed(start):
    recorder = start()
    wait_until(lambda: is_listening(recorder))
    recorder.simulator.knock()
    wait_until(lambda: recorder.status().last_ignored)

    recorder.apply(quiet(sample_rate=48_000))
    wait_until(lambda: recorder.status().sample_rate == 48_000)

    assert (recorder.status().ignored, recorder.status().last_ignored) == (0, [])


def test_live_feed_returns_only_what_is_new(start):
    recorder = start()
    first = wait_until(lambda: recorder.live.since(0).levels and recorder.live.since(0))
    second = wait_until(
        lambda: recorder.live.since(first.position).levels and recorder.live.since(first.position)
    )

    assert second.position == first.position + len(second.levels)


def numbered(first, count):
    """Levels that carry their own number, so that it shows when something is shifted."""
    numbers = [float(n) for n in range(first, first + count)]
    return DetectorResult(numbers, [-n for n in numbers], [n + 0.5 for n in numbers], [])


def test_live_feed_numbers_the_raw_signal_like_the_levels():
    feed = LiveFeed()
    feed.add(numbered(0, 5), [])
    feed.add(numbered(5, 5), [])

    update = feed.since(7)

    assert update.levels == [7, 8, 9]
    assert update.raw_low == [-7, -8, -9]
    assert update.raw_high == [7.5, 8.5, 9.5]
    assert feed.since(10).raw_low == feed.since(10).raw_high == []


def test_live_feed_forgets_levels_and_raw_signal_together():
    feed = LiveFeed()
    kept = HISTORY_SECONDS * 100
    feed.add(numbered(0, kept + 20), [])

    update = feed.since(0)

    assert len(update.levels) == len(update.raw_low) == len(update.raw_high) == kept
    assert (update.levels[0], update.raw_low[0], update.raw_high[0]) == (20, -20, 20.5)


def test_live_feed_shows_the_raw_signal_with_its_offset_and_without_gain(start):
    recorder = start(quiet(gain=10), open_source=lambda settings: ConstantSource(0.25))

    update = wait_until(lambda: recorder.live.since(0).levels and recorder.live.since(0))

    assert set(update.raw_low) == set(update.raw_high) == {0.25}
    assert max(update.levels) < 0.01


def test_simulated_and_real_detections_are_kept_apart(start, tmp_path):
    recorder = start(open_source=lambda settings: ConstantSource())
    simulator_folder = recorder.store.folder

    recorder.apply(quiet(source="soundcard"))

    assert simulator_folder == tmp_path / "simulator"
    assert recorder.store.folder == tmp_path / "soundcard"


def test_new_settings_are_saved_and_used_at_once(start, tmp_path):
    recorder = start(quiet(simulator_noise=0.01))
    wait_until(lambda: is_listening(recorder))

    recorder.apply(quiet(simulator_noise=0.01, gain=20))

    assert load_settings(tmp_path).gain == 20
    position = recorder.live.since(0).position + 10
    wait_until(lambda: recorder.live.since(position).levels)
    assert np.median(recorder.live.since(position).levels) > 0.1


def test_switches_to_another_source_while_running(start):
    opened = []

    def open_source(settings):
        opened.append(settings.source)
        return ConstantSource()

    recorder = start(open_source=open_source)
    wait_until(lambda: is_listening(recorder))

    recorder.apply(quiet(source="soundcard"))

    wait_until(lambda: opened == ["simulator", "soundcard"])


@pytest.mark.parametrize("sample_rate", [8_000, 48_000])
def test_a_new_sample_rate_is_used_without_restarting(start, sample_rate):
    recorder = start(quiet())
    wait_until(lambda: is_listening(recorder))

    recorder.apply(quiet(sample_rate=sample_rate))
    wait_until(lambda: recorder.status().sample_rate == sample_rate)
    recorder.simulator.send_insect(230)
    detection = wait_until(recorder.store.find)[0]

    samples, rate_of_file = recorder.store.load_recording(detection)
    assert detection.frequency_hz == pytest.approx(230, rel=0.02)
    assert rate_of_file == sample_rate
    # The recording also contains up to 100 ms before and 80 ms after the insect.
    assert 0 < len(samples) / rate_of_file - detection.duration_ms / 1000 <= 0.181


def test_reports_the_sample_rate_that_the_card_really_uses(start):
    source = ConstantSource()
    source.sample_rate = 48_000
    recorder = start(quiet(sample_rate=8_000), open_source=lambda settings: source)

    wait_until(lambda: is_listening(recorder))

    assert recorder.status().sample_rate == 48_000


def test_choosing_another_sample_rate_helps_when_the_card_refuses_one(start):
    def open_source(settings):
        if settings.sample_rate == 8_000:
            raise AudioError("The card refuses this.")
        return ConstantSource()

    recorder = start(quiet(sample_rate=8_000), open_source=open_source, retry_seconds=60)
    wait_until(lambda: recorder.status().state == "error")
    assert recorder.status().sample_rate is None

    recorder.apply(quiet(sample_rate=44_100))

    wait_until(lambda: is_listening(recorder))
    assert recorder.status().message is None


def test_explains_a_broken_input_and_recovers_when_it_works_again(start):
    broken = [True]

    def open_source(settings):
        if broken[0]:
            raise AudioError("The card is not connected.", "card_missing", card="USB")
        return ConstantSource()

    recorder = start(open_source=open_source, retry_seconds=0.05)
    wait_until(lambda: recorder.status().state == "error")
    status = recorder.status()
    assert status.message == "The card is not connected."
    assert (status.message_code, status.message_values) == ("card_missing", {"card": "USB"})

    broken[0] = False
    wait_until(lambda: is_listening(recorder))
    status = recorder.status()
    assert (status.message, status.message_code, status.message_values) == (None, None, {})


def test_keeps_running_when_something_unexpected_fails(start):
    failures = [OSError("No space left on device")]

    def open_source(settings):
        if failures:
            raise failures.pop()
        return ConstantSource()

    recorder = start(open_source=open_source, retry_seconds=0.3)

    wait_until(lambda: "No space left" in (recorder.status().message or ""))
    assert recorder.status().message_code == "interrupted"
    assert recorder.status().message_values == {"reason": "No space left on device"}
    wait_until(lambda: is_listening(recorder))


@pytest.fixture
def free_space(monkeypatch):
    """The free space on the disk in bytes; tests can change it."""
    free = [storage.MIN_FREE_BYTES]
    usage = namedtuple("usage", "free")
    monkeypatch.setattr(shutil, "disk_usage", lambda _path: usage(free[0]))
    return free


def test_a_full_disk_is_reported_until_there_is_space_again(start, free_space, tmp_path):
    recorder = start(retry_seconds=0.02)
    wait_until(lambda: is_listening(recorder))

    free_space[0] -= 1
    recorder.simulator.send_insect(230)
    wait_until(lambda: recorder.status().state == "error")

    seen = set()
    for _ in range(20):
        seen.add(recorder.status().message)
        time.sleep(0.01)
    assert len(seen) == 1
    assert "The disk is full" in seen.pop()
    assert list(tmp_path.rglob("*.wav")) == list(tmp_path.rglob("*.csv")) == []

    free_space[0] += 1
    wait_until(lambda: is_listening(recorder))
    recorder.simulator.send_insect(230)
    wait_until(recorder.store.find)


def test_a_full_disk_is_noticed_before_the_first_insect_is_lost(start, free_space):
    free_space[0] = 0
    recorder = start()

    wait_until(lambda: "The disk is full" in (recorder.status().message or ""))
    assert recorder.status().message_code == "disk_full"


def test_a_lasting_problem_is_logged_once(start, caplog):
    """Otherwise a card that stays unplugged fills the log."""
    attempts = []

    def open_source(settings):
        attempts.append(settings)
        raise AudioError("The card is not connected.")

    with caplog.at_level(logging.WARNING):
        start(open_source=open_source, retry_seconds=0.01)
        wait_until(lambda: len(attempts) > 3)

    assert [record.message for record in caplog.records] == ["The card is not connected."]


def test_warns_when_the_input_is_completely_silent(start):
    recorder = start(open_source=lambda settings: ConstantSource(0.0))

    wait_until(lambda: recorder.status().silent)


def test_warns_when_the_input_is_too_loud_for_the_sound_card(start):
    recorder = start(open_source=lambda settings: ConstantSource(1.0))

    wait_until(lambda: recorder.status().clipping)
    assert not recorder.status().silent


def test_a_normal_signal_gives_no_warnings(start):
    recorder = start()
    wait_until(lambda: len(recorder.live.since(0).levels) > 50)

    status = recorder.status()

    assert (status.silent, status.clipping, status.constantly_loud) == (False, False, False)
    assert status.source_name == "Simulator"
    assert status.folder == str(recorder.store.folder.resolve())
    assert 0 < status.background_level < 0.05


def test_warns_when_the_threshold_is_below_the_background(start):
    recorder = start(quiet(simulator_noise=0.1, threshold=0.01))

    wait_until(lambda: recorder.status().constantly_loud, seconds=6)
