import type { ReactNode } from "react";
import type { Filter, Period } from "../filter";

const PERIODS: [Period, string][] = [
  ["today", "Today"],
  ["week", "Last 7 days"],
  ["month", "Last 30 days"],
  ["all", "Everything"],
  ["custom", "Choose dates"],
];

interface Props {
  filter: Filter;
  onChange: (filter: Filter) => void;
  children?: ReactNode;
}

/** One row above detections and plots; it applies to everything below. */
export function FilterBar({ filter, onChange, children }: Props) {
  const set = (change: Partial<Filter>) => onChange({ ...filter, ...change });
  return (
    <div className="filter-bar">
      <label>
        Period
        <select
          value={filter.period}
          onChange={(event) => set({ period: event.target.value as Period })}
        >
          {PERIODS.map(([period, label]) => (
            <option key={period} value={period}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {filter.period === "custom" && (
        <>
          <label>
            From
            <input
              type="date"
              value={filter.firstDay}
              onChange={(event) => set({ firstDay: event.target.value })}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={filter.lastDay}
              onChange={(event) => set({ lastDay: event.target.value })}
            />
          </label>
        </>
      )}
      <fieldset>
        <legend>Wing beat (Hz)</legend>
        <input
          type="number"
          min={0}
          placeholder="lowest"
          aria-label="Lowest wing beat"
          value={filter.minHz}
          onChange={(event) => set({ minHz: event.target.value })}
        />
        <span className="muted">to</span>
        <input
          type="number"
          min={0}
          placeholder="highest"
          aria-label="Highest wing beat"
          value={filter.maxHz}
          onChange={(event) => set({ maxHz: event.target.value })}
        />
      </fieldset>
      {children}
    </div>
  );
}
