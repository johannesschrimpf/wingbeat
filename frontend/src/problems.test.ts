import { afterEach, expect, test } from "vitest";
import app from "../../src/wing/app.py?raw";
import recorder from "../../src/wing/recorder.py?raw";
import soundcard from "../../src/wing/audio/soundcard.py?raw";
import settings from "../../src/wing/settings.py?raw";
import simulator from "../../src/wing/audio/simulator.py?raw";
import { setLanguage } from "./language";
import { explain } from "./problems";
import { en } from "./texts/en";

afterEach(() => setLanguage("en"));

test("a message from the program is shown in the chosen language", () => {
  const problem = {
    message: "The sound card “USB Audio” is not connected.",
    code: "card_missing",
    values: { card: "USB Audio" },
  };
  setLanguage("de");
  expect(explain(problem)).toBe("Die Soundkarte „USB Audio“ ist nicht angeschlossen.");
});

test("names of settings and limits are translated as well", () => {
  const problem = {
    message: "min clarity: Input should be at least 0.5",
    code: "too_small",
    values: { setting: "min_clarity", limit: 0.5 },
  };
  setLanguage("de");
  expect(explain(problem)).toBe("Regelmäßigkeit: Der kleinste mögliche Wert ist 0,5.");
});

test("a message that these pages do not know is shown as it is", () => {
  setLanguage("de");
  expect(explain({ message: "Something new." })).toBe("Something new.");
  expect(explain({ message: "Something new.", code: "something_new" })).toBe("Something new.");
  expect(explain({ message: "Something new.", code: "toString" })).toBe("Something new.");
  expect(explain({ message: "No value.", code: "card_missing", values: {} })).toBe("No value.");
});

test("every message code of the program has a text", () => {
  // e.g. AudioError("…", "card_missing", …), Problem(404, "detection_gone", …)
  const calls = [app, recorder, soundcard].join("\n").matchAll(/(?:AudioError|Problem)\(([^]*?)\n?\)\n/g);
  const codes = [...calls].flatMap(([, inside]) => inside.match(/"[a-z]+(?:_[a-z]+)+"/g) ?? []);
  expect(codes.length).toBeGreaterThanOrEqual(12);
  expect(Object.keys(en.problems)).toEqual(
    expect.arrayContaining(codes.map((code) => code.slice(1, -1))),
  );
});

test("every number in the settings and every simulated insect has a name", () => {
  const numbers = [...settings.matchAll(/^ {4}(\w+): (?:int|float) = /gm)].map(([, name]) => name);
  expect(Object.keys(en.settingNames)).toEqual(numbers);
  const species = [...simulator.matchAll(/Species\("(\w+)"/g)].map(([, name]) => name);
  expect(species.length).toBeGreaterThan(0);
  expect(Object.keys(en.species)).toEqual(species);
});
