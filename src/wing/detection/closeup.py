"""Prepares a saved recording for display: the wing beats themselves and their frequencies."""

from dataclasses import dataclass

import numpy as np
from scipy.signal import sosfilt, sosfilt_zi

from wing.detection.detector import wingbeat_filter
from wing.detection.frequency import spectrum
from wing.settings import Settings

WAVEFORM_SECONDS = 0.1
SPECTRUM_SECONDS = 0.3
MOST_POINTS = 600


@dataclass(frozen=True)
class Closeup:
    waveform: list[tuple[float, float]]
    """Milliseconds and signal, for the loudest 1/10 second."""
    spectrum: list[tuple[float, float]]
    """Frequency (Hz) and strength (0 to 1)."""


def closeup(recording: np.ndarray, sample_rate: int, settings: Settings) -> Closeup | None:
    if len(recording) == 0:
        return None
    sos = wingbeat_filter(sample_rate, settings)
    signal, _ = sosfilt(sos, recording, zi=sosfilt_zi(sos) * recording[0])

    wave = _around_loudest(signal, int(WAVEFORM_SECONDS * sample_rate))
    milliseconds = np.arange(len(wave)) * 1000 / sample_rate
    frequencies, strengths = spectrum(
        _around_loudest(signal, int(SPECTRUM_SECONDS * sample_rate)),
        sample_rate,
        settings.max_frequency,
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
