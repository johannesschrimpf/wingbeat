import { type Analysis, useData } from "../api";
import { ChartCard } from "../charts/ChartFrame";
import { ColumnChart } from "../charts/ColumnChart";
import { ScatterChart } from "../charts/ScatterChart";
import { FilterBar } from "../components/FilterBar";
import { type Filter, toQuery } from "../filter";
import { clock, count, day, hour, hz, insects, shortDay } from "../format";
import { SimulatedNote } from "./DetectionsPage";

const HOURS = [0, 4, 8, 12, 16, 20, 24];

interface Props {
  filter: Filter;
  setFilter: (filter: Filter) => void;
  version: string;
  simulated: boolean;
}

export function AnalysisPage({ filter, setFilter, version, simulated }: Props) {
  const { data, error, loading } = useData<Analysis>(`analysis?${toQuery(filter)}`, version);
  return (
    <main className="page">
      <h1>Analysis</h1>
      {simulated && <SimulatedNote />}
      <FilterBar filter={filter} onChange={setFilter} />
      {error && <p className="problem">{error}</p>}
      {data && (
        <div aria-busy={loading}>
          {data.total ? (
            <Plots data={data} oneKind={Boolean(filter.minHz || filter.maxHz)} />
          ) : (
            <p>
              No insects match. Choose a longer period or a wider range of wing beats.
              {simulated && (
                <>
                  {" "}
                  To try the plots, <a href="#settings">add sample data</a> in the settings.
                </>
              )}
            </p>
          )}
        </div>
      )}
    </main>
  );
}

interface PlotsProps {
  data: Analysis;
  /**
   * True if the wing beat was limited. A trend across different kinds of insects would mislead:
   * it mostly shows which kind flies when it is warm, not how one kind reacts to warmth.
   */
  oneKind: boolean;
}

function Plots({ data, oneKind }: PlotsProps) {
  const { over_time, by_hour, histogram, by_temperature, by_time_of_day } = data;
  const byHour = data.time_unit === "hour";
  const periodName = (start: string) =>
    byHour
      ? `${shortDay(start)}, ${start.slice(11, 16)}`
      : data.time_unit === "week"
        ? `Week from ${shortDay(start)}`
        : day(start);

  return (
    <>
      <dl className="figures">
        <Figure name="Insects" value={count(data.total)} />
        <Figure
          name="Per day"
          value={data.per_day >= 10 ? count(Math.round(data.per_day)) : data.per_day.toFixed(1)}
        />
        <Figure name="Median wing beat" value={hz(data.median_frequency!)} />
        <Figure
          name="Busiest hour"
          value={`${hour(data.busiest_hour!)} to ${hour(data.busiest_hour! + 1)}`}
        />
      </dl>
      <div className="charts">
        <ChartCard
          wide
          title={`Insects per ${data.time_unit}`}
          headers={["From", "Insects"]}
          rows={over_time.map(({ start, count }) => [periodName(start), count])}
        >
          <ColumnChart
            label={`Insects per ${data.time_unit}`}
            xLabel={byHour ? "Time" : "Date"}
            unit={insects}
            columns={over_time.map(({ start, count }) => ({
              value: count,
              tick: byHour ? start.slice(11, 16) : shortDay(start),
              name: periodName(start),
            }))}
          />
        </ChartCard>
        <ChartCard
          title="When insects pass"
          note="All days of the period added up"
          headers={["Hour", "Insects"]}
          rows={by_hour.map((count, i) => [`${hour(i)} to ${hour(i + 1)}`, count])}
        >
          <ColumnChart
            label="Insects by hour of the day"
            xLabel="Time of day"
            unit={insects}
            ticksAtEdges
            columns={by_hour.map((value, i) => ({
              value,
              tick: hour(i),
              name: `${hour(i)} to ${hour(i + 1)}`,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Which wing beats occur"
          note="Separate humps are often different kinds of insects"
          headers={["Wing beat", "Insects"]}
          rows={histogram.map(({ from_hz, to_hz, count }) => [`${from_hz} to ${to_hz} Hz`, count])}
        >
          <ColumnChart
            label="Insects by wing beat"
            xLabel="Wing beat (Hz)"
            unit={insects}
            ticksAtEdges
            columns={histogram.map(({ from_hz, to_hz, count }) => ({
              value: count,
              tick: String(from_hz),
              name: `${from_hz} to ${to_hz} Hz`,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Wing beat and temperature"
          note={<TrendNote data={data} oneKind={oneKind} />}
          headers={["Temperature (°C)", "Wing beat (Hz)"]}
          rows={by_temperature}
        >
          {by_temperature.length > 0 && (
            <ScatterChart
              label="Wing beat by temperature"
              points={by_temperature}
              xLabel="Temperature (°C)"
              formatX={(value) => `${value}°`}
              formatY={hz}
              trend={
                oneKind &&
                data.temperature_trend && {
                  start: data.temperature_trend.at_zero,
                  slope: data.temperature_trend.hz_per_degree,
                }
              }
            />
          )}
        </ChartCard>
        <ChartCard
          title="Wing beat and time of day"
          note="Shows which wing beats fly when"
          headers={["Time", "Wing beat (Hz)"]}
          rows={by_time_of_day.map(([at, frequency]) => [clock(at), frequency])}
        >
          <ScatterChart
            label="Wing beat by time of day"
            points={by_time_of_day}
            xLabel="Time of day"
            xTicks={HOURS}
            formatX={clock}
            formatY={hz}
          />
        </ChartCard>
      </div>
    </>
  );
}

function TrendNote({ data, oneKind }: PlotsProps) {
  if (!data.by_temperature.length) return "No temperatures were recorded in this period";
  if (!oneKind) return "To see a trend, limit the wing beat above to one kind of insect";
  const trend = data.temperature_trend;
  if (!trend) return "Too few different temperatures for a trend";
  return `Trend: ${signed(trend.hz_per_degree, 1)} Hz per degree, correlation ${signed(trend.correlation, 2)}`;
}

const signed = (value: number, digits: number) =>
  (value < 0 ? "−" : "+") + Math.abs(value).toFixed(digits);

function Figure({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}
