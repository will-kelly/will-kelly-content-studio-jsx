# Will Kelly Content Studio

A writing studio for enterprise tech content that treats voice as a set of checks a draft can fail. It runs on the Claude API. One config file holds the voice, the server builds every prompt from that file, and the browser runs gate checks against the same file after every draft.

![The studio: modes on the left, raw notes in the middle, a draft and its gate check on the right](docs/screenshot.png)

*A sample run. The gate check caught a banned word and a second em dash, and the fix button sends only those two issues back for repair.*

## Why I built it

Most brand voice guides fail for the same reason. The rules live in a document, the drafting happens somewhere else, and nothing connects the two. A model that's told to avoid a phrase will still use it now and then, and nobody notices until it's published.

So this studio puts the rules in one place and uses them twice. The prompt reads them before drafting. A plain-code gate check reads them again after, and it doesn't take the model's word for anything. When a draft fails, you see which rule it broke and you can send it back with only those issues attached.

It also holds claims to the same standard as style. Drafts carry a visible `[SOURCE NEEDED]` flag wherever a claim lacks a receipt, and a claims check mode builds a ledger of everything in a draft that someone could ask you to prove.

## What it does

| Mode | In | Out |
|------|----|-----|
| Generate | Raw notes or a topic | A finished draft for the channel you picked |
| Voice edit | A draft | The same draft in voice, with a change log |
| Repurpose | A finished piece | A rebuild for a different channel and reader |
| Voice audit | A draft | A score out of 10, failures quoted from your text, and fixes in order |
| Find the angle | Messy notes | The one sharpest argument, and a lead sentence |
| Claims check | A draft | A ledger of every checkable claim and whether the draft backs it up |
| Headline lab | A piece or an angle | Eight options across different angles, strongest flagged |
| Hook tester | An opening line | A diagnosis and three stronger openers |
| Series planner | A theme | A sequenced arc of three to six pieces |

Seven channels (Substack, LinkedIn, Medium, The New Stack, white paper, tech brief, and marketing one-pager) and four audiences each carry their own structure and register into the prompt.

Around the modes:

- **Gate check.** Every draft gets checked in the browser. No second model call.
- **Fix pass.** One click sends the draft back with only the flagged issues. Nothing else changes.
- **Chaining.** Send any draft straight into a voice audit, a claims check, or the headline lab.
- **History.** The last 20 runs, stored in your browser, restorable with a click.
- **Export.** Copy the draft or download it as markdown.
- **Token count.** Each run shows input tokens, output tokens, and the model that answered.

## The gate check

These run in code against every draft:

| Check | Fails or warns when |
|-------|---------------------|
| Forbidden phrases | Any banned word appears, in any inflection |
| AI writing tells | Stock machine phrasing shows up (warns at one, fails at three) |
| Em dashes | More than one (warns), more than three (fails) |
| Exclamation points | Any |
| Opener | The piece opens with a question, or a LinkedIn post opens with "I" |
| Plain text | Markdown appears in a channel that shows it as literal characters |
| Paragraph length | A paragraph runs past four sentences |
| Sentence rhythm | Sentences are close to uniform length |
| Hedging | "It could be argued" and its relatives |
| Three-item lists | More of them than the word count justifies |
| Length | The draft lands outside the channel's target range |

These are pattern checks, and they catch what patterns can catch. They don't detect passive voice and they can't tell you whether the argument holds up. The voice audit mode and your own read cover that.

## Quick start

You need Node.js 22 or later and a [Claude API key](https://console.anthropic.com).

```bash
git clone https://github.com/will-kelly/will-kelly-content-studio.git
cd will-kelly-content-studio
npm install

cp .env.example .env.local
# open .env.local and paste your ANTHROPIC_API_KEY

npm run dev
```

Open the address Vite prints, usually `http://localhost:5173`. Press Cmd+Enter or Ctrl+Enter in the input box to run.

```bash
npm test        # 32 tests: gates, prompt assembly, and the API handler
npm run build   # production build into dist/
npm start       # serve the build and the API from one Node process
```

## Deploy

Two paths, both covered in [docs/DEPLOYING.md](docs/DEPLOYING.md):

- **Vercel.** Run `vercel`, then set `ANTHROPIC_API_KEY` in the project's environment variables. The `api/` folder deploys as a function.
- **Any Node host.** Run `npm run build && npm start`. `server.js` serves the app and the API with no runtime dependencies.

Set `STUDIO_ACCESS_CODE` on anything public. Without it, anyone with the address can spend your API credits.

## How it's built

```
Browser                          Server                         Claude API
───────                          ──────                         ──────────
ContentStudio.jsx
  sends ids + text  ──POST──▶  api/generate.js
  { mode, channel,               builds the system prompt   ──▶  /v1/messages
    audience, message }          from voice.config.js
                                 holds the API key
  runs gates.js on  ◀──────────  returns { text, usage }    ◀──
  the draft, using
  voice.config.js
```

The browser never sends a prompt. It sends a mode id, a channel id, an audience id, and your text, and the server assembles the prompt. That keeps the API key off the client, and it means a public deployment can't be used as an open Claude endpoint.

| File | Job |
|------|-----|
| `src/voice.config.js` | The voice: traits, style rules, banned phrases, AI tells, channels, audiences |
| `src/modes.js` | The nine modes and their task instructions |
| `src/prompt.js` | Assembles the system prompt on the server |
| `src/gates.js` | The gate checks |
| `src/ContentStudio.jsx` | The interface |
| `api/generate.js` | The API handler |
| `server.js` | Self-hosting server |

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Make it yours

Fork it and edit `src/voice.config.js`. The prompt, the gate check, and the Voice tab all read from that one file, so they stay in step. [docs/CUSTOMIZING.md](docs/CUSTOMIZING.md) walks through each section, including how to add a mode or a channel.

## Known limits

- Responses don't stream. A white paper can take a minute or more to come back.
- History lives in one browser. Clear your site data and it's gone.
- The claims check reports what a draft does and doesn't source. It doesn't verify facts.
- The model defaults to `claude-sonnet-5-5`. Set `ANTHROPIC_MODEL` to change it, and check the [Claude docs](https://docs.claude.com) for current model names.

## About

I'm Will Kelly, a technical content strategist focused on AI enablement, based in Northern Virginia. I work on content operations, documentation debt, AI readiness, and Claude-powered content pipelines for enterprise and federal IT.

More work samples: [github.com/will-kelly](https://github.com/will-kelly). Writing: [Substack](https://willkelly.substack.com) and [Medium](https://willkelly.medium.com).

## License

MIT. See [LICENSE](LICENSE).
