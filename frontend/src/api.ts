/** Everything the web interface asks the Python program for. See `src/wing/app.py`. */
import { useEffect, useRef, useState } from "react";
import type { Problem } from "./problems";

export interface Detection {
  id: string;
  time: string;
  frequency_hz: number;
  amplitude: number;
  clarity: number;
  duration_ms: number;
  temperature_c: number | null;
  gain: number;
  recording: string | null;
}

export type Point = [number, number];

export interface DetectionDetail {
  detection: Detection;
  closeup: { waveform: Point[]; spectrum: Point[] } | null;
}

/** How strong every frequency is at every moment. See `src/wing/detection/spectrogram.py`. */
export interface Spectrogram {
  seconds: number;
  highest_hz: number;
  fitting_hz: number;
  full_hz: number;
  columns: number;
  rows: number;
  column_seconds: number;
  weakest_db: number;
  strengths: string;
}

export interface DetectionPage {
  total: number;
  detections: Detection[];
}

export interface Analysis {
  total: number;
  per_day: number;
  median_frequency: number | null;
  busiest_hour: number | null;
  time_unit: "hour" | "day" | "week";
  over_time: { start: string; count: number }[];
  by_hour: number[];
  histogram: { from_hz: number; to_hz: number; count: number }[];
  by_temperature: Point[];
  temperature_trend: { hz_per_degree: number; at_zero: number; correlation: number } | null;
  by_time_of_day: Point[];
}

export interface Settings {
  source: "soundcard" | "simulator";
  device: string | null;
  sample_rate: number;
  gain: number;
  threshold: number;
  min_frequency: number;
  max_frequency: number;
  min_duration_ms: number;
  min_clarity: number;
  save_recordings: boolean;
  simulator_passages_per_minute: number;
  simulator_noise: number;
}

/** A peak that reached the threshold but was not saved as an insect. */
export interface IgnoredSignal {
  /** Number of the level at which it began. */
  at: number;
  time: string;
  reason: "too_short" | "no_wingbeat" | "irregular";
  duration_ms: number;
  amplitude: number;
  /** What was measured, if anything. */
  frequency_hz: number | null;
  clarity: number | null;
  /** The settings at that moment. */
  min_frequency: number;
  max_frequency: number;
  min_duration_ms: number;
  min_clarity: number;
}

export interface Status {
  state: "starting" | "listening" | "error";
  message: string | null;
  /** Name and values of the translation of `message`. Missing while an older program runs. */
  message_code?: string | null;
  message_values?: Problem["values"];
  source_name: string | null;
  /** What the input really delivers. Missing while an older program is still running. */
  sample_rate?: number | null;
  background_level: number;
  clipping: boolean;
  silent: boolean;
  constantly_loud: boolean;
  ignored: number;
  /** The last of them, the newest at the end. Missing while an older program is still running. */
  last_ignored?: IgnoredSignal[];
  detections_today: number;
  temperature_c: number | null;
  folder: string;
}

export interface LiveMessage {
  position: number;
  levels: number[];
  /** Lowest and highest raw value of each level. Missing while an older program is still running. */
  raw_low?: number[];
  raw_high?: number[];
  detections: { at: number; detection: Detection }[];
  status?: Status;
}

/** Something the program could not do. `explain` turns it into a text. */
export class ProgramError extends Error implements Problem {
  constructor(
    message: string,
    readonly code?: string | null,
    readonly values?: Problem["values"],
  ) {
    super(message);
  }
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ProgramError("The program cannot be reached.", "unreachable");
  }
  if (!response.ok) {
    const { status } = response;
    const { detail, code, values } = await response.json().catch(() => ({}));
    if (typeof detail === "string") throw new ProgramError(detail, code, values);
    throw new ProgramError(`The program reported error ${status}.`, "unexpected", { status });
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

/**
 * Loads data and loads it again whenever `path` or `version` changes. The previous data stays
 * in place meanwhile, so nothing on the page jumps.
 */
export function useData<T>(path: string, version: unknown = null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const latest = useRef(0);

  useEffect(() => {
    const current = ++latest.current;
    request<T>("GET", path).then(
      (result) => {
        if (current !== latest.current) return; // a newer request is on its way
        setData(result);
        setError(null);
        setLoadedPath(path);
      },
      (problem: Problem) => {
        if (current !== latest.current) return;
        setError(problem);
        setLoadedPath(path);
      },
    );
  }, [path, version]);

  return { data, error, loading: loadedPath !== path };
}
