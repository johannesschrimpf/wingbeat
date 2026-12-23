import { afterEach, expect, test } from "vitest";
import * as format from "./format";
import { setLanguage } from "./language";

afterEach(() => setLanguage("en"));

const MOMENT = "2026-12-23T14:05:09.123+01:00";

test("English numbers and dates", () => {
  setLanguage("en");
  expect(format.count(44_100)).toBe("44,100");
  expect(format.amount(0.05)).toBe("0.050");
  expect(format.amount(2.5)).toBe("2.5");
  expect(format.plain(0.25)).toBe("0.25");
  expect(format.degrees(21.46)).toBe("21.5 °C");
  expect(format.signed(-1.25, 2)).toBe("−1.25");
  expect(format.day(MOMENT)).toBe("Wednesday, 23 December 2026");
  expect(format.shortDay(MOMENT)).toBe("23 Dec");
  expect(format.time(MOMENT)).toBe("14:05:09");
  expect(format.insects(1)).toBe("1 insect");
  expect(format.insects(1200)).toBe("1,200 insects");
});

test("German numbers and dates", () => {
  setLanguage("de");
  expect(format.count(44_100)).toBe("44.100");
  expect(format.amount(0.05)).toBe("0,050");
  expect(format.amount(2.5)).toBe("2,5");
  expect(format.plain(0.25)).toBe("0,25");
  expect(format.degrees(21.46)).toBe("21,5 °C");
  expect(format.signed(1.25, 2)).toBe("+1,25");
  expect(format.day(MOMENT)).toBe("Mittwoch, 23. Dezember 2026");
  expect(format.shortDay(MOMENT)).toBe("23. Dez.");
  expect(format.time(MOMENT)).toBe("14:05:09");
  expect(format.insects(1)).toBe("1 Insekt");
  expect(format.insects(1200)).toBe("1.200 Insekten");
});

test("the numbers of an axis have no thousands separator and a real minus sign", () => {
  expect(format.plain(1200)).toBe("1200");
  expect(format.plain(-5)).toBe("−5");
});

test.each(["en", "de"] as const)("typed numbers may have a comma or a point (%s)", (language) => {
  setLanguage(language);
  expect(format.parseNumber("0.6")).toBe(0.6);
  expect(format.parseNumber("0,6")).toBe(0.6);
  expect(format.parseNumber(" 1200 ")).toBe(1200);
  expect(format.parseNumber("0,050")).toBe(0.05);
  expect(format.parseNumber("0.050")).toBe(0.05);
  expect(format.parseNumber("")).toBeNull();
  expect(format.parseNumber("fast")).toBeNull();
  expect(format.parseNumber("1,2,3")).toBeNull();
});

test("typed thousands separators are understood in the language that uses them", () => {
  setLanguage("de");
  expect(format.parseNumber("1.200")).toBe(1200);
  expect(format.parseNumber("1,2")).toBe(1.2);
  setLanguage("en");
  expect(format.parseNumber("1,200")).toBe(1200);
  expect(format.parseNumber("1.2")).toBe(1.2);
});

test("slow wing beats are shown with a decimal, fast ones are precise enough without", () => {
  setLanguage("de");
  expect(format.hz(8.43)).toBe("8,4 Hz");
  expect(format.hz(10)).toBe("10 Hz");
  expect(format.hz(229.7)).toBe("230 Hz");
});
