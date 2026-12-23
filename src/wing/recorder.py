"""Runs in the background: listens to the audio, detects insects and saves them."""

import logging
import threading
import time
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal

import numpy as np

from wing.audio.simulator import Simulator
from wing.audio.soundcard import SoundCard
from wing.audio.source import AudioError, AudioSource
from wing.detection.detector import (
    LEVELS_PER_SECOND,
    DetectorResult,
    Passage,
    WingbeatDetector,
)
from wing.settings import Settings, save_settings
from wing.storage import Detection, DetectionStore, DiskFullError
from wing.temperature import read_temperature

log = logging.getLogger(__name__)

HISTORY_SECONDS = 15  # how much of the live view a newly opened page gets at once
CLIPPING_LEVEL = 0.99  # the sound card cannot measure anything louder than 1
WARNING_SECONDS = 2  # how long the input must be silent, or a clipping warning stays visible


def open_source(settings: Settings) -> AudioSource:
    if settings.source == "simulator":
        return Simulator(settings)
    return SoundCard(settings.device, settings.sample_rate)


@dataclass(frozen=True)
class Status:
    state: Literal["starting", "listening", "error"]
    message: str | None
    """What is wrong, if the state is "error"."""
    message_code: str | None
    """Short name of the message and the values in it, so that it can be translated."""
    message_values: dict[str, str]
    source_name: str | None
    sample_rate: int | None
    """Samples per second. A card that refuses the chosen rate delivers its own instead."""
    background_level: float
    clipping: bool
    """The input is too loud for the sound card; its own gain must be turned down."""
    silent: bool
    """The input delivers nothing at all, not even noise."""
    constantly_loud: bool
    """The level never drops below the threshold, so no insect can be told apart."""
    ignored: int
    """Signals above the threshold without a clear wing beat, since listening started."""
    detections_today: int
    temperature_c: float | None
    folder: str
    """Where the detections are stored."""


@dataclass(frozen=True)
class LiveUpdate:
    position: int
    """Number of levels since the program started. The last of `levels` is number position - 1."""
    levels: list[float]
    raw_low: list[float]
    """The lowest and highest raw value belonging to each level."""
    raw_high: list[float]
    detections: list[tuple[int, Detection]]
    """Detections, each with the number of the level at which it began."""


