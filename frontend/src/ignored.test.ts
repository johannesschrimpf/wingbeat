import { afterEach, expect, test } from "vitest";
import type { IgnoredSignal } from "./api";
import { explainIgnored, measured } from "./ignored";
import { setLanguage } from "./language";

afterEach(() => setLanguage("en"));

const signal = (changes: Partial<IgnoredSignal>): IgnoredSignal => ({
  at: 1200,
  time: "2026-12-23T15:42:07.123+01:00",
  reason: "irregular",
  duration_ms: 60,
  amplitude: 0.213,
  frequency_hz: 843.4,
  clarity: 0.314,
  min_frequency: 50,
  max_frequency: 1200,
  min_duration_ms: 20,
  min_clarity: 0.6,
  ...changes,
});

const nothingMeasured = { frequency_hz: null, clarity: null };

test("a click: says how long it was and how long it should be", () => {
  const { label, reason, help } = explainIgnored(signal({ reason: "too_short", duration_ms: 10 }));
  expect(label).toBe("too short");
  expect(reason).toContain("Only 10 ms");
  expect(reason).toContain("at least 20 ms");
  expect(help).toContain("“Shortest passage”");
});

test("a hand: names the range in which there was no wing beat", () => {
  const { label, reason, help } = explainIgnored(
    signal({ reason: "no_wingbeat", ...nothingMeasured }),
  );
  expect(label).toBe("no wing beat");
  expect(reason).toContain("between 50 and 1200 Hz");
  expect(help).toContain("“Lowest wing beat”");
});

test("does not suggest a lower limit than the settings allow", () => {
  const ignored = signal({ reason: "no_wingbeat", ...nothingMeasured, min_frequency: 2 });
  expect(explainIgnored(ignored).help).toBeNull();
});

test("a knock: does not repeat", () => {
  const { label, reason, help } = explainIgnored(signal({}));
  expect(label).toBe("irregular");
  expect(reason).toContain("like a knock");
  expect(help).toContain("“Clarity”");
});

test("a short passage: too few wing beats, longer or a lower clarity helps", () => {
  const ignored = signal({ frequency_hz: 65, duration_ms: 50, clarity: 0.57 });
  const { label, reason, help } = explainIgnored(ignored);
  expect(label).toBe("too few beats");
  expect(reason).toContain("Only 3 full wing beats");
  expect(help).toContain("longer in the beam");
  expect(help).toContain("“Clarity”");
});

test("a very short knock is still a knock, not an insect that was too quick", () => {
  const ignored = signal({ frequency_hz: 90, duration_ms: 30, clarity: 0.2 });
  expect(explainIgnored(ignored).label).toBe("irregular");
  expect(explainIgnored(ignored).reason).toContain("like a knock");
});

test("a slow passage with fewer than three beats: a lower clarity would not help", () => {
  const ignored = signal({ frequency_hz: 5, duration_ms: 590, clarity: 0.8, min_frequency: 2 });
  const { label, reason, help } = explainIgnored(ignored);
  expect(label).toBe("too few beats");
  expect(reason).toContain("Only 2 full wing beats");
  expect(reason).toContain("at least 3");
  expect(help).toContain("longer in the beam");
  expect(help).not.toContain("Clarity");
});

test("a slow passage with enough beats to count but not to be regular", () => {
  const ignored = signal({ frequency_hz: 5, duration_ms: 800, clarity: 0.5, min_frequency: 2 });
  expect(explainIgnored(ignored).reason).toContain("Only 4 full wing beats");
  expect(explainIgnored(ignored).help).toContain("“Clarity”");
});

test("just below 50 Hz the rule for slow wing beats only counts if they are looked for", () => {
  const ignored = signal({ frequency_hz: 49.6, duration_ms: 50, clarity: 0.5 });
  expect(explainIgnored(ignored).help).toContain("“Clarity”");
  expect(explainIgnored({ ...ignored, min_frequency: 10 }).help).not.toContain("Clarity");
});

test("not even two wing beats: nothing could be measured", () => {
  const { label, reason, help } = explainIgnored(signal(nothingMeasured));
  expect(label).toBe("too few beats");
  expect(reason).toContain("two wing beats");
  expect(help).not.toContain("Clarity");
});

test("lists what was measured and leaves out the rest", () => {
  expect(measured(signal({}))).toEqual([
    "60 ms",
    "Level 0.21",
    "Clarity 0.31, 0.6 needed",
    "843 Hz, uncertain",
  ]);
  expect(measured(signal(nothingMeasured))).toEqual(["60 ms", "Level 0.21"]);
});

test("the frequency is only uncertain if the signal was not regular enough", () => {
  const ignored = signal({ reason: "too_short", frequency_hz: 230, clarity: 0.99 });
  expect(measured(ignored).at(-1)).toBe("230 Hz");
});

test("a clarity just below the limit does not look as if it were enough", () => {
  expect(measured(signal({ clarity: 0.5996 }))).toContain("Clarity 0.59, 0.6 needed");
});

test("explains in German as well", () => {
  setLanguage("de");
  const { label, reason, help } = explainIgnored(signal({ reason: "too_short", duration_ms: 10 }));
  expect(label).toBe("zu kurz");
  expect(reason).toContain("Nur 10 ms");
  expect(help).toContain("„Kürzester Durchflug“");
  expect(measured(signal({}))).toContain("Regelmäßigkeit 0,31, nötig 0,6");
});
