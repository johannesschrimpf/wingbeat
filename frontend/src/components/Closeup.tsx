import { type ReactNode, useState } from "react";
import { type DetectionDetail, useData } from "../api";
import { LineChart } from "../charts/LineChart";
import { decimals, hz, percent } from "../format";
import { fill, texts } from "../language";
import { explain } from "../problems";
import { Spectrogram } from "./Spectrogram";

interface Props {
  id: string;
  actions?: ReactNode;
  /** Also show how the frequencies change. Only where somebody has asked for this insect. */
  overTime?: boolean;
}

/** The recording of one insect: its wing beats, their frequencies, and the sound itself. */
export function Closeup({ id, actions, overTime }: Props) {
  const { data, error, loading } = useData<DetectionDetail>(`detections/${id}`);
  const [playError, setPlayError] = useState(false);

  if (error) return <p className="problem">{explain(error)}</p>;
  if (!data) return <div className="closeup" aria-busy />;
  const { detection, closeup } = data;
  const recording = `/api/detections/${detection.id}/recording`;

  return (
    <div className="closeup" aria-busy={loading}>
      {closeup ? (
        <div className="closeup-charts">
          <LineChart
            title={texts.closeup.wingbeats}
            points={closeup.waveform}
            xLabel={texts.common.milliseconds}
            tooltip={(ms) => `${decimals(ms, 1)} ms`}
          />
          <LineChart
            title={texts.closeup.frequencies}
            points={closeup.spectrum}
            xLabel="Hz"
            filled
            markers={[{ x: detection.frequency_hz, label: hz(detection.frequency_hz) }]}
            tooltip={(frequency, strength) =>
              fill(texts.common.strength, {
                frequency: hz(frequency),
                strength: percent(strength),
              })
            }
          />
        </div>
      ) : (
        <p className="muted">{texts.closeup.noRecording}</p>
      )}
      {closeup && overTime && (
        <Spectrogram id={detection.id} wingbeat={detection.frequency_hz} />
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
              {texts.closeup.play}
            </button>
            <a className="button" href={recording} download>
              {texts.closeup.download}
            </a>
          </>
        )}
        {actions}
      </div>
      {playError && <p className="problem">{texts.closeup.cannotPlay}</p>}
    </div>
  );
}
