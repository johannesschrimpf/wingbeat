import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test } from "vitest";
import { ProgramError, type Spectrogram } from "../api";
import { type Language, setLanguage } from "../language";
import { SpectrogramFigure } from "./Spectrogram";

afterEach(() => setLanguage("en"));

const data: Spectrogram = {
  seconds: 0.5,
  highest_hz: 1200,
  fitting_hz: 1200,
  full_hz: 5000,
  columns: 2,
  rows: 2,
  column_seconds: 0.5,
  weakest_db: -45,
  strengths: btoa("abcd"),
};

const show = (changes: Partial<Parameters<typeof SpectrogramFigure>[0]> = {}) =>
  renderToStaticMarkup(
    <SpectrogramFigure
      data={data}
      error={null}
      loading={false}
      wingbeat={60}
      full={false}
      onFull={() => {}}
      {...changes}
    />,
  );

test.each([
  ["en", "0 to 1200 Hz", "0 to 5000 Hz"],
  ["de", "0 bis 1200 Hz", "0 bis 5000 Hz"],
] as const)("offers both ranges and explains the scale (%s)", (language: Language, fitting, all) => {
  setLanguage(language);
  const html = show();
  expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>${fitting}`));
  expect(html).toMatch(new RegExp(`aria-pressed="false"[^>]*>${all}`));
  expect(html).toContain("−45 dB");
  expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/[{}]|\*\*|\]\(|undefined|NaN/);
});

test("offers no other range if everything is shown already", () => {
  const html = show({ data: { ...data, highest_hz: 5000, fitting_hz: 5000 } });
  expect(html).not.toContain("aria-pressed");
});

test.each([
  ["en", "Restart Wing"],
  ["de", "Starte Wing neu"],
] as const)("an older program that is still running cannot calculate it (%s)", (language, text) => {
  setLanguage(language);
  const html = show({ data: null, error: new ProgramError("Not Found") });
  expect(html).toContain(text);
  expect(html).not.toContain("Not Found");
});

test("says what went wrong otherwise", () => {
  const error = new ProgramError("No recording was kept.", "no_recording");
  expect(show({ data: null, error })).toContain("No recording was kept of this detection.");
});
