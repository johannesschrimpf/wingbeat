import pytest
from pydantic import ValidationError

from wing.settings import Settings, load_settings, save_settings


def test_settings_survive_a_restart(tmp_path):
    save_settings(Settings(gain=7.5, source="soundcard", device="USB Audio"), tmp_path)

    loaded = load_settings(tmp_path)

    assert (loaded.gain, loaded.source, loaded.device) == (7.5, "soundcard", "USB Audio")


def test_first_start_uses_defaults(tmp_path):
    assert load_settings(tmp_path) == Settings()


def test_damaged_file_falls_back_to_defaults_and_is_kept_for_inspection(tmp_path):
    (tmp_path / "settings.json").write_text("{ not json")

    assert load_settings(tmp_path) == Settings()
    assert (tmp_path / "settings.broken.json").read_text() == "{ not json"


def test_lowest_frequency_must_be_below_the_highest():
    with pytest.raises(ValidationError, match="lowest wing beat"):
        Settings(min_frequency=500, max_frequency=400)


def test_the_lowest_wingbeat_can_be_as_slow_as_wing_can_measure():
    assert Settings(min_frequency=2).min_frequency == 2


@pytest.mark.parametrize(
    "change", [{"gain": 0}, {"threshold": 0}, {"min_clarity": 1.5}, {"min_frequency": 1}]
)
def test_rejects_impossible_values(change):
    with pytest.raises(ValidationError):
        Settings(**change)
