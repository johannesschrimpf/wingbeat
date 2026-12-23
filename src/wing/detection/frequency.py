"""Measures how fast an insect beat its wings in a short piece of audio."""

from dataclasses import dataclass

import numpy as np
from scipy.ndimage import uniform_filter1d

# An overtone can be louder than the wing beat itself. We therefore also try the loudest
# frequency divided by 2, 3 and 4.
OVERTONES_TO_TRY = (1, 2, 3, 4)

# A lower frequency only wins if it explains the signal clearly better: the highest candidate
# that reaches this share of the best clarity is chosen.
GOOD_ENOUGH = 0.9


@dataclass(frozen=True)
class Wingbeat:
    frequency: float
    """Wing beats per second (Hz)."""

    clarity: float
    """How regular the signal is: 1 = repeats perfectly, 0 = no repetition (noise, a knock)."""


def measure_wingbeat(
    samples: np.ndarray, sample_rate: int, min_frequency: float, max_frequency: float
) -> Wingbeat | None:
    """Finds the wing beat frequency, or None if there is none (silence, too short)."""
    if len(samples) < 2 * sample_rate / max_frequency or not np.any(samples):
        return None

    frequencies, strengths = _fft(samples, sample_rate)
    # One FFT step wider, because a wing beat right at the limit can peak just outside.
    step = frequencies[1]
    allowed = (frequencies > min_frequency - step) & (frequencies < max_frequency + step)
    peaks = allowed & _is_peak(strengths)
    if not np.any(peaks):
        return None
    peak = int(np.argmax(np.where(peaks, strengths, 0)))
    loudest = _refine_peak(frequencies, strengths, peak)

    candidates = []
    for divisor in OVERTONES_TO_TRY:
        frequency = loudest / divisor
        clarity = _clarity(samples, sample_rate, frequency)
        if clarity is not None and (divisor == 1 or frequency >= min_frequency):
            candidates.append(Wingbeat(frequency, clarity))
    if not candidates:
        return None

    best = max(candidate.clarity for candidate in candidates)
    chosen = next(c for c in candidates if c.clarity >= GOOD_ENOUGH * best)

    # A slow movement, like a hand, hardly changes within one wing beat and so looks regular too.
    # A real wing beat is still regular without it. We report the lower of the two values, because
    # removing the movement leaves ripples that can look regular when it was very short.
    without_movement = _remove_slow_movement(samples, sample_rate, chosen.frequency)
    clarity = _clarity(without_movement, sample_rate, chosen.frequency)
    return Wingbeat(chosen.frequency, min(chosen.clarity, clarity))


def strongest_frequency(samples: np.ndarray, sample_rate: int) -> float:
    """The frequency (Hz) with the most strength, whether it is a wing beat or not."""
    frequencies, strengths = _fft(samples, sample_rate)
    return float(frequencies[np.argmax(strengths)])


def spectrum(
    samples: np.ndarray, sample_rate: int, max_frequency: float
) -> tuple[np.ndarray, np.ndarray]:
    """Frequencies and their strengths (0 to 1) up to `max_frequency`, for plotting."""
    frequencies, strengths = _fft(samples, sample_rate)
    shown = frequencies <= max_frequency
    strengths = strengths[shown]
    return frequencies[shown], strengths / max(strengths.max(), 1e-12)


def _fft(samples: np.ndarray, sample_rate: int) -> tuple[np.ndarray, np.ndarray]:
    # Padding with zeros to at least one second gives a point for every 1 Hz or finer.
    size = 2 ** int(np.ceil(np.log2(max(len(samples), sample_rate))))
    windowed = samples * np.hanning(len(samples))
    return np.fft.rfftfreq(size, 1 / sample_rate), np.abs(np.fft.rfft(windowed, size))


def _is_peak(strengths: np.ndarray) -> np.ndarray:
    """True for every point that is stronger than both of its neighbours.

    After a slow movement the strength just falls from the lower limit on. The strongest point is
    then the limit itself, which is not a wing beat.
    """
    middle = strengths[1:-1]
    peaks = (middle > strengths[:-2]) & (middle > strengths[2:])
    return np.concatenate([[False], peaks, [False]])


def _refine_peak(frequencies: np.ndarray, strengths: np.ndarray, peak: int) -> float:
    """Fits a parabola through the peak and its neighbours to read between two FFT points."""
    if not 0 < peak < len(strengths) - 1:
        return float(frequencies[peak])
    left, middle, right = strengths[peak - 1 : peak + 2]
    curvature = left - 2 * middle + right
    offset = 0.5 * (left - right) / curvature if curvature else 0.0
    offset = np.clip(offset, -0.5, 0.5)  # further away, the neighbour would be the stronger one
    return float(frequencies[peak] + offset * (frequencies[1] - frequencies[0]))


def _remove_slow_movement(samples: np.ndarray, sample_rate: int, frequency: float) -> np.ndarray:
    """Subtracts the average over one wing beat; the wing beat itself averages to zero and stays.

    "Slow" means slower than the wing beat that was measured, so slow wing beats are kept as well.
    The first round removes most of a slow movement, the second the little that is left.
    """
    one_wingbeat = round(sample_rate / frequency)
    for _ in range(2):
        samples = samples - uniform_filter1d(samples, one_wingbeat)
    return samples


def _clarity(samples: np.ndarray, sample_rate: int, frequency: float) -> float | None:
    """Compares the signal with itself one wing beat later; None if it is too short for that."""
    period = sample_rate / frequency
    if len(samples) < 2 * period:
        return None
    # The strength is averaged over one wing beat. Otherwise the clarity of a short passage would
    # depend on whether it happens to begin and end with a strong or a weak moment of the beat.
    energy = uniform_filter1d(samples**2, round(period))
    scores = []
    for lag in range(int(period * 0.98), int(np.ceil(period * 1.02)) + 1):
        match = 2 * np.dot(samples[:-lag], samples[lag:])
        perfect_match = np.sum(energy[:-lag]) + np.sum(energy[lag:])
        scores.append(match / perfect_match if perfect_match > 0 else 0.0)
    return float(np.clip(max(scores), 0, 1))
