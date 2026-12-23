import type { ReactNode } from "react";
import type { Filter, Period } from "../filter";
import { texts } from "../language";

const PERIODS: Period[] = ["today", "week", "month", "all", "custom"];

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
        {texts.filter.period}
        <select
          value={filter.period}
          onChange={(event) => set({ period: event.target.value as Period })}
        >
          {PERIODS.map((period) => (
            <option key={period} value={period}>
              {texts.filter[period]}
            </option>
          ))}
        </select>
      </label>
      {filter.period === "custom" && (
        <>
          <label>
            {texts.filter.from}
            <input
              type="date"
              value={filter.firstDay}
              onChange={(event) => set({ firstDay: event.target.value })}
            />
          </label>
          <label>
            {texts.filter.to}
            <input
              type="date"
              value={filter.lastDay}
              onChange={(event) => set({ lastDay: event.target.value })}
            />
          </label>
        </>
      )}
      <fieldset>
        <legend>{texts.filter.wingbeat}</legend>
        <input
          type="text"
          inputMode="decimal"
          className="number"
          placeholder={texts.filter.lowest}
          aria-label={texts.filter.lowestWingbeat}
          value={filter.minHz}
          onChange={(event) => set({ minHz: event.target.value })}
        />
        <span className="muted">{texts.filter.between}</span>
        <input
          type="text"
          inputMode="decimal"
          className="number"
          placeholder={texts.filter.highest}
          aria-label={texts.filter.highestWingbeat}
          value={filter.maxHz}
          onChange={(event) => set({ maxHz: event.target.value })}
        />
      </fieldset>
      {children}
    </div>
  );
}
