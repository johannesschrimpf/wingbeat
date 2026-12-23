import { type ReactNode, useState } from "react";
import { type DetectionDetail, useData } from "../api";
import { LineChart } from "../charts/LineChart";
import { hz } from "../format";

/** The recording of one insect: its wing beats, their frequencies, and the sound itself. */
export function Closeup({ id, actions }: { id: string; actions?: ReactNode }) {
  const { data, error, loading } = useData<DetectionDetail>(`detections/${id}`);
  const [playError, setPlayError] = useState(false);

  if (error) return <p className="problem">{error}</p>;
  if (!data) return <div className="closeup" aria-busy />;
  const { detection, closeup } = data;
  const recording = `/api/detections/${detection.id}/recording`;

  return (
    <div className="closeup" aria-busy={loading}>
      {closeup ? (
        <div className="closeup-charts">
          <LineChart
            title="Wing beats"
            points={closeup.waveform}
            xLabel="Milliseconds"
            tooltip={(ms) => `${ms.toFixed(1)} ms`}
          />
          <LineChart
            title="Frequencies"
            points={closeup.spectrum}
            xLabel="Hz"
            filled
            marker={{ x: detection.frequency_hz, label: hz(detection.frequency_hz) }}
            tooltip={(frequency, strength) => `${hz(frequency)}, strength ${Math.round(strength * 100)} %`}
          />
        </div>
      ) : (
        <p className="muted">No recording was kept of this insect.</p>
      )}
      <div className="actions">
        {closeup && (
          <>
            <button
              type="button"
              onClick={() => {
                setPlayError(false);
                new Audio(recording).play().catch(() => setPlayError(true));
              }}
            >
              Play sound
            </button>
            <a className="button" href={recording} download>
              Download sound
            </a>
          </>
        )}
        {actions}
      </div>
      {playError && <p className="problem">The browser could not play this recording.</p>}
    </div>
  );
}
