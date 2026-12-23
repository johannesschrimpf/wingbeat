"""What every audio input has in common."""

from typing import Protocol

import numpy as np

BLOCKS_PER_SECOND = 20


class AudioError(Exception):
    """The audio input does not work. The message is shown to the user."""


class AudioSource(Protocol):
    name: str
    """Shown in the web interface, e.g. "USB Audio Device"."""

    sample_rate: int

    def read(self) -> np.ndarray:
        """Waits for the next 1/20 second of audio and returns it as values from -1 to 1."""

    def close(self) -> None: ...
