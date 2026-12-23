import { useState } from "react";
import type { Point } from "../api";
import { plain } from "../format";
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
  /** Labelled vertical lines, e.g. at the measured wing beat. */
  markers?: { x: number; label: string }[];
  /** A labelled horizontal line that the curve is compared with. */
  threshold?: { y: number; label: string };
  /** A stretch of the horizontal axis with a tinted background. */
  span?: [number, number];
  /** Ends of the vertical axis, for charts that are compared. Otherwise it fits the curve. */
  range?: [number, number];
  note?: string;
  tooltip: (x: number, y: number) => string;
}

/** A plain curve. The vertical axis has no numbers, because only the shape matters here. */
export function LineChart(props: Props) {
  const { title, points, xLabel, filled, markers = [], threshold, span, note, tooltip } = props;
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const ys = points.map((point) => point[1]);
  const xAxis = ticks(0, points[points.length - 1][0], 5);
  const bottom = HEIGHT - MARGIN.bottom;
  const x = linear([0, points[points.length - 1][0]], [LEFT, width - MARGIN.right]);
  const range = props.range ?? [Math.min(...ys), Math.max(...ys)];
  const y = linear(range, [bottom - 4, MARGIN.top + 8]);
  const curve = points.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join("L");
  const shown = active !== null && active < points.length ? points[active] : null;

  return (
    <figure ref={ref} style={{ minHeight: HEIGHT }}>
      <figcaption>
        {title}
        {note && <small>{note}</small>}
      </figcaption>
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
            .map((value) => ({ at: x(value), label: plain(value) }))}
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
          {span && (
            <rect
              className="span"
              x={x(span[0])}
              width={x(span[1]) - x(span[0])}
              y={MARGIN.top}
              height={bottom - MARGIN.top}
            />
          )}
          {markers.map((marker) => (
            <g key={marker.label}>
              <line className="marker" x1={x(marker.x)} x2={x(marker.x)} y1={MARGIN.top} y2={bottom} />
              <text className="marker-label" x={x(marker.x) + 7} y={MARGIN.top + 6}>
                {marker.label}
              </text>
            </g>
          ))}
          {filled && (
            <path className="area" d={`M${x(points[0][0])},${bottom}L${curve}V${bottom}Z`} />
          )}
          <path className="curve" d={`M${curve}`} />
          {threshold && (
            <g>
              <line
                className="reference"
                x1={LEFT}
                x2={width - MARGIN.right}
                y1={y(threshold.y)}
                y2={y(threshold.y)}
              />
              <text className="tick" x={width - MARGIN.right} y={y(threshold.y) - 7} textAnchor="end">
                {threshold.label}
              </text>
            </g>
          )}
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
