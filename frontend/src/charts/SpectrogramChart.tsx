import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Spectrogram } from "../api";
import { decimals, hz, plain } from "../format";
import { fill, texts } from "../language";
import { colorTable, decode, levelAt, paint, strength } from "../spectrogram";
import { ChartFrame, MARGIN } from "./ChartFrame";
import { linear, ticks } from "./scale";
import { useWidth } from "./useWidth";

export const HEIGHT = 330;
const LEFT = 66;
const RIGHT = 68; // room for the measured wing beat

interface Props {
  label: string;
  data: Spectrogram;
  /** The measured wing beat (Hz), marked at the edge. */
  wingbeat: number;
}

/** Time to the right, frequency upwards, and the color shows the strength. */
export function SpectrogramChart({ label, data, wingbeat }: Props) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<{ seconds: number; hz: number } | null>(null);
  const levels = useMemo(() => decode(data.strengths), [data]);

  const right = width - RIGHT;
  const bottom = HEIGHT - MARGIN.bottom;
  const x = linear([0, data.seconds], [LEFT, right]);
  const y = linear([0, data.highest_hz], [bottom, MARGIN.top]);
  const toSeconds = linear([LEFT, right], [0, data.seconds]);
  const toHz = linear([bottom, MARGIN.top], [0, data.highest_hz]);
  const column = x(data.column_seconds) - LEFT;
  const digits = data.seconds < 1 ? 3 : 2;
  // The range can change while the mouse stays where it is.
  const shown = active && active.hz <= data.highest_hz ? active : null;

  const move = (columns: number, wingbeats: number) => {
    const { seconds, hz } = shown ?? { seconds: data.seconds / 2, hz: wingbeat };
    setActive({
      seconds: Math.min(data.seconds, Math.max(0, seconds + columns * data.column_seconds)),
      hz: Math.min(data.highest_hz, Math.max(0, hz + wingbeats * wingbeat)),
    });
  };

  return (
    <div ref={ref} style={{ minHeight: HEIGHT }}>
      {width > 0 && (
        <ChartFrame
          width={width}
          height={HEIGHT}
          label={label}
          left={LEFT}
          right={RIGHT}
          xLabel={texts.common.seconds}
          yLabel={texts.closeup.frequencyAxis}
          xTicks={ticks(0, data.seconds, Math.min(10, (right - LEFT) / 60))
            .filter((value) => value <= data.seconds)
            .map((value) => ({ at: x(value), label: plain(value) }))}
          yTicks={ticks(0, data.highest_hz, 5)
            .filter((value) => value <= data.highest_hz)
            .map((value) => ({ at: y(value), label: plain(value) }))}
          background={
            <div
              className="heat"
              style={{ left: LEFT, top: MARGIN.top, width: right - LEFT, height: bottom - MARGIN.top }}
            >
              {/* The middle of the first column is at 0, so half of it is outside. */}
              <Picture
                data={data}
                levels={levels}
                style={{ left: -column / 2, width: column * data.columns }}
              />
            </div>
          }
          tooltip={
            shown && {
              x: x(shown.seconds),
              y: y(shown.hz),
              value: hz(shown.hz),
              detail: fill(texts.closeup.point, {
                seconds: decimals(shown.seconds, digits),
                strength: strength(
                  levelAt(data, levels, shown.seconds, shown.hz),
                  data.weakest_db,
                ),
              }),
            }
          }
          onPoint={(position) => {
            const inside =
              position &&
              position.x >= LEFT &&
              position.x <= right &&
              position.y >= MARGIN.top &&
              position.y <= bottom;
            setActive(inside ? { seconds: toSeconds(position.x), hz: toHz(position.y) } : null);
          }}
          onStep={(direction) => move(shown ? direction : 0, 0)}
          onStepUp={(direction) => move(0, shown ? direction : 0)}
        >
          {wingbeat <= data.highest_hz && (
            <g>
              <path className="pointer" d={`M${right + 3},${y(wingbeat)}l8,-5v10Z`} />
              <text className="tick" x={right + 15} y={y(wingbeat)} dy="0.32em">
                {hz(wingbeat)}
              </text>
            </g>
          )}
          {shown && <circle className="ring" cx={x(shown.seconds)} cy={y(shown.hz)} r={5} />}
        </ChartFrame>
      )}
    </div>
  );
}

interface PictureProps {
  data: Spectrogram;
  levels: Uint8Array;
  style: { left: number; width: number };
}

/** One pixel per point; the browser stretches it and makes the steps smooth. */
function Picture({ data, levels, style }: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = useSyncExternalStore(onColorChange, isDark);
  useEffect(() => {
    const element = canvas.current!;
    const colors = getComputedStyle(element).getPropertyValue("--strengths");
    const pixels = paint(data, levels, colorTable(colors));
    const image = new ImageData(pixels, data.columns, data.rows);
    element.getContext("2d")!.putImageData(image, 0, 0);
  }, [data, levels, dark]);
  return <canvas ref={canvas} width={data.columns} height={data.rows} style={style} aria-hidden />;
}

const isDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

function onColorChange(redraw: () => void) {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", redraw);
  return () => query.removeEventListener("change", redraw);
}