class LiveFeed:
    """The last few seconds of the signal and its detections, for the live view."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        # Always the same length, so that a number means the same moment in all three.
        history = HISTORY_SECONDS * LEVELS_PER_SECOND
        self._levels: deque[float] = deque(maxlen=history)
        self._raw_low: deque[float] = deque(maxlen=history)
        self._raw_high: deque[float] = deque(maxlen=history)
        self._detections: deque[tuple[int, int, Detection]] = deque(maxlen=100)
        self.position = 0

    def add(self, result: DetectorResult, detections: list[tuple[int, Detection]]) -> None:
        with self._lock:
            self._levels.extend(result.levels)
            self._raw_low.extend(result.raw_low)
            self._raw_high.extend(result.raw_high)
            self.position += len(result.levels)
            # Remember when each was published: that is later than when the insect arrived.
            self._detections.extend((self.position, at, found) for at, found in detections)

    def since(self, position: int) -> LiveUpdate:
        def newest(values: deque[float]) -> list[float]:
            return list(values)[-missing:] if missing > 0 else []

        with self._lock:
            missing = min(self.position - position, len(self._levels))
            oldest = self.position - len(self._levels)
            return LiveUpdate(
                position=self.position,
                levels=newest(self._levels),
                raw_low=newest(self._raw_low),
                raw_high=newest(self._raw_high),
                detections=[
                    (at, found)
                    for published, at, found in self._detections
                    if published > position and at >= oldest
                ],
            )


class Recorder:
    def __init__(
        self,
        data_folder: Path,
        settings: Settings,
        open_source: Callable[[Settings], AudioSource] = open_source,
        retry_seconds: float = 3,
    ):
        self.settings = settings
        self.live = LiveFeed()
        self.simulator: Simulator | None = None
        """The running simulator, or None while a sound card is used."""

        self._data_folder = data_folder
        # Simulated insects never end up between real ones: each source has its own folder.
        self._stores = {
            source: DetectionStore(data_folder / source) for source in ("soundcard", "simulator")
        }
        self._open_source = open_source
        self._retry_seconds = retry_seconds
        self._thread: threading.Thread | None = None
        self._stop = threading.Event()
        self._reopen = threading.Event()
        self._reset()

    def _reset(self, error: AudioError | None = None) -> None:
        self._error = error
        self._source_name: str | None = None
        self._detector: WingbeatDetector | None = None
        self._last_clipping = -np.inf
        self._last_sound = time.monotonic()

    @property
    def store(self) -> DetectionStore:
        """The detections of the source that is in use."""
        return self._stores[self.settings.source]

    def start(self) -> None:
        self._stop.clear()
        self._thread = threading.Thread(target=self._run, name="recorder", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._reopen.set()
        if self._thread:
            self._thread.join(timeout=5)

    def apply(self, settings: Settings) -> None:
        """Saves new settings and uses them from now on."""
        old, self.settings = self.settings, settings
        save_settings(settings, self._data_folder)
        if any(
            getattr(old, name) != getattr(settings, name)
            for name in ("source", "device", "sample_rate")
        ):
            self._reopen.set()

    def status(self) -> Status:
        error, detector, now = self._error, self._detector, time.monotonic()
        state = "error" if error else "listening" if detector else "starting"
        today = datetime.now().date()
        return Status(
            state=state,
            message=str(error) if error else None,
            message_code=error.code if error else None,
            message_values=error.values if error else {},
            source_name=self._source_name,
            sample_rate=detector.sample_rate if detector else None,
            background_level=detector.background_level if detector else 0,
            clipping=now - self._last_clipping < WARNING_SECONDS,
            silent=state == "listening" and now - self._last_sound > WARNING_SECONDS,
            constantly_loud=detector.constantly_loud if detector else False,
            ignored=detector.ignored if detector else 0,
            detections_today=len(self.store.find(today, today)),
            temperature_c=read_temperature(self.settings),
            folder=str(self.store.folder.resolve()),
        )

    def _run(self) -> None:
        while not self._stop.is_set():
            self._reopen.clear()
            try:
                self._listen()
            except (AudioError, DiskFullError) as error:
                if str(error) != str(self._error):  # not again with every attempt
                    log.warning("%s", error)
                if isinstance(error, DiskFullError):
                    error = AudioError(str(error), "disk_full")
                self._reset(error)
            except Exception as error:
                log.exception("Recording was interrupted")
                text = f"Recording was interrupted: {error}"
                self._reset(AudioError(text, "interrupted", reason=str(error)))
            else:
                self._reset()
                continue
            self._reopen.wait(self._retry_seconds)

    def _listen(self) -> None:
        """Listens until it is stopped or another source is chosen."""
        settings = self.settings
        store = self._stores[settings.source]
        store.check_space()
        source = self._open_source(settings)
        try:
            self._reset()
            self.simulator = source if isinstance(source, Simulator) else None
            detector = WingbeatDetector(source.sample_rate, settings)
            first_level = self.live.position
            received = 0
            log.info("Listening to %s at %d Hz", source.name, source.sample_rate)

            while not (self._reopen.is_set() or self._stop.is_set()):
                samples = source.read()
                received_at = datetime.now().astimezone()
                received += len(samples)
                self._source_name, self._detector = source.name, detector

                # Settings can change at any time through the web interface.
                detector.settings = self.settings
                if self.simulator:
                    self.simulator.settings = self.settings

                self._watch_input(samples)
                result = detector.process(samples)
                detections = []
                for passage in result.passages:
                    age = timedelta(seconds=(received - passage.start_sample) / source.sample_rate)
                    detection = self._save(
                        store, passage, received_at - age, source.sample_rate, detector.settings
                    )
                    level = passage.start_sample // (source.sample_rate // LEVELS_PER_SECOND)
                    detections.append((first_level + level, detection))
                self.live.add(result, detections)
        finally:
            self.simulator = None
            source.close()

    def _watch_input(self, samples: np.ndarray) -> None:
        loudest = np.max(np.abs(samples), initial=0)
        if loudest >= CLIPPING_LEVEL:
            self._last_clipping = time.monotonic()
        if loudest > 0:
            self._last_sound = time.monotonic()

    @staticmethod
    def _save(
        store: DetectionStore,
        passage: Passage,
        when: datetime,
        sample_rate: int,
        settings: Settings,
    ) -> Detection:
        detection = store.add(
            time=when,
            frequency_hz=passage.frequency,
            amplitude=passage.amplitude,
            clarity=passage.clarity,
            duration_ms=passage.duration_ms,
            temperature_c=read_temperature(settings),
            gain=settings.gain,
            recording=(passage.recording, sample_rate) if settings.save_recordings else None,
        )
        log.info("Insect at %.0f Hz (%s)", detection.frequency_hz, detection.id)
        return detection
