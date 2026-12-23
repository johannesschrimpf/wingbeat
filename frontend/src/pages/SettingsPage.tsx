import { type ReactNode, useEffect, useState } from "react";
import { request, type Settings, useData } from "../api";
import type { SettingsControl } from "../settings";

interface Props {
  control: SettingsControl;
  /** Where the detections are stored. */
  folder: string | undefined;
}

export function SettingsPage({ control, folder }: Props) {
  const { settings, change } = control;
  if (!settings) return <main className="page" />;

  return (
    <main className="page settings">
      <h1>Settings</h1>
      <p className="muted">Changes are saved and used right away.</p>

      <Group title="Input">
        <label className="choice">
          <input
            type="radio"
            name="source"
            checked={settings.source === "soundcard"}
            onChange={() => change({ source: "soundcard" })}
          />
          <span>
            Sound card
            <small>Listens to the sensor.</small>
          </span>
        </label>
        <label className="choice">
          <input
            type="radio"
            name="source"
            checked={settings.source === "simulator"}
            onChange={() => change({ source: "simulator" })}
          />
          <span>
            Simulator
            <small>Invents insects, to try everything without a sensor.</small>
          </span>
        </label>
        {settings.source === "soundcard" && (
          <DeviceChoice device={settings.device} onChange={(device) => change({ device })} />
        )}
      </Group>

      <Group
        title="What counts as an insect"
        note="Gain and threshold are on the live page, where you can see their effect."
      >
        <NumberField
          label="Lowest wing beat"
          unit="Hz"
          name="min_frequency"
          control={control}
          hint="Slower signals are filtered out."
        />
        <NumberField
          label="Highest wing beat"
          unit="Hz"
          name="max_frequency"
          control={control}
          hint="Faster signals are filtered out."
        />
        <NumberField
          label="Shortest passage"
          unit="ms"
          name="min_duration_ms"
          control={control}
          hint="Shorter signals are ignored as clicks."
        />
        <NumberField
          label="Clarity"
          unit="0 to 1"
          name="min_clarity"
          control={control}
          hint="How regular the wing beat must be. Raise it if knocks are detected as insects, lower it if insects are missed."
        />
      </Group>

      <Group
        title="Files"
        note={
          <>
            One table per day and all sounds are in this folder. You can copy or delete them at any
            time. <code>{folder}</code>
          </>
        }
      >
        <label className="choice">
          <input
            type="checkbox"
            checked={settings.save_recordings}
            onChange={(event) => change({ save_recordings: event.target.checked })}
          />
          <span>
            Keep the sound of every insect
            <small>About 30 MB per 1000 insects.</small>
          </span>
        </label>
      </Group>

      {settings.source === "simulator" && <SampleData />}
    </main>
  );
}

function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="group">
      <div>
        <h2>{title}</h2>
        {note && <p className="muted">{note}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

function DeviceChoice(props: { device: string | null; onChange: (device: string | null) => void }) {
  const { data: devices, error } = useData<string[]>("devices");
  const missing = props.device && devices && !devices.includes(props.device);
  return (
    <label className="field">
      Which sound card
      <select
        value={props.device ?? ""}
        onChange={(event) => props.onChange(event.target.value || null)}
      >
        <option value="">Choose a sound card</option>
        {devices?.map((name) => <option key={name}>{name}</option>)}
        {missing && <option value={props.device!}>{props.device} (not connected)</option>}
      </select>
      {error && <span className="problem">{error}</span>}
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  unit: string;
  hint: string;
  name: { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
  control: SettingsControl;
}

/** Saves when you leave the field or press Enter, not while you are still typing. */
function NumberField({ label, unit, hint, name, control }: NumberFieldProps) {
  const saved = control.settings![name];
  const [text, setText] = useState(String(saved));
  useEffect(() => setText(String(saved)), [saved]);

  const save = () => {
    const value = Number(text);
    if (text.trim() === "" || Number.isNaN(value)) setText(String(saved));
    else if (value !== saved) control.change({ [name]: value });
  };

  return (
    <label className="field">
      {label}
      <span>
        <input
          type="number"
          step="any"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => event.key === "Enter" && save()}
        />{" "}
        {unit}
      </span>
      <small>{hint}</small>
    </label>
  );
}

function SampleData() {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    try {
      const { added } = await request<{ added: number }>("POST", "simulator/sample-data", {
        days: 14,
      });
      setMessage(`Added ${added} insects.`);
    } catch (problem) {
      setMessage((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Group
      title="Sample data"
      note="Fills the simulator’s folder with two weeks of invented insects, to try the plots."
    >
      <div className="actions">
        <button type="button" disabled={busy} onClick={add}>
          {busy ? "Adding…" : "Add sample data"}
        </button>
        {message && (
          <span role="status">
            {message} <a href="#analysis">Open the analysis</a>
          </span>
        )}
      </div>
    </Group>
  );
}
