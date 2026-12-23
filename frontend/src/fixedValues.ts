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
export const LAST_IGNORED = 20; // LAST_IGNORED
export const FILTER_LOW_FACTOR = 0.8; // wingbeat_filter
export const FILTER_HIGH_FACTOR = 1.25; // wingbeat_filter
export const HIGHEST_FILTER_SHARE = 0.45; // wingbeat_filter, share of the sample rate

// The same file: the second search, for slow wing beats
export const SLOW_BELOW_HZ = 50; // SLOW_BELOW
export const SLOW_PAUSE = 1.25; // SLOW_PAUSE
export const SLOW_FEWEST_WINGBEATS = 3; // SLOW_FEWEST_WINGBEATS

// src/wing/settings.py
export const LOWEST_LIMIT_HZ = 2; // min_frequency, the smallest possible value

// src/wing/recorder.py
export const CLIPPING_LEVEL = 0.99; // CLIPPING_LEVEL
export const RETRY_SECONDS = 3; // Recorder, retry_seconds

// src/wing/analysis.py
export const FEWEST_FOR_TREND = 10; // FEWEST_FOR_TREND
export const MOST_DOTS = 2000; // MOST_POINTS
export const MOST_DAYS_BY_HOUR = 3; // _time_unit
export const MOST_DAYS_BY_DAY = 100; // _time_unit
export const NARROWEST_STEP_HZ = 5; // HISTOGRAM_STEP_SIZES
export const WIDEST_STEP_HZ = 200; // HISTOGRAM_STEP_SIZES

/**
 * Not constants in Python but the result of trying it out. With invented insects of 55 to 1000 Hz,
 * three wing beats were often enough and four always, as long as the shortest passage allows it.
 * Below 10 Hz it took five: the sound card weakens them, so less of them is above the threshold.
 */
export const WINGBEATS_NEEDED = 4;
export const SLOW_WINGBEATS_NEEDED = 5;

/**
 * Also tried out: two to four perfectly regular wing beats nearly always have at least this clarity
 * (not 1, because the signal swells and fades meanwhile). Nearly all knocks with so few have less.
 */
export const CLARITY_OF_FEW_BEATS = 0.4;
