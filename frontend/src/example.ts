/**
 * An invented passage and an invented knock for the page "How it works", and the steps of
 * `src/wing/detection` in small, to draw what happens to them. Nothing here detects real insects.
 */
import type { Point } from "./api";
import { AUDIO_AFTER_MS, FILTER_HIGH_FACTOR, FILTER_LOW_FACTOR } from "./fixedValues";
import { LEVELS_PER_SECOND } from "./live";

export const RATE = 8000; // samples per second; plenty for the slow wing beat of the example
const SECONDS = 0.5;
const ARRIVES = 0.15; // seconds
const STAYS = 0.2; // seconds
const SLICE_MS = 1000 / LEVELS_PER_SECOND;

/** The settings behind the pictures. They stay the same whatever is chosen in the settings. */
export const EXAMPLE = { wingbeat: 90, gain: 1, threshold: 0.05, lowest: 50, highest: 1200 };

/** The signal as it would arrive from the sound card, with a little background noise. */
export function invented(kind: "insect" | "knock"): number[] {
  const noise = randomNumbers();
  const disturbance = randomNumbers();
  return Array.from({ length: SECONDS * RATE + 1 }, (_, i) => {
    const since = i / RATE - ARRIVES;
    const signal = kind === "insect" ? insect(since) : knock(since) * disturbance();
    return signal + 0.008 * noise();
  });
}

/** The body takes away light for as long as the insect is in the beam; the wings make it flicker. */
function insect(since: number): number {
  if (since < 0 || since > STAYS) return 0;
  const beat = 2 * Math.PI * EXAMPLE.wingbeat * (since + ARRIVES);
  const wings = Math.sin(beat) + 0.5 * Math.sin(2 * beat + 1) + 0.25 * Math.sin(3 * beat + 2);
  return Math.sin((Math.PI * since) / STAYS) ** 2 * (0.16 * wings - 0.45);
}

const knock = (since: number) => (since < 0 ? 0 : 0.9 * Math.exp(-since / 0.015));

/** Four waves in 20 milliseconds, cut off where the sound card cannot measure any further. */
export const overloadedWave = (strength: number): Point[] =>
  Array.from({ length: 401 }, (_, i) => {
    const value = strength * Math.sin((2 * Math.PI * i) / 100);
    return [i / 20, Math.max(-1, Math.min(1, value))];
  });

/** Always the same numbers between -1 and 1, so the pictures never change. */
function randomNumbers(): () => number {
  let state = 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return (2 * state) / 2147483647 - 1;
  };
}

/** Weakens everything slower than `lowest` and faster than `highest`, like `wingbeat_filter`. */
export function wingbeatFilter(samples: number[], lowest: number, highest: number): number[] {
  const withoutSlow = pass("high", samples, lowest * FILTER_LOW_FACTOR);
  return pass("low", withoutSlow, highest * FILTER_HIGH_FACTOR);
}

/** A Butterworth filter of second order. */
function pass(kind: "high" | "low", samples: number[], frequency: number): number[] {
  const angle = (2 * Math.PI * frequency) / RATE;
  const cos = Math.cos(angle);
  const alpha = Math.sin(angle) / Math.SQRT2;
  const middle = kind === "low" ? 1 - cos : -(1 + cos);
  const outer = Math.abs(middle) / 2;

  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return samples.map((x) => {
    const y =
      (outer * (x + x2) + middle * x1 + 2 * cos * y1 - (1 - alpha) * y2) / (1 + alpha);
    [x1, x2, y1, y2] = [x, x1, y, y1];
    return y;
  });
}

/** The highest swing in each 1/100 second. */
export function levelsOf(samples: number[]): number[] {
  const length = RATE / LEVELS_PER_SECOND;
  return Array.from({ length: Math.floor(samples.length / length) }, (_, i) =>
    Math.max(...samples.slice(i * length, (i + 1) * length).map(Math.abs)),
  );
}

/** From the first level at the threshold to the last one before it stays below; milliseconds. */
export function findPassage(levels: number[], threshold: number) {
  const first = levels.findIndex((level) => level >= threshold);
  if (first < 0) return null;
  let last = first;
  for (let i = first; i < levels.length && (i - last) * SLICE_MS < AUDIO_AFTER_MS; i++) {
    if (levels[i] >= threshold) last = i;
  }
  return { start: first * SLICE_MS, end: (last + 1) * SLICE_MS };
}

/** How strong each frequency is, from 0 to 1 (Fourier transform). */
export function spectrum(samples: number[], highest: number, step = 2): Point[] {
  const faded = samples.map(
    (x, i) => x * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (samples.length - 1))),
  );
  const points = Array.from({ length: Math.floor(highest / step) + 1 }, (_, n): Point => {
    const angle = (2 * Math.PI * n * step) / RATE;
    let [cos, sin] = [0, 0];
    faded.forEach((x, i) => {
      cos += x * Math.cos(angle * i);
      sin += x * Math.sin(angle * i);
    });
    return [n * step, Math.hypot(cos, sin)];
  });
  const strongest = Math.max(...points.map(([, strength]) => strength));
  return points.map(([frequency, strength]) => [frequency, strength / strongest]);
}

export const loudestFrequency = (points: Point[]) =>
  points.reduce((loudest, point) => (point[1] > loudest[1] ? point : loudest))[0];

/** How similar the signal is to itself one wing beat later: 1 = the same, 0 = no connection. */
export function clarity(samples: number[], frequency: number): number {
  const period = RATE / frequency;
  let best = 0;
  for (let lag = Math.floor(period * 0.98); lag <= Math.ceil(period * 1.02); lag++) {
    let [product, energy] = [0, 0];
    for (let i = lag; i < samples.length; i++) {
      product += samples[i] * samples[i - lag];
      energy += samples[i] ** 2 + samples[i - lag] ** 2;
    }
    best = Math.max(best, (2 * product) / energy);
  }
  return best;
}
