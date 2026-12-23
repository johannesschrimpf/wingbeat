"""Everything that can be adjusted, and the file it is kept in.

The web interface changes these values. They are saved in `data/settings.json`.
"""

import logging
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

from wing.audio.soundcard import ALSA_ADDRESS

log = logging.getLogger(__name__)

FILE_NAME = "settings.json"


class Settings(BaseModel):
    # Where the audio comes from
    source: Literal["soundcard", "simulator"] = "simulator"
    device: str | None = None
    """Name of the sound card; None if none has been chosen yet."""
    sample_rate: int = Field(44_100, ge=8_000, le=192_000)

    # What counts as an insect
    gain: float = Field(1.0, ge=0.1, le=100)
    """The signal is multiplied by this before it is compared with the threshold."""
    threshold: float = Field(0.05, ge=0.001, le=1)
    """An insect is suspected when the amplitude rises above this (1 = full scale)."""
    min_frequency: float = Field(50, ge=2, le=5_000)
    max_frequency: float = Field(1_200, ge=20, le=5_000)
    """Wing beats per second to listen for. Everything outside this range is filtered out.
    Below 50, Wing also looks for slow wing beats, which takes more time (see `detector.py`)."""
    min_duration_ms: float = Field(20, ge=0, le=1_000)
    """Shorter signals are ignored as clicks."""
    min_clarity: float = Field(0.55, ge=0, le=1)
    """How regular the signal must be; lower values accept more, including knocks and noise."""

    save_recordings: bool = True
    """Keep a short WAV file of every detection."""

    # Simulator
    simulator_passages_per_minute: float = Field(12, ge=0, le=120)
    simulator_noise: float = Field(0.005, ge=0, le=0.2)
    """Loudness of the simulated background noise."""

    @field_validator("device")
    @classmethod
    def _card_is_known_by_its_name_alone(cls, device: str | None) -> str | None:
        return device and ALSA_ADDRESS.sub("", device)

    @model_validator(mode="after")
    def _frequency_range_is_not_empty(self) -> "Settings":
        if self.min_frequency >= self.max_frequency:
            raise ValueError("The lowest wing beat must be below the highest.")
        return self


def load_settings(folder: Path) -> Settings:
    path = folder / FILE_NAME
    if not path.exists():
        return Settings()
    try:
        return Settings.model_validate_json(path.read_text())
    except ValidationError as error:
        broken = folder / "settings.broken.json"
        path.replace(broken)
        log.warning("Using default settings, %s could not be read: %s", broken, error)
        return Settings()


def save_settings(settings: Settings, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    # Write a new file and swap it in, so a power cut never leaves half a file behind.
    temporary = folder / (FILE_NAME + ".new")
    temporary.write_text(settings.model_dump_json(indent=2))
    temporary.replace(folder / FILE_NAME)
