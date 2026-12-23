/** The language of the web interface. The texts are in `texts/en.ts` and `texts/de.ts`. */
import { useState } from "react";
import { de } from "./texts/de";
import { en, type Texts } from "./texts/en";

export type Language = "de" | "en";

/** To add a language: a file next to `texts/en.ts`, and a line here. */
export const LANGUAGES: Record<Language, { name: string; locale: string; texts: Texts }> = {
  de: { name: "Deutsch", locale: "de-DE", texts: de },
  en: { name: "English", locale: "en-GB", texts: en },
};

const STORED_LANGUAGE = "wing.language";

// Read these where something is drawn, not once at the start: they change with the language.
export let language: Language = "en";
export let texts: Texts = en;
/** How numbers and dates are written. */
export let locale = LANGUAGES.en.locale;

export function setLanguage(chosen: Language) {
  language = chosen;
  ({ texts, locale } = LANGUAGES[chosen]);
}

/** What was chosen last time, otherwise the language of the browser if Wing speaks it. */
export function preferredLanguage(stored: string | null, browser: string): Language {
  const known = (name: string | null) => name !== null && Object.hasOwn(LANGUAGES, name);
  const spoken = browser.slice(0, 2).toLowerCase();
  return (known(stored) ? stored : known(spoken) ? spoken : "en") as Language;
}

/** For the outermost component: choosing a language draws everything again. */
export function useLanguage(): [Language, (language: Language) => void] {
  const [chosen, setChosen] = useState(() => {
    apply(preferredLanguage(readStored(), navigator.language));
    return language;
  });
  const choose = (next: Language) => {
    apply(next);
    setChosen(next);
    try {
      localStorage.setItem(STORED_LANGUAGE, next);
    } catch {
      // The choice then lasts until the page is left.
    }
  };
  return [chosen, choose];
}

function apply(chosen: Language) {
  setLanguage(chosen);
  document.documentElement.lang = chosen;
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORED_LANGUAGE);
  } catch {
    return null;
  }
}

/** A number without thousands separator and with a real minus sign, e.g. for an axis. */
export const plain = (value: number) =>
  value.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 6 }).replace("-", "−");

/** Puts values into a text: fill("{n} new", { n: 3 }) is "3 new". */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (place, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`No value for ${place} in “${text}”`);
    return typeof value === "number" ? plain(value) : value;
  });
}
