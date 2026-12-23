"""Records from a sound card with PyAudio."""

import contextlib
import queue
import re
import threading

import numpy as np
import pyaudio

from wing.audio.source import BLOCKS_PER_SECOND, AudioError

SECONDS_WITHOUT_AUDIO = 2.0
"""After this long without any audio the card counts as unplugged."""

ALSA_ADDRESS = re.compile(r" \((plug)?hw:\d+,\d+\)$")
"""On Linux, PortAudio adds the card's address to its name: "USB Audio Device: Audio (hw:1,0)". The
number can change with every restart, so it is never shown, saved or compared."""

# PyAudio must not be started from two threads at the same moment.
_starting = threading.Lock()


def list_input_devices() -> list[str]:
    """Names of all sound cards that can record."""
    with _starting:
        audio = pyaudio.PyAudio()
        try:
            return list(dict.fromkeys(device["name"] for device in _inputs(audio)))
        finally:
            audio.terminate()


class SoundCard:
    def __init__(self, device_name: str | None, sample_rate: int):
        """Opens the card with this name. No other card is ever used instead."""
        self._blocks: queue.Queue[bytes] = queue.Queue(maxsize=5 * BLOCKS_PER_SECOND)
        with _starting:
            self._audio = pyaudio.PyAudio()
            try:
                device = _find_device(self._audio, device_name)
                self.name = device["name"]
                self.sample_rate, self._channels = _choose_format(self._audio, device, sample_rate)
                self._stream = self._audio.open(
                    format=pyaudio.paInt16,
                    channels=self._channels,
                    rate=self.sample_rate,
                    input=True,
                    input_device_index=device["index"],
                    frames_per_buffer=self.sample_rate // BLOCKS_PER_SECOND,
                    stream_callback=self._on_audio,
                )
            except OSError as error:
                self._audio.terminate()
                raise AudioError(
                    f"The sound card could not be opened: {error}",
                    "card_not_opened",
                    reason=str(error),
                ) from error
            except AudioError:
                self._audio.terminate()
                raise

    def _on_audio(self, data, _frame_count, _time_info, _status):
        # Called by PyAudio in its own thread; must return quickly.
        if not self._blocks.full():
            self._blocks.put_nowait(data)
        return None, pyaudio.paContinue

    def read(self) -> np.ndarray:
        try:
            data = self._blocks.get(timeout=SECONDS_WITHOUT_AUDIO)
        except queue.Empty:
            raise AudioError(
                f"No audio is arriving from “{self.name}”. Is it still plugged in?",
                "card_stopped",
                card=self.name,
            ) from None
        left_channel = np.frombuffer(data, dtype="<i2")[:: self._channels]
        return left_channel / 32768

    def close(self) -> None:
        # An unplugged card cannot be stopped, but must be released: until then, PortAudio keeps
        # its old list of cards and would not notice when the card is plugged in again.
        for step in (self._stream.stop_stream, self._stream.close, self._audio.terminate):
            with contextlib.suppress(OSError):
                step()


def _inputs(audio: pyaudio.PyAudio) -> list[dict]:
    """All cards that can record, with names that stay the same after a restart."""
    devices = [audio.get_device_info_by_index(i) for i in range(audio.get_device_count())]
    if any(ALSA_ADDRESS.search(device["name"]) for device in devices):
        # Linux also lists aliases such as "default". They can mean any card, so they are left out.
        devices = [device for device in devices if ALSA_ADDRESS.search(device["name"])]
    return [
        device | {"name": ALSA_ADDRESS.sub("", device["name"])}
        for device in devices
        if device["maxInputChannels"] > 0
    ]


def _find_device(audio: pyaudio.PyAudio, name: str | None) -> dict:
    if name is None:
        # Never fall back to the default input: that is usually the computer's own microphone.
        raise AudioError("No sound card is chosen.", "no_card_chosen")
    name = ALSA_ADDRESS.sub("", name)
    matching = [device for device in _inputs(audio) if device["name"] == name]
    if not matching:
        raise AudioError(f"The sound card “{name}” is not connected.", "card_missing", card=name)
    if len(matching) > 1:
        raise AudioError(
            f"More than one connected sound card is called “{name}”, so they cannot be told apart. "
            "Unplug all but one.",
            "card_ambiguous",
            card=name,
        )
    return matching[0]


def _choose_format(audio: pyaudio.PyAudio, device: dict, wanted_rate: int) -> tuple[int, int]:
    """Sample rate and channels. Some cards only offer stereo or their own sample rate."""
    for rate in (wanted_rate, int(device["defaultSampleRate"])):
        for channels in (1, 2):
            try:
                audio.is_format_supported(
                    rate,
                    input_device=device["index"],
                    input_channels=channels,
                    input_format=pyaudio.paInt16,
                )
                return rate, channels
            except ValueError:
                continue
    raise AudioError(
        f"“{device['name']}” cannot record in a format this program understands.",
        "card_unsuitable",
        card=device["name"],
    )
