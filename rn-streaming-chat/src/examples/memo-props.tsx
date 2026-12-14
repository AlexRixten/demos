// Пример для seg07: memo не спасает, если пропсы создаются в разметке.
import { memo, useCallback } from "react";
import { StyleSheet, Text, type StyleProp, type TextStyle } from "react-native";

type Props = { style: StyleProp<TextStyle>; onPress: () => void };

const Message = memo(function Message({ style, onPress }: Props) {
  return (
    <Text style={style} onPress={onPress}>
      Ответ
    </Text>
  );
});

// Было: объект стиля и функция новые на каждый рендер — memo бесполезен.
export function Before({ select }: { select: () => void }) {
  return <Message style={{ color: "#e6edf3" }} onPress={() => select()} />;
}

// Стало: стиль вынесен в StyleSheet, колбэк — в useCallback.
const styles = StyleSheet.create({ message: { color: "#e6edf3" } });

export function After({ select }: { select: () => void }) {
  const onPress = useCallback(() => select(), [select]);
  return <Message style={styles.message} onPress={onPress} />;
}
