import { useCallback, useEffect, useRef, useState } from "react";
import { request, type Settings } from "./api";
import type { Problem } from "./problems";

const SEND_AFTER_MS = 150;

const SAMPLE_RATES = [8_000, 16_000, 22_050, 44_100, 48_000];

/** The usual sample rates and the one that is set now, in case it is another one. */
export const sampleRates = (current: number) =>
  [...new Set([...SAMPLE_RATES, current])].sort((a, b) => a - b);

/** Size of 1000 recordings, about 0.34 seconds each, with two bytes per sample. */
export const megabytesPerThousand = (sampleRate: number) =>
  Math.round((1000 * 0.34 * 2 * sampleRate) / 1_000_000);

export interface SettingsControl {
  settings: Settings | null;
  error: Problem | null;
  /** Shows the change at once and saves it a moment later. */
  change: (change: Partial<Settings>) => void;
}

export function useSettings(): SettingsControl {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const unsent = useRef<Partial<Settings>>({});
  const timer = useRef<number | undefined>(undefined);

  const load = useCallback(() => request<Settings>("GET", "settings").then(setSettings), []);

  useEffect(() => {
    load().catch(setError);
  }, [load]);

  const change = useCallback(
    (values: Partial<Settings>) => {
      setSettings((current) => current && { ...current, ...values });
      Object.assign(unsent.current, values);
      clearTimeout(timer.current);
      // Dragging a slider makes many small changes; only the last one is sent.
      timer.current = window.setTimeout(() => {
        const body = unsent.current;
        unsent.current = {};
        request<Settings>("PATCH", "settings", body).then(
          () => setError(null),
          (problem: Problem) => {
            setError(problem);
            load().catch(() => {});
          },
        );
      }, SEND_AFTER_MS);
    },
    [load],
  );

  return { settings, error, change };
}
