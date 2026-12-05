// Serverless proxy for the Claude API.
//
// The browser sends ids and text: { mode, channel, audience, message,
// extra, issues }. This function builds the system prompt from
// src/voice.config.js and calls Claude with the key from the server
// environment. The key never reaches the browser, and the endpoint can't
// be used as a general-purpose Claude proxy because the caller doesn't
// control the prompt.
//
// Environment:
//   ANTHROPIC_API_KEY   required
//   ANTHROPIC_MODEL     optional, defaults to DEFAULT_MODEL below
//   ANTHROPIC_BASE_URL  optional, for an API gateway. Defaults to
//                       https://api.anthropic.com
//   STUDIO_ACCESS_CODE  optional. When set, requests must send the same
//                       value in the x-studio-code header.

import { timingSafeEqual } from "node:crypto";
import { buildSystemPrompt, tokenBudget, LIMITS } from "../src/prompt.js";

const DEFAULT_MODEL = "claude-sonnet-5-5";

function codeMatches(given, expected) {
  const a = Buffer.from(String(given || ""));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY is not set on the server. See the README." });
  }

  const accessCode = process.env.STUDIO_ACCESS_CODE;
  if (accessCode && !codeMatches(req.headers?.["x-studio-code"], accessCode)) {
    return res.status(401).json({ error: "Access code required.", needsCode: true });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Request body is not valid JSON." });
    }
  }
  const { mode, channel, audience, message, extra, issues } = body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Nothing to work on. The message is empty." });
  }
  if (message.length > LIMITS.message) {
    return res.status(413).json({ error: `Input is too long. The limit is ${LIMITS.message} characters.` });
  }

  let system;
  try {
    system = buildSystemPrompt({ mode, channel, audience, extra, issues: Array.isArray(issues) ? issues : [] });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }

  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const base = (process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/+$/, "");

  try {
    const upstream = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: tokenBudget({ mode, channel }),
        system,
        messages: [{ role: "user", content: message }],
      }),
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const detail = data?.error?.message || `status ${upstream.status}`;
      return res.status(upstream.status).json({ error: `Claude API error: ${detail}` });
    }

    const text = (data?.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    return res.status(200).json({
      text,
      model: data?.model || model,
      stopReason: data?.stop_reason || null,
      usage: data?.usage
        ? { input: data.usage.input_tokens, output: data.usage.output_tokens }
        : null,
    });
  } catch (e) {
    return res.status(502).json({ error: `Could not reach the Claude API: ${e.message}` });
  }
}
