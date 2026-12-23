/** The two ways to look at the live signal. */
export type View = "level" | "raw";

/** The view chosen last time, as it was stored in the browser. */
export const toView = (stored: string | null): View => (stored === "raw" ? "raw" : "level");

/** Lowest and highest value of the untouched signal within one level's 1/100 second. */
export interface Raw {
  low: number;
  high: number;
}

/**
 * The most recent levels of the live view, and the raw signal they were made from. Every level has
 * a number, counted from the start of the program, so that curve and detections always line up.
 */
export class LevelBuffer {
  /** Number of the next level to arrive. */
  end = 0;
  private start = 0;
  private values: Float32Array;
  private lows: Float32Array;
  private highs: Float32Array;

  constructor(private size: number) {
    this.values = new Float32Array(size);
    this.lows = new Float32Array(size);
    this.highs = new Float32Array(size);
  }

  /** Adds levels, the last being number `position - 1`. Returns true if counting started over. */
  append(position: number, levels: number[], rawLow: number[] = [], rawHigh: number[] = []): boolean {
    const restarted = position < this.end;
    const first = position - levels.length;
    if (restarted || first > this.end || this.end === 0) this.start = first;
    levels.forEach((level, i) => {
      const place = (first + i) % this.size;
      this.values[place] = level;
      this.lows[place] = rawLow[i] ?? NaN;
      this.highs[place] = rawHigh[i] ?? NaN;
    });
    this.end = position;
    this.start = Math.max(this.start, this.end - this.size);
    return restarted;
  }

  at(number: number): number {
    return this.has(number) ? this.values[number % this.size] : 0;
  }

  /** The number of the highest level from `first` on, before `end`. */
  highest(first: number, end: number): number {
    let highest = first;
    for (let number = first + 1; number < end; number++) {
      if (this.at(number) > this.at(highest)) highest = number;
    }
    return highest;
  }

  /** The raw signal, or null where none was received. */
  rawAt(number: number): Raw | null {
    const low = this.lows[number % this.size];
    const high = this.highs[number % this.size];
    return this.has(number) && !Number.isNaN(low) ? { low, high } : null;
  }

  private has(number: number): boolean {
    return number >= this.start && number < this.end;
  }
}

// Half of each is a round number as well. The smallest one keeps silence looking like silence.
const RAW_RANGES = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];

/**
 * How far the axis of the raw signal reaches above and below zero. It grows at once, but shrinks
 * only with room to spare, so that it does not jump back and forth.
 */
export function rawRange(largest: number, current: number): number {
  const enclosing = (value: number) => RAW_RANGES.find((range) => range >= value) ?? 1;
  return Math.max(enclosing(largest), Math.min(current, enclosing(largest * 1.25)));
}
