import csv
import io
from datetime import datetime, timedelta, timezone

from openpyxl import load_workbook

from wing.export import to_csv, to_excel
from wing.storage import DetectionStore

TIME = datetime(2026, 12, 23, 12, 0, 0, 123_000, tzinfo=timezone(timedelta(hours=1)))


def detections(tmp_path):
    store = DetectionStore(tmp_path)
    for seconds, temperature in ((0, 21.5), (5, None)):
        store.add(
            time=TIME + timedelta(seconds=seconds),
            frequency_hz=230,
            amplitude=0.4,
            clarity=0.9,
            duration_ms=90,
            temperature_c=temperature,
            gain=1,
        )
    return store.find()


def test_csv_has_the_same_columns_as_the_stored_files(tmp_path):
    rows = list(csv.DictReader(io.StringIO(to_csv(detections(tmp_path)))))

    assert len(rows) == 2
    assert rows[0]["time"] == "2026-12-23 12:00:00.123"
    assert rows[0]["frequency_hz"] == "230.0"
    assert rows[1]["temperature_c"] == ""


def test_excel_has_real_dates_and_numbers(tmp_path):
    sheet = load_workbook(io.BytesIO(to_excel(detections(tmp_path)))).active

    header, first, second = sheet.iter_rows(values_only=True)
    row = dict(zip(header, first, strict=True))
    assert row["Time"] == datetime(2026, 12, 23, 12, 0, 0, 123_000)
    assert row["Wing beat (Hz)"] == 230
    assert row["Temperature (°C)"] == 21.5
    assert dict(zip(header, second, strict=True))["Temperature (°C)"] is None
