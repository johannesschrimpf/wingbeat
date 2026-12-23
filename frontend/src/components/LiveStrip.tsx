import { useEffect, useRef, useState } from "react";
import type { IgnoredSignal } from "../api";
import { linear } from "../charts/scale";
import { amount, hz, plain, time } from "../format";
import { explainIgnored } from "../ignored";
import { fill, texts } from "../language";
import { type LevelBuffer, type Raw, rawRange, toView, type View } from "../levels";
import { LEVELS_PER_SECOND, type Live, type Pin } from "../live";

const SHOWN_SECONDS = 12;
const SHOWN_LEVELS = SHOWN_SECONDS * LEVELS_PER_SECOND;
const DELAY = 8; // levels held back, so the curve moves evenly between two messages
const HEIGHT = 340;
const BOTTOM = HEIGHT - 26;
const TOP = 104; // the space above is for the labels
const LABEL = { width: 76, height: 36, rows: 2 };
const RING = { radius: 4, labelGap: 10 }; // marks an ignored signal
const LEVEL_TICKS = [0.01, 0.1, 0.25, 0.5, 1];
const LOWEST_THRESHOLD = 0.001;
const STORED_VIEW = "wing.live-view";

const VIEWS: View[] = ["level", "raw"];

// Square root scale: background noise and loud insects are both visible.
const toY = (level: number) => BOTTOM - Math.sqrt(Math.min(level, 1)) * (BOTTOM - TOP);
const fromY = (y: number) => Math.min(1, Math.max(0, (BOTTOM - y) / (BOTTOM - TOP))) ** 2;

interface Props {
  live: Live;
  threshold: number;
  onThreshold: (threshold: number) => void;
}

/**
 * The last seconds of the signal, as level or raw. Every detected insect is pinned where it passed;
 * a small ring marks what was ignored.
 */
