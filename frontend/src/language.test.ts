import { afterEach, expect, test } from "vitest";
import { fill, preferredLanguage, setLanguage, texts } from "./language";
import { de } from "./texts/de";
import { en } from "./texts/en";

afterEach(() => setLanguage("en"));

test("a German browser gets German, every other one English", () => {
  expect(preferredLanguage(null, "de-AT")).toBe("de");
  expect(preferredLanguage(null, "en-US")).toBe("en");
  expect(preferredLanguage(null, "fr")).toBe("en");
});

test("the language chosen last time wins over the browser", () => {
  expect(preferredLanguage("en", "de-DE")).toBe("en");
  expect(preferredLanguage("de", "en-US")).toBe("de");
  expect(preferredLanguage("nonsense", "de-DE")).toBe("de");
});

test("switching the language changes all texts at once", () => {
  setLanguage("de");
  expect(texts.nav.settings).toBe("Einstellungen");
  setLanguage("en");
  expect(texts.nav.settings).toBe("Settings");
});

test("fills in values, as often as they occur", () => {
  expect(fill("{a} to {b}, not {a}", { a: 1, b: "two" })).toBe("1 to two, not 1");
});

test("a forgotten value is an error, not a gap in the text", () => {
  expect(() => fill("{a} to {b}", { a: 1 })).toThrow("{b}");
});

/** All texts with their place in the file, e.g. ["live.gain", "Gain"]. */
function all(texts: object, path = ""): [string, string][] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string" ? [[path + key, value]] : all(value, `${path}${key}.`),
  );
}

test("both languages have the same texts", () => {
  expect(all(de).map(([key]) => key)).toEqual(all(en).map(([key]) => key));
});

test("both languages use the same values and lead to the same pages", () => {
  const parts = (text: string) => [...(text.match(/\{\w+\}|\]\(#[\w-]+\)/g) ?? [])].sort();
  const german = Object.fromEntries(all(de));
  for (const [key, text] of all(en)) {
    expect([key, ...parts(german[key])]).toEqual([key, ...parts(text)]);
  }
});

test("bold text is closed in both languages", () => {
  for (const [key, text] of [...all(en), ...all(de)]) {
    expect([key, text.split("**").length % 2]).toEqual([key, 1]);
  }
});
