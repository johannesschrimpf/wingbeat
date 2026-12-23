"""The temperature that is stored with every detection."""

from datetime import datetime

from wing.audio.simulator import simulated_temperature
from wing.settings import Settings


def read_temperature(settings: Settings) -> float | None:
    """Degrees Celsius, or None if unknown.

    To connect a real sensor, read it here. The value then appears in the live view, in the
    files and in the temperature plot without any further change. This is called for every
    detection, so it should answer within a few milliseconds.
    """
    if settings.source == "simulator":
        return simulated_temperature(datetime.now())
    return None
