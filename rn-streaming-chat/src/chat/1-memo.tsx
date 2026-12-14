// Шаг 1. Готовые сообщения не перерисовываются: строка в memo,
// renderItem — стабильная функция в useCallback.
import { memo, useCallback, useRef, useState } from "react";
import { FlatList } from "react-native";
import { useStream } from "../stream";
import {
  type Message,
  initial,
  appendTail,
  Bubble,
  Markdown,
  RenderTick,
  ChatScreen,
  noop,
} from "./shared";

const MessageRow = memo(function MessageRow({ message }: { message: Message }) {
  return (
    <Bubble from={message.from}>
      <Markdown text={message.text} />
      <RenderTick />
    </Bubble>
  );
});

export default function Chat() {
  const [messages, setMessages] = useState(initial);
  const push = useCallback((token: string) => {
    setMessages((messages) => appendTail(messages, token));
  }, []);
  const reset = useCallback(() => setMessages(initial), []);
  const send = useStream(push, reset, noop);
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
