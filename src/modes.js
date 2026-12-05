// Modes: what the studio can do. Each mode has UI copy, a token budget,
// and the task instruction the server appends to the voice rules.
//
// `gated: true` means the output is a draft, so the browser runs the
// gate checks on it. Diagnostic modes (audit, angle, claims) aren't
// drafts and skip the gates.

export const CHANGELOG_MARKER = "===CHANGE LOG===";

export const MODES = [
  {
    id: "generate",
    label: "Generate",
    glyph: "✦",
    desc: "Raw notes or a topic in, a finished draft out.",
    inputLabel: "Notes or topic",
    placeholder:
      "Paste raw notes, a rant, a transcript, a clipped article. Don't tidy it. The studio finds the argument first, then writes.",
    gated: true,
    maxTokens: 2500,
    task: `Write new content from the notes or topic in the user message.
Before drafting, find the single sharpest argument and state it to yourself in one sentence without the word "and". Lead with it.
Follow the channel structure.
Keep every number, quote, and named fact from the notes exactly as given. Never invent a statistic, a source, or a quote. Where a claim needs a source the notes don't supply, write [SOURCE NEEDED] right after it so the gap stays visible.
Output the finished piece only. No preamble and no notes about what you did.`,
  },
  {
    id: "edit",
    label: "Voice edit",
    glyph: "◈",
    desc: "A draft in, the same draft in voice, with a change log.",
    inputLabel: "Draft to edit",
    placeholder: "Paste the draft. You get it back in voice, with a log of what changed and why.",
    gated: true,
    maxTokens: 3000,
    task: `Rewrite the draft in the user message so it follows the voice and style rules.
Fix every violation. Tighten the sentence, not the claim: keep the author's argument and every fact as written. If an edit changes what the draft asserts, mark it inline with [EDITOR NOTE: what changed and why].
Output the full edited draft first. Then, on its own line, write exactly:
${CHANGELOG_MARKER}
Then list the most significant changes, one line each, as "type: what changed".`,
  },
  {
    id: "repurpose",
    label: "Repurpose",
    glyph: "⟳",
    desc: "Finished content in, rebuilt for the selected channel.",
    inputLabel: "Source content",
    placeholder: "Paste the finished piece. Pick the target channel and audience on the left.",
    gated: true,
    maxTokens: 2500,
    task: `Rebuild the content in the user message for the channel and audience above.
Don't shorten or reformat it. Find the one argument in the source that works for this channel's reader and build the new piece around that. Leave the rest of the source behind.
Don't mention the source piece unless the extra context asks you to.
Keep every fact exactly as the source states it. Add none.
Output the finished piece only.`,
  },
  {
    id: "audit",
    label: "Voice audit",
    glyph: "◎",
    desc: "A draft in, a score and line-level failures out.",
    inputLabel: "Draft to audit",
    placeholder: "Paste the draft. You get a score out of 10, the failures quoted from your text, and the fixes in priority order.",
    gated: false,
    maxTokens: 1500,
    task: `Audit the draft in the user message against the voice and style rules. Don't rewrite it.
Use exactly this format:

SCORE: N/10

VOICE FAILURES
- failure type: "the exact text from the draft" (what's wrong, in a few words)

TOP FIXES
1. The highest-impact fix first. Five at most.

Quote every failure from the draft. Be direct. Don't soften the diagnosis and don't pad it with praise.`,
  },
  {
    id: "angle",
    label: "Find the angle",
    glyph: "⌖",
    desc: "Messy notes in, the one sharpest argument out.",
    inputLabel: "Raw notes",
    placeholder: "Paste the notes. The messier the better. You get one angle, not a menu.",
    gated: false,
    maxTokens: 800,
    task: `Read everything in the user message and surface the single sharpest argument in it. The writer may not have found it yet. Give one angle, not options.
Use exactly this format:

THE ANGLE
One sentence. The sharpest version of the argument.

WHY THIS ONE
Two or three sentences on what this angle does that the others in the notes don't.

LEAD SENTENCE
The opening sentence of the piece, written in voice.`,
  },
  {
    id: "claims",
    label: "Claims check",
    glyph: "▤",
    desc: "A draft in, a ledger of every claim that needs a receipt.",
    inputLabel: "Draft to check",
    placeholder: "Paste the draft. You get a ledger of every checkable claim and whether the draft backs it up.",
    gated: false,
    maxTokens: 2000,
    task: `Build a claims ledger for the draft in the user message.
List every checkable claim: statistics, dates, named facts, quotes, causal claims, and superlatives.
For each one give:
- the claim, quoted from the draft
- kind: observation, first-hand, or checkable fact
- status: SOURCED (the draft itself cites a source), NEEDS SOURCE, or OPINION (fine as stated if it reads as the writer's view)

You are not fact-checking. Don't verify claims and don't supply sources from memory. Only report what the draft does and doesn't back up.
End with the counts by status and the three claims that carry the most risk if they're wrong.`,
  },
  {
    id: "headlines",
    label: "Headline lab",
    glyph: "❡",
    desc: "A piece in, ranked headline options out.",
    inputLabel: "Piece or angle",
    placeholder: "Paste the piece, or just its angle. You get eight options across different angles, with the strongest flagged.",
    gated: false,
    maxTokens: 800,
    task: `Write eight headline options for the piece or angle in the user message, fitted to the channel above (a subject line for a newsletter, a first line for LinkedIn, a title for an article).
Spread them across different angles: outcome, problem, contrarian, curiosity, specificity, and stakes. Eight rewordings of one idea is a failure.
Sentence case. Every option must be something the piece delivers on. The style rules and the forbidden list apply to headlines too.
Format each as: N. headline (angle)
Then: STRONGEST: N, with one line on why.`,
  },
  {
    id: "hook",
    label: "Hook tester",
    glyph: "↯",
    desc: "An opening line in, a diagnosis and three stronger ones out.",
    inputLabel: "Opening line or paragraph",
    placeholder: "Paste the opener. Add the topic in extra context if the piece isn't written yet.",
    gated: false,
    maxTokens: 800,
    task: `Diagnose the opening in the user message. Does it stop a reader who is scrolling? Name the specific reason it does or doesn't.
Then write three stronger openers, each using a different pattern: pattern declaration, counterintuitive claim, specific scene or consequence, direct stake, or named specific. No opener may promise something the piece can't deliver.
Use exactly this format:

ORIGINAL: "the opener"
DIAGNOSIS: one or two sentences.

STRONGER OPTIONS
1. "opener" (pattern)
2. "opener" (pattern)
3. "opener" (pattern)`,
  },
  {
    id: "series",
    label: "Series planner",
    glyph: "⋮",
    desc: "A theme in, a sequenced arc of pieces out.",
    inputLabel: "Theme or pillar topic",
    placeholder: "Describe the theme and where you want a reader to end up after the whole series.",
    gated: false,
    maxTokens: 1500,
    task: `Plan a series of three to six pieces on the theme in the user message. A series escalates: each piece earns the next one. The same topic cut into parts is not a series.
Each piece must stand alone and must also move the arc forward. If the series still works without a piece, cut that piece.
Use exactly this format:

ARC: the through-line, in one line.
DESTINATION: what the reader has by the end.

1. Working title
   Argument: one sentence.
   Channel: where it runs.
   Hands off by: how it sets up the next piece.

SEQUENCING NOTE: order, cadence, or dependencies.`,
  },
];

// Internal mode used by the "Fix flagged issues" button. Not shown in the UI.
export const FIX_MODE = {
  id: "fix",
  label: "Fix pass",
  gated: true,
  maxTokens: 3000,
  task: `The draft in the user message failed the gate checks listed under FLAGGED ISSUES below.
Revise the draft to clear every flagged issue. Change nothing else: keep the argument, the facts, the structure, and every sentence that isn't part of a flagged issue.
Output the revised draft only. No preamble and no change log.`,
};

export const getMode = (id) => (id === FIX_MODE.id ? FIX_MODE : MODES.find((m) => m.id === id));
