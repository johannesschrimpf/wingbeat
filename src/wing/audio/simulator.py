"""Pretends to be the sensor: background noise with insects flying past now and then."""

import math
import time
from dataclasses import dataclass
from datetime import datetime

import numpy as np

from wing.audio.source import BLOCKS_PER_SECOND
from wing.settings import Settings

LAMP_FLICKER_HZ = 100  # lamps on 50 Hz mains flicker 100 times per second


@dataclass(frozen=True)
class Species:
    name: str
    frequency: float
    """Typical wing beats per second at 22 °C. Rough textbook values, only for testing."""
    spread: float
    """How much individuals differ (standard deviation in Hz)."""


SPECIES = [
    Species("Moth", 65, 5),
    Species("Housefly", 180, 12),
    Species("Honeybee", 230, 12),
    Species("Mosquito", 450, 30),
]


class Simulator:
    name = "Simulator"

    def __init__(self, settings: Settings, seed: int | None = None):
        self.settings = settings
        self.sample_rate = settings.sample_rate
        self._random = np.random.default_rng(seed)
        self._position = 0
        self._upcoming = np.zeros(0)  # sound of insects that are on their way
        self._next_block_at: float | None = None

    def read(self) -> np.ndarray:
        now = time.monotonic()
        if self._next_block_at is None or now - self._next_block_at > 1:
            self._next_block_at = now  # just started, or the computer was asleep
        self._next_block_at += 1 / BLOCKS_PER_SECOND
        time.sleep(max(0, self._next_block_at - now))
        return self.generate(self.sample_rate // BLOCKS_PER_SECOND)

    def close(self) -> None:
        pass

    def send_insect(self, frequency: float) -> None:
        """Lets one insect with this wing beat pass the sensor right away."""
        self._add(self._insect(frequency), delay=0.05)

    def knock(self) -> None:
        """Bumps the box. This must not be detected as an insect."""
        length = int(0.12 * self.sample_rate)
        self._add(self._random.normal(0, 0.3, length) * np.exp(-np.linspace(0, 8, length)), 0.05)

    def generate(self, count: int) -> np.ndarray:
        """The next `count` samples, without waiting."""
        self._let_random_insects_pass(count)
        t = (self._position + np.arange(count)) / self.sample_rate
        self._position += count

        level = self.settings.simulator_noise
        audio = self._random.normal(0, level, count)
        audio += 0.5 * level * np.sin(2 * math.pi * LAMP_FLICKER_HZ * t)

        insects, self._upcoming = self._upcoming[:count], self._upcoming[count:]
        audio[: len(insects)] += insects
        return np.clip(audio, -1, 1)

    def _let_random_insects_pass(self, count: int) -> None:
        seconds = count / self.sample_rate
        expected = self.settings.simulator_passages_per_minute * seconds / 60
        for _ in range(self._random.poisson(expected)):
            species = SPECIES[self._random.integers(len(SPECIES))]
            frequency = random_wingbeat(
                species, simulated_temperature(datetime.now()), self._random
            )
            self._add(self._insect(frequency), delay=self._random.uniform(0, seconds))

    def _insect(self, frequency: float) -> np.ndarray:
        """A wing beat with overtones that swells and fades as the insect crosses the beam."""
        count = int(self._random.uniform(0.08, 0.25) * self.sample_rate)
        t = np.arange(count) / self.sample_rate
        overtones = [1, self._random.uniform(0.2, 0.7), self._random.uniform(0, 0.3)]
        wave = sum(
            strength * np.sin(2 * math.pi * frequency * (i + 1) * t + self._random.uniform(0, 6))
            for i, strength in enumerate(overtones)
        )
        loudness = self._random.uniform(0.15, 0.6)
        return loudness * wave / np.abs(wave).max() * np.sin(np.linspace(0, math.pi, count))

    def _add(self, sound: np.ndarray, delay: float) -> None:
        start = int(delay * self.sample_rate)
        missing = start + len(sound) - len(self._upcoming)
        if missing > 0:
            self._upcoming = np.concatenate([self._upcoming, np.zeros(missing)])
        self._upcoming[start : start + len(sound)] += sound


def simulated_temperature(when: datetime) -> float:
    """A summer day: 14 °C before sunrise, 28 °C in the afternoon."""
    hour = when.hour + when.minute / 60
    return 21 + 7 * math.cos(2 * math.pi * (hour - 15) / 24)


def random_wingbeat(species: Species, temperature: float, random: np.random.Generator) -> float:
    """One individual's wing beat. Insects beat about 1 % faster per degree."""
    return random.normal(species.frequency, species.spread) * (1 + 0.01 * (temperature - 22))
