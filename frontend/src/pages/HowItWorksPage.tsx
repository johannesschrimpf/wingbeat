import { type ReactNode, useMemo } from "react";
import type { Point, Settings, Status } from "../api";
import { LineChart } from "../charts/LineChart";
import { Rich } from "../components/Rich";
import { SignalPath, type Stage } from "../components/SignalPath";
import {
  EXAMPLE,
  RATE,
  clarity,
  findPassage,
  invented,
  levelsOf,
  loudestFrequency,
  overloadedWave,
  spectrum,
  wingbeatFilter,
} from "../example";
import * as fixed from "../fixedValues";
import { amount, count, decimals, hertz, hz, percent, plain } from "../format";
import { fill, texts } from "../language";
import { LEVELS_PER_SECOND } from "../live";
import { ABOVE_BACKGROUND } from "./LivePage";

interface Props {
  settings: Settings | null;
  status: Status | null;
}

/**
 * Explains what happens to the signal and why. The code it describes is in `src/wing`, the texts
 * are in `texts/`.
 */
export function HowItWorksPage({ settings, status }: Props) {
  const example = useMemo(makeExample, []);
  if (!settings) return <main className="page" />;
  // The card may deliver another rate than the chosen one.
  const sampleRate = status?.sample_rate ?? settings.sample_rate;

  return (
    <main className="page how-it-works">
      <h1>{texts.how.title}</h1>
      <p className="intro">{texts.how.intro}</p>
      <p className="intro">{fill(texts.how.introExample, EXAMPLE)}</p>
      <SignalPath onOpen={(stage) => document.getElementById(stage)?.scrollIntoView()} />
      <Recording settings={settings} perSecond={sampleRate} />
      <Triggering settings={settings} perSecond={sampleRate} example={example} />
      <Measuring settings={settings} example={example} folder={status?.folder} />
      <Limits />
    </main>
  );
}

function Recording({ settings, perSecond }: { settings: Settings; perSecond: number }) {
  const t = texts.recording;
  const gain = amount(settings.gain);
  return (
    <Chapter
      name="recording"
      values={[
        [texts.settings.sampleRate, fill(texts.how.rateValue, { rate: count(perSecond) }), "#settings"],
        [texts.live.gain, `× ${gain}`, "#live"],
      ]}
    >
      <Part title={t.cardTitle}>
        <p>{t.card}</p>
        <p>{t.changesOnly}</p>
      </Part>
      <Part title={t.rateTitle}>
        <p>
          <Rich
            text={t.rate}
            values={{ rate: count(perSecond), perBeat: Math.round(perSecond / 2000) * 10 }}
          />
        </p>
        <p>{t.limits}</p>
      </Part>
      <Part title={t.gainTitle}>
        <p>
          <Rich text={t.volume} />
        </p>
        <p>
          <Rich text={t.gain} values={{ gain }} />
        </p>
      </Part>
      <Part title={t.overloadTitle}>
        <p>
          <Rich text={t.overload} values={{ percent: Math.round(fixed.CLIPPING_LEVEL * 100) }} />
        </p>
        <div className="pictures">
          <Wave title={t.fits} strength={0.8} />
          <Wave title={t.overloaded} strength={2} />
        </div>
      </Part>
      <Part title={t.viewsTitle}>
        <p>
          <Rich text={t.raw} values={{ perSecond: LEVELS_PER_SECOND }} />
        </p>
        <p>
          <Rich text={t.level} values={{ perSecond: LEVELS_PER_SECOND }} />
        </p>
        <p>
          <Rich text={t.coarse} />
        </p>
      </Part>
      <Part title={t.onlyTitle}>
        <p>
          <Rich text={t.only} values={{ seconds: fixed.RETRY_SECONDS }} />
        </p>
      </Part>
    </Chapter>
  );
}

function Wave({ title, strength }: { title: string; strength: number }) {
  return (
    <LineChart
      title={title}
      points={overloadedWave(strength)}
      xLabel={texts.common.milliseconds}
      range={[-1, 1]}
      tooltip={(_, value) => decimals(value, 2)}
    />
  );
}

interface TriggeringProps {
  settings: Settings;
  perSecond: number;
  example: Example;
}

