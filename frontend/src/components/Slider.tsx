import { useId } from "react";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Small values get as much room as large ones, e.g. 0.1 … 1 … 10 … 100. */
  logarithmic?: boolean;
  format: (value: number) => string;
  onChange: (value: number) => void;
}

const STEPS = 300;

export function Slider({ label, value, min, max, logarithmic, format, onChange }: Props) {
  const id = useId();
  const position = logarithmic
    ? Math.log(value / min) / Math.log(max / min)
    : (value - min) / (max - min);
  const valueAt = (at: number) =>
    Number((logarithmic ? min * (max / min) ** at : min + at * (max - min)).toPrecision(2));

  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{format(value)}</output>
      <input
        id={id}
        type="range"
        min={0}
        max={STEPS}
        value={Math.round(position * STEPS)}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(valueAt(Number(event.target.value) / STEPS))}
      />
    </div>
  );
}