export function LiveStrip({ live, threshold, onThreshold }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const currentThreshold = useRef(threshold);
  currentThreshold.current = threshold;
  const [view, setView] = useView();
  const currentView = useRef(view);
  currentView.current = view;
  const { levels, pins } = live;
  const ignored = useRef<IgnoredSignal[]>([]);
  ignored.current = live.status?.last_ignored ?? [];

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    let shownEnd = levels.end;
    let last = performance.now();
    let range = 0;
    let frame = 0;

    const draw = (now: number) => {
      const target = levels.end - DELAY;
      shownEnd += ((now - last) / 1000) * LEVELS_PER_SECOND;
      shownEnd += (target - shownEnd) * 0.05;
      if (Math.abs(target - shownEnd) > LEVELS_PER_SECOND) shownEnd = target;
      last = now;

      const width = element.clientWidth;
      const scale = window.devicePixelRatio || 1;
      if (element.width !== Math.round(width * scale)) {
        element.width = Math.round(width * scale);
        element.height = Math.round(HEIGHT * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const strip = {
        context,
        width,
        end: shownEnd,
        levels,
        pins,
        ignored: ignored.current,
        colors: readColors(element),
      };
      if (currentView.current === "raw") range = drawRaw(strip, range);
      else drawLevel(strip, currentThreshold.current);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [levels, pins]);

  const setThreshold = (value: number) =>
    onThreshold(Number(Math.min(1, Math.max(LOWEST_THRESHOLD, value)).toPrecision(3)));

  return (
    <>
      <div className="strip" style={{ height: HEIGHT }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={fill(texts.live.lastSeconds, {
            view: texts.live[view],
            seconds: SHOWN_SECONDS,
          })}
        />
        {/* The threshold is compared with the level, so it has no place on the raw signal. */}
        {view === "level" && (
          <div
            className="threshold-handle"
            style={{ top: toY(threshold) }}
            role="slider"
            tabIndex={0}
            aria-label={texts.live.threshold}
            aria-valuemin={LOWEST_THRESHOLD}
            aria-valuemax={1}
            aria-valuenow={threshold}
            onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              const strip = event.currentTarget.parentElement!.getBoundingClientRect();
              setThreshold(fromY(event.clientY - strip.top));
            }}
            onKeyDown={(event) => {
              const factor = { ArrowUp: 1.1, ArrowDown: 1 / 1.1 }[event.key];
              if (!factor) return;
              event.preventDefault();
              setThreshold(threshold * factor);
            }}
          >
            {fill(texts.live.thresholdValue, { value: amount(threshold) })}
          </div>
        )}
      </div>
      <div className="page strip-view">
        <div className="strip-choice" role="radiogroup" aria-label={texts.live.showAs}>
          {VIEWS.map((key) => (
            <label key={key} className="choice">
              <input
                type="radio"
                name="live-view"
                checked={view === key}
                onChange={() => setView(key)}
              />
              {texts.live[key]}
            </label>
          ))}
        </div>
        <p className="muted">{view === "level" ? texts.live.levelExplained : texts.live.rawExplained}</p>
      </div>
    </>
  );
}

/** The chosen view. The browser remembers it, unless it is set to store nothing. */
function useView(): [View, (view: View) => void] {
  const [view, setView] = useState<View>(() => {
    try {
      return toView(localStorage.getItem(STORED_VIEW));
    } catch {
      return "level";
    }
  });
  const choose = (chosen: View) => {
    setView(chosen);
    try {
      localStorage.setItem(STORED_VIEW, chosen);
    } catch {
      // The choice then lasts until the page is left.
    }
  };
  return [view, choose];
}

type Colors = Record<"ink" | "muted" | "line" | "signal" | "pin" | "label" | "font", string>;

function readColors(element: HTMLElement): Colors {
  const style = getComputedStyle(element);
  const color = (name: string) => style.getPropertyValue(`--${name}`).trim();
  return {
    ink: color("ink"),
    muted: color("muted"),
    line: color("line"),
    signal: color("signal"),
    pin: color("pin"),
    label: color("surface"),
    font: style.fontFamily,
  };
}

interface Strip {
  context: CanvasRenderingContext2D;
  width: number;
  /** Number of the level at the right edge. */
  end: number;
  levels: LevelBuffer;
  pins: Pin[];
  ignored: IgnoredSignal[];
  colors: Colors;
}

const toX = ({ width, end }: Strip, number: number) =>
  width - ((end - number) * width) / SHOWN_LEVELS;

const shownNumbers = ({ end }: Strip) => ({
  first: Math.floor(end - SHOWN_LEVELS) - 1,
  last: Math.floor(end),
});

/** The peak after filter and gain, with the threshold it is compared with. */
function drawLevel(strip: Strip, threshold: number) {
  const { context, width, levels, colors } = strip;
  drawScale(strip, [0, ...LEVEL_TICKS], toY);

  // Signal
  const { first, last } = shownNumbers(strip);
  const curve = new Path2D();
  for (let number = first; number <= last; number++) {
    curve.lineTo(toX(strip, number), toY(levels.at(number)));
  }
  const area = new Path2D(curve);
  area.lineTo(toX(strip, last), BOTTOM);
  area.lineTo(toX(strip, first), BOTTOM);
  context.fillStyle = colors.signal;
  context.globalAlpha = 0.14;
  context.fill(area);
  context.globalAlpha = 1;
  context.strokeStyle = colors.signal;
  context.lineWidth = 1.5;
  context.stroke(curve);
  drawTickLabels(strip, LEVEL_TICKS, toY);

  // Threshold
  context.strokeStyle = colors.ink;
  context.lineWidth = 1.5;
  context.setLineDash([6, 4]);
  line(context, 0, toY(threshold), width, toY(threshold));
  context.setLineDash([]);

  drawIgnored(strip, (number) => toY(levels.at(number)));
  drawPins(strip, ({ detection }) => toY(detection.amplitude));
}

/** The untouched signal around its zero line. Returns how far the axis reaches now. */
function drawRaw(strip: Strip, previousRange: number): number {
  const { context, width, levels, colors } = strip;
  const { first, last } = shownNumbers(strip);
  const shown: (Raw & { x: number })[] = [];
  let largest = 0;
  for (let number = first; number <= last; number++) {
    const raw = levels.rawAt(number);
    if (!raw) continue;
    shown.push({ ...raw, x: toX(strip, number) });
    largest = Math.max(largest, -raw.low, raw.high);
  }
  const range = rawRange(largest, previousRange);
  const rawToY = linear([-range, range], [BOTTOM, TOP]);
  const ticks = [-range, -range / 2, 0, range / 2, range];
  drawScale(strip, ticks, rawToY);

  // Signal: the band between the lowest and the highest value
  const band = new Path2D();
  for (const { x, high } of shown) band.lineTo(x, rawToY(high));
  for (const { x, low } of shown.toReversed()) band.lineTo(x, rawToY(low));
  band.closePath();
  context.fillStyle = colors.signal;
  context.fill(band);
  context.strokeStyle = colors.signal;
  context.lineWidth = 1; // a signal that does not move is still a line
  context.stroke(band);

  // Zero, on top so that it is never hidden
  const zero = Math.round(rawToY(0)) + 0.5;
  context.strokeStyle = colors.ink;
  line(context, 0, zero, width, zero);
  drawTickLabels(strip, ticks, rawToY);

  if (levels.end > 0 && !levels.rawAt(levels.end - 1)) {
    // These pages are newer than the running program.
    context.fillStyle = colors.ink;
    context.textAlign = "center";
    context.fillText(texts.live.restartForRaw, width / 2, zero - 16);
    context.textAlign = "left";
  }

  drawIgnored(strip, (number) => rawToY(levels.rawAt(number)?.high ?? 0));
  drawPins(strip, ({ at, detection }) => {
    let highest = 0;
    const until = at + (detection.duration_ms / 1000) * LEVELS_PER_SECOND;
    for (let number = at; number < until; number++) {
      highest = Math.max(highest, levels.rawAt(number)?.high ?? 0);
    }
    return rawToY(highest);
  });
  return range;
}

/** Clears the strip and draws the time axis and a line for every tick. */
function drawScale({ context, width, colors }: Strip, ticks: number[], toY: (value: number) => number) {
  context.clearRect(0, 0, width, HEIGHT);
  context.font = `12px ${colors.font}`;
  context.textBaseline = "middle";
  context.lineJoin = "round";

  // Scale
  context.strokeStyle = colors.line;
  context.fillStyle = colors.muted;
  context.lineWidth = 1;
  for (const tick of ticks) {
    const y = Math.round(toY(tick)) + 0.5;
    line(context, 0, y, width, y);
  }
  for (let seconds = 2; seconds < SHOWN_SECONDS; seconds += 2) {
    context.textAlign = "center";
    const x = width - (seconds / SHOWN_SECONDS) * width;
    context.fillText(fill(texts.live.secondsAgo, { seconds }), x, HEIGHT - 11);
  }
  context.textAlign = "right";
  context.fillText(texts.live.now, width - 12, HEIGHT - 11);
  context.textAlign = "left";
}

/** Drawn over the signal and with an outline, so that a wide signal does not hide them. */
function drawTickLabels({ context, colors }: Strip, ticks: number[], toY: (value: number) => number) {
  context.strokeStyle = colors.label;
  context.fillStyle = colors.muted;
  context.lineWidth = 5;
  for (const tick of ticks) {
    const text = plain(tick);
    const y = Math.round(toY(tick)) - 7.5;
    context.strokeText(text, 12, y);
    context.fillText(text, 12, y);
  }
}

/**
 * A small ring on the peak of every ignored signal, with the reason in a word or two. Where there
 * is no room for all of them, the newest are named. Grey and without a pin, because nothing was
 * caught. `yAt` says where the curve is.
 */
function drawIgnored(strip: Strip, yAt: (number: number) => number) {
  const { context, width, levels, ignored, colors } = strip;
  context.font = `12px ${colors.font}`;
  context.textAlign = "center";
  let free = Infinity; // there is still room for text to the left of this
  for (const signal of ignored.toReversed()) {
    const end = signal.at + (signal.duration_ms / 1000) * LEVELS_PER_SECOND;
    const peak = levels.highest(signal.at, end);
    const x = toX(strip, peak);
    if (x < -LABEL.width || x > width) continue;
    const y = yAt(peak);

    context.beginPath();
    context.arc(x, y, RING.radius, 0, 2 * Math.PI);
    context.fillStyle = colors.label;
    context.fill();
    context.strokeStyle = colors.muted;
    context.lineWidth = 1.5;
    context.stroke();

    const { label } = explainIgnored(signal);
    const half = context.measureText(label).width / 2;
    if (x + half > free) continue;
    free = x - half - 8;
    context.strokeStyle = colors.label;
    context.fillStyle = colors.muted;
    context.lineWidth = 5;
    context.strokeText(label, x, y - RING.radius - RING.labelGap);
    context.fillText(label, x, y - RING.radius - RING.labelGap);
  }
  context.textAlign = "left";
}

/** Pins every insect to the curve; `tipOf` says where the curve is. */
function drawPins(strip: Strip, tipOf: (pin: Pin) => number) {
  let row = 0;
  let previousX = -Infinity;
  for (const pin of strip.pins) {
    const x = toX(strip, pin.at + (pin.detection.duration_ms / 2000) * LEVELS_PER_SECOND);
    row = x - previousX < LABEL.width + 8 ? (row + 1) % LABEL.rows : 0;
    previousX = x;
    if (x < -LABEL.width || x > strip.width) continue;
    drawPin(strip, x, 8 + row * (LABEL.height + 8), tipOf(pin), pin.detection);
  }
}

/** Like a pinned insect in a collection: a pin with a small paper label. */
function drawPin(
  { context, colors }: Strip,
  x: number,
  top: number,
  tip: number,
  detection: Pin["detection"],
) {
  context.strokeStyle = colors.pin;
  context.lineWidth = 1.5;
  line(context, x, top + 6, x, tip);

  const left = x + 7;
  context.fillStyle = colors.label;
  context.strokeStyle = colors.line;
  context.lineWidth = 1;
  context.beginPath();
  context.rect(Math.round(left) + 0.5, top + 0.5, LABEL.width, LABEL.height);
  context.fill();
  context.stroke();

  context.fillStyle = colors.ink;
  context.font = `600 14px ${colors.font}`;
  context.fillText(hz(detection.frequency_hz), left + 8, top + 12);
  context.fillStyle = colors.muted;
  context.font = `12px ${colors.font}`;
  context.fillText(time(detection.time), left + 8, top + 27);

  context.fillStyle = colors.pin;
  context.beginPath();
  context.arc(x, top + 6, 5, 0, 2 * Math.PI);
  context.fill();
}

function line(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}
