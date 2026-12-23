import { type ReactNode, useEffect, useState } from "react";
import { request, type Settings, type Status, useData } from "../api";
import { count, insects, parseNumber, plain } from "../format";
import { fill, language, texts } from "../language";
import { type Problem, explain, inputProblem } from "../problems";
import { megabytesPerThousand, sampleRates, type SettingsControl } from "../settings";

interface Props {
  control: SettingsControl;
  status: Status | null;
}

export function SettingsPage({ control, status }: Props) {
  const { settings, change } = control;
  const t = texts.settings;
  if (!settings) return <main className="page" />;

  return (
    <main className="page settings">
      <h1>{t.title}</h1>
      <p className="muted">{t.saved}</p>

      <Group title={t.input}>
        <label className="choice">
          <input
            type="radio"
            name="source"
            checked={settings.source === "soundcard"}
            onChange={() => change({ source: "soundcard" })}
          />
          <span>
            {t.soundCard}
            <small>{t.soundCardExplained}</small>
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
            {t.simulator}
            <small>{t.simulatorExplained}</small>
          </span>
        </label>
        {settings.source === "soundcard" && (
          <DeviceChoice device={settings.device} onChange={(device) => change({ device })} />
        )}
        <SampleRateChoice
          chosen={settings.sample_rate}
          used={status?.sample_rate}
          onChange={(sample_rate) => change({ sample_rate })}
        />
        {status?.state === "error" && (
          <p className="problem" role="alert">
            {inputProblem(status)}
          </p>
        )}
      </Group>

      <Group title={t.insect} note={t.insectExplained}>
        <NumberField
          label={t.lowest}
          unit="Hz"
          name="min_frequency"
          control={control}
          hint={t.lowestExplained}
        />
        <NumberField
          label={t.highest}
          unit="Hz"
          name="max_frequency"
          control={control}
          hint={t.highestExplained}
        />
        <NumberField
          label={t.shortest}
          unit="ms"
          name="min_duration_ms"
          control={control}
          hint={t.shortestExplained}
        />
        <NumberField
          label={t.clarity}
          unit={fill(texts.common.range, { from: 0, to: 1 })}
          name="min_clarity"
          control={control}
          hint={t.clarityExplained}
        />
      </Group>

      <Group
        title={t.files}
        note={
          <>
            {t.filesExplained} <code>{status?.folder}</code>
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
            {t.keepSounds}
            <small>
              {fill(t.size, { megabytes: megabytesPerThousand(settings.sample_rate) })}
            </small>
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
      {texts.settings.whichCard}
      <select
        value={props.device ?? ""}
        onChange={(event) => props.onChange(event.target.value || null)}
      >
        <option value="">{texts.settings.chooseCard}</option>
        {devices?.map((name) => <option key={name}>{name}</option>)}
        {missing && (
          <option value={props.device!}>
            {fill(texts.settings.cardMissing, { card: props.device! })}
          </option>
        )}
      </select>
      {error && <span className="problem">{explain(error)}</span>}
    </label>
  );
}

interface SampleRateProps {
  chosen: number;
  /** What the input really delivers, if it is known. */
  used: number | null | undefined;
  onChange: (sampleRate: number) => void;
}

function SampleRateChoice({ chosen, used, onChange }: SampleRateProps) {
  const t = texts.settings;
  return (
    <label className="field">
      {t.sampleRate}
      <span>
        <select value={chosen} onChange={(event) => onChange(Number(event.target.value))}>
          {sampleRates(chosen).map((rate) => (
            <option key={rate} value={rate}>
              {count(rate)}
            </option>
          ))}
        </select>{" "}
        {texts.common.perSecond}
      </span>
      <small>
        {fill(t.sampleRateExplained, { usual: count(44_100), highest: count(1_200) })}
      </small>
      {used && used !== chosen && (
        <span role="status">
          {fill(t.otherSampleRate, { chosen: count(chosen), used: count(used) })}
        </span>
      )}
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

/**
 * Saves when you leave the field or press Enter, not while you are still typing. A comma and a
 * point both work, which the browser's own number field does not offer.
 */
function NumberField({ label, unit, hint, name, control }: NumberFieldProps) {
  const saved = control.settings![name];
  const [text, setText] = useState(plain(saved));
  useEffect(() => setText(plain(saved)), [saved, language]);

  const save = () => {
    const value = parseNumber(text);
    if (value === null || value === saved) setText(plain(saved));
    else control.change({ [name]: value });
  };

  return (
    <label className="field">
      {label}
      <span>
        <input
          type="text"
          inputMode="decimal"
          className="number"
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
  const t = texts.settings;
  const [added, setAdded] = useState<number | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    setAdded(null);
    setError(null);
    try {
      const result = await request<{ added: number }>("POST", "simulator/sample-data", {
        days: 14,
      });
      setAdded(result.added);
    } catch (problem) {
      setError(problem as Problem);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Group title={t.sampleData} note={t.sampleDataExplained}>
      <div className="actions">
        <button type="button" disabled={busy} onClick={add}>
          {busy ? t.adding : t.addSampleData}
        </button>
        {added !== null && (
          <span role="status">
            {fill(t.added, { insects: insects(added) })} <a href="#analysis">{t.openAnalysis}</a>
          </span>
        )}
        {error && (
          <span role="alert" className="problem">
            {explain(error)}
          </span>
        )}
      </div>
    </Group>
  );
}
