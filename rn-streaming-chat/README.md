# rn-streaming-chat

Video: [Почему AI-чат на React Native дёргается — и 3 правки, которые это чинят](https://youtu.be/ApRQdza091U)

Why an AI chat in React Native stutters on a stream of tokens — and three small fixes.

The same recorded answer plays into four versions of one chat. Each version differs from the previous one by a few lines:

| Step | File | What changes |
|---|---|---|
| 0 | [`src/chat/0-naive.tsx`](src/chat/0-naive.tsx) | a new messages array on every token, `renderItem` inline — every row re-renders |
| 1 | [`src/chat/1-memo.tsx`](src/chat/1-memo.tsx) | the row in `memo`, `renderItem` in `useCallback` — only the last message re-renders |
| 2 | [`src/chat/2-batch.tsx`](src/chat/2-batch.tsx) | tokens collect in a ref and reach state in a batch every 50 ms |
| 3 | [`src/chat/3-markdown.tsx`](src/chat/3-markdown.tsx) | finished paragraphs are memoized blocks; only the tail is parsed again |

[`src/examples/memo-props.tsx`](src/examples/memo-props.tsx) shows why `memo` does nothing when props are created inline.

## Run

```bash
npm install
npx expo start
```

Pick a step at the top, press «Отправить». The panel shows the numbers of the last run:

- row renders — every render of a chat row (the counter under each message);
- JS fps — frames of the JS thread per second, on average over the answer and in the slowest second, counted with `requestAnimationFrame` (the same number Perf Monitor shows as JS);
- parse — time spent parsing markdown with [react-native-marked](https://github.com/gmsgowtham/react-native-marked), the same library in every step.

They work in a release build too, where React DevTools are off. Measure there: dev mode is much slower.

```bash
npx expo run:ios --configuration Release
```

`react-native-marked` takes the React key of every element from a counter inside its `Renderer`, and the counter is never reset between parses. With one renderer per component every paragraph gets a new key on every update, and React recreates all of their native `Text` views — on the main thread. `src/chat/shared.tsx` creates a fresh `Renderer` for each new text, so the keys stay the same.

React Compiler is off on purpose: with it, step 1 happens automatically and the difference between steps 0 and 1 disappears.

## The answer

The chat plays a recording through `replayText` from [llm-stream-test](https://github.com/AlexRixten/llm-stream-test): chunks arrive with the server's own timing, no network and no API key. `recordings/answer.json` is a real model answer: about 2,000 words in 34 markdown blocks, 1,596 chunks over 20 seconds, with the server's timing kept. `recordings/mock.json` is a short synthetic one.
