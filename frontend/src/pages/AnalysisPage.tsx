import { type Analysis, useData } from "../api";
import { ChartCard } from "../charts/ChartFrame";
import { ColumnChart } from "../charts/ColumnChart";
import { ScatterChart } from "../charts/ScatterChart";
import { FilterBar } from "../components/FilterBar";
import { Rich } from "../components/Rich";
import { type Filter, toQuery } from "../filter";
import {
  clock,
  count,
  day,
  decimals,
  hour,
  hz,
  insects,
  parseNumber,
  plain,
  shortDay,
  signed,
} from "../format";
import { fill, texts } from "../language";
import { explain } from "../problems";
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
  const isLimited = parseNumber(filter.minHz) !== null || parseNumber(filter.maxHz) !== null;
  return (
    <main className="page">
      <h1>{texts.analysis.title}</h1>
      {simulated && <SimulatedNote />}
      <FilterBar filter={filter} onChange={setFilter} />
      {error && <p className="problem">{explain(error)}</p>}
      {data && (
        <div aria-busy={loading}>
          {data.total ? (
            <Plots data={data} oneKind={isLimited} />
          ) : (
            <p>
              {texts.detections.none}{" "}
              {simulated && <Rich text={texts.analysis.trySampleData} />}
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
  const t = texts.analysis;
  const byHour = data.time_unit === "hour";
  const overTime = { hour: t.insectsPerHour, day: t.insectsPerDay, week: t.insectsPerWeek }[
    data.time_unit
  ];
  const periodName = (start: string) =>
    byHour
      ? `${shortDay(start)}, ${start.slice(11, 16)}`
      : data.time_unit === "week"
        ? fill(t.weekFrom, { day: shortDay(start) })
        : day(start);

  return (
    <>
      <dl className="figures">
        <Figure name={t.insects} value={count(data.total)} />
        <Figure
          name={t.perDay}
          value={data.per_day >= 10 ? count(Math.round(data.per_day)) : decimals(data.per_day, 1)}
        />
        <Figure name={t.median} value={hz(data.median_frequency!)} />
        <Figure name={t.busiestHour} value={hourRange(data.busiest_hour!)} />
      </dl>
      <div className="charts">
        <ChartCard
          wide
          title={overTime}
          headers={[t.from, t.insects]}
          rows={over_time.map((column) => [periodName(column.start), count(column.count)])}
        >
          <ColumnChart
            label={overTime}
            xLabel={byHour ? t.time : t.date}
            unit={insects}
            columns={over_time.map(({ start, count }) => ({
              value: count,
              tick: byHour ? start.slice(11, 16) : shortDay(start),
              name: periodName(start),
            }))}
          />
        </ChartCard>
        <ChartCard
          title={t.whenTitle}
          note={t.whenNote}
          headers={[t.hour, t.insects]}
          rows={by_hour.map((n, i) => [hourRange(i), count(n)])}
        >
          <ColumnChart
            label={t.whenTitle}
            xLabel={t.timeOfDay}
            unit={insects}
            ticksAtEdges
            columns={by_hour.map((value, i) => ({
              value,
              tick: hour(i),
              name: hourRange(i),
            }))}
          />
        </ChartCard>
        <ChartCard
          title={t.whichTitle}
          note={t.whichNote}
          headers={[t.wingbeat, t.insects]}
          rows={histogram.map((column) => [wingbeatRange(column), count(column.count)])}
        >
          <ColumnChart
            label={t.whichTitle}
            xLabel={t.wingbeatHz}
            unit={insects}
            ticksAtEdges
            columns={histogram.map((column) => ({
              value: column.count,
              tick: plain(column.from_hz),
              name: wingbeatRange(column),
            }))}
          />
        </ChartCard>
        <ChartCard
          title={t.temperatureTitle}
          note={<TrendNote data={data} oneKind={oneKind} />}
          headers={[t.temperature, t.wingbeatHz]}
          rows={by_temperature.map((point) => point.map(plain))}
        >
          {by_temperature.length > 0 && (
            <ScatterChart
              label={t.temperatureTitle}
              points={by_temperature}
              xLabel={t.temperature}
              formatX={(value) => `${plain(value)}°`}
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
          title={t.timeOfDayTitle}
          note={t.timeOfDayNote}
          headers={[t.time, t.wingbeatHz]}
          rows={by_time_of_day.map(([at, frequency]) => [clock(at), plain(frequency)])}
        >
          <ScatterChart
            label={t.timeOfDayTitle}
            points={by_time_of_day}
            xLabel={t.timeOfDay}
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
  if (!data.by_temperature.length) return texts.analysis.noTemperatures;
  if (!oneKind) return texts.analysis.limitForTrend;
  const trend = data.temperature_trend;
  if (!trend) return texts.analysis.noTrend;
  return fill(texts.analysis.trend, {
    slope: signed(trend.hz_per_degree, 1),
    correlation: signed(trend.correlation, 2),
  });
}

const hourRange = (from: number) =>
  fill(texts.analysis.hours, { from: hour(from), to: hour(from + 1) });

const wingbeatRange = ({ from_hz, to_hz }: Analysis["histogram"][number]) =>
  fill(texts.common.hzRange, { from: from_hz, to: to_hz });

function Figure({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}
