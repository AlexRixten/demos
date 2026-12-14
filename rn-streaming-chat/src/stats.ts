// Замеры одного прогона ответа. Работают и в release-сборке, где нет
// DevTools и профайлера: просто счётчики в памяти.
//
// - rowRenders — сколько раз рендерились строки чата (RenderTick);
// - jsFps / jsFpsMin — кадров JS-потока в секунду: в среднем за ответ и в самую
//   медленную секунду (считаем вызовы requestAnimationFrame, как Perf Monitor);
// - parseMs — сколько времени ушло на разбор markdown.
//
// Пока идёт ответ, раз в 250 мс считается живой снимок для панели — и он же
// пишется в timeline: ход прогона по времени для подписей в монтаже.

export type LiveStats = {
  t: number; // мс от начала прогона
  rowRenders: number;
  jsFps: number; // кадров JS за последнюю секунду
  parseMs: number;
};

export type RunStats = {
  rowRenders: number;
  jsFps: number;
  jsFpsMin: number;
  parseMs: number;
  durationMs: number;
};

let rowRenders = 0;
let parseMs = 0;
let frames = 0;
let perSecond: number[] = [];
let startedAt = 0;
let running = false;
// Номер прогона: оборванный прогон не зовёт stopRun, и без номера его цикл
// requestAnimationFrame продолжил бы считать кадры вместе с новым.
let loop = 0;
let last: RunStats | null = null;
let live: LiveStats | null = null;
let liveTimer: ReturnType<typeof setInterval> | undefined;
let frameTimes: number[] = [];
let timelineLog: LiveStats[] = [];
const listeners = new Set<() => void>();

export function countRowRender() {
  if (running) rowRenders += 1;
}

export function countParse(ms: number) {
  if (running) parseMs += ms;
}

function onFrame(token: number) {
  if (!running || token !== loop) return;
  frames += 1;
  frameTimes.push(Date.now());
  const second = Math.floor((Date.now() - startedAt) / 1000);
  perSecond[second] = (perSecond[second] ?? 0) + 1;
  requestAnimationFrame(() => onFrame(token));
}

export function startRun() {
  rowRenders = 0;
  parseMs = 0;
  frames = 0;
  perSecond = [];
  frameTimes = [];
  timelineLog = [];
  startedAt = Date.now();
  running = true;
  last = null;
  listeners.forEach((listener) => listener());
  loop += 1;
  const token = loop;
  requestAnimationFrame(() => onFrame(token));
  clearInterval(liveTimer);
  takeLive();
  liveTimer = setInterval(takeLive, 250);
}

function takeLive() {
  const now = Date.now();
  frameTimes = frameTimes.filter((time) => time > now - 1000);
  live = {
    t: now - startedAt,
    rowRenders,
    jsFps: frameTimes.length,
    parseMs: Math.round(parseMs),
  };
  timelineLog.push(live);
  listeners.forEach((listener) => listener());
}

export function stopRun() {
  if (!running) return;
  running = false;
  clearInterval(liveTimer);
  const durationMs = Date.now() - startedAt;
  const fullSeconds = perSecond.slice(0, Math.floor(durationMs / 1000));
  last = {
    rowRenders,
    jsFps: Math.round(frames / (durationMs / 1000)),
    // Array.from, а не map: секунда без единого кадра — дырка в массиве, map её пропустит.
    jsFpsMin: Math.min(...Array.from(fullSeconds, (count) => count ?? 0)),
    parseMs: Math.round(parseMs),
    durationMs,
  };
  listeners.forEach((listener) => listener());
}

// Панель замеров подписывается сама, чтобы обновление цифр
// не перерисовывало чат и не портило замер.
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function lastRun() {
  return last;
}

// Для панели: живой снимок во время ответа, итог прошлого прогона или ничего.
export function runStatus():
  | { kind: "live"; stats: LiveStats }
  | { kind: "done"; stats: RunStats }
  | null {
  if (running && live) return liveStatus(live);
  return last ? doneStatus(last) : null;
}

// useSyncExternalStore сравнивает снимки по ссылке — кешируем обёртки.
let liveWrap: { kind: "live"; stats: LiveStats } | undefined;
let doneWrap: { kind: "done"; stats: RunStats } | undefined;
function liveStatus(stats: LiveStats) {
  if (liveWrap?.stats !== stats) liveWrap = { kind: "live", stats };
  return liveWrap;
}
function doneStatus(stats: RunStats) {
  if (doneWrap?.stats !== stats) doneWrap = { kind: "done", stats };
  return doneWrap;
}

// Ход последнего прогона по времени — для подписей с цифрами в монтаже.
export function timeline() {
  return timelineLog;
}
