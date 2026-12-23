import { expect, test } from "vitest";
import { linear, ticks } from "./scale";

test("ticks are round numbers that enclose the values", () => {
  expect(ticks(0, 97, 5)).toEqual([0, 20, 40, 60, 80, 100]);
  expect(ticks(14.2, 27.9, 5)).toEqual([14, 16, 18, 20, 22, 24, 26, 28]);
});

test("counts never get fractional ticks", () => {
  expect(ticks(0, 2, 5, 1)).toEqual([0, 1, 2]);
});

test("a single value still gets an axis", () => {
  expect(ticks(0, 0, 5, 1)).toEqual([0, 1]);
});

test("linear maps values to pixels", () => {
  const y = linear([0, 10], [100, 0]);
  expect(y(0)).toBe(100);
  expect(y(2.5)).toBe(75);
});
