import { useCallback, useEffect, useRef, useState } from "react";
import { request, type Settings } from "./api";

const SEND_AFTER_MS = 150;

export interface SettingsControl {
  settings: Settings | null;
  error: string | null;
  /** Shows the change at once and saves it a moment later. */
  change: (change: Partial<Settings>) => void;
}

export function useSettings(): SettingsControl {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const unsent = useRef<Partial<Settings>>({});
  const timer = useRef<number | undefined>(undefined);

  const load = useCallback(() => request<Settings>("GET", "settings").then(setSettings), []);

  useEffect(() => {
    load().catch((problem: Error) => setError(problem.message));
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
          (problem: Error) => {
            setError(problem.message);
            load().catch(() => {});
          },
        );
      }, SEND_AFTER_MS);
    },
    [load],
  );

  return { settings, error, change };
}
