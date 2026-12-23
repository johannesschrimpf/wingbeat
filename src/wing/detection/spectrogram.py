"""Prepares a saved recording as a picture: how strong is every frequency at every moment?

The wing beat is a line in it, and its overtones are weaker lines at 2, 3, 4 … times its frequency.
"""

import base64
from dataclasses import dataclass

import numpy as np
from scipy.fft import next_fast_len
from scipy.signal import ShortTimeFFT, resample_poly
from scipy.signal.windows import hann

HIGHEST_FREQUENCY = 5000  # Hz
WINGBEATS_SHOWN = 20  # the picture reaches up to this multiple of the wing beat

# Every column is calculated from this many wing beats around it. More make the lines thinner, but
# blur what changes in the meantime. At least 4 are needed to see a gap between two lines.
WINGBEATS_PER_COLUMN = 8

MOST_COLUMNS = 160
ROWS = 256

WEAKEST_DB = -60  # weaker than this is never shown, 1/1000 of the strongest
# In a noisy recording the scale ends earlier, where the weakest part of the picture is.
BACKGROUND_SHARE = 20  # percent
HIGHEST_WEAKEST_DB = -30


@dataclass(frozen=True)
class Spectrogram:
    seconds: float
    """Length of the recording."""
    highest_hz: float
    """The upper edge of the picture; the lower one is 0."""
    fitting_hz: float
    """The upper edge that suits this wing beat."""
    full_hz: float
    """The highest upper edge that is possible. Not above `fitting_hz` if there is no choice."""

    columns: int
    rows: int
    column_seconds: float
    """Time from one column to the next. The middle of the first one is at 0."""

    weakest_db: float
    """The lower end of the scale. The upper end is 0, the strongest point of the wing beat."""
    strengths: str
    """One byte per point, in Base64: 0 = `weakest_db` or less, 255 = 0 dB or more. The rows follow
    each other, beginning with the lowest frequency."""


def spectrogram(
    recording: np.ndarray, sample_rate: int, frequency: float, full: bool = False
) -> Spectrogram | None:
    """`frequency` is the measured wing beat. `full` shows everything up to 5000 Hz."""
    if len(recording) < 2:
        return None
    seconds = len(recording) / sample_rate
    full_hz = min(HIGHEST_FREQUENCY, sample_rate / 2)
    fitting_hz = _fitting_range(frequency, full_hz)
    highest = full_hz if full else fitting_hz

    # Fewer samples are enough for low frequencies and save a lot of work and memory.
    step = max(1, int(sample_rate / (2.5 * highest)))
    signal = resample_poly(recording, 1, step, padtype="line")
    strengths, column_seconds = _strengths(signal, sample_rate / step, frequency, highest)

    # Slower movements, like the shadow of the body, can be stronger than the wing beat. They are
    # shown, but the scale does not depend on them.
    wingbeat_row = min(int(0.75 * frequency / highest * ROWS), ROWS - 1)
    strongest = max(strengths[wingbeat_row:].max(), 1e-9)
    decibels = 20 * np.log10(np.maximum(strengths / strongest, 1e-9))
    background = np.percentile(decibels, BACKGROUND_SHARE)
    weakest = float(np.clip(background, WEAKEST_DB, HIGHEST_WEAKEST_DB).round())
    levels = np.clip(255 * (1 - decibels / weakest), 0, 255).round().astype(np.uint8)
    return Spectrogram(
        seconds=round(seconds, 4),
        highest_hz=highest,
        fitting_hz=fitting_hz,
        full_hz=full_hz,
        columns=levels.shape[1],
        rows=ROWS,
        column_seconds=column_seconds,
        weakest_db=weakest,
        strengths=base64.b64encode(levels.tobytes()).decode(),
    )


def _fitting_range(frequency: float, full_hz: float) -> float:
    """Room for enough overtones, as a round number, or everything if that is hardly more."""
    wanted = max(WINGBEATS_SHOWN * frequency, 10)
    round_to = 10 ** (np.floor(np.log10(wanted)) - 1)
    fitting = float(np.ceil(round(wanted / round_to, 6)) * round_to)
    return fitting if 1.5 * fitting < full_hz else full_hz


def _strengths(
    signal: np.ndarray, sample_rate: float, frequency: float, highest: float
) -> tuple[np.ndarray, float]:
    """The strength for every row (frequency) and column (time), and the time between columns."""
    columns_apart = -(-len(signal) // (MOST_COLUMNS - 1))
    window = WINGBEATS_PER_COLUMN * sample_rate / max(frequency, 1)
    window = max(window, 2 * columns_apart)  # otherwise something between two columns is missed
    window = max(1, int(min(window, len(signal) / 2)))  # longer, there would be no "when" any more
    columns_apart = max(columns_apart, window // 16)

    # At least three points per row, so that every row has one.
    size = next_fast_len(max(window, int(3 * ROWS * sample_rate / highest)), real=True)
    transform = ShortTimeFFT(hann(window + 2)[1:-1], columns_apart, sample_rate, mfft=size)
    columns = -(-len(signal) // columns_apart) + 1
    # The recording is mirrored at its ends. With silence instead, they would look like a click.
    # Every column loses its average, which only says how much light the sound card takes for zero.
    points = transform.stft_detrend(signal, "constant", p0=0, p1=columns, padding="even")
    points = np.abs(points)

    rows = np.searchsorted(transform.f, np.arange(ROWS + 1) * highest / ROWS)
    return np.maximum.reduceat(points[: rows[-1]], rows[:-1]), columns_apart / sample_rate
