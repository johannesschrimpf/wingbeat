import { useState } from "react";
import { request, useData } from "../api";
import { decimals, hz } from "../format";
import { texts } from "../language";
import { type Problem, explain } from "../problems";
import type { SettingsControl } from "../settings";
import { Slider } from "./Slider";

/** Lets insects pass on demand, to see whether the detection gets them right. */
export function SimulatorPanel({ control }: { control: SettingsControl }) {
  const { data: species } = useData<{ name: string; frequency: number }[]>("simulator/species");
  const [error, setError] = useState<Problem | null>(null);
  const { settings, change } = control;
  const names: Record<string, string> = texts.species;

  const send = (path: string, body?: unknown) =>
    request("POST", `simulator/${path}`, body).then(() => setError(null), setError);

  return (
    <section className="simulator" aria-labelledby="simulator-title">
      <div>
        <h2 id="simulator-title">{texts.simulator.title}</h2>
        <p className="muted">{texts.simulator.explained}</p>
      </div>
      <div className="actions">
        {species?.map(({ name, frequency }) => (
          <button key={name} type="button" onClick={() => send("insect", { frequency })}>
            {names[name] ?? name} <span className="muted">{hz(frequency)}</span>
          </button>
        ))}
        <button type="button" onClick={() => send("knock")}>
          {texts.simulator.knock}
        </button>
      </div>
      {settings && (
        <div className="controls">
          <Slider
            label={texts.simulator.perMinute}
            value={settings.simulator_passages_per_minute}
            min={0}
            max={120}
            format={(value) => decimals(value, 0)}
            onChange={(value) => change({ simulator_passages_per_minute: Math.round(value) })}
          />
          <Slider
            label={texts.simulator.noise}
            value={Math.max(settings.simulator_noise, 0.001)}
            min={0.001}
            max={0.2}
            logarithmic
            format={(value) => decimals(value, 3)}
            onChange={(value) => change({ simulator_noise: value })}
          />
        </div>
      )}
      {error && <p className="problem">{explain(error)}</p>}
    </section>
  );
}
