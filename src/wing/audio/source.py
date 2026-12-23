"""What every audio input has in common."""

from typing import Protocol

import numpy as np

BLOCKS_PER_SECOND = 20


class AudioError(Exception):
    """The audio input does not work. The message is shown to the user."""

    def __init__(self, message: str, code: str | None = None, **values: str):
        """The web interface translates the message by its `code` and fills in the `values`.

        Its texts are in `frontend/src/texts`, under `problems`.
        """
        super().__init__(message)
        self.code = code
        self.values = values


class AudioSource(Protocol):
    name: str
    """Shown in the web interface, e.g. "USB Audio Device"."""

    sample_rate: int

    def read(self) -> np.ndarray:
        """Waits for the next 1/20 second of audio and returns it as values from -1 to 1."""

    def close(self) -> None: ...
