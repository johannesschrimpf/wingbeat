"""Prepares a saved recording for display: the wing beats themselves and their frequencies."""

from dataclasses import dataclass

import numpy as np
from scipy.signal import sosfilt, sosfilt_zi

from wing.detection.detector import SLOW_BELOW, wingbeat_filter
from wing.detection.frequency import spectrum
from wing.settings import Settings

WAVEFORM_SECONDS = 0.1
SPECTRUM_SECONDS = 0.3
SLOW_WAVEFORM_SECONDS = 1  # slow wing beats need more time to be seen
SLOW_SPECTRUM_SECONDS = 3
MOST_POINTS = 600


@dataclass(frozen=True)
class Closeup:
    waveform: list[tuple[float, float]]
    """Milliseconds and signal, for the loudest 1/10 second (1 second for slow wing beats)."""
    spectrum: list[tuple[float, float]]
    """Frequency (Hz) and strength (0 to 1)."""


def closeup(
    recording: np.ndarray, sample_rate: int, settings: Settings, frequency: float | None = None
) -> Closeup | None:
    """`frequency` is the wing beat that was measured; if it is not given, a fast one is assumed."""
    if len(recording) == 0:
        return None
    lowest, highest = settings.min_frequency, settings.max_frequency
    waveform_seconds, spectrum_seconds = WAVEFORM_SECONDS, SPECTRUM_SECONDS
    if frequency is not None and frequency < SLOW_BELOW:
        # The settings may have changed since then, so make sure that this wing beat is included.
        lowest, highest = min(lowest, frequency), min(highest, SLOW_BELOW)
        waveform_seconds, spectrum_seconds = SLOW_WAVEFORM_SECONDS, SLOW_SPECTRUM_SECONDS
    elif highest > SLOW_BELOW:
        lowest = max(lowest, SLOW_BELOW)  # without the slow shadow of the body

    sos = wingbeat_filter(sample_rate, lowest, highest)
    signal, _ = sosfilt(sos, recording, zi=sosfilt_zi(sos) * recording[0])

    wave = _around_loudest(signal, int(waveform_seconds * sample_rate))
    milliseconds = np.arange(len(wave)) * 1000 / sample_rate
    frequencies, strengths = spectrum(
        _around_loudest(signal, int(spectrum_seconds * sample_rate)), sample_rate, highest
    )
    return Closeup(_points(milliseconds, wave, 5), _points(frequencies, strengths, 3))


def _around_loudest(signal: np.ndarray, length: int) -> np.ndarray:
    first = int(np.argmax(np.abs(signal))) - length // 2
    first = max(0, min(first, len(signal) - length))
    return signal[first : first + length]


def _points(x: np.ndarray, y: np.ndarray, digits: int) -> list[tuple[float, float]]:
    every = -(-len(x) // MOST_POINTS) or 1
    return [
        (round(float(a), 2), round(float(b), digits))
        for a, b in zip(x[::every], y[::every], strict=True)
    ]
