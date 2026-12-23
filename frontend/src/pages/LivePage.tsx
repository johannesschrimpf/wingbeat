import { type DetectionPage, type Status, useData } from "../api";
import { Closeup } from "../components/Closeup";
import { IgnoredSignals } from "../components/IgnoredSignals";
import { LiveStrip } from "../components/LiveStrip";
import { SimulatorPanel } from "../components/SimulatorPanel";
import { Slider } from "../components/Slider";
import { amount, count, degrees, hz, insects, shortDay, time } from "../format";
import { fill, texts } from "../language";
import type { Live } from "../live";
import { inputProblem } from "../problems";
import type { SettingsControl } from "../settings";

const RECENT = 8;
/** An insect should stand out clearly from the background, so the threshold is well above it. */
export const ABOVE_BACKGROUND = 4;

interface Props {
  live: Live;
  control: SettingsControl;
  version: string;
}

export function LivePage({ live, control, version }: Props) {
  const { settings, change } = control;
  const { status } = live;
  const { data: recent } = useData<DetectionPage>(`detections?limit=${RECENT}`, version);
  const latest = recent?.detections[0];

  const setFromBackground = () =>
    status &&
    change({
      threshold: Number(
        Math.min(1, Math.max(0.001, status.background_level * ABOVE_BACKGROUND)).toPrecision(2),
      ),
    });

  return (
    <main>
      {status && <Warning status={status} onSetThreshold={setFromBackground} />}
      <LiveStrip
        live={live}
        threshold={settings?.threshold ?? 0.05}
        onThreshold={(threshold) => change({ threshold })}
      />
      {settings && (
        <div className="page controls live-controls">
          <Slider
            label={texts.live.gain}
            value={settings.gain}
            min={0.1}
            max={100}
            logarithmic
            format={(value) => `× ${amount(value)}`}
            onChange={(gain) => change({ gain })}
          />
          <Slider
            label={texts.live.threshold}
            value={settings.threshold}
            min={0.001}
            max={1}
            logarithmic
            format={amount}
            onChange={(threshold) => change({ threshold })}
          />
          <button type="button" onClick={setFromBackground}>
            {texts.live.setThreshold}
          </button>
          {status && (
            <p className="muted">
              {fill(status.temperature_c === null ? texts.live.today : texts.live.todayAndNow, {
                insects: insects(status.detections_today),
                temperature: degrees(status.temperature_c),
              })}
              <br />
              {status.ignored > 0 && (
                <>
                  {fill(texts.live.ignored, { n: count(status.ignored) })}{" "}
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => document.getElementById("ignored")?.scrollIntoView()}
                  >
                    {texts.live.whyIgnored}
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      )}
      {settings?.source === "simulator" && (
        <div className="page">
          <SimulatorPanel control={control} />
        </div>
      )}
      <div className="page live-columns">
        <section aria-labelledby="latest-title">
          <h2 id="latest-title">{texts.live.lastInsect}</h2>
          {latest ? (
            <>
              <p className="reading">
                <strong>{hz(latest.frequency_hz)}</strong>
                <span className="muted">
                  {shortDay(latest.time)}, {time(latest.time)}
                </span>
              </p>
              <Closeup id={latest.id} />
            </>
          ) : (
            <p className="muted">{texts.live.noInsect}</p>
          )}
        </section>
        <section aria-labelledby="recent-title">
          <h2 id="recent-title">{texts.live.recently}</h2>
          <ol className="recent">
            {recent?.detections.map((detection) => (
              <li key={detection.id}>
                <span className="muted">{time(detection.time)}</span>
                <strong>{hz(detection.frequency_hz)}</strong>
                <span className="muted">{degrees(detection.temperature_c)}</span>
              </li>
            ))}
          </ol>
          <a href="#detections">{texts.live.allDetections}</a>
        </section>
      </div>
      {status && <IgnoredSignals ignored={status.ignored} signals={status.last_ignored} />}
    </main>
  );
}

function Warning({ status, onSetThreshold }: { status: Status; onSetThreshold: () => void }) {
  if (status.state === "error") {
    return (
      <p className="banner" role="alert">
        {inputProblem(status)} <a href="#settings">{texts.live.chooseInput}</a>
      </p>
    );
  }
  if (status.silent) {
    return (
      <p className="banner" role="alert">
        {texts.live.silent}
      </p>
    );
  }
  if (status.clipping) {
    return (
      <p className="banner" role="alert">
        {texts.live.clipping}
      </p>
    );
  }
  if (status.constantly_loud) {
    return (
      <p className="banner" role="alert">
        {texts.live.constantlyLoud}{" "}
        <button type="button" onClick={onSetThreshold}>
          {texts.live.setThreshold}
        </button>
      </p>
    );
  }
  return null;
}
