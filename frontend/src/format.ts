const LOCALE = "en-GB";

/** Times are shown as they were on the clock at the box, wherever the browser is. */
const localPart = (iso: string) => new Date(iso.slice(0, 19));

export const time = (iso: string) =>
  localPart(iso).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const day = (iso: string) =>
  localPart(iso).toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const shortDay = (iso: string) =>
  localPart(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });

export const hour = (hours: number) => `${String(Math.floor(hours) % 24).padStart(2, "0")}:00`;

export const clock = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

export const hz = (frequency: number) => `${Math.round(frequency)} Hz`;

export const degrees = (celsius: number | null) =>
  celsius === null ? "–" : `${celsius.toFixed(1)} °C`;

export const count = (n: number) => n.toLocaleString(LOCALE);

export const insects = (n: number) => `${count(n)} ${n === 1 ? "insect" : "insects"}`;

/** Enough digits to be useful for small and large values alike. */
export const amount = (value: number) =>
  value >= 10 ? value.toFixed(0) : value >= 1 ? value.toFixed(1) : value >= 0.1 ? value.toFixed(2) : value.toFixed(3);
