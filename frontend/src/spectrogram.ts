/** Reads and paints the picture of the frequencies. See `src/wing/detection/spectrogram.py`. */
import type { Spectrogram } from "./api";
import { decimals } from "./format";
import { fill, texts } from "./language";

const STRONGEST = 255;

/** One level per point, 0 to 255, beginning with the lowest frequency. */
export const decode = (strengths: string) =>
  Uint8Array.from(atob(strengths), (letter) => letter.charCodeAt(0));

export function levelAt(data: Spectrogram, levels: Uint8Array, seconds: number, hz: number) {
  const row = Math.min(data.rows - 1, Math.floor((hz / data.highest_hz) * data.rows));
  const column = Math.min(data.columns - 1, Math.round(seconds / data.column_seconds));
  return levels[row * data.columns + column];
}

export function strength(level: number, weakest: number): string {
  const t = texts.closeup;
  if (level === 0) return fill(t.below, { strength: decibels(weakest) });
  if (level === STRONGEST) return fill(t.orMore, { strength: decibels(0) });
  return decibels(weakest * (1 - level / STRONGEST));
}

export const decibels = (value: number) => `${decimals(Math.round(value) || 0, 0)} dB`;

/** Red, green, blue and opacity for every level, from colors like "#ffffff, #00789a, #132a31". */
export function colorTable(colors: string): Uint8ClampedArray {
  const stops = colors.split(",").map((color) => {
    const digits = color.trim().slice(1);
    const long = digits.length === 3 ? digits.replace(/./g, "$&$&") : digits;
    const number = Number.parseInt(long, 16);
    return [number >> 16, (number >> 8) & 255, number & 255];
  });
  const table = new Uint8ClampedArray((STRONGEST + 1) * 4);
  for (let level = 0; level <= STRONGEST; level++) {
    const at = (level / STRONGEST) * (stops.length - 1);
    const from = Math.min(Math.floor(at), stops.length - 2);
    const mixed = stops[from].map((value, i) => value + (at - from) * (stops[from + 1][i] - value));
    table.set([...mixed, 255], level * 4);
  }
  return table;
}

/** The pixels of the picture, one per point. Pictures begin at the top, with the highest row. */
export function paint({ columns, rows }: Spectrogram, levels: Uint8Array, table: Uint8ClampedArray) {
  const pixels = new Uint8ClampedArray(columns * rows * 4);
  levels.forEach((level, i) => {
    const row = rows - 1 - Math.floor(i / columns);
    const pixel = row * columns + (i % columns);
    pixels.set(table.subarray(level * 4, level * 4 + 4), pixel * 4);
  });
  return pixels;
}
