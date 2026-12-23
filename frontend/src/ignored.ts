/** Explains in plain words why a peak above the threshold was not saved as an insect. */
import type { IgnoredSignal } from "./api";
import * as fixed from "./fixedValues";
import { amount, decimals, hz } from "./format";
import { fill, texts } from "./language";

export interface Explanation {
  /** One or two words, for the curve. */
  label: string;
  reason: string;
  /** What to do if it was an insect after all. May contain a [link](#settings). */
  help: string | null;
}

export function explainIgnored(signal: IgnoredSignal): Explanation {
  const t = texts.ignored;
  switch (signal.reason) {
    case "too_short":
      return {
        label: t.tooShortLabel,
        reason: fill(t.tooShort, { duration: signal.duration_ms, needed: signal.min_duration_ms }),
        help: fill(t.tooShortHelp, { setting: texts.settings.shortest }),
      };
    case "no_wingbeat":
      return {
        label: t.noWingbeatLabel,
        reason: fill(t.noWingbeat, { lowest: signal.min_frequency, highest: signal.max_frequency }),
        help:
          signal.min_frequency > fixed.LOWEST_LIMIT_HZ
            ? fill(t.noWingbeatHelp, { setting: texts.settings.lowest })
            : null,
      };
    default:
      return explainIrregular(signal);
  }
}

/** Tells an insect that was too quick from a knock, which the program calls irregular as well. */
function explainIrregular(signal: IgnoredSignal): Explanation {
  const { frequency_hz, clarity, duration_ms, min_frequency } = signal;
  const t = texts.ignored;
  if (frequency_hz === null || clarity === null) {
    return { label: t.fewLabel, reason: t.fewNotMeasured, help: t.fewStayLonger };
  }

  const beats = (frequency_hz * duration_ms) / 1000;
  const n = Math.max(2, Math.floor(beats)); // with less than two, nothing would have been measured
  const setting = texts.settings.clarity;
  const isSlow = min_frequency < fixed.SLOW_BELOW_HZ && frequency_hz < fixed.SLOW_BELOW_HZ;
  if (isSlow && beats < fixed.SLOW_FEWEST_WINGBEATS) {
    // However regular they are, so a lower clarity would not help.
    const values = { n, below: fixed.SLOW_BELOW_HZ, fewest: fixed.SLOW_FEWEST_WINGBEATS };
    return { label: t.fewLabel, reason: fill(t.fewSlow, values), help: t.fewStayLonger };
  }
  const enough = isSlow ? fixed.SLOW_WINGBEATS_NEEDED : fixed.WINGBEATS_NEEDED;
  if (beats < enough && clarity >= fixed.CLARITY_OF_FEW_BEATS) {
    return { label: t.fewLabel, reason: fill(t.few, { n }), help: fill(t.fewHelp, { setting }) };
  }
  return {
    label: t.irregularLabel,
    reason: t.irregular,
    help: fill(t.irregularHelp, { setting }),
  };
}

/** The measured values, as far as there are any. */
export function measured(signal: IgnoredSignal): string[] {
  const { duration_ms, amplitude, clarity, min_clarity, frequency_hz } = signal;
  const t = texts.ignored;
  const values = [
    fill(t.duration, { duration: duration_ms }),
    fill(texts.triggering.levelValue, { value: amount(amplitude) }),
  ];
  if (clarity !== null) {
    // Rounded down, so that 0.599 does not look like the 0.6 that it missed.
    const shown = decimals(Math.floor(clarity * 100) / 100, 2);
    const name = texts.settings.clarity;
    values.push(fill(t.clarity, { name, clarity: shown, needed: min_clarity }));
  }
  if (frequency_hz !== null) {
    const isUncertain = clarity === null || clarity < min_clarity;
    const frequency = hz(frequency_hz);
    values.push(isUncertain ? fill(t.uncertain, { frequency }) : frequency);
  }
  return values;
}
