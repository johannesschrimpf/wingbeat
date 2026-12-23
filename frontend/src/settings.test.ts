import { expect, test } from "vitest";
import { megabytesPerThousand, sampleRates } from "./settings";

test("offers the usual sample rates", () => {
  expect(sampleRates(44_100)).toEqual([8_000, 16_000, 22_050, 44_100, 48_000]);
});

test("also offers the rate from the settings file when it is another one", () => {
  expect(sampleRates(32_000)).toEqual([8_000, 16_000, 22_050, 32_000, 44_100, 48_000]);
});

test("a lower sample rate makes smaller files", () => {
  expect(megabytesPerThousand(44_100)).toBe(30);
  expect(megabytesPerThousand(8_000)).toBe(5);
});
