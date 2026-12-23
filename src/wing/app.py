"""The web server: everything the web interface can ask for or change."""

import asyncio
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import asdict, dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Annotated, Any

from fastapi import (
    Body,
    Depends,
    FastAPI,
    HTTPException,
    Query,
    Response,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.encoders import jsonable_encoder
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from wing.analysis import Analysis, analyse
from wing.audio.simulator import SPECIES, Simulator
from wing.audio.soundcard import list_input_devices
from wing.detection.closeup import Closeup, closeup
from wing.export import to_csv, to_excel
from wing.recorder import Recorder, Status
from wing.sample_data import add_sample_data
from wing.settings import Settings
from wing.storage import Detection

WEB_FOLDER = Path(__file__).parent / "web"
"""The finished web interface. It is made from the `frontend` folder with `npm run build`."""

UPDATES_PER_SECOND = 20
STATUS_UPDATES_PER_SECOND = 2
EXCEL_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


@dataclass(frozen=True)
class Filter:
    """Which detections are wanted. Anything left out does not limit the result."""

    first_day: date | None = None
    last_day: date | None = None
    min_hz: float | None = None
    max_hz: float | None = None


@dataclass(frozen=True)
class DetectionPage:
    total: int
    detections: list[Detection]


@dataclass(frozen=True)
class DetectionDetail:
    detection: Detection
    closeup: Closeup | None


FilterFromUrl = Annotated[Filter, Depends()]


def create_app(recorder: Recorder) -> FastAPI:
    @asynccontextmanager
    async def run_recorder(_app: FastAPI) -> AsyncIterator[None]:
        recorder.start()
        yield
        await asyncio.to_thread(recorder.stop)

    app = FastAPI(title="Wing", lifespan=run_recorder)

    def find(wanted: Filter) -> list[Detection]:
        return recorder.store.find(**asdict(wanted))

    def get_detection(detection_id: str) -> Detection:
        detection = recorder.store.get(detection_id)
        if detection is None:
            raise HTTPException(404, "This detection does not exist any more.")
        return detection

    def get_simulator() -> Simulator:
        if recorder.simulator is None:
            raise HTTPException(409, "The simulator is not running. Choose it in the settings.")
        return recorder.simulator

    KnownDetection = Annotated[Detection, Depends(get_detection)]
    RunningSimulator = Annotated[Simulator, Depends(get_simulator)]

    # --- Live view ---

    @app.get("/api/status")
    def status() -> Status:
        return recorder.status()

    @app.websocket("/api/live")
    async def live(socket: WebSocket) -> None:
        """Sends the signal and detections as they come in, and the status now and then."""
        await socket.accept()
        position, status_due = 0, 0.0
        try:
            while True:
                update = recorder.live.since(position)
                position = update.position
                message: dict[str, Any] = {
                    "position": update.position,
                    "levels": [round(level, 4) for level in update.levels],
                    # Finer, because the raw signal of a weak sensor is tiny.
                    "raw_low": [round(value, 5) for value in update.raw_low],
                    "raw_high": [round(value, 5) for value in update.raw_high],
                    "detections": [
                        {"at": at, "detection": detection} for at, detection in update.detections
                    ],
                }
                if time.monotonic() >= status_due:
                    message["status"] = await asyncio.to_thread(recorder.status)
                    status_due = time.monotonic() + 1 / STATUS_UPDATES_PER_SECOND
                await socket.send_json(jsonable_encoder(message))
                await asyncio.sleep(1 / UPDATES_PER_SECOND)
        except WebSocketDisconnect:
            pass

    # --- Detections ---

    @app.get("/api/detections")
    def list_detections(
        wanted: FilterFromUrl,
        limit: Annotated[int, Query(ge=1, le=1000)] = 100,
        offset: Annotated[int, Query(ge=0)] = 0,
    ) -> DetectionPage:
        newest_first = find(wanted)[::-1]
        return DetectionPage(len(newest_first), newest_first[offset : offset + limit])

    @app.get("/api/detections/{detection_id}")
    def show_detection(detection: KnownDetection) -> DetectionDetail:
        recording = recorder.store.load_recording(detection)
        return DetectionDetail(
            detection, closeup(*recording, recorder.settings) if recording else None
        )

    @app.get("/api/detections/{detection_id}/recording")
    def download_recording(detection: KnownDetection) -> FileResponse:
        path = recorder.store.recording_path(detection)
        if path is None:
            raise HTTPException(404, "No recording was kept of this detection.")
        return FileResponse(path, media_type="audio/wav", filename=path.name)

    @app.delete("/api/detections/{detection_id}", status_code=204)
    def delete_detection(detection: KnownDetection) -> None:
        recorder.store.delete(detection.id)

    @app.get("/api/analysis")
    def show_analysis(wanted: FilterFromUrl) -> Analysis:
        detections = find(wanted)
        last_day = wanted.last_day or datetime.now().date()
        first_day = wanted.first_day or (detections[0].time.date() if detections else last_day)
        return analyse(detections, first_day, max(first_day, last_day))

    @app.get("/api/export.csv")
    def export_csv(wanted: FilterFromUrl) -> Response:
        return _download(to_csv(find(wanted)), "text/csv", "csv")

    @app.get("/api/export.xlsx")
    def export_excel(wanted: FilterFromUrl) -> Response:
        return _download(to_excel(find(wanted)), EXCEL_TYPE, "xlsx")

    # --- Settings ---

    @app.get("/api/settings")
    def show_settings() -> Settings:
        return recorder.settings

    @app.patch("/api/settings")
    def change_settings(change: Annotated[dict[str, Any], Body()]) -> Settings:
        """Changes the given settings and leaves the others as they are."""
        unknown = change.keys() - Settings.model_fields.keys()
        if unknown:
            raise HTTPException(422, f"Unknown setting: {', '.join(sorted(unknown))}")
        try:
            new = Settings.model_validate(recorder.settings.model_dump() | change)
        except ValidationError as error:
            raise HTTPException(422, _explain(error)) from error
        recorder.apply(new)
        return new

    @app.get("/api/devices")
    def list_devices() -> list[str]:
        """The sound cards that can record."""
        return list_input_devices()

    # --- Simulator ---

    @app.get("/api/simulator/species")
    def list_species() -> list[dict[str, Any]]:
        return [{"name": species.name, "frequency": species.frequency} for species in SPECIES]

    @app.post("/api/simulator/insect", status_code=204)
    def send_insect(
        simulator: RunningSimulator,
        frequency: Annotated[float, Body(embed=True, ge=20, le=5000)],
    ) -> None:
        simulator.send_insect(frequency)

    @app.post("/api/simulator/knock", status_code=204)
    def knock(simulator: RunningSimulator) -> None:
        simulator.knock()

    @app.post("/api/simulator/sample-data")
    def create_sample_data(
        _simulator: RunningSimulator,
        days: Annotated[int, Body(embed=True, ge=1, le=60)] = 14,
    ) -> dict[str, int]:
        return {"added": add_sample_data(recorder.store, days)}

    if WEB_FOLDER.exists():
        app.mount("/", StaticFiles(directory=WEB_FOLDER, html=True))
    return app


def _download(content: str | bytes, media_type: str, ending: str) -> Response:
    name = f"detections-{datetime.now():%Y-%m-%d}.{ending}"
    return Response(
        content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


def _explain(error: ValidationError) -> str:
    """The first problem in one plain sentence."""
    problem = error.errors()[0]
    message = problem["msg"].removeprefix("Value error, ")
    name = ".".join(str(part) for part in problem["loc"]).replace("_", " ")
    return f"{name}: {message}" if name else message
