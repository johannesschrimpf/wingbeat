"""Watches the audio and reports every insect that passes the sensor.

The steps, for every piece of audio that arrives:

1. A filter removes everything that is not in the wing beat range (slow light changes, hiss).
2. The audio is cut into slices of 1/100 second. The loudest point of a slice is its *level*.
   This is the line you see in the live view ("Level"). The lowest and highest point before
   filter and gain are passed on as well, only to be shown ("Raw signal").
3. When the level rises above the threshold, something is passing. It has left again when the
   level has stayed below the threshold for a moment.
4. The wing beat frequency of that piece is measured. If there is no clear wing beat (someone
   knocked on the box, say), the piece is ignored. The reasons for the last ones are kept.

Slow wing beats, below 50 per second, need more patience: there can be a long pause between two
beats, and a few of them take a second or more. If the lowest wing beat in the settings allows
them, a second search therefore takes the same steps with its own filter and more time. If both
find something at the same moment, it is the same insect, and the first search is right. The only
exception is a slow wing beat with a loud overtone, which the first search takes for a fast one.
"""

from collections import deque
from dataclasses import dataclass, field

import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi

from wing.detection.frequency import (
    GOOD_ENOUGH,
    OVERTONES_TO_TRY,
    measure_wingbeat,
    strongest_frequency,
)
from wing.settings import Settings

LEVELS_PER_SECOND = 100

LAST_IGNORED = 20  # for this many ignored signals the reason is kept

# The reasons
TOO_SHORT = "too_short"  # shorter than the shortest passage in the settings
NO_WINGBEAT = "no_wingbeat"  # not in the allowed range; mostly something slower, like a hand
IRREGULAR = "irregular"  # too irregular or too few wing beats, like a knock

# All in slices of 1/100 second
SLICES_BEFORE = 10  # audio kept from before the insect arrived
SLICES_AFTER = 8  # this long below the threshold means it has left
LONGEST_PASSAGE = 300  # after this, stop recording and wait for silence
MEASURED_PART = 30  # the wing beat is measured in the loudest part of this length
BACKGROUND_WINDOW = 500  # the background level is the middle value of this many levels

# The second search, for slow wing beats
SLOW_BELOW = 50  # wing beats per second (Hz)
SLOW_PAUSE = 1.25  # quiet for this many of the slowest wing beats means the insect has left
SLOW_FEWEST_WINGBEATS = 3  # fewer could just as well be a hand that moves twice
SLOW_SAMPLE_RATE = 2_000  # plenty for a slow wing beat, and much quicker to calculate with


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
class Ignored:
    """A signal above the threshold that was not taken for an insect."""

    reason: str
    """TOO_SHORT, NO_WINGBEAT or IRREGULAR"""
    start_sample: int
    duration_ms: float
    amplitude: float
    """Highest level, after filter and gain."""
    frequency: float | None
    """What was measured, if anything. Not very meaningful if the clarity is low."""
    clarity: float | None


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


@dataclass
class _Event:
    """What the searches made of the same moment, from the first sign until all is quiet."""

    fast: list[Passage] = field(default_factory=list)
    slow: list[Passage] = field(default_factory=list)
    fast_ignored: list[Ignored] = field(default_factory=list)
    slow_ignored: list[Ignored] = field(default_factory=list)
    still_here: bool = False
    """The insect was already reported, but has not left yet."""

    def is_overtone(self, fast: Passage) -> bool:
        """True if this is no fast insect, but only a loud overtone of the slow wing beat."""
        return any(
            fast.frequency < (max(OVERTONES_TO_TRY) + 0.5) * slow.frequency
            and fast.clarity < GOOD_ENOUGH * slow.clarity
            for slow in self.slow
        )


