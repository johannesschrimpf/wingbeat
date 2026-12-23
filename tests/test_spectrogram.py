import base64

import numpy as np
import pytest

from signals import RATE, knock, noise, passage, sweep, tone
from wing.detection.spectrogram import spectrogram

OVERTONES = (1, 0.4, 0.2, 0.1)


class Picture:
    """A spectrogram as somebody reads it: how strong is it at this time and frequency?"""

    def __init__(self, recording, frequency, rate=RATE, full=False):
        self.data = spectrogram(recording, rate, frequency, full=full)
        levels = np.frombuffer(base64.b64decode(self.data.strengths), np.uint8)
        levels = levels.reshape(self.data.rows, self.data.columns)
        self.db = self.data.weakest_db * (1 - levels / 255)

    def at(self, seconds, hz):
        return self.db[self._row(hz), round(seconds / self.data.column_seconds)]

    def strongest_hz(self, seconds, above=0):
        lowest = self._row(above)
        row = lowest + np.argmax(self.db[lowest:, round(seconds / self.data.column_seconds)])
        return (row + 0.5) * self.data.highest_hz / self.data.rows

    def _row(self, hz):
        return int(hz / self.data.highest_hz * self.data.rows)


def recorded(frequency, seconds, shadow=0.0, level=0.0005, amplitude=0.1):
    """An insect as Wing saves it: with 0.1 s before and at least 0.08 s after the passage."""
    wings = passage(frequency, seconds, amplitude, OVERTONES)
    wings = wings - shadow * np.hanning(len(wings))
    after = 0.6 if frequency < 50 else 0.08
    audio = noise(0.1 + seconds + after, level)
    start = int(0.1 * RATE)
    audio[start : start + len(wings)] += wings
    return audio


@pytest.mark.parametrize(
    ("frequency", "seconds"),
    [(5, 1), (20, 1), (200, 1), (600, 1), (20, 0.3), (200, 0.2), (600, 0.2), (600, 0.05)],
)
def test_wingbeat_and_overtones_are_separate_lines(frequency, seconds):
    picture = Picture(recorded(frequency, seconds), frequency)
    middle = 0.1 + seconds / 2

    assert picture.at(middle, frequency) > -2
    for line in (1, 2, 3):
        gap = picture.at(middle, (line + 0.5) * frequency)
        assert picture.at(middle, line * frequency) > gap + 10
        assert picture.at(middle, (line + 1) * frequency) > gap + 5


@pytest.mark.parametrize("frequency", [5, 20, 200, 600])
@pytest.mark.parametrize("seconds", [0.05, 0.2, 1])
def test_every_passage_gives_a_picture_of_the_whole_recording(frequency, seconds):
    recording = recorded(frequency, seconds, shadow=0.2)

    for full in (False, True):
        data = Picture(recording, frequency, full=full).data
        assert data.seconds == pytest.approx(len(recording) / RATE, abs=0.001)
        assert (data.columns - 0.5) * data.column_seconds >= data.seconds
        assert (data.columns - 3) * data.column_seconds < data.seconds
        assert len(data.strengths) < 65_000


def test_shows_when_and_how_the_wingbeat_changes():
    recording = np.concatenate([noise(0.2, 0.0005), sweep(150, 250, 1.0), noise(0.2, 0.0005)])

    picture = Picture(recording, 200)

    assert picture.strongest_hz(0.5) == pytest.approx(180, abs=15)
    assert picture.strongest_hz(0.7) == pytest.approx(200, abs=15)
    assert picture.strongest_hz(0.9) == pytest.approx(220, abs=15)
    assert picture.at(0.05, 200) < picture.at(0.7, 200) - 30


@pytest.mark.parametrize("frequency", [5, 200])
def test_a_strong_body_shadow_does_not_darken_the_wingbeat(frequency):
    picture = Picture(recorded(frequency, 1, shadow=0.4), frequency)

    assert picture.at(0.6, frequency) > -3
    assert picture.at(0.6, 2 * frequency) > -15


