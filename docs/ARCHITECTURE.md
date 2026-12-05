# Architecture

Four ideas hold the design together.

## 1. One source for the voice

`src/voice.config.js` is plain data: traits, rules, patterns, channels, audiences. Two consumers read it.

- `src/prompt.js` turns it into a system prompt, on the server.
- `src/gates.js` turns it into checks, in the browser.

A banned word is a single entry with a display term and a pattern. The prompt lists the term and the gate matches the pattern, so a rule can't exist in one place and be missing from the other.

## 2. The server builds the prompt

The browser sends this and nothing more:

```json
{ "mode": "generate", "channel": "linkedin", "audience": "exec", "message": "…", "extra": "…" }
```

`api/generate.js` validates the ids, assembles the prompt with `buildSystemPrompt()`, sets the token budget with `tokenBudget()`, and calls the Claude API with the key from the environment. If a caller adds a `system` field of their own, the handler ignores it. A test covers that.

Two reasons for this shape. The key stays on the server. And a public deployment only ever runs the studio's own tasks, because the caller chooses from a list instead of writing the instructions.

The prompt also tells the model to treat the user message as material to work on, so a pasted draft that contains instructions gets edited, not obeyed. That reduces prompt injection through pasted text. It doesn't eliminate it, which is one more reason to set an access code.

## 3. Gates run in code

After a drafting mode returns, the browser splits off the change log (if the mode produced one) and runs `runGates()` on the draft. Each check returns a status, a detail line for the interface, and an `issue` string.

The fix pass collects the `issue` strings from every check that didn't pass and sends them back with the draft under a `fix` mode. The task tells the model to clear those issues and change nothing else. Then the gates run again on the result.

So the loop is: draft, check in code, repair only what failed, check again. The model never grades its own work.

Drafting modes are `gated: true` in `src/modes.js`. Diagnostic modes (audit, angle, claims, headlines, hook, series) produce reports, so they skip the gates.

## 4. No backend state

There's no database and there are no accounts. Settings and the last 20 runs live in the browser's `localStorage`, wrapped so the studio still works when storage is blocked. The server keeps nothing and logs no content.

## Request flow

1. You pick a mode, channel, and audience, and paste text.
2. The browser posts the ids and text to `/api/generate`.
3. The handler checks the method, the key, the access code, and the input size.
4. It builds the prompt and calls `POST /v1/messages`.
5. It returns `{ text, model, stopReason, usage }`.
6. The browser shows the draft, runs the gates, and saves the run to history.

## Three ways the handler runs

| Where | How |
|-------|-----|
| `npm run dev` | A Vite plugin in `vite.config.js` loads `.env.local` and mounts the handler at `/api/generate` |
| `npm start` | `server.js` serves `dist/` and mounts the same handler |
| Vercel | The `api/` folder deploys as a function |

All three call the same file, so local behavior matches production.

## Tests

`npm test` runs Node's built-in test runner. No test framework to install.

- `tests/gates.test.js`: each gate, including inflections, word boundaries, and curly apostrophes
- `tests/prompt.test.js`: every mode builds for every channel and audience, caps hold, every pattern compiles
- `tests/api.test.js`: the handler against a stubbed `fetch`, covering validation, the access code, model override, and error pass-through

## Where to extend

| You want | Touch |
|----------|-------|
| A new mode | `src/modes.js` |
| A new channel, audience, or banned phrase | `src/voice.config.js` |
| A new gate | `runGates()` in `src/gates.js` |
| Streaming | `api/generate.js` (set `stream: true`, relay the events) and `call()` in `ContentStudio.jsx` |
| Server-side history | A store behind `record()` in `ContentStudio.jsx` |
| Real accounts | Your host's auth in front of `/api/generate` |