class WingbeatDetector:
    def __init__(self, sample_rate: int, settings: Settings):
        self.sample_rate = sample_rate
        self.ignored = 0
        """Number of signals above the threshold that turned out not to be a wing beat."""
        self.last_ignored: deque[Ignored] = deque(maxlen=LAST_IGNORED)
        """The last of them with the reason, the newest at the end."""

        self._slice_length = sample_rate // LEVELS_PER_SECOND
        self._position = 0
        self._leftover = np.empty(0)
        self._recent_levels: deque[float] = deque(maxlen=BACKGROUND_WINDOW)
        self._settings = settings
        self._start_searching()

    @property
    def settings(self) -> Settings:
        return self._settings

    @settings.setter
    def settings(self, new: Settings) -> None:
        old, self._settings = self._settings, new
        if (old.min_frequency, old.max_frequency) != (new.min_frequency, new.max_frequency):
            self._start_searching()
        for search in self._searches:
            search.settings = new

    @property
    def background_level(self) -> float:
        """The usual level when nothing passes."""
        return float(np.median(self._recent_levels)) if self._recent_levels else 0.0

    @property
    def constantly_loud(self) -> bool:
        """True while the level does not come down, usually because the threshold is too low."""
        return any(search.waiting_for_silence for search in self._searches)

    def process(self, samples: np.ndarray) -> DetectorResult:
        """Takes the next piece of audio (any length, values from -1 to 1)."""
        samples = np.concatenate([self._leftover, samples])
        usable = len(samples) - len(samples) % self._slice_length
        self._leftover = samples[usable:]

        levels, raw_low, raw_high, passages = [], [], [], []
        if usable:
            slices = [s.cut_into_slices(samples[:usable], self._position) for s in self._searches]
            self._position += usable
            for pieces in zip(*slices, strict=True):  # the same moment in every search
                levels.append(max(piece.level for piece in pieces))
                raw_low.append(float(pieces[0].raw.min()))
                raw_high.append(float(pieces[0].raw.max()))
                self._recent_levels.append(levels[-1])
                passages += self._follow(pieces)
        return DetectorResult(levels, raw_low, raw_high, passages)

    def _start_searching(self) -> None:
        lowest, highest = self.settings.min_frequency, self.settings.max_frequency
        self._searches: list[_Search] = []
        if highest > SLOW_BELOW:
            fast = _Search(self.sample_rate, self.settings, max(lowest, SLOW_BELOW), highest)
            self._searches.append(fast)
        if lowest < SLOW_BELOW:
            slow = _SlowSearch(self.sample_rate, self.settings, lowest, min(highest, SLOW_BELOW))
            self._searches.append(slow)
        self._event: _Event | None = None

    def _follow(self, pieces: tuple[_Slice, ...]) -> list[Passage]:
        """Lets every search look at the next slice; returns the insects that are certain now."""
        for search, piece in zip(self._searches, pieces, strict=True):
            if not search.follow(piece):
                continue
            self._event = event = self._event or _Event()
            is_slow = isinstance(search, _SlowSearch)
            outcome = search.finish_passage()
            if isinstance(outcome, Ignored):
                (event.slow_ignored if is_slow else event.fast_ignored).append(outcome)
            else:
                (event.slow if is_slow else event.fast).append(outcome)

        if self._event and not any(search.is_passing for search in self._searches):
            return self._conclude(self._event)
        return []

    def _conclude(self, event: _Event) -> list[Passage]:
        """Decides what it was, once nothing is passing any more."""
        if event.slow and not event.still_here and all(map(event.is_overtone, event.fast)):
            self._event = None
            return event.slow

        fast_is_here = event.still_here or bool(event.fast)
        ignored = event.fast_ignored
        if not fast_is_here and _highest(event.slow_ignored) > _highest(ignored):
            # Mostly slow, so the second search knows better what it was.
            ignored = event.slow_ignored
        self.ignored += len(ignored)
        self.last_ignored.extend(ignored)

        # A fast insect that stays in the light must not be taken for a slow one next.
        stays = fast_is_here and self._searches[0].waiting_for_silence
        self._event = _Event(still_here=True) if stays else None
        return event.fast


