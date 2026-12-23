import { useState } from "react";
import { request, useData } from "../api";
import { hz } from "../format";
import type { SettingsControl } from "../settings";
import { Slider } from "./Slider";

/** Lets insects pass on demand, to see whether the detection gets them right. */
export function SimulatorPanel({ control }: { control: SettingsControl }) {
  const { data: species } = useData<{ name: string; frequency: number }[]>("simulator/species");
  const [error, setError] = useState<string | null>(null);
  const { settings, change } = control;

  const send = (path: string, body?: unknown) =>
    request("POST", `simulator/${path}`, body).then(
      () => setError(null),
      (problem: Error) => setError(problem.message),
    );

  return (
    <section className="simulator" aria-labelledby="simulator-title">
      <div>
        <h2 id="simulator-title">Simulator</h2>
        <p className="muted">
          No sensor needed. Let an insect pass and compare what was detected. A knock on the box
          must not be detected.
        </p>
      </div>
      <div className="actions">
        {species?.map(({ name, frequency }) => (
          <button key={name} type="button" onClick={() => send("insect", { frequency })}>
            {name} <span className="muted">{hz(frequency)}</span>
          </button>
        ))}
        <button type="button" onClick={() => send("knock")}>
          Knock on the box
        </button>
      </div>
      {settings && (
        <div className="controls">
          <Slider
            label="Insects per minute"
            value={settings.simulator_passages_per_minute}
            min={0}
            max={120}
            format={(value) => value.toFixed(0)}
            onChange={(value) => change({ simulator_passages_per_minute: Math.round(value) })}
          />
          <Slider
            label="Background noise"
            value={Math.max(settings.simulator_noise, 0.001)}
            min={0.001}
            max={0.2}
            logarithmic
            format={(value) => value.toFixed(3)}
            onChange={(value) => change({ simulator_noise: value })}
          />
        </div>
      )}
      {error && <p className="problem">{error}</p>}
    </section>
  );
}
