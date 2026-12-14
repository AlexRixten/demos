// Демо к ролику «Почему AI-чат в React Native дёргается».
// Сверху — выбор шага, скорость записи, интервал пачки и замеры прогона.
// Сам чат — в src/chat/0-naive.tsx … 3-markdown.tsx.
import { useEffect, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import Naive from "./src/chat/0-naive";
import Memo from "./src/chat/1-memo";
import Batch, { batch } from "./src/chat/2-batch";
import MarkdownTail from "./src/chat/3-markdown";
import { playback, stand } from "./src/stream";
import { lastRun, runStatus, subscribe, timeline } from "./src/stats";

const variants = [
  { name: "0-naive", Chat: Naive },
  { name: "1-memo", Chat: Memo },
  { name: "2-batch", Chat: Batch },
  { name: "3-markdown", Chat: MarkdownTail },
];
const speeds = [1, 2, 4];
const intervals = [16, 50, 150];

export default function App() {
  const [variant, setVariant] = useState(0);
  const [speed, setSpeedState] = useState(playback.speed);
  const setSpeed = (value: number) => {
    playback.speed = value;
    setSpeedState(value);
  };
  const [interval, setIntervalState] = useState(batch.interval);
  const setBatchInterval = (value: number) => {
    batch.interval = value;
    setIntervalState(value);
  };
  const { Chat } = variants[variant];

  // Для автопрогонов: шаг, скорость, пачка, последний замер и его ход — из консоли.
  useEffect(() => {
    Object.assign(stand, { setVariant, setSpeed, setBatchInterval, lastRun, timeline });
  }, []);

  return (
    <View style={styles.app}>
      <View style={styles.panel}>
        <Segments
          items={variants.map((item) => item.name)}
          active={variant}
          onPress={setVariant}
        />
        <View style={styles.row}>
          <Text style={styles.label}>скорость</Text>
          <Segments
            small
            items={speeds.map((value) => `×${value}`)}
            active={speeds.indexOf(speed)}
            onPress={(index) => setSpeed(speeds[index])}
          />
          <Text style={styles.label}>пачка, мс</Text>
          <Segments
            small
            items={intervals.map(String)}
            active={intervals.indexOf(interval)}
            onPress={(index) => setBatchInterval(intervals[index])}
          />
        </View>
        <Stats />
      </View>
      <Chat key={`${variant}-${interval}`} />
      <StatusBar style="light" />
    </View>
  );
}

// Пока идёт ответ — живые цифры, после — итог прогона.
function Stats() {
  const run = useSyncExternalStore(subscribe, runStatus);
  if (!run) return <Text style={styles.hint}>Нажмите «Отправить»</Text>;
  const { stats } = run;
  return (
    <View style={styles.stats}>
      <Stat value={stats.rowRenders} label="перерисовок строк" />
      <Stat
        value={run.kind === "live" ? stats.jsFps : `${run.stats.jsFps} / ${run.stats.jsFpsMin}`}
        label={run.kind === "live" ? "кадров JS в секунду" : "кадров JS: средн. / мин."}
      />
      <Stat value={stats.parseMs} label="мс на markdown" />
    </View>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Segments({
  items,
  active,
  onPress,
  small,
}: {
  items: string[];
  active: number;
  onPress: (index: number) => void;
  small?: boolean;
}) {
  return (
    <View style={styles.segments}>
      {items.map((label, index) => (
        <Pressable
          key={label}
          onPress={() => onPress(index)}
          style={[
            styles.segment,
            small && styles.segmentSmall,
            index === active && styles.segmentActive,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              small && styles.segmentTextSmall,
              index === active && styles.segmentTextActive,
            ]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#0b0e14", paddingTop: 60 },
  panel: { paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { color: "#8b949e", fontSize: 12 },
  segments: {
    flexDirection: "row",
    backgroundColor: "#151b25",
    borderRadius: 10,
    padding: 3,
    alignSelf: "flex-start",
  },
  segment: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  segmentSmall: { paddingHorizontal: 8, paddingVertical: 3 },
  segmentActive: { backgroundColor: "#fbbf24" },
  segmentText: { color: "#e6edf3", fontSize: 14 },
  segmentTextSmall: { fontSize: 12 },
  segmentTextActive: { color: "#0b0e14", fontWeight: "600" },
  hint: { color: "#8b949e", fontSize: 13, paddingVertical: 8 },
  stats: { flexDirection: "row", gap: 16 },
  stat: { minWidth: 72 },
  statValue: {
    color: "#e6edf3",
    fontSize: 20,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  statLabel: { color: "#8b949e", fontSize: 11 },
});