function Triggering({ settings, perSecond, example }: TriggeringProps) {
  const t = texts.triggering;
  const { min_frequency, max_frequency, min_clarity, min_duration_ms } = settings;
  const filterEnd = Math.min(
    max_frequency * fixed.FILTER_HIGH_FACTOR,
    perSecond * fixed.HIGHEST_FILTER_SHARE,
  );
  const [before, after] = [fixed.AUDIO_BEFORE_MS, fixed.AUDIO_AFTER_MS];
  return (
    <Chapter
      name="triggering"
      values={[
        [texts.live.threshold, amount(settings.threshold), "#live"],
        [texts.live.gain, `× ${amount(settings.gain)}`, "#live"],
        ...insectSettings(settings),
      ]}
    >
      <Part title={t.filterTitle}>
        <p>
          {fill(t.filter, {
            lowest: min_frequency,
            highest: max_frequency,
            below: hertz(min_frequency * fixed.FILTER_LOW_FACTOR),
            above: hertz(filterEnd),
          })}
        </p>
        <LineChart
          title={t.rawExample}
          note={t.rawExampleNote}
          points={example.raw}
          xLabel={texts.common.milliseconds}
          range={RAW_RANGE}
          tooltip={(_, value) => decimals(value, 2)}
        />
        <LineChart
          title={t.filteredExample}
          note={t.filteredExampleNote}
          points={example.filtered}
          xLabel={texts.common.milliseconds}
          range={RAW_RANGE}
          tooltip={(_, value) => decimals(value, 2)}
        />
      </Part>
      <Part title={t.passageTitle}>
        <p>{fill(t.passage, { threshold: amount(settings.threshold), after })}</p>
        <LineChart
          title={t.levelExample}
          note={t.levelExampleNote}
          points={example.levels}
          xLabel={texts.common.milliseconds}
          filled
          range={[0, 0.25]}
          threshold={{
            y: EXAMPLE.threshold,
            label: fill(texts.live.thresholdValue, { value: EXAMPLE.threshold }),
          }}
          markers={[
            { x: example.start, label: t.start },
            { x: example.end, label: t.end },
          ]}
          span={[example.start - before, example.end + after]}
          tooltip={(_, value) => fill(t.levelValue, { value: decimals(value, 2) })}
        />
        <p>{fill(t.kept, { before, after })}</p>
        <p>{fill(t.longest, { longest: fixed.LONGEST_PASSAGE_SECONDS, after })}</p>
      </Part>
      <Part title={t.ignoredTitle}>
        <p>{t.ignored}</p>
        <ul>
          <li>{t.ignoredPeak}</li>
          <li>{fill(t.ignoredClarity, { clarity: min_clarity })}</li>
          <li>{fill(t.ignoredDuration, { duration: min_duration_ms })}</li>
        </ul>
        <p>
          <Rich text={t.ignoredWhy} values={{ last: fixed.LAST_IGNORED }} />
        </p>
      </Part>
      <Part title={t.thresholdTitle}>
        <p>
          <Rich
            text={t.threshold}
            values={{
              button: texts.live.setThreshold,
              seconds: fixed.BACKGROUND_SECONDS,
              times: ABOVE_BACKGROUND,
            }}
          />
        </p>
        <p>{t.thresholdLower}</p>
      </Part>
    </Chapter>
  );
}

interface MeasuringProps {
  settings: Settings;
  example: Example;
  folder: string | undefined;
}

