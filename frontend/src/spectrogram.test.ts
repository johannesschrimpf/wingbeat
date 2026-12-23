import { afterEach, expect, test } from "vitest";
import type { Spectrogram } from "./api";
import { setLanguage } from "./language";
import { colorTable, decode, levelAt, paint, strength } from "./spectrogram";
import styles from "./styles.css?raw";

afterEach(() => setLanguage("en"));

/** Two rows (0 to 50 and 50 to 100 Hz) and three columns (at 0, 0.1 and 0.2 seconds). */
const LEVELS = [10, 20, 30, 40, 50, 60];
const small: Spectrogram = {
  seconds: 0.2,
  highest_hz: 100,
  fitting_hz: 100,
  full_hz: 5000,
  columns: 3,
  rows: 2,
  column_seconds: 0.1,
  weakest_db: -50,
  strengths: btoa(String.fromCharCode(...LEVELS)),
};

test("reads the strength at a time and a frequency", () => {
  const levels = decode(small.strengths);
  expect([...levels]).toEqual(LEVELS);
  expect(levelAt(small, levels, 0, 10)).toBe(10);
  expect(levelAt(small, levels, 0.11, 10)).toBe(20);
  expect(levelAt(small, levels, 0.2, 90)).toBe(60);
  expect(levelAt(small, levels, 0.2, 100)).toBe(60); // the upper edge itself
});

test("low frequencies are at the bottom of the picture and time runs to the right", () => {
  const table = new Uint8ClampedArray(256 * 4).map((_, i) => (i % 4 === 0 ? i / 4 : 255));
  const pixels = paint(small, decode(small.strengths), table);
  const reds = [...pixels].filter((_, i) => i % 4 === 0);
  expect(reds).toEqual([40, 50, 60, 10, 20, 30]);
});

test("the strength is written in decibels, and what lies beyond the scale says so", () => {
  expect(strength(0, -50)).toBe("below −50 dB");
  expect(strength(51, -50)).toBe("−40 dB");
  expect(strength(255, -50)).toBe("0 dB or more");
  setLanguage("de");
  expect(strength(0, -50)).toBe("unter −50 dB");
  expect(strength(255, -50)).toBe("0 dB oder mehr");
});

test("understands the short form of a color, which the build makes of #ffffff", () => {
  expect(colorTable("#fff,#07a,#132a31")).toEqual(colorTable("#ffffff, #0077aa, #132a31"));
});

/** The lightness that people see, 0 to 1 (OKLab). */
function lightness(color: ArrayLike<number>) {
  const [r, g, b] = Array.from(color).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return (
    0.2104542553 * Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) +
    0.793617785 * Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) -
    0.0040720468 * Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  );
}

const scales = [...styles.matchAll(/--strengths: ([^;]+);/g)].map((match) => match[1]);
const surfaces = [...styles.matchAll(/--surface: ([^;]+);/g)].map((match) => match[1]);

test.each([
  ["light", 0, -1],
  ["dark", 1, 1],
])("the colors change evenly from the background on (%s)", (_, mode, direction) => {
  expect(scales).toHaveLength(2);
  expect(scales[mode].split(",")[0]).toBe(surfaces[mode]); // nothing looks like no color
  const table = colorTable(scales[mode]);
  const seen = Array.from({ length: 256 }, (_, i) => lightness(table.slice(4 * i, 4 * i + 3)));
  const whole = direction * (seen[255] - seen[0]);
  expect(whole).toBeGreaterThan(0.65);
  for (let i = 0; i + 32 < 256; i++) {
    const step = direction * (seen[i + 32] - seen[i]);
    expect(step / whole).toBeGreaterThan(0.1); // 32 of 255 steps: 0.125 if perfectly even
    expect(step / whole).toBeLessThan(0.15);
  }
});
