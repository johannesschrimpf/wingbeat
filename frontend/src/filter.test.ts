import { expect, test } from "vitest";
import { toQuery, type Filter } from "./filter";

const today = new Date(2026, 11, 23, 23, 30);
const everything: Filter = { period: "all", firstDay: "", lastDay: "", minHz: "", maxHz: "" };

test("periods count back from today, today included", () => {
  expect(toQuery({ ...everything, period: "today" }, today)).toBe("first_day=2026-12-23");
  expect(toQuery({ ...everything, period: "week" }, today)).toBe("first_day=2026-12-17");
  expect(toQuery({ ...everything, period: "month" }, today)).toBe("first_day=2026-11-24");
});

test("everything needs no limits", () => {
  expect(toQuery(everything, today)).toBe("");
});

test("own dates and wing beats are passed on, empty ones left out", () => {
  const filter = { ...everything, period: "custom" as const, firstDay: "2026-12-01", minHz: "200" };
  expect(toQuery(filter, today)).toBe("first_day=2026-12-01&min_hz=200");
});

test("dates left over from an earlier choice do not affect a fixed period", () => {
  const filter = { ...everything, firstDay: "2020-01-01", lastDay: "2020-01-02" };
  expect(toQuery(filter, today)).toBe("");
});

test("limits of the wing beat may be typed with a comma", () => {
  const filter = { ...everything, minHz: "200,5", maxHz: "fast" };
  expect(toQuery(filter)).toBe("min_hz=200.5");
});
