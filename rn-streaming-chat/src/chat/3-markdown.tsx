// Шаг 3. Готовые абзацы больше не меняются: режем текст по пустой строке,
// готовые куски рендерим в memo, заново разбираем только хвост.
import { memo, useCallback, useRef } from "react";
import { FlatList } from "react-native";
import { useStream } from "../stream";
import { useBatchedText } from "./2-batch";
import {
  type Message,
  initial,
  replaceTail,
  Bubble,
  Markdown,
  RenderTick,
  ChatScreen,
} from "./shared";

// Пустая строка внутри блока кода — не граница: там не режем.
export function splitBlocks(text: string) {
  const ready: string[] = [];
  let current = "";
  let inCode = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) inCode = !inCode;
    if (line === "" && !inCode && current !== "") {
      ready.push(current + "\n");
      current = "";
    } else {
      current += current === "" ? line : "\n" + line;
    }
  }
  return { ready, tail: current };
}

const Block = memo(function Block({ text }: { text: string }) {
  return <Markdown text={text} />;
});

function StreamingMarkdown({ text }: { text: string }) {
  const { ready, tail } = splitBlocks(text);
  return (
    <>
      {ready.map((block, index) => (
        <Block key={index} text={block} />
      ))}
      <Markdown text={tail} />
    </>
  );
}

const MessageRow = memo(function MessageRow({ message }: { message: Message }) {
  return (
    <Bubble from={message.from}>
      <StreamingMarkdown text={message.text} />
      <RenderTick />
    </Bubble>
  );
});

export default function Chat() {
  const { buffer, text, setText } = useBatchedText();
  const push = useCallback((token: string) => {
    buffer.current += token;
  }, []);
  const reset = useCallback(() => {
    buffer.current = "";
    setText("");
  }, []);
  const finish = useCallback(() => setText(buffer.current), []);
  const send = useStream(push, reset, finish);
  const messages = replaceTail(initial, text);
  const renderItem = useCallback(
    ({ item }: { item: Message }) => <MessageRow message={item} />,
    [],
  );
  const list = useRef<FlatList<Message>>(null);
  return (
    <ChatScreen send={send}>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(message) => message.id}
        renderItem={renderItem}
        onContentSizeChange={() => list.current?.scrollToEnd()}
      />
    </ChatScreen>
  );
}
