// Общее для четырёх вариантов чата: сообщения, пузырь, счётчик рендеров,
// markdown и экран с полем ввода. Варианты отличаются только тем,
// как они обновляют состояние и рендерят строки.
import {
  Children,
  Fragment,
  isValidElement,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from "react";
import { Renderer, useMarkdown, type useMarkdownHookOptions } from "react-native-marked";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";
import { countParse, countRowRender } from "../stats";
import { history } from "./history";

// from — кто написал: пользователь или модель. От этого зависит только вид пузыря.
export type Message = { id: string; from: "user" | "bot"; text: string };
export type RowProps = { message: Message };

export const question = "Как сон влияет на здоровье взрослого человека?";

// Последние две строки — вопрос и ответ, которые сейчас идут. До первой
// отправки обе пустые и не видны.
export const initial: Message[] = [
  ...history,
  { id: "question", from: "user", text: "" },
  { id: "answer", from: "bot", text: "" },
];

// Отправка: вопрос из поля ввода встаёт на место текущего вопроса.
// Ответ всегда один — запись ответа модели на вопрос про сон, поэтому
// пустое поле отправляет этот вопрос. Шаги чата ничего об этом не знают:
// они, как и раньше, берут initial при сбросе.
export function ask(text: string) {
  const index = initial.length - 2;
  initial[index] = { ...initial[index], text: text.trim() || question };
}

export const noop = () => {};

export function replaceTail(messages: Message[], text: string): Message[] {
  return messages.map((message, index) =>
    index === messages.length - 1 ? { ...message, text } : message,
  );
}

export function appendTail(messages: Message[], token: string): Message[] {
  const last = messages[messages.length - 1];
  return replaceTail(messages, last.text + token);
}

// Сколько раз отрендерилась эта строка. Число видно в кадре.
export function RenderTick() {
  const count = useRef(0);
  count.current += 1;
  countRowRender();
  return <Text style={styles.tick}>рендеров: {count.current}</Text>;
}

export function Bubble({
  from,
  children,
}: {
  from: Message["from"];
  children: ReactNode;
}) {
  // Пустое сообщение (вопрос и ответ до первой отправки) не показываем.
  const content = Children.toArray(children)[0];
  if (isValidElement<{ text?: string }>(content) && content.props.text === "") {
    return null;
  }
  return (
    <View style={[styles.bubble, from === "user" ? styles.user : styles.bot]}>
      {children}
    </View>
  );
}

// Markdown через библиотеку react-native-marked: парсер marked в JS-потоке.
// На каждый вызов разбирает весь переданный текст.
const markdownOptions: useMarkdownHookOptions = {
  colorScheme: "dark",
  styles: {
    text: { color: "#e6edf3", fontSize: 16, lineHeight: 22 },
    paragraph: { paddingVertical: 4 },
    h1: { color: "#e6edf3", fontSize: 22, lineHeight: 30 },
    h2: { color: "#e6edf3", fontSize: 19, lineHeight: 26 },
    strong: { fontWeight: "bold" },
  },
};

export function Markdown({ text }: { text: string }) {
  const start = performance.now();
  // Ключи элементов react-native-marked берёт из счётчика внутри Renderer,
  // и счётчик не сбрасывается между разборами. С одним Renderer на компонент
  // у всех абзацев на каждое обновление новые ключи, и React пересоздаёт
  // их нативные Text заново — это нагружает главный поток. Свежий Renderer
  // на каждый новый текст даёт те же ключи, что и в прошлый раз.
  const renderer = useMemo(() => new Renderer(), [text]);
  const options = useMemo(() => ({ ...markdownOptions, renderer }), [renderer]);
  const elements = useMarkdown(text, options);
  countParse(performance.now() - start);
  return (
    <View>
      {elements.map((element, index) => (
        <Fragment key={index}>{element}</Fragment>
      ))}
    </View>
  );
}

export function ChatScreen({
  children,
  send,
}: {
  children: ReactNode;
  send: () => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <View style={styles.screen}>
      {children}
      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Сообщение"
          placeholderTextColor="#8b949e"
        />
        <Button
          title="Отправить"
          onPress={() => {
            ask(draft);
            setDraft("");
            send();
          }}
        />
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0b0e14", paddingHorizontal: 16 },
  bubble: { borderRadius: 16, padding: 14, marginBottom: 10 },
  // Вопрос пользователя — справа, синий, узкий. Ответ модели — слева, на всю ширину.
  user: {
    alignSelf: "flex-end",
    maxWidth: "80%",
    backgroundColor: "#1f4f8f",
    borderBottomRightRadius: 4,
  },
  bot: {
    alignSelf: "stretch",
    backgroundColor: "#151b25",
    borderBottomLeftRadius: 4,
  },
  tick: { color: "#8b949e", fontSize: 12, marginTop: 6 },
  composer: { flexDirection: "row", paddingVertical: 12, gap: 8 },
  input: {
    flex: 1,
    color: "#e6edf3",
    borderColor: "#8b949e",
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
});
