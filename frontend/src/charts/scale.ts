/** Maps values to pixels, e.g. temperatures to positions on the horizontal axis. */
export function linear([fromValue, toValue]: [number, number], [fromPx, toPx]: [number, number]) {
  return (value: number) =>
    fromPx + ((value - fromValue) / (toValue - fromValue || 1)) * (toPx - fromPx);
}

/** Round numbers for an axis. The first and last one enclose all values. */
export function ticks(min: number, max: number, about: number, smallestStep = 0): number[] {
  const range = max - min || smallestStep || 1;
  const rough = Math.max(range / about, smallestStep);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough * 0.7) ?? 10 * power;
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)),
  );
}