def test_a_constant_offset_of_the_sound_card_is_not_shown():
    picture = Picture(recorded(200, 0.2) + 0.3, 200)

    assert picture.at(0.02, 0) < -40


def test_a_lopsided_wingbeat_leaves_no_band_at_the_bottom():
    """Short dips and long pauses, as a motor gives them. A sound card removes the average."""
    beats = np.arange(RATE) / RATE * 60
    audio = noise(1.2, 0.0005)
    audio[RATE // 10 :][:RATE] -= 0.1 * (np.exp(-(((beats % 1 - 0.5) / 0.1) ** 2)) - 0.177)

    picture = Picture(audio, 60)

    assert picture.at(0.6, 60) > -2
    assert picture.at(0.6, 0) < -40


def test_a_body_shadow_is_only_shown_while_it_is_there():
    picture = Picture(recorded(200, 0.05, shadow=0.3), 200)

    assert picture.at(0.125, 0) > -5
    assert picture.at(0.03, 0) < -40


def test_weak_overtones_stay_visible_when_it_is_quiet():
    audio = noise(0.6, 0.0001)
    audio[RATE // 10 : RATE // 2] += tone(200, 0.4, (1, 0, 0, 0.003), 0.3)

    picture = Picture(audio, 200)

    assert picture.data.weakest_db == -60
    assert picture.at(0.3, 800) == pytest.approx(-50, abs=2)


def test_the_scale_ends_near_the_background_when_it_is_noisy():
    quiet, noisy = Picture(recorded(140, 0.05), 140), Picture(recorded(140, 0.05, level=0.01), 140)

    assert quiet.data.weakest_db < noisy.data.weakest_db <= -30
    assert np.mean(noisy.db == noisy.data.weakest_db) == pytest.approx(0.2, abs=0.05)


@pytest.mark.parametrize(
    ("frequency", "highest"),
    [(5, 100), (8.3, 170), (58.9, 1200), (141, 2900), (200, 5000), (600, 5000), (3000, 5000)],
)
def test_the_range_fits_the_wingbeat(frequency, highest):
    recording = recorded(frequency, 0.3)

    fitting, full = (
        Picture(recording, frequency).data,
        Picture(recording, frequency, full=True).data,
    )

    assert (fitting.highest_hz, fitting.fitting_hz, fitting.full_hz) == (highest, highest, 5000)
    assert (full.highest_hz, full.fitting_hz, full.full_hz) == (5000, highest, 5000)


def test_the_range_never_exceeds_half_the_sample_rate():
    picture = Picture(passage(300, 0.3, rate=8000), 300, rate=8000)

    assert picture.data.highest_hz == picture.data.full_hz == 4000
    assert picture.strongest_hz(0.15) == pytest.approx(300, abs=15)


@pytest.mark.parametrize("at", [0.4, 1.013, 1.777, 2.5])
def test_nothing_is_skipped_in_a_long_recording(at):
    recording = tone(600, 3, amplitude=0.1)
    click = knock()[:200]
    recording[int(at * RATE) :][: len(click)] += click

    picture = Picture(recording, 600)

    loudest = np.argmax(np.sum(picture.db[picture.data.rows // 2 :], axis=0))
    assert loudest * picture.data.column_seconds == pytest.approx(at, abs=0.03)


@pytest.mark.parametrize("samples", [2, 10, 500])
@pytest.mark.parametrize("frequency", [0, 5, 200, 4900])
def test_a_cut_off_file_is_no_error(samples, frequency):
    picture = Picture(noise(1)[:samples], frequency)

    assert np.all(np.isfinite(picture.db))


@pytest.mark.filterwarnings("error")
def test_silence_is_an_empty_picture():
    picture = Picture(np.zeros(RATE // 5), 200)

    assert np.all(picture.db == picture.data.weakest_db)


@pytest.mark.parametrize("samples", [0, 1])
def test_an_empty_file_has_no_picture(samples):
    assert spectrogram(np.zeros(samples), RATE, 200) is None
