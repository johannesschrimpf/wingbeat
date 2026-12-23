import { useState } from "react";
import { type Spectrogram as Data, useData } from "../api";
import { HEIGHT, SpectrogramChart } from "../charts/SpectrogramChart";
import { fill, texts } from "../language";
import { type Problem, explain } from "../problems";
import { decibels } from "../spectrogram";

/** How the frequencies of one recording change. It is only calculated when this is shown. */
export function Spectrogram({ id, wingbeat }: { id: string; wingbeat: number }) {
  const [full, setFull] = useState(false);
  const loaded = useData<Data>(`detections/${id}/spectrogram?full=${full}`);
  return <SpectrogramFigure {...loaded} wingbeat={wingbeat} full={full} onFull={setFull} />;
}

interface Props {
  data: Data | null;
  error: Problem | null;
  loading: boolean;
  wingbeat: number;
  /** Everything is shown, not only what fits this wing beat. */
  full: boolean;
  onFull: (full: boolean) => void;
}

export function SpectrogramFigure({ data, error, loading, wingbeat, full, onFull }: Props) {
  const t = texts.closeup;
  const range = (highest: number) => fill(texts.common.hzRange, { from: 0, to: highest });

  return (
    <figure className="spectrogram" aria-busy={loading}>
      <figcaption>
        {t.overTime}
        <small>{t.overTimeExplained}</small>
      </figcaption>
      {error ? (
        // An older program that is still running does not know this picture and gives no code.
        <p className={error.code ? "problem" : "muted"}>
          {error.code ? explain(error) : t.overTimeRestart}
        </p>
      ) : !data ? (
        <div style={{ height: HEIGHT }} />
      ) : (
        <>
          <SpectrogramChart label={t.overTime} data={data} wingbeat={wingbeat} />
          <div className="spectrogram-scale">
            <p>
              {t.strength}
              <span>{decibels(data.weakest_db)}</span>
              <i />
              <span>{decibels(0)}</span>
            </p>
            <small>{t.strengthExplained}</small>
            {data.fitting_hz < data.full_hz && (
              <div role="group" aria-label={t.shownRange}>
                {[false, true].map((all) => (
                  <button
                    key={`${all}`}
                    type="button"
                    className="quiet"
                    aria-pressed={full === all}
                    onClick={() => onFull(all)}
                  >
                    {range(all ? data.full_hz : data.fitting_hz)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </figure>
  );
}
