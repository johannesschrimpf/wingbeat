"""Starts the program: `uv run wing`."""

import argparse
import logging
from pathlib import Path

import uvicorn

from wing.app import create_app
from wing.recorder import Recorder
from wing.settings import load_settings


def main() -> None:
    parser = argparse.ArgumentParser(prog="wing", description="Detects insects by their wing beat.")
    parser.add_argument(
        "--data", type=Path, default=Path("data"), help="folder for detections and settings"
    )
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument(
        "--host",
        default="127.0.0.1",
        help="use 0.0.0.0 to open the web interface from other computers in the network",
    )
    options = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    logging.info("Detections are stored in %s", options.data.resolve())
    logging.info("Open http://localhost:%d in your browser", options.port)

    recorder = Recorder(options.data, load_settings(options.data))
    uvicorn.run(
        create_app(recorder),
        host=options.host,
        port=options.port,
        log_level="warning",
        timeout_graceful_shutdown=2,
    )
