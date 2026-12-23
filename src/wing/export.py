"""Puts detections into one file for download."""

import csv
import io

from openpyxl import Workbook
from openpyxl.styles import Font

from wing.storage import COLUMNS, Detection, to_row

EXCEL_COLUMNS = {
    "Time": lambda d: d.time.replace(tzinfo=None),
    "Wing beat (Hz)": lambda d: d.frequency_hz,
    "Temperature (°C)": lambda d: d.temperature_c,
    "Duration (ms)": lambda d: d.duration_ms,
    "Amplitude": lambda d: d.amplitude,
    "Clarity": lambda d: d.clarity,
    "Gain": lambda d: d.gain,
    "Recording": lambda d: d.recording,
}


def to_csv(detections: list[Detection]) -> str:
    text = io.StringIO()
    writer = csv.DictWriter(text, COLUMNS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(to_row(detection) for detection in detections)
    return text.getvalue()


def to_excel(detections: list[Detection]) -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Detections"
    sheet.append(list(EXCEL_COLUMNS))
    for detection in detections:
        sheet.append([value(detection) for value in EXCEL_COLUMNS.values()])

    for cell in sheet[1]:
        cell.font = Font(bold=True)
        sheet.column_dimensions[cell.column_letter].width = 18
    sheet.column_dimensions["A"].width = 24
    sheet.column_dimensions["H"].width = 28
    for (cell,) in sheet.iter_rows(min_row=2, max_col=1):
        cell.number_format = "yyyy-mm-dd hh:mm:ss.000"
    sheet.freeze_panes = "A2"

    content = io.BytesIO()
    workbook.save(content)
    return content.getvalue()
