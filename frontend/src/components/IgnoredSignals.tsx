import { useState } from "react";
import type { IgnoredSignal } from "../api";
import { time } from "../format";
import { explainIgnored, measured } from "../ignored";
import { fill, texts } from "../language";
import { Rich } from "./Rich";

const SHOWN_AT_FIRST = 5;

interface Props {
  /** How many there were, also those that are no longer in the list. */
  ignored: number;
  /** The newest at the end. Missing while an older program is still running. */
  signals: IgnoredSignal[] | undefined;
}

/** The peaks that were not saved as insects, each with the reason and what helps. */
export function IgnoredSignals({ ignored, signals }: Props) {
  const [showAll, setShowAll] = useState(false);
  if (ignored === 0) return null;
  const newestFirst = signals?.toReversed() ?? [];
  const shown = showAll ? newestFirst : newestFirst.slice(0, SHOWN_AT_FIRST);

  return (
    <section className="page ignored" id="ignored" aria-labelledby="ignored-title">
      <h2 id="ignored-title">{texts.ignored.title}</h2>
      <p className="muted">{signals ? texts.ignored.explained : texts.ignored.restart}</p>
      <ol>
        {shown.map((signal) => {
          const { reason, help } = explainIgnored(signal);
          return (
            <li key={signal.at}>
              <time dateTime={signal.time}>{time(signal.time)}</time>
              <div>
                <p>
                  <strong>{reason}</strong>
                </p>
                {help && (
                  <p>
                    <Rich text={help} />
                  </p>
                )}
                <ul className="muted">
                  {measured(signal).map((value) => (
                    <li key={value}>{value}</li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
      {shown.length < newestFirst.length && (
        <button type="button" onClick={() => setShowAll(true)}>
          {fill(texts.ignored.showAll, { n: newestFirst.length })}
        </button>
      )}
    </section>
  );
}
