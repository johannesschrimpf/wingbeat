"""Invents a few weeks of detections, to try the overview and the plots without waiting."""

from datetime import datetime, timedelta

import numpy as np

from wing.audio.simulator import SPECIES, random_wingbeat, simulated_temperature
from wing.storage import DetectionStore

# When each species is out: (hour of the day, how many hours around it, insects per day)
ACTIVITY = {
    "Moth": [(23, 2.5, 20)],
    "Housefly": [(13, 4, 35)],
    "Honeybee": [(14, 3, 50)],
    "Mosquito": [(5, 1.2, 15), (21, 1.5, 40)],
}


def add_sample_data(
    store: DetectionStore, days: int, now: datetime | None = None, seed: int | None = None
) -> int:
    """Adds detections for the last `days` days, today included. Returns how many."""
    now = now or datetime.now().astimezone()
    random = np.random.default_rng(seed)
    count = 0
    for days_ago in reversed(range(days)):
        midnight = (now - timedelta(days=days_ago)).replace(hour=0, minute=0, second=0)
        weather = random.normal(0, 2.5)  # some days are warmer, and more insects fly then
        for species in SPECIES:
            for hour, spread, per_day in ACTIVITY[species.name]:
                for _ in range(random.poisson(per_day * max(0.1, 1 + weather / 5))):
                    when = midnight + timedelta(hours=random.normal(hour, spread) % 24)
                    if when > now:
                        continue
                    temperature = simulated_temperature(when) + weather + random.normal(0, 0.5)
                    store.add(
                        time=when,
                        frequency_hz=random_wingbeat(species, temperature, random),
                        amplitude=random.uniform(0.1, 0.6),
                        clarity=random.uniform(0.8, 0.99),
                        duration_ms=random.uniform(60, 220),
                        temperature_c=temperature,
                        gain=1,
                    )
                    count += 1
    return count
