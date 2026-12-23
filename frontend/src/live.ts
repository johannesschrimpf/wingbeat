import { useEffect, useRef, useState } from "react";
import type { LiveMessage, Status } from "./api";
import { LevelBuffer } from "./levels";

export const LEVELS_PER_SECOND = 100;
const KEPT_SECONDS = 20;
const RECONNECT_AFTER_MS = 1500;

export type Pin = LiveMessage["detections"][number];

export interface Live {
  status: Status | null;
  connected: boolean;
  /** Goes up with every detection, so that pages know when to load again. */
  detectionCount: number;
  /** Read directly while drawing, 60 times per second, so not part of React's state. */
  levels: LevelBuffer;
  pins: Pin[];
}

/** Keeps a connection to the program open and collects what it sends. */
export function useLive(): Live {
  const [status, setStatus] = useState<Status | null>(null);
  const [connected, setConnected] = useState(true);
  const [detectionCount, setDetectionCount] = useState(0);
  const levels = useRef(new LevelBuffer(KEPT_SECONDS * LEVELS_PER_SECOND)).current;
  const pins = useRef<Pin[]>([]).current;

  useEffect(() => {
    let socket: WebSocket;
    let retry: number | undefined;

    const connect = () => {
      const protocol = location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${protocol}://${location.host}/api/live`);
      socket.onopen = () => setConnected(true);
      socket.onclose = () => {
        setConnected(false);
        retry = window.setTimeout(connect, RECONNECT_AFTER_MS);
      };
      socket.onmessage = (event) => {
        const message: LiveMessage = JSON.parse(event.data);
        const isFirst = levels.end === 0;
        const { position, raw_low, raw_high } = message;
        if (levels.append(position, message.levels, raw_low, raw_high)) pins.length = 0;
        const added = message.detections.filter(
          (pin) => !pins.some((known) => known.detection.id === pin.detection.id),
        );
        if (added.length) {
          pins.push(...added);
          pins.splice(0, pins.length - 100);
          // The first message brings the last few seconds, which the pages have loaded already.
          if (!isFirst) setDetectionCount((n) => n + added.length);
        }
        if (message.status) setStatus(message.status);
      };
    };

    connect();
    return () => {
      clearTimeout(retry);
      socket.onclose = null;
      socket.close();
    };
  }, [levels, pins]);

  return { status, connected, detectionCount, levels, pins };
}
