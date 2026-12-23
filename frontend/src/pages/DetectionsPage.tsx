import { Fragment, useEffect, useState } from "react";
import { type Detection, type DetectionPage, request, useData } from "../api";
import { ticks } from "../charts/scale";
import { Closeup } from "../components/Closeup";
import { FilterBar } from "../components/FilterBar";
import { type Filter, toQuery } from "../filter";
import { amount, day, degrees, hz, insects, time } from "../format";

const PAGE_SIZE = 100;
const LARGEST_PAGE = 1000;

interface Props {
  filter: Filter;
  setFilter: (filter: Filter) => void;
  source: string;
  detectionCount: number;
  simulated: boolean;
}

export function DetectionsPage(props: Props) {
  const { filter, setFilter, source, detectionCount, simulated } = props;
  const query = toQuery(filter);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [open, setOpen] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(0);
  // New insects are only added on request: otherwise the rows would move while you click them.
  const [shownCount, setShownCount] = useState(detectionCount);
  const waiting = detectionCount - shownCount;
  const { data, error, loading } = useData<DetectionPage>(
    `detections?${query}&limit=${limit}`,
    `${source} ${shownCount} ${deleted}`,
  );
  useEffect(() => setLimit(PAGE_SIZE), [query]);

  const frequencies = data?.detections.map((d) => d.frequency_hz) ?? [];
  const highest = ticks(0, Math.max(100, ...frequencies), 5).at(-1)!;

  return (
    <main className="page">
      <h1>Detections</h1>
      {simulated && <SimulatedNote />}
      <FilterBar filter={filter} onChange={setFilter}>
        <div className="actions">
          <a className="button" href={`/api/export.xlsx?${query}`} download>
            Download for Excel
          </a>
          <a className="button" href={`/api/export.csv?${query}`} download>
            Download CSV
          </a>
        </div>
      </FilterBar>
      {error && <p className="problem">{error}</p>}
      {data && (
        <div aria-busy={loading}>
          <p>
            {data.total
              ? `${insects(data.total)}, newest first`
              : "No insects match. Choose a longer period or a wider range of wing beats."}{" "}
            {waiting > 0 && (
              <button type="button" className="quiet" onClick={() => setShownCount(detectionCount)}>
                Show {waiting} new
              </button>
            )}
          </p>
          {data.total > 0 && (
            <table className="detections">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Wing beat</th>
                  <th className="frequency-line" aria-hidden>
                    <div>
                      <span>0</span>
                      <span>{hz(highest)}</span>
                    </div>
                  </th>
                  <th>Temperature</th>
                  <th>Duration</th>
                  <th>Amplitude</th>
                </tr>
              </thead>
              <tbody>
                {data.detections.map((detection, i) => (
                  <Fragment key={detection.id}>
                    {isNewDay(data.detections, i) && (
                      <tr className="day">
                        <th colSpan={6}>{day(detection.time)}</th>
                      </tr>
                    )}
                    <Row
                      detection={detection}
                      highest={highest}
                      open={open === detection.id}
                      onToggle={() => setOpen(open === detection.id ? null : detection.id)}
                      onDeleted={() => {
                        setDeleted((n) => n + 1);
                        setShownCount(detectionCount);
                      }}
                    />
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
          {data.total > data.detections.length &&
            (limit < LARGEST_PAGE ? (
              <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)}>
                Show more
              </button>
            ) : (
              <p className="muted">
                Only the newest {LARGEST_PAGE} are shown. Choose a shorter period to see others.
              </p>
            ))}
        </div>
      )}
    </main>
  );
}

const isNewDay = (detections: Detection[], i: number) =>
  i === 0 || detections[i].time.slice(0, 10) !== detections[i - 1].time.slice(0, 10);

interface RowProps {
  detection: Detection;
  highest: number;
  open: boolean;
  onToggle: () => void;
  onDeleted: () => void;
}

function Row({ detection, highest, open, onToggle, onDeleted }: RowProps) {
  return (
    <>
      <tr className={open ? "row open" : "row"} onClick={onToggle}>
        <td>
          <button
            type="button"
            className="quiet"
            aria-expanded={open}
            onClick={(event) => {
              event.stopPropagation(); // the row reacts to clicks as well
              onToggle();
            }}
          >
            {time(detection.time)}
          </button>
        </td>
        <td>
          <strong>{hz(detection.frequency_hz)}</strong>
        </td>
        <td className="frequency-line" aria-hidden>
          <div>
            <i style={{ left: `${(100 * detection.frequency_hz) / highest}%` }} />
          </div>
        </td>
        <td>{degrees(detection.temperature_c)}</td>
        <td>{Math.round(detection.duration_ms)} ms</td>
        <td>{amount(detection.amplitude)}</td>
      </tr>
      {open && (
        <tr className="detail">
          <td colSpan={6}>
            <Closeup
              id={detection.id}
              actions={<DeleteButton detection={detection} onDeleted={onDeleted} />}
            />
          </td>
        </tr>
      )}
    </>
  );
}

function DeleteButton({ detection, onDeleted }: { detection: Detection; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (error) return <span className="problem">{error}</span>;
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)}>
        Delete
      </button>
    );
  }
  return (
    <>
      <span>Delete this detection and its recording for good?</span>
      <button
        type="button"
        className="danger"
        onClick={() =>
          request("DELETE", `detections/${detection.id}`).then(onDeleted, (problem: Error) =>
            setError(problem.message),
          )
        }
      >
        Delete
      </button>
      <button type="button" onClick={() => setAsking(false)}>
        Keep
      </button>
    </>
  );
}

export function SimulatedNote() {
  return (
    <p className="muted">
      These insects come from the simulator. They are kept apart from real detections.
    </p>
  );
}