class _Search:
    """Looks for wing beats between two frequencies."""

    slices_after = SLICES_AFTER
    fewest_wingbeats = 0  # any number, but measuring always takes two

    def __init__(self, sample_rate: int, settings: Settings, lowest: float, highest: float):
        self.sample_rate = sample_rate
        self.settings = settings
        self.lowest = lowest
        self.highest = highest
        self.waiting_for_silence = False

        self._before: deque[_Slice] = deque(maxlen=SLICES_BEFORE)
        self._passing: list[_Slice] = []
        self._slices_below = 0
        self._filter = wingbeat_filter(sample_rate, lowest, highest)
        self._filter_state: np.ndarray | None = None

    @property
    def is_passing(self) -> bool:
        return bool(self._passing)

    def cut_into_slices(self, raw: np.ndarray, position: int) -> list[_Slice]:
        filtered = self._apply_filter(raw) * self.settings.gain
        length = self.sample_rate // LEVELS_PER_SECOND
        slices = []
        for start in range(0, len(raw), length):
            part = slice(start, start + length)
            level = float(np.max(np.abs(filtered[part])))
            slices.append(_Slice(position + start, raw[part], filtered[part], level))
        return slices

    def _apply_filter(self, raw: np.ndarray) -> np.ndarray:
        if self._filter_state is None:
            # Start as if the first value had been there forever, to avoid a jump.
            self._filter_state = sosfilt_zi(self._filter) * raw[0]
        filtered, self._filter_state = sosfilt(self._filter, raw, zi=self._filter_state)
        return filtered

    def follow(self, piece: _Slice) -> bool:
        """Decides whether something is passing; True once it is over."""
        is_loud = piece.level >= self.settings.threshold
        self._slices_below = 0 if is_loud else self._slices_below + 1
        has_left = self._slices_below >= self.slices_after

        if self.waiting_for_silence:
            self.waiting_for_silence = not has_left
        elif self._passing:
            self._passing.append(piece)
            if has_left or len(self._passing) >= LONGEST_PASSAGE:
                self.waiting_for_silence = not has_left
                return True
        elif is_loud:
            self._passing = [piece]
        else:
            self._before.append(piece)
        return False

    def finish_passage(self) -> Passage | Ignored:
        before, passing = list(self._before), self._passing
        self._before.clear()
        self._passing = []

        loud = passing[: len(passing) - self._slices_below]
        start_sample = loud[0].start_sample
        duration_ms = len(loud) * 1000 / LEVELS_PER_SECOND
        amplitude = max(piece.level for piece in loud)

        samples, rate = self._measured_part(loud)
        wingbeat = measure_wingbeat(samples, rate, self.lowest, self.highest)
        is_clear = (
            wingbeat is not None
            and wingbeat.clarity >= self.settings.min_clarity
            and wingbeat.frequency * duration_ms / 1000 >= self.fewest_wingbeats
        )
        if duration_ms < self.settings.min_duration_ms:
            reason = TOO_SHORT
        elif is_clear:
            reason = None
        elif not self.lowest <= strongest_frequency(samples, rate) <= self.highest:
            reason = NO_WINGBEAT
            wingbeat = None  # what was measured is only a part of something else
        else:
            reason = IRREGULAR

        if reason:
            return Ignored(
                reason=reason,
                start_sample=start_sample,
                duration_ms=duration_ms,
                amplitude=amplitude,
                frequency=wingbeat.frequency if wingbeat else None,
                clarity=wingbeat.clarity if wingbeat else None,
            )

        recorded = before + passing
        return Passage(
            start_sample=start_sample,
            duration_ms=duration_ms,
            frequency=wingbeat.frequency,
            clarity=wingbeat.clarity,
            amplitude=amplitude,
            recording=np.concatenate([piece.raw for piece in recorded]),
            recording_start_sample=recorded[0].start_sample,
        )

    def _measured_part(self, loud: list[_Slice]) -> tuple[np.ndarray, float]:
        """The samples in which the wing beat is measured, and how many there are per second."""
        return np.concatenate([piece.filtered for piece in _loudest_part(loud)]), self.sample_rate


class _SlowSearch(_Search):
    """Looks for slow wing beats: waits longer, and measures the whole passage."""

    fewest_wingbeats = SLOW_FEWEST_WINGBEATS

    def __init__(self, sample_rate: int, settings: Settings, lowest: float, highest: float):
        super().__init__(sample_rate, settings, lowest, highest)
        self.slices_after = max(SLICES_AFTER, round(SLOW_PAUSE * LEVELS_PER_SECOND / lowest))

    def _measured_part(self, loud: list[_Slice]) -> tuple[np.ndarray, float]:
        every = max(1, self.sample_rate // SLOW_SAMPLE_RATE)
        samples = np.concatenate([piece.filtered for piece in loud])
        return samples[::every], self.sample_rate / every


def wingbeat_filter(sample_rate: int, min_frequency: float, max_frequency: float) -> np.ndarray:
    """Lets only this range of wing beats pass, for use with scipy's `sosfilt`."""
    # A little wider than the range, so insects at its edges are not weakened.
    low = min_frequency * 0.8
    high = min(max_frequency * 1.25, sample_rate * 0.45)
    return butter(2, [low, high], "bandpass", fs=sample_rate, output="sos")


def _loudest_part(slices: list[_Slice]) -> list[_Slice]:
    loudest = max(range(len(slices)), key=lambda i: slices[i].level)
    first = max(0, min(loudest - MEASURED_PART // 2, len(slices) - MEASURED_PART))
    return slices[first : first + MEASURED_PART]


def _highest(ignored: list[Ignored]) -> float:
    return max((signal.amplitude for signal in ignored), default=0)
