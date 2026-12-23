"""Keeps the detections in ordinary files that open in Excel and any audio player.

    detections/2026-12-23.csv                          one row per insect, one file per day
    recordings/2026-12-23/20261223-120000-123.wav      the sound of that insect

The files may be edited, copied or deleted by hand at any time, even while the program runs.
"""

import csv
import logging
import re
import shutil
import threading
import wave
from collections.abc import Iterator
from dataclasses import asdict, dataclass, fields
from datetime import date, datetime
from pathlib import Path

import numpy as np

log = logging.getLogger(__name__)

MIN_FREE_BYTES = 100_000_000
"""With less free space the disk counts as full. The rest is left for the computer itself."""

ID_PATTERN = re.compile(r"(\d{8}-\d{6}-\d{3})(-\d+)?")


class DiskFullError(Exception):
    """Nothing can be saved any more. The message is shown to the user."""


@dataclass(frozen=True)
class Detection:
    id: str
    """Date, time and milliseconds, e.g. 20261223-120000-123. Also the name of the WAV file."""
    time: datetime
    frequency_hz: float
    amplitude: float
    clarity: float
    duration_ms: float
    temperature_c: float | None
    gain: float
    recording: str | None
    """File name of the WAV file, if one was kept."""


COLUMNS = ["id", "time", "utc_offset"] + [
    field.name for field in fields(Detection) if field.name not in ("id", "time")
]


def to_row(detection: Detection) -> dict:
    """The values as they are written to a CSV file, by column."""
    return asdict(detection) | {
        "time": detection.time.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3],
        "utc_offset": detection.time.strftime("%:z"),
    }


