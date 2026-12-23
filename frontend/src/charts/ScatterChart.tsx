import { useMemo, useState } from "react";
import type { Point } from "../api";
import { plain } from "../format";
import { ChartFrame, MARGIN } from "./ChartFrame";
import { linear, ticks } from "./scale";
import { useWidth } from "./useWidth";

const HEIGHT = 300;
const REACH = 24; // pixels around the mouse in which the nearest dot is picked

interface Props {
  label: string;
  points: Point[];
  xLabel: string;
  /** Fixed ends of the horizontal axis, e.g. 0 to 24 hours. */
  xTicks?: number[];
  formatX: (x: number) => string;
  formatY: (y: number) => string;
  /** A straight line y = start + slope * x across the data. */
  trend?: { start: number; slope: number } | null | false;
}

export function ScatterChart({ label, points, xLabel, xTicks, formatX, formatY, trend }: Props) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<Point | null>(null);

  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const [lowest, highest] = [Math.min(...xs), Math.max(...xs)];
  const xAxis = xTicks ?? ticks(lowest, highest, 6, 1);
  const yAxis = ticks(0, Math.max(...ys), 5);
  const x = linear([xAxis[0], xAxis[xAxis.length - 1]], [MARGIN.left, width - MARGIN.right]);
  const y = linear([0, yAxis[yAxis.length - 1]], [HEIGHT - MARGIN.bottom, MARGIN.top]);

  const dots = useMemo(
    () =>
      points.map(([a, b], i) => <circle key={i} className="dot" cx={x(a)} cy={y(b)} r={4} />),
    // The scales follow from points and width.
    [points, width],
  );

  const pick = (position: { x: number; y: number } | null) => {
    let nearest: Point | null = null;
    let distance = REACH;
    for (const point of position ? points : []) {
      const away = Math.hypot(x(point[0]) - position!.x, y(point[1]) - position!.y);
      if (away < distance) [nearest, distance] = [point, away];
    }
    setActive(nearest);
  };

  return (
    <div ref={ref} style={{ minHeight: HEIGHT }}>
      {width > 0 && (
        <ChartFrame
          width={width}
          height={HEIGHT}
          label={label}
          xLabel={xLabel}
          xTicks={xAxis.map((value) => ({ at: x(value), label: formatX(value) }))}
          yTicks={yAxis.map((value) => ({ at: y(value), label: plain(value) }))}
          tooltip={
            active && {
              x: x(active[0]),
              y: y(active[1]),
              value: formatY(active[1]),
              detail: formatX(active[0]),
            }
          }
          onPoint={pick}
        >
          {dots}
          {trend && (
            <line
              className="reference"
              x1={x(lowest)}
              x2={x(highest)}
              y1={y(trend.start + trend.slope * lowest)}
              y2={y(trend.start + trend.slope * highest)}
            />
          )}
          {active && <circle className="dot active" cx={x(active[0])} cy={y(active[1])} r={6} />}
        </ChartFrame>
      )}
    </div>
  );
}
