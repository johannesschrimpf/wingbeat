import { type DetectionPage, type Status, useData } from "../api";
import { Closeup } from "../components/Closeup";
import { LiveStrip } from "../components/LiveStrip";
import { SimulatorPanel } from "../components/SimulatorPanel";
import { Slider } from "../components/Slider";
import { amount, degrees, hz, insects, shortDay, time } from "../format";
import type { Live } from "../live";
import type { SettingsControl } from "../settings";

const RECENT = 8;
/** An insect should stand out clearly from the background, so the threshold is well above it. */
const ABOVE_BACKGROUND = 4;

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
      {status && <Problem status={status} onSetThreshold={setFromBackground} />}
      <LiveStrip
        live={live}
        threshold={settings?.threshold ?? 0.05}
        onThreshold={(threshold) => change({ threshold })}
      />
      {settings && (
        <div className="page controls live-controls">
          <Slider
            label="Gain"
            value={settings.gain}
            min={0.1}
            max={100}
            logarithmic
            format={(value) => `× ${amount(value)}`}
            onChange={(gain) => change({ gain })}
          />
          <Slider
            label="Threshold"
            value={settings.threshold}
            min={0.001}
            max={1}
            logarithmic
            format={amount}
            onChange={(threshold) => change({ threshold })}
          />
          <button type="button" onClick={setFromBackground}>
            Set threshold from background
          </button>
          {status && (
            <p className="muted">
              {insects(status.detections_today)} today
              {status.temperature_c !== null && <>, {degrees(status.temperature_c)} now</>}.
              <br />
              {status.ignored > 0 &&
                `${status.ignored} without a clear wing beat ignored since the start.`}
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
          <h2 id="latest-title">Last insect</h2>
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
            <p className="muted">
              No insect yet. As soon as one passes the sensor, it is pinned to the curve above and
              saved.
            </p>
          )}
        </section>
        <section aria-labelledby="recent-title">
          <h2 id="recent-title">Recently</h2>
          <ol className="recent">
            {recent?.detections.map((detection) => (
              <li key={detection.id}>
                <span className="muted">{time(detection.time)}</span>
                <strong>{hz(detection.frequency_hz)}</strong>
                <span className="muted">{degrees(detection.temperature_c)}</span>
              </li>
            ))}
          </ol>
          <a href="#detections">All detections</a>
        </section>
      </div>
    </main>
  );
}

function Problem({ status, onSetThreshold }: { status: Status; onSetThreshold: () => void }) {
  if (status.state === "error") {
    return (
      <p className="banner" role="alert">
        {status.message} Trying again every few seconds. <a href="#settings">Choose another input</a>
      </p>
    );
  }
  if (status.silent) {
    return (
      <p className="banner" role="alert">
        The input is completely silent. Check the cable. On a Mac, also allow microphone access:
        System Settings, Privacy &amp; Security, Microphone.
      </p>
    );
  }
  if (status.clipping) {
    return (
      <p className="banner" role="alert">
        The signal is too loud for the sound card. Turn it down at the sensor or the card itself; the
        gain on this page cannot repair it.
      </p>
    );
  }
  if (status.constantly_loud) {
    return (
      <p className="banner" role="alert">
        The signal stays above the threshold, so insects cannot be told apart.{" "}
        <button type="button" onClick={onSetThreshold}>
          Set threshold from background
        </button>
      </p>
    );
  }
  return null;
}
