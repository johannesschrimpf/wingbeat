import { useState } from "react";
import { count } from "../format";
import { ChartFrame, MARGIN } from "./ChartFrame";
import { linear, ticks } from "./scale";
import { useWidth } from "./useWidth";

const HEIGHT = 250;
const TICK_SPACE = 64;

export interface Column {
  value: number;
  /** Shown below the axis if there is room. */
  tick: string;
  /** Shown in the tooltip, e.g. "Monday, 14:00". */
  name: string;
}

interface Props {
  label: string;
  columns: Column[];
  xLabel: string;
  unit: (value: number) => string;
  /** The tick marks the left edge of its column (ranges) instead of its middle (names). */
  ticksAtEdges?: boolean;
}

export function ColumnChart({ label, columns, xLabel, unit, ticksAtEdges }: Props) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const right = width - MARGIN.right;
  const bottom = HEIGHT - MARGIN.bottom;
  const yTicks = ticks(0, Math.max(0, ...columns.map((c) => c.value)), 4, 1);
  const y = linear([0, yTicks[yTicks.length - 1]], [bottom, MARGIN.top]);
  const slot = (right - MARGIN.left) / columns.length;
  const thickness = Math.max(1, Math.min(24, slot - 2));
  const middle = (i: number) => MARGIN.left + (i + 0.5) * slot;
  const everyTick = Math.max(1, Math.ceil(TICK_SPACE / slot));

  // The number of columns changes with the filter while the mouse stays where it is.
  const shown = active !== null && active < columns.length ? active : null;

  return (
    <div ref={ref} style={{ minHeight: HEIGHT }}>
      {width > 0 && (
        <ChartFrame
          width={width}
          height={HEIGHT}
          label={label}
          xLabel={xLabel}
          yTicks={yTicks.map((value) => ({ at: y(value), label: count(value) }))}
          xTicks={columns.flatMap(({ tick }, i) =>
            i % everyTick === 0
              ? [{ at: ticksAtEdges ? middle(i) - slot / 2 : middle(i), label: tick }]
              : [],
          )}
          tooltip={
            shown === null
              ? null
              : {
                  x: middle(shown),
                  y: y(columns[shown].value),
                  value: unit(columns[shown].value),
                  detail: columns[shown].name,
                }
          }
          onPoint={(position) => {
            const i = position ? Math.floor((position.x - MARGIN.left) / slot) : -1;
            setActive(i >= 0 && i < columns.length ? i : null);
          }}
          onStep={(direction) =>
            setActive(Math.min(columns.length - 1, Math.max(0, (shown ?? -direction) + direction)))
          }
        >
          {columns.map(
            ({ value }, i) =>
              value > 0 && (
                <path
                  key={i}
                  className={i === shown ? "column active" : "column"}
                  d={columnShape(middle(i) - thickness / 2, y(value), thickness, bottom)}
                />
              ),
          )}
        </ChartFrame>
      )}
    </div>
  );
}

/** Rounded at the top, flat at the bottom. */
function columnShape(x: number, top: number, width: number, bottom: number) {
  const radius = Math.min(4, width / 2, bottom - top);
  return (
    `M${x},${bottom}V${top + radius}q0,${-radius} ${radius},${-radius}` +
    `h${width - 2 * radius}q${radius},0 ${radius},${radius}V${bottom}Z`
  );
}
