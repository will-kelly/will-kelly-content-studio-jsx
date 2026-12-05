// Gate checks. Plain code, no model call: every draft the studio produces
// gets run through these in the browser, so a rule in the prompt is also
// a check that can fail.
//
// These are pattern checks. They catch what a pattern can catch. They
// don't detect passive voice or judge whether an argument is any good.
// That's what the Voice audit mode and a human read are for.

import { FORBIDDEN, AI_TELLS, HEDGES, CHANNELS } from "./voice.config.js";
import { CHANGELOG_MARKER } from "./modes.js";

const rx = (source) => new RegExp(source, "gi");

export function countWords(text) {
  return (text.trim().match(/\S+/g) || []).length;
}

export function splitOutput(text) {
  const i = text.indexOf(CHANGELOG_MARKER);
  if (i === -1) return { draft: text.trim(), changelog: "" };
  return {
    draft: text.slice(0, i).trim(),
    changelog: text.slice(i + CHANGELOG_MARKER.length).trim(),
  };
}

export function splitSentences(text) {
  return (text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+["'”’)\]]*|[^.!?]+$/g) || [])
    .map((s) => s.trim())
    .filter((s) => /\w/.test(s));
}

// Body paragraphs only: skips headings, list items, and one-line labels.
export function splitParagraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#{1,6}\s|[-*•]\s|\d+[.)]\s|>)/.test(p));
}

export function findMatches(text, entries) {
  const hits = [];
  for (const { term, re } of entries) {
    const found = text.match(rx(re));
    if (found) hits.push({ term, count: found.length, sample: found[0].trim() });
  }
  return hits;
}

const total = (hits) => hits.reduce((n, h) => n + h.count, 0);
const list = (hits) => hits.map((h) => (h.count > 1 ? `${h.term} ×${h.count}` : h.term)).join(", ");

function stdev(nums) {
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length);
}

// Returns { checks, passed, failed, warned }.
// Each check: { id, label, status: "pass" | "warn" | "fail", detail, issue }
// `issue` is the plain instruction sent to the model by the fix pass.
export function runGates(text, { channelId, checkLength = true } = {}) {
  const channel = CHANNELS.find((c) => c.id === channelId);
  const checks = [];
  const add = (id, label, status, detail = "", issue = "") =>
    checks.push({ id, label, status, detail, issue: status === "pass" ? "" : issue });

  const sentences = splitSentences(text);
  const paragraphs = splitParagraphs(text);
  const words = countWords(text);

  // 1. Forbidden phrases
  const forbidden = findMatches(text, FORBIDDEN);
  add(
    "forbidden",
    "Forbidden phrases",
    forbidden.length ? "fail" : "pass",
    forbidden.length ? list(forbidden) : "None found",
    `Remove these banned words and say the specific thing instead: ${forbidden.map((h) => `"${h.sample}"`).join(", ")}.`
  );

  // 2. AI tells
  const tells = findMatches(text, AI_TELLS);
  const tellCount = total(tells);
  add(
    "tells",
    "AI writing tells",
    tellCount === 0 ? "pass" : tellCount >= 3 ? "fail" : "warn",
    tellCount ? list(tells) : "None found",
    `Rewrite these machine-writing patterns as direct statements: ${tells.map((h) => `"${h.sample}"`).join(", ")}.`
  );

  // 3. Em dashes
  const dashes = (text.match(/—/g) || []).length;
  add(
    "dashes",
    "Em dashes",
    dashes <= 1 ? "pass" : dashes <= 3 ? "warn" : "fail",
    `${dashes} used`,
    `The draft uses ${dashes} em dashes. Keep one at most and restructure the other sentences.`
  );

  // 4. Exclamation points
  const bangs = (text.match(/!/g) || []).length;
  add(
    "exclamation",
    "Exclamation points",
    bangs ? "fail" : "pass",
    bangs ? `${bangs} found` : "None found",
    "Remove every exclamation point."
  );

  // 5. Opener
  const first = sentences[0] || "";
  const opensWithQuestion = /\?["'”’)\]]*$/.test(first);
  const opensWithI = channel?.noFirstPersonOpener && /^["'“‘]?I(?:\s|[’'])/.test(text.trim());
  add(
    "opener",
    "Opener",
    opensWithQuestion || opensWithI ? "fail" : "pass",
    opensWithQuestion ? "Opens with a question" : opensWithI ? `Opens with "I"` : "Leads with a statement",
    opensWithQuestion
      ? "The piece opens with a rhetorical question. Open with the claim as a statement instead."
      : `The piece opens with "I". Open with the observation or the claim instead.`
  );

  // 6. Plain text for channels that show markdown as literal characters
  if (channel?.plainText) {
    const md = /(\*\*|__|^#{1,6}\s|^\s*[-*]\s|\[[^\]]+\]\([^)]+\))/m.test(text);
    add(
      "plaintext",
      "Plain text",
      md ? "fail" : "pass",
      md ? "Markdown found" : "No markdown",
      `${channel.label} shows markdown as literal characters. Remove all markdown: no bold, headings, bullets, or link syntax.`
    );
  }

  // 7. Paragraph length
  const long = paragraphs.filter((p) => splitSentences(p).length > 4).length;
  add(
    "paragraphs",
    "Paragraph length",
    long ? "warn" : "pass",
    long ? `${long} over four sentences` : "All four sentences or fewer",
    `${long} paragraph${long === 1 ? " runs" : "s run"} past four sentences. Break ${long === 1 ? "it" : "them"} up.`
  );

  // 8. Sentence rhythm
  if (sentences.length >= 6) {
    const spread = stdev(sentences.map(countWords));
    add(
      "rhythm",
      "Sentence rhythm",
      spread < 4 ? "warn" : "pass",
      spread < 4 ? "Sentences are close to uniform length" : "Lengths vary",
      "Sentence lengths are nearly uniform. Vary them: make the key points short and let the supporting sentences run longer."
    );
  }

  // 9. Hedges
  const hedges = findMatches(text, HEDGES);
  add(
    "hedges",
    "Hedging",
    hedges.length ? "warn" : "pass",
    hedges.length ? list(hedges) : "None found",
    `Cut these hedges and make the call: ${hedges.map((h) => `"${h.sample}"`).join(", ")}.`
  );

  // 10. Reflexive three-item lists
  const triads = (text.match(/\b[\w’'-]+, [\w’' -]{1,30}, (?:and|or) [\w’'-]+/g) || []).length;
  const triadLimit = Math.max(2, Math.round(words / 250));
  add(
    "triads",
    "Three-item lists",
    triads > triadLimit ? "warn" : "pass",
    `${triads} found`,
    `The draft uses ${triads} three-item lists. Keep the ones that are real lists and rewrite the rest.`
  );

  // 11. Length against the channel target
  if (channel && checkLength) {
    const [min, max] = channel.words;
    const off = words < min * 0.85 || words > max * 1.15;
    add(
      "length",
      "Length",
      off ? "warn" : "pass",
      `${words} words (target ${min} to ${max})`,
      `The draft runs ${words} words. The target for ${channel.label} is ${min} to ${max}.`
    );
  }

  const count = (s) => checks.filter((c) => c.status === s).length;
  return { checks, words, passed: count("pass"), warned: count("warn"), failed: count("fail") };
}

// Visible placeholders the draft still carries, such as [SOURCE NEEDED].
export function findFlags(text) {
  return text.match(/\[(?:SOURCE NEEDED|EDITOR NOTE)[^\]]*\]/g) || [];
}
