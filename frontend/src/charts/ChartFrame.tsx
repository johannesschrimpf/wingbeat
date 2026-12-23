import { type KeyboardEvent, type ReactNode, useState } from "react";
import { texts } from "../language";

export const MARGIN = { top: 14, right: 14, bottom: 44, left: 46 };

export interface Tick {
  at: number;
  label: string;
}

interface Props {
  width: number;
  height: number;
  label: string;
  xTicks: Tick[];
  yTicks: Tick[];
  xLabel: string;
  /** Room for the numbers of the vertical axis. */
  left?: number;
  tooltip: { x: number; y: number; value: string; detail?: string } | null;
  /** Position of the mouse inside the chart, or null when it has left. */
  onPoint: (position: { x: number; y: number } | null) => void;
  /** Arrow keys: one step to the left (-1) or right (1). */
  onStep?: (direction: -1 | 1) => void;
  children: ReactNode;
}

/** Axes, grid and tooltip; the same for every chart. */
export function ChartFrame(props: Props) {
  const { width, height, label, xTicks, yTicks, xLabel, tooltip, onPoint, onStep, children } = props;
  const left = props.left ?? MARGIN.left;
  const right = width - MARGIN.right;
  const bottom = height - MARGIN.bottom;

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as -1 | 1 | undefined;
    if (!direction || !onStep) return;
    event.preventDefault();
    onStep(direction);
  };

  return (
    <div className="chart" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        tabIndex={onStep ? 0 : undefined}
        onKeyDown={onKeyDown}
        onBlur={() => onPoint(null)}
        onPointerLeave={() => onPoint(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          onPoint({ x: event.clientX - box.left, y: event.clientY - box.top });
        }}
      >
        {yTicks.map(({ at, label }) => (
          <g key={label}>
            <line className="grid" x1={left} x2={right} y1={at} y2={at} />
            <text className="tick" x={left - 8} y={at} dy="0.32em" textAnchor="end">
              {label}
            </text>
          </g>
        ))}
        {children}
        <line className="axis" x1={left} x2={right} y1={bottom} y2={bottom} />
        {xTicks.map(({ at, label }) => (
          <text key={`${at}`} className="tick" x={at} y={bottom + 17} textAnchor="middle">
            {label}
          </text>
        ))}
        <text className="tick" x={(left + right) / 2} y={height - 5} textAnchor="middle">
          {xLabel}
        </text>
      </svg>
      {tooltip && (
        <div
          className="tooltip"
          role="status"
          style={{
            top: tooltip.y,
            left: tooltip.x,
            transform: `translate(${(-100 * tooltip.x) / width}%, calc(-100% - 10px))`,
          }}
        >
          <strong>{tooltip.value}</strong>
          {tooltip.detail && <span>{tooltip.detail}</span>}
        </div>
      )}
    </div>
  );
}

interface CardProps {
  title: string;
  note?: ReactNode;
  headers: string[];
  rows: (string | number)[][];
  wide?: boolean;
  children: ReactNode;
}

/** A chart with its title; the same numbers are available as a table. */
export function ChartCard({ title, note, headers, rows, wide, children }: CardProps) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={wide ? "chart-card wide" : "chart-card"}>
      <header>
        <h2>{title}</h2>
        <button type="button" className="quiet" onClick={() => setAsTable(!asTable)}>
          {asTable ? texts.analysis.showChart : texts.analysis.showTable}
        </button>
      </header>
      {note && <p className="muted">{note}</p>}
      {asTable ? (
        <div className="chart-table">
          <table>
            <thead>
              <tr>
                {headers.map((header) => (
                  <th key={header}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}
