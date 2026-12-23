"""Small synthetic signals shared by the tests."""

import numpy as np
from scipy.signal import butter, sosfilt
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


def sweep(first, last, seconds, amplitude=0.09, start=0.0, rate=RATE):
    """Swells and fades within very few beats, from `first` to `last` beats per second.

    `start` is the point within a beat (0 to 1) at which it begins.
    """
    beats = start + np.cumsum(np.linspace(first, last, int(seconds * rate))) / rate
    return amplitude * np.sin(2 * np.pi * beats) * np.hanning(len(beats))


def overloaded_movement(seed, level=0.0015, rate=RATE):
    """1.2 seconds of irregular waving that is too strong for the sound card.

    Every wave has its own speed, between 2 and 17 waves per second.
    """
    speeds = np.random.default_rng(seed).uniform(2, 17, 30)
    waves = np.concatenate([np.sin(2 * np.pi * np.arange(0, 1, s / rate)) for s in speeds])
    waves = waves[: int(1.2 * rate)]
    audio = noise(3.5, level, rate, seed)
    audio[rate // 2 : rate // 2 + len(waves)] += 1.8 * np.hanning(len(waves)) * waves
    return np.clip(audio, -1, 1)


def noise(seconds, level=0.005, rate=RATE, seed=1):
    return np.random.default_rng(seed).normal(0, level, int(seconds * rate))


def knock(amplitude=0.6):
    """Someone bumps the box: a dull thump that dies away without a wing beat."""
    seconds = 0.12
    decay = np.exp(-np.linspace(0, 8, int(seconds * RATE)))
    return noise(seconds, amplitude / 2, seed=3) * decay


def slow_movement(dip, edge, depth, level=0.0015, seed=1, rate=RATE):
    """1.5 seconds in which something dark, like a hand, covers the light for `dip` seconds.

    `edge` is how quickly it comes and goes (seconds), `depth` how much light it takes away.
    """
    t = np.arange(int(1.5 * rate)) / rate
    covered = expit((t - 0.5) / edge) - expit((t - 0.5 - dip) / edge)
    return np.clip(noise(1.5, level, rate, seed) - depth * covered, -1, 1)


def slow_insect(frequency, seconds, amplitude=0.06, shadow=0.0, level=0.0015, seed=1):
    """An insect with a slow wing beat after 0.5 seconds of silence, as the sound card delivers it.

    `shadow` is how much light its body takes away while it is in the beam.
    """
    audio = noise(0.5 + seconds + 1.5, level, seed=seed)
    wings = passage(frequency, seconds, amplitude, harmonics=(1, 0.5, 0.2))
    start = RATE // 2
    audio[start : start + len(wings)] += wings - shadow * np.hanning(len(wings))
    return through_sound_card(audio)


def through_sound_card(audio, rate=RATE):
    """A sound card weakens everything below roughly 10 Hz."""
    return sosfilt(butter(1, 10, "highpass", fs=rate, output="sos"), audio)
