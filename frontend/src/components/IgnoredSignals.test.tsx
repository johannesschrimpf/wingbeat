import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test } from "vitest";
import type { IgnoredSignal } from "../api";
import { type Language, setLanguage } from "../language";
import { IgnoredSignals } from "./IgnoredSignals";

afterEach(() => setLanguage("en"));

const REASONS: IgnoredSignal["reason"][] = ["too_short", "no_wingbeat", "irregular"];

/** One per second from 12:00:00 on, the newest at the end like in the program. */
const signals = (count: number): IgnoredSignal[] =>
  Array.from({ length: count }, (_, i) => ({
    at: i * 100,
    time: `2026-12-23T12:00:${String(i).padStart(2, "0")}.000+01:00`,
    reason: REASONS[i % 3],
    duration_ms: 60,
    amplitude: 0.2,
    frequency_hz: i % 3 === 1 ? null : 300,
    clarity: i % 3 === 1 ? null : 0.3,
    min_frequency: 50,
    max_frequency: 1200,
    min_duration_ms: 20,
    min_clarity: 0.6,
  }));

const show = (ignored: number, list?: IgnoredSignal[]) =>
  renderToStaticMarkup(<IgnoredSignals ignored={ignored} signals={list} />);

const times = (html: string) => html.replace(/<[^>]*>/g, " ").match(/12:00:\d\d/g) ?? [];

test("lists the newest first and keeps the list short", () => {
  const html = show(30, signals(20));
  expect(times(html).slice(0, 2)).toEqual(["12:00:19", "12:00:18"]);
  expect(times(html).length).toBeLessThan(8);
  expect(html).toContain("Show all 20");
});

test("offers no more than there is", () => {
  const html = show(2, signals(2));
  expect(times(html)).toHaveLength(2);
  expect(html).not.toContain("Show all");
});

test("shows nothing as long as nothing was ignored", () => {
  expect(show(0, [])).toBe("");
});

test("an older program that is still running does not say why", () => {
  expect(show(3, undefined)).toContain("Restart Wing");
});

test.each(["en", "de"] as Language[])("every value is filled in (%s)", (language) => {
  setLanguage(language);
  expect(show(3, signals(3)).replace(/<[^>]*>/g, " ")).not.toMatch(
    /[{}]|\*\*|\]\(|undefined|null|NaN/,
  );
});
