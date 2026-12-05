import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSystemPrompt, tokenBudget, LIMITS } from "../src/prompt.js";
import { MODES, FIX_MODE } from "../src/modes.js";
import { CHANNELS, AUDIENCES, FORBIDDEN, AI_TELLS, HEDGES } from "../src/voice.config.js";

const base = { channel: "substack", audience: "exec" };

test("every mode builds a prompt for every channel and audience", () => {
  for (const m of [...MODES, FIX_MODE])
    for (const c of CHANNELS)
      for (const a of AUDIENCES) {
        const p = buildSystemPrompt({ mode: m.id, channel: c.id, audience: a.id });
        assert.ok(p.includes(c.label) && p.includes(a.label) && p.includes("TASK"));
      }
});

test("the prompt carries the forbidden list and the voice rules", () => {
  const p = buildSystemPrompt({ mode: "generate", ...base });
  assert.ok(p.includes("utilize"));
  assert.ok(p.includes("Active voice in every sentence."));
});

test("unknown ids are rejected", () => {
  assert.throws(() => buildSystemPrompt({ mode: "nope", ...base }), /Unknown mode/);
  assert.throws(() => buildSystemPrompt({ mode: "generate", channel: "fax", audience: "exec" }), /Unknown channel/);
  assert.throws(() => buildSystemPrompt({ mode: "generate", channel: "substack", audience: "x" }), /Unknown audience/);
});

test("extra context and issues are included and capped", () => {
  const p = buildSystemPrompt({
    mode: "fix",
    ...base,
    extra: "x".repeat(LIMITS.extra + 500),
    issues: [...Array(LIMITS.issues + 10).fill("Remove every exclamation point."), 42, ""],
  });
  assert.ok(p.includes("FLAGGED ISSUES"));
  assert.equal(p.match(/Remove every exclamation point\./g).length, LIMITS.issues);
  assert.ok(!p.includes("x".repeat(LIMITS.extra + 1)));
});

test("token budgets stay inside the cap, and long channels raise drafting modes only", () => {
  for (const m of [...MODES, FIX_MODE])
    for (const c of CHANNELS) assert.ok(tokenBudget({ mode: m.id, channel: c.id }) <= LIMITS.maxTokens);
  assert.equal(tokenBudget({ mode: "generate", channel: "whitepaper" }), 6000);
  assert.equal(tokenBudget({ mode: "angle", channel: "whitepaper" }), 800);
});

test("every pattern in the voice config compiles", () => {
  for (const { term, re } of [...FORBIDDEN, ...AI_TELLS, ...HEDGES]) assert.doesNotThrow(() => new RegExp(re, "gi"), term);
});

test("mode ids are unique and each has the fields the UI needs", () => {
  assert.equal(new Set(MODES.map((m) => m.id)).size, MODES.length);
  for (const m of MODES) for (const k of ["label", "glyph", "desc", "inputLabel", "placeholder", "task", "maxTokens"]) assert.ok(m[k], `${m.id}.${k}`);
});
