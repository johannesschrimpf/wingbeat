import time

import numpy as np
import pytest

from wing.audio.simulator import SPECIES, Simulator
from wing.detection.detector import WingbeatDetector
from wing.settings import Settings


def listen(simulator, seconds, settings=None):
    """Runs the simulated audio through the real detector, faster than real time."""
    detector = WingbeatDetector(simulator.sample_rate, settings or simulator.settings)
    audio = simulator.generate(int(seconds * simulator.sample_rate))
    return detector.process(audio).passages, detector


def quiet(**changes):
    return Settings(simulator_passages_per_minute=0, **changes)


@pytest.mark.parametrize("species", SPECIES, ids=lambda s: s.name)
def test_a_requested_insect_is_detected_at_its_frequency(species):
    simulator = Simulator(quiet(), seed=1)

    simulator.send_insect(species.frequency)
    found, _ = listen(simulator, 2)

    assert len(found) == 1
    assert found[0].frequency == pytest.approx(species.frequency, rel=0.02)


def test_a_knock_is_not_detected_as_an_insect():
    simulator = Simulator(quiet(), seed=1)

    simulator.knock()
    found, detector = listen(simulator, 2)

    assert found == []
    assert detector.ignored == 1


def test_nothing_passes_when_the_rate_is_zero():
    found, _ = listen(Simulator(quiet(), seed=1), 30)

    assert found == []


def test_insects_pass_about_as_often_as_set():
    simulator = Simulator(Settings(simulator_passages_per_minute=20), seed=1)

    found, _ = listen(simulator, 600)

    assert 160 <= len(found) <= 220


def test_audio_continues_across_blocks():
    simulator = Simulator(quiet(), seed=1)
    simulator.send_insect(230)
    detector = WingbeatDetector(simulator.sample_rate, simulator.settings)

    found = []
    for _ in range(40):
        found += detector.process(simulator.generate(simulator.sample_rate // 20)).passages

    assert len(found) == 1
    assert found[0].frequency == pytest.approx(230, rel=0.02)


def test_new_settings_apply_while_running():
    simulator = Simulator(quiet(simulator_noise=0), seed=1)
    before = simulator.generate(4410)

    simulator.settings = quiet(simulator_noise=0.05)

    assert np.std(simulator.generate(4410)) > 10 * np.std(before)


def test_audio_arrives_in_real_time():
    simulator = Simulator(quiet(), seed=1)
    started = time.monotonic()

    received = sum(len(simulator.read()) for _ in range(6))

    assert received / simulator.sample_rate == pytest.approx(0.3, abs=0.01)
    assert time.monotonic() - started == pytest.approx(0.3, abs=0.1)
