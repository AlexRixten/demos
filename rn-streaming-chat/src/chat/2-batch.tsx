// Шаг 2. Токены копятся в ref, а в состояние уходят пачкой раз в 50 мс.
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { FlatList } from "react-native";
import { useStream } from "../stream";
import {
  type Message,
  initial,
  replaceTail,
  Bubble,
  Markdown,
  RenderTick,
  ChatScreen,
} from "./shared";

export const batch = { interval: 50 };

export function useBatchedText() {
  const buffer = useRef("");
  const [text, setText] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setText(buffer.current), batch.interval);
    return () => clearInterval(timer);
  }, []);
  return { buffer, text, setText };
}

const MessageRow = memo(function MessageRow({ message }: { message: Message }) {
  return (
    <Bubble from={message.from}>
      <Markdown text={message.text} />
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
