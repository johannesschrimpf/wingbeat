"""Small synthetic signals shared by the tests."""

import numpy as np
from scipy.special import expit

RATE = 44_100


def tone(frequency, seconds, harmonics=(1.0,), amplitude=1.0, rate=RATE):
    """A steady wing beat: a fundamental plus overtones, scaled to `amplitude` at its peak."""
    t = np.arange(int(seconds * rate)) / rate
    wave = sum(a * np.sin(2 * np.pi * frequency * (i + 1) * t) for i, a in enumerate(harmonics))
    return amplitude * wave / np.max(np.abs(wave))


def passage(frequency, seconds, amplitude=0.5, harmonics=(1.0, 0.4), rate=RATE):
    """One insect crossing the light beam: a wing beat that swells and fades."""
    wave = tone(frequency, seconds, harmonics, amplitude, rate)
    return wave * np.sin(np.linspace(0, np.pi, len(wave)))


def noise(seconds, level=0.005, rate=RATE, seed=1):
    return np.random.default_rng(seed).normal(0, level, int(seconds * rate))


def slow_movement(dip, edge, depth, level=0.0015, seed=1, rate=RATE):
    """1.5 seconds in which something dark, like a hand, covers the light for `dip` seconds.

    `edge` is how quickly it comes and goes (seconds), `depth` how much light it takes away.
    """
    t = np.arange(int(1.5 * rate)) / rate
    covered = expit((t - 0.5) / edge) - expit((t - 0.5 - dip) / edge)
    return np.clip(noise(1.5, level, rate, seed) - depth * covered, -1, 1)
