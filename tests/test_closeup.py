import numpy as np
import pytest

from signals import RATE, noise, passage, slow_insect
from wing.detection.closeup import closeup
from wing.settings import Settings

LOW_LIMIT = Settings(min_frequency=2)


def test_a_low_limit_does_not_let_the_body_shadow_hide_the_wingbeats():
    recording = passage(200, 0.3, amplitude=0.1) - 0.4 * np.hanning(int(0.3 * RATE))
    recording = np.concatenate([noise(0.1), recording, noise(0.1)])

    assert closeup(recording, RATE, LOW_LIMIT) == closeup(recording, RATE, Settings())


def test_shows_several_beats_and_the_frequency_of_a_slow_insect():
    recording = slow_insect(5, 2)

    shown = closeup(recording, RATE, LOW_LIMIT, frequency=5)

    strongest = max(shown.spectrum, key=lambda point: point[1])
    assert strongest[0] == pytest.approx(5, abs=0.5)
    assert shown.waveform[-1][0] / 1000 * 5 > 4  # wing beats


@pytest.mark.parametrize("lowest", [50, 100])
def test_still_shows_a_slow_insect_after_the_limit_was_raised(lowest):
    shown = closeup(slow_insect(8, 1), RATE, Settings(min_frequency=lowest), frequency=8)

    strongest = max(shown.spectrum, key=lambda point: point[1])
    assert strongest[0] == pytest.approx(8, abs=1)
