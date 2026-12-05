# Customizing

The studio reads its voice from one file, `src/voice.config.js`. The server builds prompts from it, the browser runs gate checks from it, and the Voice tab displays it. Change the file and all three change together.

Save the file while `npm run dev` is running and the studio reloads.

## The short version

Open `src/voice.config.js` and replace these, in order:

1. `PROFILE`: who is writing, their beat, and their readers
2. `VOICE_TRAITS`: what the voice does
3. `STYLE_RULES`: sentence-level rules
4. `FORBIDDEN`: the words you ban
5. `CHANNELS` and `AUDIENCES`: where you publish and who reads it

Then run `npm test`. One test compiles every pattern in the file and another builds a prompt for every combination of mode, channel, and audience, so a typo shows up there first.

## Profile

`name`, `title`, `beat`, and `reader` go into the first line of every prompt. `initials` shows in the header. `links` show on the Voice tab.

## Voice traits and style rules

Both lists go into every prompt word for word, so write them as instructions a writer could follow. "Make the call. Take a position instead of hedging it." gives the model something to do. "Confident" doesn't.

Four to seven traits is the useful range. Past that they blur together.

A style rule in this list is a request to the model. If you want it enforced, add a gate check for it too (see below).

## Forbidden phrases

```js
{ term: "streamline", re: "\\bstreamlin(?:e|es|ed|ing)\\b" }
```

`term` is what the interface and the prompt show. `re` is a regular expression source, matched without regard to case. Writing it as a pattern lets one entry catch every inflection, and the `\\b` word boundaries keep "unlock" from matching inside another word.

For a plain word, this is enough:

```js
{ term: "synergy", re: "\\bsynerg(?:y|ies)\\b" }
```

Any match fails the gate.

## AI tells and hedges

`AI_TELLS` and `HEDGES` use the same shape as `FORBIDDEN`. Tells warn at one or two matches and fail at three. Hedges only warn.

Add the phrases you keep catching in your own drafts. This list ages: models change their habits, and a phrase that marked machine writing a year ago may be gone while a new one has taken its place.

## Channels

```js
{
  id: "brief",
  label: "Tech brief",
  words: [400, 700],
  guide: "Decision support for an executive. Problem, named directly. ...",
}
```

- `words` is the target range. The length gate warns when a draft lands more than 15 percent outside it.
- `guide` is the structure the prompt asks for. Be specific about order and about what the channel forbids.
- `plainText: true` adds a gate that fails on markdown. Use it for platforms that show markdown as literal characters.
- `noFirstPersonOpener: true` fails a draft that opens with "I".
- `maxTokens` raises the output budget for long formats. The server caps it at 8,192.

## Audiences

`register` tells the model how to write for that reader. A job title alone doesn't change the writing. What the reader cares about and what they've already heard does.

## Adding a mode

Modes live in `src/modes.js`. Add an object to `MODES`:

```js
{
  id: "pullquotes",
  label: "Pull quotes",
  glyph: "❝",
  desc: "A piece in, five quotable lines out.",
  inputLabel: "Finished piece",
  placeholder: "Paste the piece.",
  gated: false,
  maxTokens: 600,
  task: `Pull the five most quotable lines from the piece in the user message. Quote them exactly.`,
}
```

The sidebar, the server, and the tests pick it up from the array. Set `gated: true` only if the output is a draft that should pass the gate check.

## Adding a gate check

Checks live in `runGates()` in `src/gates.js`. Each one calls `add(id, label, status, detail, issue)`:

- `status` is `"pass"`, `"warn"`, or `"fail"`
- `detail` is what the interface shows
- `issue` is the instruction the fix pass sends to the model, so write it as something a writer could act on

Add a test for it in `tests/gates.test.js`.

## Changing the look

Colors and fonts are CSS variables at the top of `src/styles.css`. The accent is `--accent`. The two typefaces load from Google Fonts in `index.html`.

## A note before you publish your fork

Your voice config is readable by anyone who can see the repo. If your banned-phrase list or channel playbooks are something you'd rather keep to yourself, keep the fork private or trim the config before you push.
