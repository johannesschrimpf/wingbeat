"""PyAudio is replaced by a stand-in here, because tests must run without a sound card."""

import numpy as np
import pytest

from wing.audio import soundcard
from wing.audio.source import AudioError

PA_INT16 = 8


class FakePyAudio:
    """Two inputs and one output, like a Raspberry Pi with a USB sound card."""

    devices = [
        {"name": "Speakers", "maxInputChannels": 0, "defaultSampleRate": 44100.0},
        {"name": "Built-in", "maxInputChannels": 1, "defaultSampleRate": 44100.0},
        {"name": "USB Audio", "maxInputChannels": 2, "defaultSampleRate": 48000.0},
    ]
    supported = {(1, 44100, 1), (2, 48000, 2)}  # device, rate, channels
    opened = None
    terminated = 0

    def get_device_count(self):
        return len(self.devices)

    def get_device_info_by_index(self, index):
        return self.devices[index] | {"index": index}

    def is_format_supported(self, rate, input_device, input_channels, input_format):
        if (input_device, int(rate), input_channels) in self.supported:
            return True
        raise ValueError("Invalid sample rate")

    def open(self, **options):
        type(self).opened = options
        return FakeStream()

    def terminate(self):
        type(self).terminated += 1


class FakeStream:
    def stop_stream(self):
        pass

    def close(self):
        pass


@pytest.fixture(autouse=True)
def pyaudio(monkeypatch):
    fake = type("Fake", (FakePyAudio,), {"terminated": 0, "opened": None})
    monkeypatch.setattr(soundcard.pyaudio, "PyAudio", fake)
    return fake


def deliver(pyaudio, values):
    pyaudio.opened["stream_callback"](np.array(values, dtype="<i2").tobytes(), 0, None, 0)


def test_lists_only_devices_that_can_record():
    assert soundcard.list_input_devices() == ["Built-in", "USB Audio"]


def test_opens_the_chosen_card(pyaudio):
    card = soundcard.SoundCard("Built-in", 44100)

    assert card.name == "Built-in"
    assert pyaudio.opened["input_device_index"] == 1
    assert card.sample_rate == 44100


def test_never_picks_a_card_by_itself(pyaudio):
    """The computer's default is usually its own microphone, which would record the room."""
    with pytest.raises(AudioError, match="No sound card is chosen"):
        soundcard.SoundCard(None, 44100)
    assert pyaudio.opened is None


def test_does_not_switch_to_another_card_when_the_chosen_one_is_missing(pyaudio):
    with pytest.raises(AudioError):
        soundcard.SoundCard("Old Card", 44100)
    assert pyaudio.opened is None


def test_uses_what_the_card_can_do_when_it_rejects_the_wanted_format(pyaudio):
    card = soundcard.SoundCard("USB Audio", 44100)

    assert card.sample_rate == 48000
    assert pyaudio.opened["rate"] == 48000
    assert pyaudio.opened["channels"] == 2


def test_read_returns_values_between_minus_one_and_one(pyaudio):
    card = soundcard.SoundCard("Built-in", 44100)
    deliver(pyaudio, [0, 16384, -32768])

    np.testing.assert_allclose(card.read(), [0, 0.5, -1])


def test_reads_the_left_channel_of_a_stereo_card(pyaudio):
    card = soundcard.SoundCard("USB Audio", 48000)
    deliver(pyaudio, [16384, 0, -16384, 0])

    np.testing.assert_allclose(card.read(), [0.5, -0.5])


def test_missing_card_is_explained(pyaudio):
    with pytest.raises(AudioError, match="“Old Card” is not connected"):
        soundcard.SoundCard("Old Card", 44100)
    assert pyaudio.terminated == 1


def test_card_that_supports_nothing_is_explained(pyaudio):
    pyaudio.supported = set()

    with pytest.raises(AudioError, match="cannot record"):
        soundcard.SoundCard("Built-in", 44100)


def test_a_card_that_stops_delivering_is_an_error(monkeypatch):
    monkeypatch.setattr(soundcard, "SECONDS_WITHOUT_AUDIO", 0.05)
    card = soundcard.SoundCard("Built-in", 44100)

    with pytest.raises(AudioError, match="No audio is arriving"):
        card.read()


