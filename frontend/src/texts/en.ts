/**
 * Every text of the web interface in English. The German ones are in `de.ts`, in the same order.
 *
 * To correct a sentence, change it between the quotation marks, then run `npm run build` in the
 * folder `frontend`. Please keep
 *   {name}          a value that is filled in, e.g. a number
 *   **words**       bold
 *   [words](#live)  a link to another page
 */
export const en = {
  nav: {
    live: "Live",
    detections: "Detections",
    analysis: "Analysis",
    settings: "Settings",
    howItWorks: "How it works",
  },

  header: {
    language: "Language",
    listening: "Listening to {input}",
    starting: "Starting",
    notListening: "Not listening",
    notConnected: "Not connected",
    connectionLost: "The connection to the program is lost. Trying to reconnect…",
  },

  /** Used on several pages. */
  common: {
    oneInsect: "{n} insect",
    insects: "{n} insects",
    range: "{from} to {to}",
    hzRange: "{from} to {to} Hz",
    perSecond: "per second",
    milliseconds: "Milliseconds",
    seconds: "Seconds",
    percent: "{n} %",
    strength: "{frequency}, strength {strength}",
    tryingAgain: "Trying again every few seconds.",
  },

  /** What can go wrong. The names are the codes that the Python program sends. */
  problems: {
    no_card_chosen: "No sound card is chosen.",
    card_missing: "The sound card “{card}” is not connected.",
    card_stopped: "No audio is arriving from “{card}”. Is it still plugged in?",
    card_unsuitable: "“{card}” cannot record in a format this program understands.",
    card_not_opened: "The sound card could not be opened: {reason}",
    card_ambiguous:
      "More than one connected sound card is called “{card}”, so they cannot be told apart. Unplug all but one.",
    disk_full:
      "The disk is full, so no insects can be saved. Make space there, for example by moving old recordings to another computer.",
    interrupted: "Recording was interrupted: {reason}",
    detection_gone: "This detection does not exist any more.",
    no_recording: "No recording was kept of this detection.",
    simulator_off: "The simulator is not running. Choose it in the settings.",
    lowest_above_highest: "The lowest wing beat must be below the highest.",
    too_small: "{setting}: the smallest possible value is {limit}.",
    too_large: "{setting}: the largest possible value is {limit}.",
    invalid_setting: "{setting}: this value is not possible.",
    unknown_setting: "Unknown setting: {setting}",
    unreachable: "The program cannot be reached. Is it still running?",
    unexpected: "The program reported error {status}.",
  },

  live: {
    level: "Level",
    levelExplained: "The peak of each 1/100 second, after filter and gain. Not an RMS value.",
    raw: "Raw signal",
    rawExplained: "The signal as it arrives, before filter and gain. The scale adapts to it.",
    showAs: "Show the signal as",
    lastSeconds: "{view} of the last {seconds} seconds",
    secondsAgo: "{seconds} s ago",
    now: "now",
    restartForRaw: "Restart Wing to see the raw signal.",
    gain: "Gain",
    threshold: "Threshold",
    thresholdValue: "Threshold {value}",
    setThreshold: "Set threshold from background",
    today: "{insects} today.",
    todayAndNow: "{insects} today, {temperature} now.",
    ignored: "Ignored since the start: {n}.",
    whyIgnored: "Why?",
    lastInsect: "Last insect",
    noInsect:
      "No insect yet. As soon as one passes the sensor, it is pinned to the curve above and saved.",
    recently: "Recently",
    allDetections: "All detections",
    chooseInput: "Choose another input",
    silent:
      "The input is completely silent. Check the cable. On a Mac, also allow microphone access: System Settings, Privacy & Security, Microphone.",
    clipping:
      "The signal is too loud for the sound card. Turn it down at the sensor or the card itself; the gain on this page cannot repair it.",
    constantlyLoud: "The signal stays above the threshold, so insects cannot be told apart.",
  },

  /** Why a peak on the curve was not saved. The labels are written on the curve. */
  ignored: {
    title: "Ignored signals",
    explained:
      "These peaks reached the threshold but were not saved as insects. A small ring marks them on the curve.",
    restart: "Restart Wing to see why signals were ignored.",
    showAll: "Show all {n}",

    tooShortLabel: "too short",
    tooShort:
      "Only {duration} ms above the threshold, at least {needed} ms are needed. Usually just a click.",
    tooShortHelp: "If it was an insect, lower “{setting}” in the [Settings](#settings).",

    noWingbeatLabel: "no wing beat",
    noWingbeat:
      "No wing beat between {lowest} and {highest} Hz. Usually something slower, like a hand.",
    noWingbeatHelp:
      "For insects with slower wings, lower “{setting}” in the [Settings](#settings).",

    fewLabel: "too few beats",
    few: "Only {n} full wing beats, too few to be sure.",
    fewHelp:
      "If it was an insect, it must stay longer in the beam. Or lower “{setting}” in the [Settings](#settings); knocks are then saved more easily as well.",
    fewSlow: "Only {n} full wing beats. Below {below} Hz, at least {fewest} are needed.",
    fewNotMeasured: "Less than two wing beats, too few to measure.",
    fewStayLonger: "If it was an insect, it must stay longer in the beam.",

    irregularLabel: "irregular",
    irregular: "Does not repeat regularly enough, like a knock.",
    irregularHelp:
      "If it was an insect, lower “{setting}” in the [Settings](#settings); knocks are then saved more easily as well.",

    duration: "{duration} ms",
    clarity: "{name} {clarity}, {needed} needed",
    uncertain: "{frequency}, uncertain",
  },

  simulator: {
    title: "Simulator",
    explained:
      "No sensor needed. Let an insect pass and compare what was detected. A knock on the box must not be detected.",
    knock: "Knock on the box",
    perMinute: "Insects per minute",
    noise: "Background noise",
  },

  /** The names are those in the Python program. */
  species: {
    Moth: "Moth",
    Housefly: "Housefly",
    Honeybee: "Honeybee",
    Mosquito: "Mosquito",
  },

  closeup: {
    wingbeats: "Wing beats",
    frequencies: "Frequencies",
    overTime: "Frequencies over time",
    overTimeExplained:
      "The lowest line is the wing beat, marked on the right. The evenly spaced lines above it are its overtones. If they wobble, the wing beat changed. A band at the very bottom is a slower movement, for example of the body.",
    overTimeRestart: "Restart Wing to see how the frequencies change.",
    frequencyAxis: "Frequency (Hz)",
    point: "at {seconds} s, strength {strength}",
    below: "below {strength}",
    orMore: "{strength} or more",
    strength: "Strength",
    strengthExplained: "0 dB is the strongest point. 20 dB less is ten times weaker.",
    shownRange: "Frequencies shown",
    noRecording: "No recording was kept of this insect.",
    play: "Play sound",
    download: "Download sound",
    cannotPlay: "The browser could not play this recording.",
  },

  filter: {
    period: "Period",
    today: "Today",
    week: "Last 7 days",
    month: "Last 30 days",
    all: "Everything",
    custom: "Choose dates",
    from: "From",
    to: "To",
    wingbeat: "Wing beat (Hz)",
    lowest: "lowest",
    highest: "highest",
    lowestWingbeat: "Lowest wing beat",
    highestWingbeat: "Highest wing beat",
    between: "to",
  },

  detections: {
    title: "Detections",
    simulated:
      "These insects come from the simulator. They are kept apart from real detections.",
    downloadExcel: "Download for Excel",
    downloadCsv: "Download CSV",
    newestFirst: "{insects}, newest first",
    none: "No insects match. Choose a longer period or a wider range of wing beats.",
    showNew: "Show {n} new",
    time: "Time",
    wingbeat: "Wing beat",
    temperature: "Temperature",
    duration: "Duration",
    amplitude: "Amplitude",
    showMore: "Show more",
    onlyNewest: "Only the newest {n} are shown. Choose a shorter period to see others.",
    delete: "Delete",
    reallyDelete: "Delete this detection and its recording for good?",
    keep: "Keep",
  },

  analysis: {
    title: "Analysis",
    trySampleData: "To try the plots, [add sample data](#settings) in the settings.",
    showChart: "Show chart",
    showTable: "Show table",
    insects: "Insects",
    perDay: "Per day",
    median: "Median wing beat",
    busiestHour: "Busiest hour",
    hours: "{from} to {to}",
    insectsPerHour: "Insects per hour",
    insectsPerDay: "Insects per day",
    insectsPerWeek: "Insects per week",
    weekFrom: "Week from {day}",
    from: "From",
    time: "Time",
    date: "Date",
    hour: "Hour",
    timeOfDay: "Time of day",
    whenTitle: "When insects pass",
    whenNote: "All days of the period added up",
    whichTitle: "Which wing beats occur",
    whichNote: "Separate humps are often different kinds of insects",
    wingbeat: "Wing beat",
    wingbeatHz: "Wing beat (Hz)",
    temperatureTitle: "Wing beat and temperature",
    temperature: "Temperature (°C)",
    noTemperatures: "No temperatures were recorded in this period",
    limitForTrend: "To see a trend, limit the wing beat above to one kind of insect",
    noTrend: "Too few different temperatures for a trend",
    trend: "Trend: {slope} Hz per degree, correlation {correlation}",
    timeOfDayTitle: "Wing beat and time of day",
    timeOfDayNote: "Shows which wing beats fly when",
  },

  settings: {
    title: "Settings",
    saved: "Changes are saved and used right away.",
    input: "Input",
    soundCard: "Sound card",
    soundCardExplained: "Listens to the sensor.",
    simulator: "Simulator",
    simulatorExplained: "Invents insects, to try everything without a sensor.",
    whichCard: "Which sound card",
    chooseCard: "Choose a sound card",
    cardMissing: "{card} (not connected)",
    sampleRate: "Sample rate",
    sampleRateExplained:
      "How often the signal is measured. {usual} is a good default. Lower values make smaller files; for wing beats up to {highest} Hz a few thousand per second are enough.",
    otherSampleRate: "This sound card does not offer {chosen}. It uses {used} instead.",
    insect: "What counts as an insect",
    insectExplained: "Gain and threshold are on the live page, where you can see their effect.",
    lowest: "Lowest wing beat",
    lowestExplained: "Slower signals are filtered out.",
    highest: "Highest wing beat",
    highestExplained: "Faster signals are filtered out.",
    shortest: "Shortest passage",
    shortestExplained: "Shorter signals are ignored as clicks.",
    clarity: "Clarity",
    clarityExplained:
      "How regular the wing beat must be. Raise it if knocks are detected as insects, lower it if insects are missed.",
    files: "Files",
    filesExplained:
      "One table per day and all sounds are in this folder. You can copy or delete them at any time.",
    keepSounds: "Keep the sound of every insect",
    size: "About {megabytes} MB per 1000 insects.",
    sampleData: "Sample data",
    sampleDataExplained:
      "Fills the simulator’s folder with two weeks of invented insects, to try the plots.",
    addSampleData: "Add sample data",
    adding: "Adding…",
    added: "Added {insects}.",
    openAnalysis: "Open the analysis",
  },

  /** How the settings are called in messages. The names are those in `settings.json`. */
  settingNames: {
    sample_rate: "Sample rate",
    gain: "Gain",
    threshold: "Threshold",
    min_frequency: "Lowest wing beat",
    max_frequency: "Highest wing beat",
    min_duration_ms: "Shortest passage",
    min_clarity: "Clarity",
    simulator_passages_per_minute: "Insects per minute",
    simulator_noise: "Background noise",
  },

  /** The page "How it works". */
  how: {
    title: "How it works",
    intro:
      "What happens between an insect in the light beam and a row in your table, and why it was made this way. The simulator only replaces light, sensor and sound card; everything after them is the same.",
    introExample:
      "The values in the text are the ones you have set now. The pictures show an invented example that never changes: a threshold of {threshold}, a gain of {gain} and wing beats from {lowest} to {highest} Hz.",
    yourSettings: "Your settings now",
    rateValue: "{rate} per second",
    clarityValue: "at least {clarity}",
    wingbeats: "Wing beats",
    soundFiles: "Sound files",
    kept: "are kept",
    notKept: "are not kept",
  },

  path: {
    light: "Light",
    lightText: "An insect crosses the beam. Its wings make the light flicker.",
    sensor: "Sensor",
    sensorText: "Turns brightness into a small voltage.",
    card: "USB sound card",
    cardText: "Measures the voltage many thousand times per second.",
    filter: "Filter",
    filterText: "Keeps only what flickers as fast as wings do.",
    level: "Level",
    levelText: "The highest swing in each 1/100 second.",
    threshold: "Threshold",
    thresholdText: "Above this line, something is passing.",
    wingbeat: "Wing beat",
    wingbeatText: "How often per second does the signal repeat? If it does not, it is ignored.",
    files: "Files",
    filesText: "One row in the table of the day and one sound file.",
  },

  recording: {
    title: "Recording",
    summary: "From the light beam to numbers",

    cardTitle: "Why a sound card can record light",
    card: "Beating wings make the light on the sensor flicker, often a few hundred times per second. The sensor turns this into a small voltage that rises and falls just as fast. A microphone delivers the same kind of voltage, and a sound card is made to measure it. It is cheap, precise and works with almost any computer.",
    changesOnly:
      "A sound card passes on changes only (it has a high-pass filter). The steady brightness of the lamp cannot be seen at all: when nothing moves, the curve stays near zero. Very slow changes of the light are weakened, so very slow wing beats look smaller than they are.",

    rateTitle: "How often it measures",
    rate: "The card measures the voltage {rate} times per second (sample rate). A wing beat of 200 Hz, which means 200 beats per second, is then described by about {perBeat} numbers. You can choose another rate in the [Settings](#settings); lower ones make smaller sound files. If the card does not offer the chosen rate, Wing uses the card’s own.",
    limits:
      "Each number lies between −1 and 1, the limits of what the card can measure. Of a stereo card, only the left channel is used.",

    gainTitle: "Input volume and gain are not the same",
    volume:
      "The **input volume** belongs to the sound card. On a Mac it is in System Settings, Sound, Input. On many cards it strengthens the voltage before it is measured, so a weak signal stands out better from the noise of the card itself. Some cards have no such setting.",
    gain: "The **gain** belongs to Wing and is × {gain} now. It multiplies the finished numbers, the signal and the noise alike. That makes a weak signal easier to see, but an insect that is hidden in the noise stays hidden. So use the input volume first, and the gain for the rest.",

    overloadTitle: "When the input is overloaded",
    overload:
      "The card cannot measure beyond −1 and 1. If the voltage is higher, the tops of the waves are cut off (clipping). In the raw signal the curve then runs into the edge at −1 or 1. The cut makes frequencies appear that were never in the light, and it cannot be repaired afterwards. Wing warns you on the [Live](#live) page as soon as the input reaches {percent} % of the limit. Then turn down the input volume or the sensor. Wing’s gain comes later, so it is neither the cause nor the cure.",
    fits: "Example: everything fits",
    overloaded: "Example: overloaded",

    viewsTitle: "“Raw signal” and “Level” on the Live page",
    raw: "**Raw signal** shows the input as it arrives, before filter and gain: for each 1/{perSecond} second a line from the lowest to the highest number. Use it to check the sensor, the cable and the input volume.",
    level:
      "**Level** shows the highest swing in each 1/{perSecond} second, after filter and gain (peak value). This is what Wing compares with the threshold. It is not an average and not an RMS value, because an average would make a very short passage look smaller than it is.",
    coarse:
      "Both are too coarse to show single wing beats. You see those when you open an insect on the [Detections](#detections) page.",

    onlyTitle: "Only the card you chose",
    only: "Wing listens to the sound card chosen in the [Settings](#settings) and to no other. If it is unplugged, Wing says so and tries again every {seconds} seconds. It never switches to another input by itself: that would usually be the computer’s microphone, and you would collect voices instead of insects.",
  },

  triggering: {
    title: "Triggering",
    summary: "From numbers to “something is passing”",

    filterTitle: "The filter removes what cannot be a wing beat",
    filter:
      "The signal contains more than wing beats: the shadow of the insect’s body, a hand, slowly changing daylight, and fine hiss. A filter (band-pass) weakens everything slower or faster than the wing beats you listen for, {lowest} to {highest} Hz now. It starts a little outside this range, below {below} Hz and above {above} Hz, so that insects at the edge are not weakened as well.",
    rawExample: "Example: raw signal",
    rawExampleNote:
      "The body takes away light, the wings make it flicker. Both charts have the same scale.",
    filteredExample: "Example: after the filter",
    filteredExampleNote: "The slow shadow of the body is gone, the wing beats remain.",

    passageTitle: "When a passage begins and ends",
    passage:
      "The filtered signal is multiplied by the gain and turned into levels. A passage begins with the first level that reaches the threshold, {threshold} now. It ends when the level has stayed below the threshold for {after} ms (longer for very slow wing beats, see below). Shorter dips belong to the passage, because the signal of a single insect goes up and down as well. That also means that two insects closer together than this count as one.",
    levelExample: "Example: level and threshold",
    levelExampleNote: "Tinted: the audio that is kept",
    start: "Start",
    end: "End",
    levelValue: "Level {value}",
    kept: "The {before} ms before the start and the {after} ms after the end are kept in the recording too, so that you can see and hear the insect come and go. Right after another passage, the part before the start can be shorter. The duration in the table counts only from start to end.",
    longest:
      "A signal that does not stop is cut off after {longest} seconds and counts once. Then Wing waits until the level has been below the threshold for {after} ms before it looks for the next insect. Otherwise an insect that stays in the beam, or a flickering lamp, would fill the table.",

    ignoredTitle: "Why knocks and slow movements are ignored",
    ignored: "Reaching the threshold is not enough. A passage is saved only if",
    ignoredPeak: "one frequency within your range stands out from the frequencies next to it,",
    ignoredClarity:
      "the signal repeats regularly (clarity of at least {clarity} now, 1 is perfect), and",
    ignoredDuration: "it stayed above the threshold for at least {duration} ms.",
    ignoredWhy:
      "So there are three reasons to ignore a signal. It was **too short**, like a click. It has **no wing beat** in your range, like a hand: a hand is so strong that a part of it gets through the filter, but it moves more slowly than the wings you listen for. Or it is **irregular**, like a knock, which is loud but does not repeat. The [Live](#live) page marks every ignored signal with a ring on the curve and explains for the last {last} what was missing and what helps. If knocks are still saved, raise the clarity in the [Settings](#settings).",

    thresholdTitle: "How to choose the threshold",
    threshold:
      "Let the box run without insects and press **{button}** on the [Live](#live) page. Wing takes the middle value (median) of the levels of the last {seconds} seconds and sets the threshold {times} times as high. The middle value hardly changes when an insect happens to pass in this time.",
    thresholdLower:
      "A lower threshold finds weaker insects, but noise reaches it more often. Set it again after you change the gain, because the gain lifts background and insects by the same factor. It does not make insects stand out from the background any better.",
  },

  measuring: {
    title: "Analysis",
    summary: "From a passage to a row in the table",

    howTitle: "How the wing beat is measured",
    loudest:
      "Wing takes the loudest part of the passage, at most {seconds} seconds. There the insect stands out best from the noise.",
    peak: "It splits this part into its frequencies (Fourier transform) and picks the strongest peak within your range.",
    overtones:
      "Wings also produce frequencies at two, three or four times their beat (overtones). One of them can be stronger than the wing beat itself. So Wing also tries a half, a third and a quarter of the strongest frequency, and takes one of these only if the signal repeats clearly better with it.",
    clarity:
      "It compares the signal with itself one wing beat later. How similar the two are is the **clarity**: 1 means the same again and again, 0 means no repetition. It does this once as it is and once with slow movements taken out, and keeps the lower value. A slow movement hardly changes within one wing beat and would otherwise look regular too.",
    spectrumExample: "Example: frequencies of the passage",
    spectrumExampleNote:
      "The wing beat at {wingbeat} Hz and its overtones at two and three times that",
    changes:
      "The wing beat can change during a passage. To see that, open an insect on the [Detections](#detections) page: “{title}” shows how strong each frequency is at each moment of its recording. The wing beat and its overtones are lines there, and they rise when the wings beat faster.",
    insectExample: "Example: insect",
    insectExampleNote: "Every wing beat looks like the one before. Clarity {clarity}",
    knockExample: "Example: knock",
    knockExampleNote: "Loud, but nothing repeats. Clarity {clarity}",

    shortTitle: "How short a passage can be",
    short:
      "To notice that something repeats, Wing needs about {beats} wing beats, and about {slowBeats} below {below} Hz. Slow wings need longer for that, so slow insects must stay in the beam longer. For fast insects your shortest passage decides, {duration} ms now. Because levels come every {step} ms, passages are only measured in steps of {step} ms.",
    shortClarity:
      "With only about three wing beats, the clarity stays low even if they are perfectly regular, because the signal swells and fades meanwhile. If you miss insects because of that, lower the clarity in the [Settings](#settings); knocks are then saved more easily as well.",
    wingbeat: "Wing beat",
    beatsTake: "Enough wing beats take",
    needed: "Passage needed, about",

    slowTitle: "Very slow wing beats",
    slow: "Below {below} Hz, for example with large butterflies, there can be a long pause between two beats. If your lowest wing beat is lower than that, a second search looks for them with its own filter. It takes the same steps but has more patience: a passage ends only after a longer silence ({pause} of the slowest wing beats you listen for, at least {after} ms), which is also recorded. Slow insects closer together than that count as one. The whole passage is measured, not just its loudest part.",
    slowHand:
      "At least {fewest} wing beats must fit into the time above the threshold. Fewer could just as well be a hand that moves twice. If a hand waves regularly {fewest} times or more, Wing takes it for a slow insect.",
    slowSecond:
      "If both searches find something at the same moment, it is the same insect. Wing then believes the first one, because the body of a fast insect casts a slow shadow as well. The only exception is a slow wing beat with a strong overtone, which the first search takes for a fast one. To decide, Wing waits until both are done, so insects appear a moment later. The level on the Live page is always the higher one of the two searches.",
    slowOn:
      "This second search is on now, because your lowest wing beat is {lowest} Hz. It waits for about {wait} ms of silence.",
    slowOff:
      "This second search is off now, because your lowest wing beat is {lowest} Hz. You can change that in the [Settings](#settings).",
    slowOnly:
      "Only this patient search is on now, because your highest wing beat is {highest} Hz. It waits for about {wait} ms of silence.",

    savedTitle: "What is saved",
    saved:
      "Each insect becomes one row in the table of its day (a CSV file, which Excel opens) and, if sound files are kept, one sound file (WAV). There is no database: you can copy, edit or delete the files at any time with programs you know. Simulated insects have their own folder and never mix with real ones.",
    folder: "The files are in this folder:",
    time: "Time",
    timeText: "to the millisecond; it is also the name of the sound file",
    wingbeatText: "in beats per second (Hz)",
    amplitude: "Amplitude",
    amplitudeText: "the highest level of the passage, gain included",
    clarityName: "Clarity",
    clarityText: "how regular the wing beat was, 0 to 1",
    duration: "Duration",
    durationText: "from start to end, in milliseconds",
    temperature: "Temperature",
    temperatureText: "only from the simulator so far; empty until a thermometer is connected",
    gain: "Gain",
    gainText: "as it was at that moment",
    sound: "Sound",
    soundText: "the raw signal, without filter or gain, so it can always be examined again",

    plotsTitle: "How the plots are calculated",
    plots:
      "The [Analysis](#analysis) page calculates everything from the tables each time, for the period and the wing beats you choose there. If you delete a row, it is gone from the plots as well.",
    overTime: "Insects per hour, day or week",
    overTimeText:
      "counted per hour for up to {byHour} days, per day for up to {byDay} days, otherwise per week",
    perDayText: "all insects divided by all days, including days without any",
    medianText: "half of the insects beat faster, half slower; a few unusual ones hardly change it",
    whenText: "all days added up by hour, in the local time at the box",
    whichText:
      "how many insects fall into each step of {narrow} Hz, or up to {wide} Hz if the wing beats differ widely",
    temperaturePlotText:
      "one dot per insect. The straight line that fits best appears only if you limit the wing beat and at least {fewest} insects have a temperature. Across different kinds it would mostly show which kind flies when it is warm.",
    timeOfDayText:
      "one dot per insect. With more than {most} insects, both dot plots show an even selection; the line and all numbers use every insect.",
  },

  limits: {
    title: "Limits",
    summary: "What Wing cannot do",

    oneTitle: "It gives one wing beat per passage",
    one: "The wing beat is measured in the loudest {seconds} seconds only, a very slow one in the whole passage. If an insect gets faster or slower on its way, the table does not show it; you can only find it in the sound file. Two insects in the beam at the same time count as one.",

    mainsTitle: "Mains electricity can disturb weak signals",
    mains:
      "Lamps and power supplies often add a hum at 50 or 100 Hz (60 or 120 Hz in America). Insects can beat their wings just as fast, so the filter must let it through if your range includes it. A weak insect can then be measured wrongly, and many insects at exactly 100 Hz are probably a lamp. Shield the box from other light.",

    speciesTitle: "It does not recognise species",
    species:
      "Wing measures how fast the wings beat, nothing more. Different species can have the same wing beat, and the same insect beats faster when it is warm. Separate humps in the plots are a hint, not a proof.",

    flickerTitle: "Everything that flickers regularly looks like an insect",
    flicker:
      "A fan, a small motor or a lamp in the beam is regular too, and Wing saves it if it flickers within your range. This is handy for a test, but keep such things away from the box when you count.",
  },
};

/** What a language must contain. TypeScript reports a missing or misspelt text. */
export type Texts = typeof en;