class DetectionStore:
    def __init__(self, folder: Path):
        self.folder = folder
        self._lock = threading.RLock()
        self._read_files: dict[Path, tuple[tuple[int, int], list[Detection]]] = {}

    def check_space(self) -> None:
        """Raises an error if the disk is full."""
        self.folder.mkdir(parents=True, exist_ok=True)
        if shutil.disk_usage(self.folder).free < MIN_FREE_BYTES:
            raise DiskFullError(
                "The disk is full, so no insects can be saved. "
                "Make space there, for example by moving old recordings to another computer."
            )

    def add(
        self,
        *,
        time: datetime,
        frequency_hz: float,
        amplitude: float,
        clarity: float,
        duration_ms: float,
        temperature_c: float | None,
        gain: float,
        recording: tuple[np.ndarray, int] | None = None,
    ) -> Detection:
        """Saves a detection. `recording` is the audio (-1 to 1) and its sample rate."""
        self.check_space()
        time = time if time.tzinfo else time.astimezone()
        with self._lock:
            new_id = self._unused_id(time)
            detection = Detection(
                id=new_id,
                time=time.replace(microsecond=time.microsecond // 1000 * 1000),
                frequency_hz=round(float(frequency_hz), 1),
                amplitude=round(amplitude, 4),
                clarity=round(clarity, 3),
                duration_ms=round(duration_ms, 1),
                temperature_c=None if temperature_c is None else round(temperature_c, 1),
                gain=round(gain, 3),
                recording=f"{new_id}.wav" if recording else None,
            )
            if recording:
                _write_wav(self._recording_file(detection.id), *recording)
            path = self._day_file(time.date())
            known = self._read_day(path) if path.exists() else []
            _append_row(path, detection)
            self._read_files[path] = (_version(path), [*known, detection])
            return detection

    def find(
        self,
        first_day: date | None = None,
        last_day: date | None = None,
        min_hz: float | None = None,
        max_hz: float | None = None,
    ) -> list[Detection]:
        """All matching detections, oldest first. Both days are included."""
        with self._lock:
            found = [
                detection
                for path in self._day_files(first_day, last_day)
                for detection in self._read_day(path)
                if (min_hz is None or detection.frequency_hz >= min_hz)
                and (max_hz is None or detection.frequency_hz <= max_hz)
            ]
        return sorted(found, key=lambda detection: detection.time)

    def get(self, detection_id: str) -> Detection | None:
        day = _day_of(detection_id)
        if day is None:
            return None
        return next((d for d in self.find(day, day) if d.id == detection_id), None)

    def delete(self, detection_id: str) -> bool:
        """Removes the row and its recording. Returns False if there is no such detection."""
        with self._lock:
            detection = self.get(detection_id)
            if detection is None:
                return False
            path = self._day_file(_day_of(detection_id))
            # Works on plain lines, so rows we cannot read stay exactly as they are.
            lines = path.read_bytes().splitlines(keepends=True)
            kept = [line for line in lines if re.split(rb"[;,\r\n]", line)[0] != _bytes(detection)]
            temporary = path.with_suffix(".new")
            temporary.write_bytes(b"".join(kept))
            temporary.replace(path)
            self._recording_file(detection.id).unlink(missing_ok=True)
            return True

    def recording_path(self, detection: Detection) -> Path | None:
        """Where the WAV file is; None if none was kept or it has been removed."""
        path = self._recording_file(detection.id)
        return path if path.exists() else None

    def load_recording(self, detection: Detection) -> tuple[np.ndarray, int] | None:
        path = self.recording_path(detection)
        if path is None:
            return None
        with wave.open(str(path)) as file:
            samples = np.frombuffer(file.readframes(file.getnframes()), dtype=np.int16)
            return samples / 32768, file.getframerate()

    def _day_file(self, day: date) -> Path:
        return self.folder / "detections" / f"{day.isoformat()}.csv"

    def _day_files(self, first_day: date | None, last_day: date | None) -> Iterator[Path]:
        for path in sorted((self.folder / "detections").glob("*.csv")):
            try:
                day = date.fromisoformat(path.stem)
            except ValueError:
                continue  # some other file somebody put here
            if (first_day is None or day >= first_day) and (last_day is None or day <= last_day):
                yield path

    def _recording_file(self, detection_id: str) -> Path:
        day = _day_of(detection_id)
        return self.folder / "recordings" / day.isoformat() / f"{detection_id}.wav"

    def _unused_id(self, time: datetime) -> str:
        first = time.strftime("%Y%m%d-%H%M%S-") + f"{time.microsecond // 1000:03d}"
        candidate, number = first, 2
        while self.get(candidate) or self._recording_file(candidate).exists():
            candidate, number = f"{first}-{number}", number + 1
        return candidate

    def _read_day(self, path: Path) -> list[Detection]:
        """Reads a file, or returns what was read before if the file has not changed since."""
        version = _version(path)
        known_version, detections = self._read_files.get(path, (None, []))
        if known_version != version:
            detections = _read_rows(path)
            self._read_files[path] = (version, detections)
        return detections


def _version(path: Path) -> tuple[int, int]:
    """Changes whenever the file changes."""
    stat = path.stat()
    return stat.st_mtime_ns, stat.st_size


def _bytes(detection: Detection) -> bytes:
    return detection.id.encode()


def _day_of(detection_id: str) -> date | None:
    match = ID_PATTERN.fullmatch(detection_id)
    try:
        return datetime.strptime(match[1], "%Y%m%d-%H%M%S-%f").date() if match else None
    except ValueError:
        return None


def _delimiter(path: Path) -> str:
    """Excel saves CSV files with semicolons in some countries."""
    with path.open(encoding="utf-8-sig", errors="replace") as file:
        return ";" if ";" in file.readline() else ","


def _append_row(path: Path, detection: Detection) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    is_new = not path.exists() or path.stat().st_size == 0
    ends_with_newline = is_new or path.read_bytes().endswith(b"\n")
    delimiter = "," if is_new else _delimiter(path)

    with path.open("a", encoding="utf-8", newline="") as file:
        if not ends_with_newline:
            file.write("\n")
        writer = csv.DictWriter(file, COLUMNS, delimiter=delimiter, lineterminator="\n")
        if is_new:
            writer.writeheader()
        writer.writerow(to_row(detection))


def _read_rows(path: Path) -> list[Detection]:
    detections = []
    with path.open(encoding="utf-8-sig", errors="replace", newline="") as file:
        reader = csv.DictReader(file, delimiter=_delimiter(path))
        for row in reader:
            try:
                detections.append(_detection_from(row))
            except (ValueError, KeyError, TypeError, AttributeError):
                log.warning("Skipping line %d of %s: it cannot be read", reader.line_num, path)
    return detections


def _detection_from(row: dict[str, str]) -> Detection:
    # Excel may reformat the time column, so the time is taken from the id, which it leaves alone.
    match = ID_PATTERN.fullmatch(row["id"].strip())
    if not match:
        raise ValueError("no valid id")
    offset = row["utc_offset"].strip()
    if offset:
        time = datetime.strptime(match[1] + offset, "%Y%m%d-%H%M%S-%f%z")
    else:
        time = datetime.strptime(match[1], "%Y%m%d-%H%M%S-%f").astimezone()
    return Detection(
        id=match[0],
        time=time,
        frequency_hz=_number(row["frequency_hz"]),
        amplitude=_number(row["amplitude"]),
        clarity=_number(row["clarity"]),
        duration_ms=_number(row["duration_ms"]),
        temperature_c=_number(row["temperature_c"]) if row["temperature_c"].strip() else None,
        gain=_number(row["gain"]),
        recording=row["recording"].strip() or None,
    )


def _number(text: str) -> float:
    return float(text.replace(",", "."))


def _write_wav(path: Path, samples: np.ndarray, sample_rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(sample_rate)
        file.writeframes((np.clip(samples, -1, 32767 / 32768) * 32768).astype("<i2").tobytes())
