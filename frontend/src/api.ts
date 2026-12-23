/** Everything the web interface asks the Python program for. See `src/wing/app.py`. */
import { useEffect, useRef, useState } from "react";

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

export interface Status {
  state: "starting" | "listening" | "error";
  message: string | null;
  source_name: string | null;
  background_level: number;
  clipping: boolean;
  silent: boolean;
  constantly_loud: boolean;
  ignored: number;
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

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("The program cannot be reached. Is it still running?");
  }
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({ detail: null }));
    throw new Error(typeof detail === "string" ? detail : `The program reported error ${response.status}.`);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

/**
 * Loads data and loads it again whenever `path` or `version` changes. The previous data stays
 * in place meanwhile, so nothing on the page jumps.
 */
export function useData<T>(path: string, version: unknown = null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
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
      (problem: Error) => {
        if (current !== latest.current) return;
        setError(problem.message);
        setLoadedPath(path);
      },
    );
  }, [path, version]);

  return { data, error, loading: loadedPath !== path };
}
