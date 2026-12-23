import { useState } from "react";
import type { Point } from "../api";
import { ChartFrame, MARGIN } from "./ChartFrame";
import { linear, ticks } from "./scale";
import { useWidth } from "./useWidth";

const HEIGHT = 190;
const LEFT = 8;

interface Props {
  title: string;
  points: Point[];
  xLabel: string;
  filled?: boolean;
  /** A labelled vertical line, e.g. at the measured wing beat. */
  marker?: { x: number; label: string };
  tooltip: (x: number, y: number) => string;
}

/** A plain curve. The vertical axis has no numbers, because only the shape matters here. */
export function LineChart({ title, points, xLabel, filled, marker, tooltip }: Props) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const ys = points.map((point) => point[1]);
  const xAxis = ticks(0, points[points.length - 1][0], 5);
  const bottom = HEIGHT - MARGIN.bottom;
  const x = linear([0, points[points.length - 1][0]], [LEFT, width - MARGIN.right]);
  const y = linear([Math.min(...ys), Math.max(...ys)], [bottom - 4, MARGIN.top + 8]);
  const curve = points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join("L");
  const shown = active !== null && active < points.length ? points[active] : null;

  return (
    <figure ref={ref} style={{ minHeight: HEIGHT }}>
      <figcaption>{title}</figcaption>
      {width > 0 && (
        <ChartFrame
          width={width}
          height={HEIGHT}
          label={title}
          xLabel={xLabel}
          left={LEFT}
          yTicks={[]}
          xTicks={xAxis
            .filter((value) => value <= points[points.length - 1][0])
            .map((value) => ({ at: x(value), label: String(value) }))}
          tooltip={shown && { x: x(shown[0]), y: y(shown[1]), value: tooltip(...shown) }}
          onPoint={(position) => {
            const at = position && (position.x - LEFT) / (width - LEFT - MARGIN.right);
            setActive(
              at === null || at < 0 || at > 1 ? null : Math.round(at * (points.length - 1)),
            );
          }}
          onStep={(direction) =>
            setActive(Math.min(points.length - 1, Math.max(0, (active ?? 0) + direction)))
          }
        >
          {marker && (
            <g>
              <line className="marker" x1={x(marker.x)} x2={x(marker.x)} y1={MARGIN.top} y2={bottom} />
              <text className="marker-label" x={x(marker.x) + 7} y={MARGIN.top + 6}>
                {marker.label}
              </text>
            </g>
          )}
          {filled && (
            <path className="area" d={`M${x(points[0][0])},${bottom}L${curve}V${bottom}Z`} />
          )}
          <path className="curve" d={`M${curve}`} />
          {shown && (
            <>
              <line className="axis" x1={x(shown[0])} x2={x(shown[0])} y1={MARGIN.top} y2={bottom} />
              <circle className="dot active" cx={x(shown[0])} cy={y(shown[1])} r={4} />
            </>
          )}
        </ChartFrame>
      )}
    </figure>
  );
}