function Measuring({ settings, example, folder }: MeasuringProps) {
  const t = texts.measuring;
  const { wingbeat } = EXAMPLE;
  const { min_duration_ms, min_frequency, max_frequency, save_recordings } = settings;
  const beatsNeeded = (frequency: number) =>
    frequency < fixed.SLOW_BELOW_HZ ? fixed.SLOW_WINGBEATS_NEEDED : fixed.WINGBEATS_NEEDED;
  const slowSilence = Math.max(fixed.AUDIO_AFTER_MS, (1000 * fixed.SLOW_PAUSE) / min_frequency);
  const between = [10, 50, 100, 200, 400, 800].filter(
    (frequency) => frequency > min_frequency && frequency < max_frequency,
  );
  const searchState =
    max_frequency <= fixed.SLOW_BELOW_HZ
      ? t.slowOnly
      : min_frequency < fixed.SLOW_BELOW_HZ
        ? t.slowOn
        : t.slowOff;
  return (
    <Chapter
      name="measuring"
      values={[
        ...insectSettings(settings),
        [texts.how.soundFiles, save_recordings ? texts.how.kept : texts.how.notKept, "#settings"],
      ]}
    >
      <Part title={t.howTitle}>
        <ol>
          <li>{fill(t.loudest, { seconds: fixed.MEASURED_SECONDS })}</li>
          <li>{t.peak}</li>
          <li>{t.overtones}</li>
          <li>
            <Rich text={t.clarity} />
          </li>
        </ol>
        <LineChart
          title={t.spectrumExample}
          note={fill(t.spectrumExampleNote, { wingbeat })}
          points={example.spectrum}
          xLabel="Hz"
          filled
          range={[0, 1]}
          markers={[
            { x: wingbeat, label: hz(wingbeat) },
            { x: 2 * wingbeat, label: "2 ×" },
            { x: 3 * wingbeat, label: "3 ×" },
          ]}
          tooltip={(frequency, strength) =>
            fill(texts.common.strength, { frequency: hz(frequency), strength: percent(strength) })
          }
        />
        <p>
          <Rich text={t.changes} values={{ title: texts.closeup.overTime }} />
        </p>
        <div className="pictures">
          <LineChart
            title={t.insectExample}
            note={fill(t.insectExampleNote, { clarity: amount(example.insect.clarity) })}
            points={example.insect.points}
            xLabel={texts.common.milliseconds}
            tooltip={(ms) => `${decimals(ms, 1)} ms`}
          />
          <LineChart
            title={t.knockExample}
            note={fill(t.knockExampleNote, { clarity: decimals(example.knock.clarity, 1) })}
            points={example.knock.points}
            xLabel={texts.common.milliseconds}
            tooltip={(ms) => `${decimals(ms, 1)} ms`}
          />
        </div>
      </Part>
      <Part title={t.shortTitle}>
        <p>
          {fill(t.short, {
            beats: fixed.WINGBEATS_NEEDED,
            slowBeats: fixed.SLOW_WINGBEATS_NEEDED,
            below: fixed.SLOW_BELOW_HZ,
            duration: min_duration_ms,
            step: 1000 / LEVELS_PER_SECOND,
          })}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t.wingbeat}</th>
              <th>{t.beatsTake}</th>
              <th>{t.needed}</th>
            </tr>
          </thead>
          <tbody>
            {[min_frequency, ...between, max_frequency].map((frequency) => {
              const needed = (1000 * beatsNeeded(frequency)) / frequency;
              return (
                <tr key={frequency}>
                  <td>{plain(frequency)} Hz</td>
                  <td>{plain(Math.round(needed))} ms</td>
                  <td>{plain(Math.round(Math.max(needed, min_duration_ms)))} ms</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>
          <Rich text={t.shortClarity} />
        </p>
      </Part>
      <Part title={t.slowTitle}>
        <p>
          {fill(t.slow, {
            below: fixed.SLOW_BELOW_HZ,
            pause: fixed.SLOW_PAUSE,
            after: fixed.AUDIO_AFTER_MS,
          })}
        </p>
        <p>{fill(t.slowHand, { fewest: fixed.SLOW_FEWEST_WINGBEATS })}</p>
        <p>{t.slowSecond}</p>
        <p>
          <Rich
            text={searchState}
            values={{
              lowest: min_frequency,
              highest: max_frequency,
              wait: Math.round(slowSilence),
            }}
          />
        </p>
      </Part>
      <Part title={t.savedTitle}>
        <p>
          {t.saved}
          {folder && (
            <>
              {" "}
              {t.folder} <code>{folder}</code>
            </>
          )}
        </p>
        <Explained
          rows={[
            [t.time, t.timeText],
            [t.wingbeat, t.wingbeatText],
            [t.amplitude, t.amplitudeText],
            [t.clarityName, t.clarityText],
            [t.duration, t.durationText],
            [t.temperature, t.temperatureText],
            [t.gain, t.gainText],
            [t.sound, t.soundText],
          ]}
        />
      </Part>
      <Part title={t.plotsTitle}>
        <p>
          <Rich text={t.plots} />
        </p>
        <Explained
          rows={[
            [
              t.overTime,
              fill(t.overTimeText, {
                byHour: fixed.MOST_DAYS_BY_HOUR,
                byDay: fixed.MOST_DAYS_BY_DAY,
              }),
            ],
            [texts.analysis.perDay, t.perDayText],
            [texts.analysis.median, t.medianText],
            [texts.analysis.whenTitle, t.whenText],
            [
              texts.analysis.whichTitle,
              fill(t.whichText, { narrow: fixed.NARROWEST_STEP_HZ, wide: fixed.WIDEST_STEP_HZ }),
            ],
            [
              texts.analysis.temperatureTitle,
              fill(t.temperaturePlotText, { fewest: fixed.FEWEST_FOR_TREND }),
            ],
            [
              texts.analysis.timeOfDayTitle,
              fill(t.timeOfDayText, { most: count(fixed.MOST_DOTS) }),
            ],
          ]}
        />
      </Part>
    </Chapter>
  );
}

function Limits() {
  const t = texts.limits;
  return (
    <Chapter name="limits">
      <Part title={t.oneTitle}>
        <p>{fill(t.one, { seconds: fixed.MEASURED_SECONDS })}</p>
      </Part>
      <Part title={t.mainsTitle}>
        <p>{t.mains}</p>
      </Part>
      <Part title={t.speciesTitle}>
        <p>{t.species}</p>
      </Part>
      <Part title={t.flickerTitle}>
        <p>{t.flicker}</p>
      </Part>
    </Chapter>
  );
}

/** A current setting: its name, its value, and the page to change it. */
type CurrentSetting = [name: string, value: string, page: string];

const insectSettings = (settings: Settings): CurrentSetting[] => [
  [
    texts.how.wingbeats,
    fill(texts.common.hzRange, { from: settings.min_frequency, to: settings.max_frequency }),
    "#settings",
  ],
  [texts.settings.shortest, `${plain(settings.min_duration_ms)} ms`, "#settings"],
  [
    texts.settings.clarity,
    fill(texts.how.clarityValue, { clarity: settings.min_clarity }),
    "#settings",
  ],
];

interface ChapterProps {
  name: Stage | "limits";
  /** The settings that matter here. */
  values?: CurrentSetting[];
  children: ReactNode;
}

function Chapter({ name, values, children }: ChapterProps) {
  return (
    <section className="group" id={name}>
      <div>
        <h2>{texts[name].title}</h2>
        <p className="muted">{texts[name].summary}</p>
        {values && (
          <dl className="your-settings">
            <dt>{texts.how.yourSettings}</dt>
            {values.map(([setting, value, page]) => (
              <dd key={setting}>
                <a href={page}>{setting}</a>
                <strong>{value}</strong>
              </dd>
            ))}
          </dl>
        )}
      </div>
      <div>{children}</div>
    </section>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Explained({ rows }: { rows: [name: string, text: string][] }) {
  return (
    <dl>
      {rows.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Raw and filtered signal are drawn to the same scale, so that they can be compared. */
const RAW_RANGE: [number, number] = [-0.75, 0.25];

type Example = ReturnType<typeof makeExample>;

/** Everything the pictures show, calculated in the same steps as in the program. */
function makeExample() {
  const { lowest, highest, threshold, wingbeat } = EXAMPLE;
  const raw = invented("insect");
  const filtered = wingbeatFilter(raw, lowest, highest);
  const levels = levelsOf(filtered);
  const { start, end } = findPassage(levels, threshold)!;
  const passage = part(filtered, start, end);
  const knock = part(wingbeatFilter(invented("knock"), lowest, highest), 150, 210);
  return {
    raw: overTime(raw),
    filtered: overTime(filtered),
    // Two points per level, so that it is drawn as a step.
    levels: levels.flatMap((level, i): Point[] => [
      [(i * 1000) / LEVELS_PER_SECOND, level],
      [((i + 1) * 1000) / LEVELS_PER_SECOND, level],
    ]),
    start,
    end,
    spectrum: spectrum(passage, 400),
    insect: { points: overTime(part(filtered, 220, 280)), clarity: clarity(passage, wingbeat) },
    knock: {
      points: overTime(knock),
      clarity: clarity(knock, loudestFrequency(spectrum(knock, highest))),
    },
  };
}

const part = (samples: number[], fromMs: number, toMs: number) =>
  samples.slice((fromMs / 1000) * RATE, (toMs / 1000) * RATE + 1);

const overTime = (samples: number[]) => samples.map((x, i): Point => [(i * 1000) / RATE, x]);
