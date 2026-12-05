import { useEffect, useMemo, useState } from "react";
import {
  PROFILE,
  VOICE_TRAITS,
  STYLE_RULES,
  FORBIDDEN,
  AI_TELLS,
  CHANNELS,
  AUDIENCES,
  PRINCIPLES,
} from "./voice.config.js";
import { MODES, FIX_MODE, getMode } from "./modes.js";
import { runGates, splitOutput, findMatches, findFlags, countWords } from "./gates.js";

const STORE = "wkcs.v2";
const HISTORY_LIMIT = 20;
const NEXT_STEPS = ["audit", "claims", "headlines"];
const LENGTH_CHECKED = ["generate", "repurpose"];
const DRAFT_INPUT = ["edit", "audit", "claims", "repurpose", "hook"];

// Browser storage can be missing or blocked. The studio works without it.
function load(key, fallback) {
  try {
    const raw = localStorage.getItem(`${STORE}.${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(`${STORE}.${key}`, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

const labelOf = (list, id) => list.find((x) => x.id === id)?.label || id;

export default function ContentStudio() {
  const saved = useMemo(() => load("settings", {}), []);
  const [tab, setTab] = useState("studio");
  const [mode, setMode] = useState(MODES.some((m) => m.id === saved.mode) ? saved.mode : "generate");
  const [channel, setChannel] = useState(CHANNELS.some((c) => c.id === saved.channel) ? saved.channel : CHANNELS[0].id);
  const [audience, setAudience] = useState(AUDIENCES.some((a) => a.id === saved.audience) ? saved.audience : AUDIENCES[0].id);
  const [input, setInput] = useState("");
  const [extra, setExtra] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState(() => load("history", []));
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);

  useEffect(() => save("settings", { mode, channel, audience }), [mode, channel, audience]);
  useEffect(() => save("history", history), [history]);

  const activeMode = getMode(mode);
  const inputWords = countWords(input);
  const inputHits = useMemo(
    () => (DRAFT_INPUT.includes(mode) && input.trim() ? findMatches(input, FORBIDDEN) : []),
    [input, mode]
  );

  const parsed = useMemo(() => (result ? splitOutput(result.text) : null), [result]);
  const gates = useMemo(
    () =>
      result?.gated && parsed?.draft
        ? runGates(parsed.draft, { channelId: result.channel, checkLength: result.checkLength })
        : null,
    [result, parsed]
  );
  const flags = useMemo(() => (parsed ? findFlags(parsed.draft) : []), [parsed]);
  const openIssues = gates ? gates.checks.filter((c) => c.status !== "pass") : [];

  async function call(payload) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json", ...(code ? { "x-studio-code": code } : {}) },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && data.needsCode) {
        setNeedsCode(true);
        setError(code ? "That access code didn't match." : "This studio needs an access code.");
        return null;
      }
      if (!res.ok) {
        setError(data.error || `Request failed with status ${res.status}.`);
        return null;
      }
      if (!data.text) {
        setError("The model returned an empty response. Try again.");
        return null;
      }
      return data;
    } catch {
      setError("Couldn't reach /api/generate. Check that the server is running.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  function record(next, source) {
    setResult(next);
    setHistory((prev) =>
      [{ ...next, input: source.slice(0, 20000), at: Date.now() }, ...prev].slice(0, HISTORY_LIMIT)
    );
  }

  async function run() {
    if (!input.trim() || loading) return;
    const data = await call({ mode, channel, audience, message: input, extra });
    if (!data) return;
    record(
      {
        text: data.text,
        mode,
        channel,
        audience,
        gated: activeMode.gated,
        checkLength: LENGTH_CHECKED.includes(mode),
        usage: data.usage,
        model: data.model,
        stopReason: data.stopReason,
      },
      input
    );
  }

  async function fix() {
    if (!parsed?.draft || !openIssues.length || loading) return;
    const data = await call({
      mode: FIX_MODE.id,
      channel: result.channel,
      audience: result.audience,
      message: parsed.draft,
      issues: openIssues.map((c) => c.issue),
    });
    if (!data) return;
    record({ ...result, text: data.text, mode: FIX_MODE.id, usage: data.usage, model: data.model, stopReason: data.stopReason }, parsed.draft);
  }

  function sendTo(nextMode) {
    setInput(parsed.draft);
    setMode(nextMode);
    setChannel(result.channel);
    setAudience(result.audience);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(parsed.draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  function download() {
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([parsed.draft + "\n"], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${result.mode}-${result.channel}-${stamp}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function restore(item) {
    const { input: source, at, ...rest } = item;
    setResult(rest);
    setInput(source || "");
    if (MODES.some((m) => m.id === item.mode)) setMode(item.mode);
    setChannel(item.channel);
    setAudience(item.audience);
    setTab("studio");
  }

  function onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run();
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="mark">{PROFILE.initials}</span>
          <span className="brand-name">Content Studio</span>
        </div>
        <nav className="tabs" aria-label="Sections">
          {["studio", "voice", "history"].map((t) => (
            <button key={t} className="tab" aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {t}
              {t === "history" && history.length > 0 && <span className="count">{history.length}</span>}
            </button>
          ))}
        </nav>
      </header>

      {tab === "studio" && (
        <main className="studio">
          <aside className="rail">
            <section>
              <h2 className="eyebrow">Mode</h2>
              <div className="stack">
                {MODES.map((m) => (
                  <button key={m.id} className="mode" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
                    <span className="glyph" aria-hidden="true">{m.glyph}</span>
                    <span>
                      <span className="mode-label">{m.label}</span>
                      {mode === m.id && <span className="mode-desc">{m.desc}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h2 className="eyebrow">Channel</h2>
              <div className="chips">
                {CHANNELS.map((c) => (
                  <button key={c.id} className="chip" aria-pressed={channel === c.id} onClick={() => setChannel(c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h2 className="eyebrow">Audience</h2>
              <div className="chips">
                {AUDIENCES.map((a) => (
                  <button key={a.id} className="chip" aria-pressed={audience === a.id} onClick={() => setAudience(a.id)}>
                    {a.label}
                  </button>
                ))}
              </div>
            </section>
          </aside>

          <section className="pane" aria-label="Input">
            <div className="pane-head">
              <label className="eyebrow" htmlFor="input">{activeMode.inputLabel}</label>
              <span className="meta">
                {inputWords} words
                {(input || extra) && (
                  <button className="link" onClick={() => { setInput(""); setExtra(""); }}>Clear</button>
                )}
              </span>
            </div>
            {inputHits.length > 0 && (
              <div className="notice notice-warn">
                Forbidden in this draft: {inputHits.map((h) => h.term).join(", ")}
              </div>
            )}
            <textarea
              id="input"
              className="input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={activeMode.placeholder}
              spellCheck="true"
            />
            <details className="extra">
              <summary>Extra context</summary>
              <textarea
                className="input input-small"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                placeholder="A word count, an angle to take, a sample of the voice to match, anything the draft should account for."
                aria-label="Extra context"
              />
            </details>
            {needsCode && (
              <div className="code-row">
                <label htmlFor="code">Access code</label>
                <input id="code" type="password" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
              </div>
            )}
            <div className="pane-foot">
              <button className="run" onClick={run} disabled={loading || !input.trim()}>
                {loading ? "Working…" : `Run ${activeMode.label.toLowerCase()}`}
              </button>
              <span className="meta">
                {labelOf(CHANNELS, channel)} · {labelOf(AUDIENCES, audience)}
              </span>
            </div>
          </section>

          <section className="pane" aria-label="Output" aria-live="polite">
            <div className="pane-head">
              <h2 className="eyebrow">
                Output
                {result && <span className="meta"> · {getMode(result.mode)?.label} · {labelOf(CHANNELS, result.channel)}</span>}
              </h2>
              {parsed && (
                <span className="meta">
                  {countWords(parsed.draft)} words
                  <button className="link" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
                  <button className="link" onClick={download}>Download .md</button>
                </span>
              )}
            </div>

            {error && <div className="notice notice-fail" role="alert">{error}</div>}

            <div className="output">
              {loading && <p className="working">Working in voice…</p>}
              {!loading && !parsed && (
                <ul className="principles">
                  {PRINCIPLES.map((p) => <li key={p}>{p}</li>)}
                </ul>
              )}
              {!loading && parsed && (
                <>
                  {result.stopReason === "max_tokens" && (
                    <div className="notice notice-warn">The output hit the token limit and may be cut off.</div>
                  )}
                  {flags.length > 0 && (
                    <div className="notice notice-warn">
                      {flags.length} open flag{flags.length === 1 ? "" : "s"} in this draft ([SOURCE NEEDED] or [EDITOR NOTE]). Resolve before publishing.
                    </div>
                  )}
                  <div className={result.gated ? "prose" : "report"}>{parsed.draft}</div>
                  {parsed.changelog && (
                    <details className="changelog" open>
                      <summary>Change log</summary>
                      <div className="report">{parsed.changelog}</div>
                    </details>
                  )}
                </>
              )}
            </div>

            {!loading && gates && (
              <div className="gates">
                <div className="gates-head">
                  <h3 className="eyebrow">Gate check</h3>
                  <span className="meta">
                    <span className="s-pass">{gates.passed} pass</span>
                    {gates.warned > 0 && <span className="s-warn"> · {gates.warned} warn</span>}
                    {gates.failed > 0 && <span className="s-fail"> · {gates.failed} fail</span>}
                  </span>
                </div>
                <ul className="checks">
                  {gates.checks.map((c) => (
                    <li key={c.id} className={`check s-${c.status}`}>
                      <span className="dot" aria-hidden="true" />
                      <span className="check-label">{c.label}</span>
                      <span className="check-detail">{c.detail}</span>
                      <span className="sr-only">{c.status}</span>
                    </li>
                  ))}
                </ul>
                {openIssues.length > 0 && (
                  <button className="ghost" onClick={fix} disabled={loading}>
                    Fix {openIssues.length} flagged issue{openIssues.length === 1 ? "" : "s"}
                  </button>
                )}
              </div>
            )}

            {!loading && parsed && result.gated && (
              <div className="pane-foot">
                <span className="meta">Send draft to</span>
                {NEXT_STEPS.map((id) => (
                  <button key={id} className="ghost" onClick={() => sendTo(id)}>{getMode(id).label}</button>
                ))}
                {result.usage && (
                  <span className="meta usage">{result.usage.input} in · {result.usage.output} out · {result.model}</span>
                )}
              </div>
            )}
          </section>
        </main>
      )}

      {tab === "voice" && (
        <main className="page">
          <h1>{PROFILE.name}</h1>
          <p className="lede">{PROFILE.title}. {PROFILE.location}.</p>
          <p className="links">
            {PROFILE.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>
            ))}
          </p>

          <div className="cols">
            <section>
              <h2 className="eyebrow">Voice</h2>
              <ul className="rules">{VOICE_TRAITS.map((v) => <li key={v}>{v}</li>)}</ul>
              <h2 className="eyebrow">Style rules</h2>
              <ul className="rules">{STYLE_RULES.map((v) => <li key={v}>{v}</li>)}</ul>
            </section>
            <section>
              <h2 className="eyebrow">Forbidden</h2>
              <div className="tags">{FORBIDDEN.map((f) => <span key={f.term} className="tag tag-fail">{f.term}</span>)}</div>
              <h2 className="eyebrow">AI tells the gate catches</h2>
              <div className="tags">{AI_TELLS.map((t) => <span key={t.term} className="tag">{t.term}</span>)}</div>
            </section>
          </div>

          <h2 className="eyebrow">Channels</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Channel</th><th>Words</th><th>Structure</th></tr></thead>
              <tbody>
                {CHANNELS.map((c) => (
                  <tr key={c.id}><td>{c.label}</td><td className="num">{c.words[0]} to {c.words[1]}</td><td>{c.guide}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="eyebrow">Audiences</h2>
          <div className="table-wrap">
            <table>
              <tbody>
                {AUDIENCES.map((a) => (<tr key={a.id}><td>{a.label}</td><td>{a.register}</td></tr>))}
              </tbody>
            </table>
          </div>

          <h2 className="eyebrow">Principles</h2>
          <ol className="rules">{PRINCIPLES.map((p) => <li key={p}>{p}</li>)}</ol>

          <p className="foot-note">
            Everything on this page comes from <code>src/voice.config.js</code>. The server builds prompts from it and the gate check reads the same file.
          </p>
        </main>
      )}

      {tab === "history" && (
        <main className="page">
          <h1>History</h1>
          <p className="lede">
            The last {HISTORY_LIMIT} runs, kept in this browser only.
            {history.length > 0 && <button className="link" onClick={() => setHistory([])}>Clear history</button>}
          </p>
          {history.length === 0 && <p className="empty">Nothing yet. Run something in the studio.</p>}
          <ul className="history">
            {history.map((h) => (
              <li key={h.at}>
                <button className="history-item" onClick={() => restore(h)}>
                  <span className="history-meta">
                    <strong>{getMode(h.mode)?.label}</strong> · {labelOf(CHANNELS, h.channel)} · {labelOf(AUDIENCES, h.audience)}
                    <time>{new Date(h.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
                  </span>
                  <span className="history-snippet">{(h.input || "").slice(0, 160)}</span>
                </button>
              </li>
            ))}
          </ul>
        </main>
      )}
    </div>
  );
}