def test_every_problem_has_a_code_so_that_it_can_be_translated(pyaudio, monkeypatch):
    monkeypatch.setattr(soundcard, "SECONDS_WITHOUT_AUDIO", 0.05)

    def problem(action):
        with pytest.raises(AudioError) as caught:
            action()
        return caught.value.code, caught.value.values

    def refuse(self, **options):
        raise OSError("Device busy")

    card = soundcard.SoundCard("Built-in", 44100)
    assert problem(card.read) == ("card_stopped", {"card": "Built-in"})
    assert problem(lambda: soundcard.SoundCard(None, 44100)) == ("no_card_chosen", {})
    assert problem(lambda: soundcard.SoundCard("Old", 44100)) == ("card_missing", {"card": "Old"})
    monkeypatch.setattr(pyaudio, "open", refuse)
    assert problem(lambda: soundcard.SoundCard("Built-in", 44100)) == (
        "card_not_opened",
        {"reason": "Device busy"},
    )
    pyaudio.supported = set()
    assert problem(lambda: soundcard.SoundCard("Built-in", 44100)) == (
        "card_unsuitable",
        {"card": "Built-in"},
    )


def test_closing_releases_the_card(pyaudio):
    soundcard.SoundCard("Built-in", 44100).close()

    assert pyaudio.terminated == 1


def raspberry_pi(*names):
    """Inputs with these names, listed the way PortAudio does on Linux: after the outputs of the
    computer itself and before aliases such as "default", which mean whichever card comes first."""
    return [
        {"name": "vc4-hdmi-0: MAI PCM i2s-hifi-0 (hw:0,0)", "maxInputChannels": 0},
        *({"name": name, "maxInputChannels": 1, "defaultSampleRate": 44100.0} for name in names),
        {"name": "sysdefault", "maxInputChannels": 128, "defaultSampleRate": 48000.0},
        {"name": "default", "maxInputChannels": 128, "defaultSampleRate": 48000.0},
    ]


@pytest.mark.parametrize(
    "saved",
    [
        "USB PnP Sound Device: Audio",
        "USB PnP Sound Device: Audio (hw:1,0)",
        "USB PnP Sound Device: Audio (plughw:1,0)",
    ],
)
def test_finds_the_card_when_linux_has_given_it_another_number(pyaudio, saved):
    pyaudio.devices = raspberry_pi("Webcam: Audio (hw:1,0)", "USB PnP Sound Device: Audio (hw:2,0)")
    pyaudio.supported = {(2, 44100, 1)}

    card = soundcard.SoundCard(saved, 44100)

    assert pyaudio.opened["input_device_index"] == 2
    assert card.name == "USB PnP Sound Device: Audio"


def test_lists_a_card_under_the_same_name_whatever_its_number(pyaudio):
    """The settings page compares this list with the saved name."""
    pyaudio.devices = raspberry_pi("USB PnP Sound Device: Audio (hw:1,0)")
    before = soundcard.list_input_devices()
    pyaudio.devices = raspberry_pi("USB PnP Sound Device: Audio (hw:3,0)")
    after = soundcard.list_input_devices()

    assert before == after == ["USB PnP Sound Device: Audio"]


def test_does_not_confuse_cards_whose_names_only_begin_alike(pyaudio):
    pyaudio.devices = raspberry_pi("USB Audio 2: Audio (hw:1,0)")

    with pytest.raises(AudioError, match="“USB Audio: Audio” is not connected"):
        soundcard.SoundCard("USB Audio: Audio (hw:1,0)", 44100)
    assert pyaudio.opened is None


@pytest.mark.parametrize("alias", ["default", "sysdefault"])
def test_does_not_open_an_alias_that_may_mean_any_card(pyaudio, alias):
    pyaudio.devices = raspberry_pi("USB PnP Sound Device: Audio (hw:1,0)")

    with pytest.raises(AudioError, match="not connected"):
        soundcard.SoundCard(alias, 44100)
    assert pyaudio.opened is None


def test_two_cards_with_the_same_name_are_explained(pyaudio):
    """The number does not help: after a restart it may belong to the other card."""
    pyaudio.devices = raspberry_pi("USB Mic: Audio (hw:1,0)", "USB Mic: Audio (hw:2,0)")

    with pytest.raises(AudioError, match="More than one .* is called “USB Mic: Audio”") as error:
        soundcard.SoundCard("USB Mic: Audio (hw:1,0)", 44100)
    assert error.value.code == "card_ambiguous"
    assert pyaudio.opened is None
    assert pyaudio.terminated == 1
    assert soundcard.list_input_devices() == ["USB Mic: Audio"]


def test_a_card_that_cannot_be_stopped_any_more_is_still_released(pyaudio, monkeypatch):
    """Otherwise PortAudio keeps its old list of cards, and the card is never found again."""

    def unplugged(_stream):
        raise OSError("Unanticipated host error")

    card = soundcard.SoundCard("Built-in", 44100)
    monkeypatch.setattr(FakeStream, "stop_stream", unplugged)
    monkeypatch.setattr(FakeStream, "close", unplugged)
    card.close()

    assert pyaudio.terminated == 1
