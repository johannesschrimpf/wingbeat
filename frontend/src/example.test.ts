import { expect, test } from "vitest";
import {
  EXAMPLE,
  RATE,
  clarity,
  findPassage,
  invented,
  levelsOf,
  loudestFrequency,
  overloadedWave,
  spectrum,
  wingbeatFilter,
} from "./example";

// All expected numbers come from the Python program: the same signals were given to
// WingbeatDetector, spectrum and measure_wingbeat with the settings in EXAMPLE.

const { lowest, highest, threshold, wingbeat } = EXAMPLE;
const filtered = (kind: "insect" | "knock") => wingbeatFilter(invented(kind), lowest, highest);

test("the filter removes the body shadow and keeps the wing beat", () => {
  expect(Math.min(...invented("insect"))).toBeCloseTo(-0.718, 3);
  const after = filtered("insect");
  expect(Math.min(...after)).toBeCloseTo(-0.223, 2);
  expect(Math.max(...after)).toBeCloseTo(0.219, 2);
});

test("the levels are those of the detector", () => {
  const levels = levelsOf(filtered("insect"));
  const expected = [0.018, 0.037, 0.068, 0.102, 0.14, 0.168, 0.176, 0.203, 0.219, 0.223, 0.212];
  expect(levels).toHaveLength(50);
  expected.forEach((level, i) => expect(levels[16 + i]).toBeCloseTo(level, 2));
});

test("the passage begins and ends where the detector says", () => {
  expect(findPassage(levelsOf(filtered("insect")), threshold)).toEqual({ start: 180, end: 320 });
});

test("a short dip below the threshold does not end a passage", () => {
  const levels = [0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  expect(findPassage(levels, 0.5)).toEqual({ start: 10, end: 60 });
});

test("nothing passes when the level stays below the threshold", () => {
  expect(findPassage([0.1, 0.2, 0.1], 0.5)).toBeNull();
});

test("the spectrum shows the wing beat and its overtones", () => {
  const points = spectrum(filtered("insect").slice(0.17 * RATE, 0.33 * RATE), 600);
  const strengthAt = (frequency: number) => points.find(([hz]) => hz === frequency)![1];

  expect(loudestFrequency(points)).toBe(wingbeat);
  expect(strengthAt(wingbeat)).toBe(1);
  expect(strengthAt(2 * wingbeat)).toBeCloseTo(0.51, 1);
  expect(strengthAt(3 * wingbeat)).toBeCloseTo(0.25, 1);
  expect(strengthAt(400)).toBeLessThan(0.05);
});

test("a wing beat is clear, a knock is not", () => {
  const insect = filtered("insect").slice(0.18 * RATE, 0.32 * RATE);
  expect(clarity(insect, wingbeat)).toBeCloseTo(0.983, 2);

  const knock = filtered("knock").slice(0.15 * RATE, 0.21 * RATE);
  expect(clarity(knock, loudestFrequency(spectrum(knock, highest)))).toBeCloseTo(0.18, 1);
});

test("a wave that is too strong is cut off at the limits of the sound card", () => {
  const values = (strength: number) => overloadedWave(strength).map(([, value]) => value);
  expect(Math.max(...values(0.8))).toBeCloseTo(0.8, 2);
  expect(Math.max(...values(2))).toBe(1);
  expect(Math.min(...values(2))).toBe(-1);
});
