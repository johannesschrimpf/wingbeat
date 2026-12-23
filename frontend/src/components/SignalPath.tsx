import type { ReactNode } from "react";
import { texts } from "../language";

/** The way from the light beam to the saved insect as one picture. */

interface Step {
  /** Its name in the texts, under `path`. */
  name: "light" | "sensor" | "card" | "filter" | "level" | "threshold" | "wingbeat" | "files";
  picture: ReactNode;
}

interface Props {
  /** Called with the name of a stage, to show the explanation of it. */
  onOpen: (stage: Stage) => void;
}

export type Stage = "recording" | "triggering" | "measuring";

export function SignalPath({ onOpen }: Props) {
  return (
    <div className="signal-path">
      {(Object.keys(STAGES) as Stage[]).map((stage) => (
        <section key={stage} style={{ flexGrow: STAGES[stage].length }}>
          <button type="button" className="quiet" onClick={() => onOpen(stage)}>
            {texts[stage].title}
          </button>
          <ol>
            {STAGES[stage].map(({ name, picture }) => (
              <li key={name}>
                <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden>
                  {picture}
                </svg>
                <strong>{texts.path[name]}</strong>
                <small>{texts.path[`${name}Text`]}</small>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

const WIDTH = 96;
const HEIGHT = 48;

/** How much of the insect is in the beam at this point of the picture, 0 to 1. */
const presence = (x: number) => (x < 16 || x > 80 ? 0 : Math.sin((Math.PI * (x - 16)) / 64) ** 2);
const wings = (x: number) => presence(x) * Math.sin(x * 0.9);
const raw = (x: number) => 9 + 22 * presence(x) + 7 * wings(x);
const level = (x: number) => 43 - 34 * presence(Math.floor(x / 6) * 6 + 3);
const peak = (x: number, at: number) => Math.exp(-(((x - at) / 2.5) ** 2));
const strength = (x: number) => 43 - 33 * peak(x, 24) - 16 * peak(x, 48) - 8 * peak(x, 72);

function curve(y: (x: number) => number, step = 0.5) {
  const points = Array.from({ length: WIDTH / step + 1 }, (_, i) => i * step);
  return `M${points.map((x) => `${x},${y(x).toFixed(1)}`).join("L")}`;
}

const steps = (
  <>
    <path className="area" d={`${curve(level, 0.25)}V46H0Z`} />
    <path className="curve" d={curve(level, 0.25)} />
  </>
);

const STAGES: Record<Stage, Step[]> = {
  recording: [
    {
      name: "light",
      picture: (
        <>
          <path className="area" d="M12,16H96V32H12Z" />
          <circle className="lamp" cx={8} cy={24} r={6} />
          <g className="insect">
            <ellipse cx={54} cy={24} rx={2.6} ry={9} />
            <ellipse className="wing" cx={43.5} cy={20} rx={10} ry={4} transform="rotate(16 43.5 20)" />
            <ellipse className="wing" cx={64.5} cy={20} rx={10} ry={4} transform="rotate(-16 64.5 20)" />
          </g>
        </>
      ),
    },
    {
      name: "sensor",
      picture: <path className="curve" d={curve(raw)} />,
    },
    {
      name: "card",
      picture: Array.from({ length: 33 }, (_, i) => (
        <circle key={i} className="sample" cx={i * 3} cy={raw(i * 3)} r={1.4} />
      )),
    },
  ],
  triggering: [
    {
      name: "filter",
      picture: <path className="curve" d={curve((x) => 24 + 17 * wings(x))} />,
    },
    {
      name: "level",
      picture: steps,
    },
    {
      name: "threshold",
      picture: (
        <>
          {steps}
          <path className="reference" d="M0,31H96" />
        </>
      ),
    },
  ],
  measuring: [
    {
      name: "wingbeat",
      picture: (
        <>
          <path className="marker" d="M24,2V46" />
          <path className="area" d={`${curve(strength)}V46H0Z`} />
          <path className="curve" d={curve(strength)} />
        </>
      ),
    },
    {
      name: "files",
      picture: (
        <>
          <path className="sheet" d="M18,5H78V43H18Z" />
          <path className="area" d="M18,24H78V33.5H18Z" />
          <path className="lines" d="M18,14.5H78M18,24H78M18,33.5H78M38,5V43M58,5V43" />
        </>
      ),
    },
  ],
};
