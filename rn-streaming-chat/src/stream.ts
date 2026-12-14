// Источник ответа: запись настоящего ответа модели,
// проигранная в темпе сервера через replayText из llm-stream-test.
import { useCallback, useEffect, useRef } from "react";
import { replayText } from "llm-stream-test/replay";
import type { Recording } from "llm-stream-test";
import answer from "../recordings/answer.json";
import { startRun, stopRun } from "./stats";

const recording = answer as Recording;

// Скорость проигрывания меняет панель сверху. Это не состояние React,
// чтобы смена скорости не перерисовывала чат.
export const playback = { speed: 1 };

export function useStream(
  push: (token: string) => void,
  reset: () => void,
  finish: () => void,
) {
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );

  const send = useCallback(async () => {
    const id = ++run.current;
    reset();
    startRun();
    for await (const text of replayText(recording, {
      timing: "recorded",
      speed: playback.speed,
    })) {
      if (run.current !== id) return;
      push(text);
    }
    finish();
    stopRun();
  }, [push, reset, finish]);

  // Для автопрогонов без нажатий: globalThis.__stand.send() из консоли.
  useEffect(() => {
    stand.send = send;
  }, [send]);

  return send;
}

export const stand: Record<string, unknown> & { send?: () => void } = {};
(globalThis as { __stand?: typeof stand }).__stand = stand;
