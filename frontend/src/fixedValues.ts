/**
 * Fixed values of the Python program that the page "How it works" mentions. The program does not
 * send them, so they are repeated here. `fixedValues.test.ts` fails when one no longer matches.
 */

// src/wing/detection/detector.py
export const AUDIO_BEFORE_MS = 100; // SLICES_BEFORE
export const AUDIO_AFTER_MS = 80; // SLICES_AFTER
export const LONGEST_PASSAGE_SECONDS = 3; // LONGEST_PASSAGE
export const MEASURED_SECONDS = 0.3; // MEASURED_PART
export const BACKGROUND_SECONDS = 5; // BACKGROUND_WINDOW
export const FILTER_LOW_FACTOR = 0.8; // wingbeat_filter
export const FILTER_HIGH_FACTOR = 1.25; // wingbeat_filter
export const HIGHEST_FILTER_SHARE = 0.45; // wingbeat_filter, share of the sample rate

// src/wing/recorder.py
export const CLIPPING_LEVEL = 0.99; // CLIPPING_LEVEL
export const RETRY_SECONDS = 3; // Recorder, retry_seconds

// src/wing/analysis.py
export const FEWEST_FOR_TREND = 10; // FEWEST_FOR_TREND
export const MOST_DOTS = 2000; // MOST_POINTS

/**
 * Not a constant in Python but the result of trying it out: with invented insects of 55 to 1000 Hz,
 * three wing beats were often enough and four always, as long as the shortest passage allows it.
 */
export const WINGBEATS_NEEDED = 4;
