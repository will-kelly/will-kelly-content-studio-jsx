# Changelog

## 2.0.0

A rebuild around one idea: the voice rules should be checked in code, not only requested in a prompt.

### Added

- Four new modes: claims check, headline lab, hook tester, and series planner. Nine in total.
- Gate check: eleven coded checks run in the browser on every draft.
- Fix pass: sends a draft back with only its flagged issues.
- `[SOURCE NEEDED]` flags in generated drafts wherever a claim lacks a source.
- Chaining from any draft into a voice audit, claims check, or the headline lab.
- History that survives a reload, markdown download, and token counts per run.
- Optional access code for public deployments.
- `server.js` for self-hosting with no runtime dependencies.
- 32 tests and a CI workflow.

### Changed

- The voice moved out of the component into `src/voice.config.js`.
- The server now builds the system prompt. The browser sends ids and text only.
- Channels now match the current publishing mix: Substack, LinkedIn, Medium, The New Stack, white paper, tech brief, and marketing one-pager.
- The forbidden list and style rules match the current voice standard, and banned words are matched by pattern so inflections get caught.
- Default model is `claude-sonnet-5-5`, set with `ANTHROPIC_MODEL`.
- Styles moved to `src/styles.css`. The layout stacks on small screens.

### Fixed

- The dev server now loads `.env.local` for the API handler. In 1.0 the key in that file never reached the handler.

## 1.0.0

First packaged version: five modes in a single component, with a serverless proxy for the API key.
