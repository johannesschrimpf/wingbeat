import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test } from "vitest";
import type { Settings } from "../api";
import { type Language, setLanguage } from "../language";
import { HowItWorksPage } from "./HowItWorksPage";
import { SettingsPage } from "./SettingsPage";

afterEach(() => setLanguage("en"));

const settings: Settings = {
  source: "simulator",
  device: null,
  sample_rate: 44_100,
  gain: 2.5,
  threshold: 0.05,
  min_frequency: 7.5,
  max_frequency: 1200,
  min_duration_ms: 20,
  min_clarity: 0.6,
  save_recordings: true,
  simulator_passages_per_minute: 12,
  simulator_noise: 0.005,
};

function read(language: Language, changes: Partial<Settings> = {}) {
  setLanguage(language);
  const control = { settings: { ...settings, ...changes }, error: null, change: () => {} };
  return renderToStaticMarkup(
    <>
      <HowItWorksPage settings={control.settings} status={null} />
      <SettingsPage control={control} status={null} />
    </>,
  );
}

test.each(["en", "de"] as const)("every value and every bold word is filled in (%s)", (language) => {
  const text = read(language).replace(/<[^>]*>/g, " ");
  expect(text).not.toMatch(/[{}]|\*\*|\]\(|undefined|NaN/);
});

test("the explanation contains the current settings, written in German", () => {
  const text = read("de");
  expect(text).toContain("44.100 pro Sekunde");
  expect(text).toContain("× 2,5");
  expect(text).toContain("7,5 bis 1200 Hz");
  expect(text).toContain('value="0,6"');
});

test("the explanation says where to find the reasons for ignored signals", () => {
  expect(read("en")).toMatch(/marks every ignored signal .* last 20/);
  expect(read("de")).toMatch(/markiert jedes ignorierte Signal .* letzten 20/);
});

test("the explanation says where the change of the wing beat is shown", () => {
  expect(read("en")).toMatch(/“Frequencies over time” shows/);
  expect(read("de")).toMatch(/„Frequenzen im Verlauf“ zeigt/);
});

test("the explanation says which searches run with the current settings", () => {
  expect(read("en", { min_frequency: 10 })).toContain("second search is on now");
  expect(read("en", { min_frequency: 50 })).toContain("second search is off now");
  expect(read("en", { min_frequency: 5, max_frequency: 50 })).toContain("Only this patient search");
});
