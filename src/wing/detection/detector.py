"""Watches the audio and reports every insect that passes the sensor.

The steps, for every piece of audio that arrives:

1. A filter removes everything that is not in the wing beat range (slow light changes, hiss).
2. The audio is cut into slices of 1/100 second. The loudest point of a slice is its *level*.
   This is the line you see in the live view ("Level"). The lowest and highest point before
   filter and gain are passed on as well, only to be shown ("Raw signal").
3. When the level rises above the threshold, something is passing. It has left again when the
   level has stayed below the threshold for a moment.
4. The wing beat frequency of that piece is measured. If there is no clear wing beat (someone
   knocked on the box, say), the piece is ignored.
"""

from collections import deque
from dataclasses import dataclass

import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi

from wing.detection.frequency import measure_wingbeat
from wing.settings import Settings

LEVELS_PER_SECOND = 100

# All in slices of 1/100 second
SLICES_BEFORE = 10  # audio kept from before the insect arrived
SLICES_AFTER = 8  # this long below the threshold means it has left
LONGEST_PASSAGE = 300  # after this, stop recording and wait for silence
MEASURED_PART = 30  # the wing beat is measured in the loudest part of this length
BACKGROUND_WINDOW = 500  # the background level is the middle value of this many levels


@dataclass(frozen=True)
class Passage:
    """One insect passing the sensor. Sample numbers count from when listening started."""

    start_sample: int
    duration_ms: float
    frequency: float
    clarity: float
    amplitude: float
    """Highest level, after filter and gain."""
    recording: np.ndarray
    """The audio as it came in, without filter or gain, including a little before and after."""
    recording_start_sample: int


@dataclass(frozen=True)
class DetectorResult:
    levels: list[float]
    raw_low: list[float]
    """For each level, the lowest value of the audio as it came in, without filter or gain."""
    raw_high: list[float]
    passages: list[Passage]


@dataclass(frozen=True)
class _Slice:
    start_sample: int
    raw: np.ndarray
    filtered: np.ndarray
    level: float


class WingbeatDetector:
    def __init__(self, sample_rate: int, settings: Settings):
        self.sample_rate = sample_rate
        self.ignored = 0
        """Signals above the threshold that turned out not to be a wing beat."""

        self._slice_length = sample_rate // LEVELS_PER_SECOND
        self._position = 0
        self._leftover = np.empty(0)
        self._before: deque[_Slice] = deque(maxlen=SLICES_BEFORE)
        self._passing: list[_Slice] = []
        self._slices_below = 0
        self._waiting_for_silence = False
        self._recent_levels: deque[float] = deque(maxlen=BACKGROUND_WINDOW)
        self._filter: np.ndarray | None = None
        self._filter_state: np.ndarray | None = None
        self._settings = settings

    @property
    def settings(self) -> Settings:
        return self._settings

    @settings.setter
    def settings(self, new: Settings) -> None:
        old, self._settings = self._settings, new
        if (old.min_frequency, old.max_frequency) != (new.min_frequency, new.max_frequency):
            self._filter = None  # built again with the next audio

    @property
    def background_level(self) -> float:
        """The usual level when nothing passes."""
        return float(np.median(self._recent_levels)) if self._recent_levels else 0.0

    @property
    def constantly_loud(self) -> bool:
        """True while the level does not come down, usually because the threshold is too low."""
        return self._waiting_for_silence

    def process(self, samples: np.ndarray) -> DetectorResult:
        """Takes the next piece of audio (any length, values from -1 to 1)."""
        samples = np.concatenate([self._leftover, samples])
        usable = len(samples) - len(samples) % self._slice_length
        self._leftover = samples[usable:]

        levels, raw_low, raw_high, passages = [], [], [], []
        if usable:
            for piece in self._cut_into_slices(samples[:usable]):
                levels.append(piece.level)
                raw_low.append(float(piece.raw.min()))
                raw_high.append(float(piece.raw.max()))
                self._recent_levels.append(piece.level)
                passage = self._follow(piece)
                if passage:
                    passages.append(passage)
        return DetectorResult(levels, raw_low, raw_high, passages)

    def _cut_into_slices(self, raw: np.ndarray) -> list[_Slice]:
        filtered = self._apply_filter(raw) * self.settings.gain
        slices = []
        for start in range(0, len(raw), self._slice_length):
            part = slice(start, start + self._slice_length)
            level = float(np.max(np.abs(filtered[part])))
            slices.append(_Slice(self._position + start, raw[part], filtered[part], level))
        self._position += len(raw)
        return slices

    def _apply_filter(self, raw: np.ndarray) -> np.ndarray:
        if self._filter is None:
            self._filter = wingbeat_filter(self.sample_rate, self.settings)
            # Start as if the first value had been there forever, to avoid a jump.
            self._filter_state = sosfilt_zi(self._filter) * raw[0]
        filtered, self._filter_state = sosfilt(self._filter, raw, zi=self._filter_state)
        return filtered

    def _follow(self, piece: _Slice) -> Passage | None:
        """Decides whether something is passing; returns the passage once it is over."""
        is_loud = piece.level >= self.settings.threshold
        self._slices_below = 0 if is_loud else self._slices_below + 1
        has_left = self._slices_below >= SLICES_AFTER

        if self._waiting_for_silence:
            self._waiting_for_silence = not has_left
        elif self._passing:
            self._passing.append(piece)
            if has_left or len(self._passing) >= LONGEST_PASSAGE:
                self._waiting_for_silence = not has_left
                return self._finish_passage()
        elif is_loud:
            self._passing = [piece]
        else:
            self._before.append(piece)
        return None

    def _finish_passage(self) -> Passage | None:
        before, passing = list(self._before), self._passing
        self._before.clear()
        self._passing = []

        loud = passing[: len(passing) - self._slices_below]
        duration_ms = len(loud) * 1000 / LEVELS_PER_SECOND
        wingbeat = measure_wingbeat(
            np.concatenate([piece.filtered for piece in _loudest_part(loud)]),
            self.sample_rate,
            self.settings.min_frequency,
            self.settings.max_frequency,
        )
        if (
            wingbeat is None
            or wingbeat.clarity < self.settings.min_clarity
            or duration_ms < self.settings.min_duration_ms
        ):
            self.ignored += 1
            return None

        recorded = before + passing
        return Passage(
            start_sample=loud[0].start_sample,
            duration_ms=duration_ms,
            frequency=wingbeat.frequency,
            clarity=wingbeat.clarity,
            amplitude=max(piece.level for piece in loud),
            recording=np.concatenate([piece.raw for piece in recorded]),
            recording_start_sample=recorded[0].start_sample,
        )


def wingbeat_filter(sample_rate: int, settings: Settings) -> np.ndarray:
    """Lets only the wing beat range pass, for use with scipy's `sosfilt`."""
    # A little wider than the range, so insects at its edges are not weakened.
    low = settings.min_frequency * 0.8
    high = min(settings.max_frequency * 1.25, sample_rate * 0.45)
    return butter(2, [low, high], "bandpass", fs=sample_rate, output="sos")


def _loudest_part(slices: list[_Slice]) -> list[_Slice]:
    loudest = max(range(len(slices)), key=lambda i: slices[i].level)
    first = max(0, min(loudest - MEASURED_PART // 2, len(slices) - MEASURED_PART))
    return slices[first : first + MEASURED_PART]
