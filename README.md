# demos

Stands (demo projects) from videos of the [@alex-dione](https://youtube.com/@alex-dione) channel — MCP servers, LLM streaming, React Native + AI.

Each folder is a self-contained project from a specific video: `npm install` → `npm run dev`.

| Video | Stand | What it shows |
|---|---|---|
| [Streaming structured output: what changed in 2 years?](https://www.youtube.com/watch?v=CS6eq7h0nTk) | [structured-streaming/partial-json-ui](structured-streaming/partial-json-ui) | a card assembling field-by-field right during generation: mock streamer, `@streamparser/json`, "wait for the whole JSON" vs "render as it arrives" |
| [Модель, которая не пишет текст — Jev на практике](https://youtu.be/Mapl0SfcRVo) | [jev-system-one/triage](jev-system-one/triage) | live ticket triage on a local System One model (open-weights laya): probability bars, confidence-gated routing (assign vs human review) with a threshold slider, and a DEMO_BUG mode where team codes instead of descriptions break confidence |
| [Диффузионная LLM: 1000+ токенов в секунду (Mercury 2.5)](https://www.youtube.com/watch?v=WZqNiQGI1c0) | [diffusion-llm](diffusion-llm) | two streams side by side: OpenAI deltas (`buffer += chunk`) vs diffusing full states (`buffer = chunk`), per-char denoise highlight, a "draft staircase" bug panel (concat instead of replace) — offline mock or live Mercury via dev-proxy |
| [Почему AI-чат на React Native дёргается — и 3 правки, которые это чинят](https://youtu.be/ApRQdza091U) | [rn-streaming-chat](rn-streaming-chat) | one recorded LLM answer played into four versions of a chat: naive → `memo` → batched tokens → markdown parsed only for the new text; row-render counter, JS fps and markdown parse time per run |
