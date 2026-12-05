import { test } from "node:test";
import assert from "node:assert/strict";
import { runGates, splitOutput, findMatches, findFlags, countWords } from "../src/gates.js";
import { FORBIDDEN } from "../src/voice.config.js";
import { CHANGELOG_MARKER } from "../src/modes.js";

const status = (text, id, opts) => runGates(text, opts).checks.find((c) => c.id === id)?.status;

const CLEAN = `Most AI governance programs govern nothing.

A committee forms. A principles document ships, and the org chart gets a new box with a tidy label on it.

Six months later, nobody can name who approves a model for production. The decision still happens in a chat thread that no auditor will ever find.`;

test("a clean draft passes the core gates", () => {
  const { checks, failed } = runGates(CLEAN, { channelId: "linkedin", checkLength: false });
  assert.equal(failed, 0, JSON.stringify(checks.filter((c) => c.status === "fail")));
  assert.equal(status(CLEAN, "forbidden"), "pass");
  assert.equal(status(CLEAN, "tells"), "pass");
});

test("forbidden phrases fail, including inflections", () => {
  assert.equal(status("We leveraged a robust platform to streamline work.", "forbidden"), "fail");
  const hits = findMatches("Teams are utilizing it. It's worth noting they went on a deep-dive.", FORBIDDEN);
  assert.deepEqual(hits.map((h) => h.term).sort(), ["deep dive", "it's worth noting", "utilize"]);
});

test("forbidden matching respects word boundaries", () => {
  assert.equal(status("The lever aged badly and the bust was unremarkable.", "forbidden"), "pass");
  assert.equal(status("Robustness isn't a plan.", "forbidden"), "fail");
});

test("AI tells warn at one and fail at three", () => {
  assert.equal(status("At its core, the plan is fine.", "tells"), "warn");
  assert.equal(
    status("At its core, this works. When it comes to cost, it plays a crucial role. It's a testament to the team.", "tells"),
    "fail"
  );
});

test("the contrast frame and not-just-but constructions are caught", () => {
  assert.equal(status("The problem isn't the model. It's the governance.", "tells"), "warn");
  assert.equal(status("This is not just a tooling issue, but a staffing one.", "tells"), "warn");
});

test("em dashes: one passes, two warn, four fail", () => {
  assert.equal(status("One — fine.", "dashes"), "pass");
  assert.equal(status("One — two — warn.", "dashes"), "warn");
  assert.equal(status("A — b — c — d — e.", "dashes"), "fail");
});

test("exclamation points fail", () => {
  assert.equal(status("Ship it!", "exclamation"), "fail");
});

test("a question opener fails", () => {
  assert.equal(status("Why do AI pilots stall? Nobody owns them.", "opener"), "fail");
  assert.equal(status("AI pilots stall because nobody owns them. Why would they?", "opener"), "pass");
});

test("LinkedIn posts can't open with I, other channels can", () => {
  assert.equal(status("I've seen three rollouts fail.", "opener", { channelId: "linkedin" }), "fail");
  assert.equal(status("I’ve seen three rollouts fail.", "opener", { channelId: "linkedin" }), "fail");
  assert.equal(status("I've seen three rollouts fail.", "opener", { channelId: "substack" }), "pass");
  assert.equal(status("Identity teams own this now.", "opener", { channelId: "linkedin" }), "pass");
});

test("markdown fails on plain-text channels only", () => {
  const md = "**Bold claim.**\n\n- a bullet";
  assert.equal(status(md, "plaintext", { channelId: "linkedin" }), "fail");
  assert.equal(status(md, "plaintext", { channelId: "substack" }), undefined);
});

test("long paragraphs warn", () => {
  const long = "One. Two. Three. Four. Five.";
  assert.equal(status(long, "paragraphs"), "warn");
  assert.equal(status("One. Two. Three. Four.", "paragraphs"), "pass");
});

test("uniform sentence length warns", () => {
  const flat = Array(8).fill("The team shipped the new feature today.").join(" ");
  assert.equal(status(flat, "rhythm"), "warn");
});

test("hedges warn", () => {
  assert.equal(status("It could be argued that this is arguably fine.", "hedges"), "warn");
});

test("length is checked against the channel target when asked", () => {
  assert.equal(status("Too short.", "length", { channelId: "substack" }), "warn");
  assert.equal(status("Too short.", "length", { channelId: "substack", checkLength: false }), undefined);
});

test("splitOutput separates the draft from the change log", () => {
  const out = splitOutput(`The draft.\n\n${CHANGELOG_MARKER}\n- passive: fixed one`);
  assert.equal(out.draft, "The draft.");
  assert.equal(out.changelog, "- passive: fixed one");
  assert.deepEqual(splitOutput("Just a draft."), { draft: "Just a draft.", changelog: "" });
});

test("open flags are found", () => {
  assert.equal(findFlags("Adoption rose 40% [SOURCE NEEDED]. It works [EDITOR NOTE: stronger than the original].").length, 2);
});

test("every non-passing check carries an instruction for the fix pass", () => {
  const { checks } = runGates("Why leverage this! At its core — a — b — c — it could be argued.", { channelId: "linkedin" });
  for (const c of checks.filter((c) => c.status !== "pass")) assert.ok(c.issue.length > 10, c.id);
  assert.equal(countWords("one two  three"), 3);
});
