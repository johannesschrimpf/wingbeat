import { expect, test } from "vitest";
import { LevelBuffer, rawRange, toView } from "./levels";

test("finds each level by its number", () => {
  const buffer = new LevelBuffer(10);
  buffer.append(3, [0.1, 0.2, 0.3]);
  buffer.append(5, [0.4, 0.5]);

  expect(buffer.end).toBe(5);
  expect(buffer.at(0)).toBeCloseTo(0.1);
  expect(buffer.at(4)).toBeCloseTo(0.5);
  expect(buffer.at(5)).toBe(0);
});

test("forgets levels that are too old", () => {
  const buffer = new LevelBuffer(3);
  buffer.append(5, [1, 2, 3, 4, 5]);

  expect(buffer.at(1)).toBe(0);
  expect(buffer.at(2)).toBe(3);
});

test("starts over when the program was restarted", () => {
  const buffer = new LevelBuffer(10);
  buffer.append(500, [0.1, 0.2]);

  const restarted = buffer.append(2, [0.7, 0.8]);

  expect(restarted).toBe(true);
  expect(buffer.end).toBe(2);
  expect(buffer.at(0)).toBeCloseTo(0.7);
  expect(buffer.at(499)).toBe(0);
});

test("keeps the raw signal under the same numbers as the levels", () => {
  const buffer = new LevelBuffer(3);
  buffer.append(2, [0.1, 0.2], [-0.5, -0.25], [0.5, 0.25]);
  buffer.append(4, [0.3, 0.4], [0.125, -1], [0.375, 1]);

  expect(buffer.rawAt(1)).toEqual({ low: -0.25, high: 0.25 });
  expect(buffer.rawAt(2)).toEqual({ low: 0.125, high: 0.375 });
  expect(buffer.rawAt(3)).toEqual({ low: -1, high: 1 });
});

test("has no raw signal where nothing was received", () => {
  const buffer = new LevelBuffer(3);
  buffer.append(5, [0.1, 0.2], [-0.5, -0.5], [0.5, 0.5]);

  expect(buffer.rawAt(2)).toBeNull();
  expect(buffer.rawAt(5)).toBeNull();
});

test("still shows levels when the running program is too old to send the raw signal", () => {
  const buffer = new LevelBuffer(10);
  buffer.append(2, [0.1, 0.2]);

  expect(buffer.at(1)).toBeCloseTo(0.2);
  expect(buffer.rawAt(1)).toBeNull();
});

test("the raw axis is just large enough for the signal", () => {
  expect(rawRange(0.006, 0)).toBe(0.01);
  expect(rawRange(0.03, 0)).toBe(0.05);
  expect(rawRange(0.405, 0)).toBe(0.5);
  expect(rawRange(1, 0)).toBe(1);
});

test("the raw axis does not blow up silence", () => {
  expect(rawRange(0, 1)).toBe(0.01);
});

test("the raw axis grows at once but does not flicker when the signal is near its end", () => {
  expect(rawRange(0.0101, 0.01)).toBe(0.02);
  expect(rawRange(0.0099, 0.02)).toBe(0.02);
  expect(rawRange(0.007, 0.02)).toBe(0.01);
});

test("shows the level unless the raw signal was chosen before", () => {
  expect(toView("raw")).toBe("raw");
  expect(toView("level")).toBe("level");
  expect(toView(null)).toBe("level");
  expect(toView("nonsense")).toBe("level");
});

test("finds the highest level of a passage", () => {
  const buffer = new LevelBuffer(10);
  buffer.append(6, [0.9, 0.1, 0.3, 0.7, 0.2, 0.8]);

  expect(buffer.highest(1, 5)).toBe(3);
  expect(buffer.highest(4, 4)).toBe(4); // always a level, even if the passage is shorter than one
});
