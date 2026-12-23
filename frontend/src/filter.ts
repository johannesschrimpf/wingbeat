import { parseNumber } from "./format";

export type Period = "today" | "week" | "month" | "all" | "custom";

/** What the filter row above the detections and the plots is set to. */
export interface Filter {
  period: Period;
  firstDay: string;
  lastDay: string;
  /** As it was typed, perhaps with a comma. */
  minHz: string;
  maxHz: string;
}

export const noFilter: Filter = { period: "week", firstDay: "", lastDay: "", minHz: "", maxHz: "" };

const DAYS_BACK: Partial<Record<Period, number>> = { today: 0, week: 6, month: 29 };

export function toQuery(filter: Filter, today = new Date()): string {
  const query = new URLSearchParams();
  const daysBack = DAYS_BACK[filter.period];
  if (daysBack !== undefined) {
    const first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysBack);
    query.set("first_day", isoDay(first));
  }
  if (filter.period === "custom") {
    if (filter.firstDay) query.set("first_day", filter.firstDay);
    if (filter.lastDay) query.set("last_day", filter.lastDay);
  }
  const [lowest, highest] = [parseNumber(filter.minHz), parseNumber(filter.maxHz)];
  if (lowest !== null) query.set("min_hz", String(lowest));
  if (highest !== null) query.set("max_hz", String(highest));
  return query.toString();
}

function isoDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
