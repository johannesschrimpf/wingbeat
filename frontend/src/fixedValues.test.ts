import { expect, test } from "vitest";
import analysis from "../../src/wing/analysis.py?raw";
import detector from "../../src/wing/detection/detector.py?raw";
import frequency from "../../src/wing/detection/frequency.py?raw";
import recorder from "../../src/wing/recorder.py?raw";
import settings from "../../src/wing/settings.py?raw";
import * as fixed from "./fixedValues";
import { LEVELS_PER_SECOND } from "./live";

/** Reads e.g. "SLICES_AFTER = 8  # …" from the Python code. */
function python(code: string, pattern: string): number {
  const found = code.match(new RegExp(`${pattern}([\\d_.]+)`));
  if (!found) throw new Error(`“${pattern}” is no longer in the Python code`);
  return Number(found[1].replaceAll("_", ""));
}

const slices = (name: string) => python(detector, `${name} = `) / LEVELS_PER_SECOND;

test("the explanation states the values that the detector uses", () => {
  expect(LEVELS_PER_SECOND).toBe(python(detector, "LEVELS_PER_SECOND = "));
  expect(fixed.AUDIO_BEFORE_MS / 1000).toBe(slices("SLICES_BEFORE"));
  expect(fixed.AUDIO_AFTER_MS / 1000).toBe(slices("SLICES_AFTER"));
  expect(fixed.LONGEST_PASSAGE_SECONDS).toBe(slices("LONGEST_PASSAGE"));
  expect(fixed.MEASURED_SECONDS).toBe(slices("MEASURED_PART"));
  expect(fixed.BACKGROUND_SECONDS).toBe(slices("BACKGROUND_WINDOW"));
  expect(fixed.LAST_IGNORED).toBe(python(detector, "LAST_IGNORED = "));
  expect(fixed.FILTER_LOW_FACTOR).toBe(python(detector, "min_frequency \\* "));
  expect(fixed.FILTER_HIGH_FACTOR).toBe(python(detector, "max_frequency \\* "));
  expect(fixed.HIGHEST_FILTER_SHARE).toBe(python(detector, "sample_rate \\* "));
});

test("the explanation of the second search states the values that it uses", () => {
  expect(fixed.SLOW_BELOW_HZ).toBe(python(detector, "SLOW_BELOW = "));
  expect(fixed.SLOW_PAUSE).toBe(python(detector, "SLOW_PAUSE = "));
  expect(fixed.SLOW_FEWEST_WINGBEATS).toBe(python(detector, "SLOW_FEWEST_WINGBEATS = "));
  expect(detector).toContain("max(SLICES_AFTER, round(SLOW_PAUSE * LEVELS_PER_SECOND / lowest))");
});

test("the explanation states the other values that the program uses", () => {
  expect(frequency).toContain("OVERTONES_TO_TRY = (1, 2, 3, 4)");
  expect(fixed.LOWEST_LIMIT_HZ).toBe(python(settings, "min_frequency: float = Field.*ge="));
  expect(fixed.CLIPPING_LEVEL).toBe(python(recorder, "CLIPPING_LEVEL = "));
  expect(fixed.RETRY_SECONDS).toBe(python(recorder, "retry_seconds: float = "));
  expect(fixed.FEWEST_FOR_TREND).toBe(python(analysis, "FEWEST_FOR_TREND = "));
  expect(fixed.MOST_DOTS).toBe(python(analysis, "MOST_POINTS = "));
  expect(fixed.MOST_DAYS_BY_HOUR).toBe(python(analysis, "if days <= "));
  expect(fixed.MOST_DAYS_BY_DAY).toBe(python(analysis, '"day" if days <= '));
  expect(fixed.NARROWEST_STEP_HZ).toBe(python(analysis, "HISTOGRAM_STEP_SIZES = \\("));
  expect(fixed.WIDEST_STEP_HZ).toBe(python(analysis, "HISTOGRAM_STEP_SIZES = .*, "));
});
