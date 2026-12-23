/** Numbers, times and dates as they are written in the chosen language. */
import { fill, locale, plain, texts } from "./language";

export { plain };

/** Times are shown as they were on the clock at the box, wherever the browser is. */
const localPart = (iso: string) => new Date(iso.slice(0, 19));

export const time = (iso: string) =>
  localPart(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const day = (iso: string) =>
  localPart(iso).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const shortDay = (iso: string) =>
  localPart(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });

export const hour = (hours: number) => `${String(Math.floor(hours) % 24).padStart(2, "0")}:00`;

export const clock = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

/** A number with a fixed number of decimals. */
export const decimals = (value: number, digits: number) =>
  value
    .toLocaleString(locale, {
      useGrouping: false,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    .replace("-", "−");

/** The same with a plus or minus sign, e.g. for a trend. */
export const signed = (value: number, digits: number) =>
  (value < 0 ? "" : "+") + decimals(value, digits);

/** Slow wing beats with one decimal: between 8 and 9 per second there is a real difference. */
export const hertz = (frequency: number) =>
  plain(frequency < 20 ? Math.round(frequency * 10) / 10 : Math.round(frequency));

export const hz = (frequency: number) => `${hertz(frequency)} Hz`;

export const degrees = (celsius: number | null) =>
  celsius === null ? "–" : `${decimals(celsius, 1)} °C`;

export const percent = (share: number) => fill(texts.common.percent, { n: Math.round(share * 100) });

export const count = (n: number) => n.toLocaleString(locale);

export const insects = (n: number) =>
  fill(n === 1 ? texts.common.oneInsect : texts.common.insects, { n: count(n) });

/** Enough digits to be useful for small and large values alike. */
export const amount = (value: number) =>
  decimals(value, value >= 10 ? 0 : value >= 1 ? 1 : value >= 0.1 ? 2 : 3);

/**
 * Reads what somebody typed, with a comma or a point; null if it is not a number. Only a
 * separator in front of three digits can be meant for thousands: "1.200" in German is 1200.
 */
export function parseNumber(text: string): number | null {
  const typed = text.trim();
  const separator = (1000).toLocaleString(locale)[1];
  const isGrouped = /^[1-9]\d{0,2}([.,]\d{3})+$/.test(typed) && !typed.replaceAll(separator, "").match(/\D/);
  const number = isGrouped ? typed.replaceAll(separator, "") : typed.replace(",", ".");
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(number) ? Number(number) : null;
}
