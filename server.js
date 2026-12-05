// Self-hosted server: serves the built app from dist/ and runs the same
// /api/generate handler the serverless deploy uses. No dependencies.
//
//   npm run build && npm start
//
// Reads ANTHROPIC_API_KEY and the other settings from the environment
// (npm start also loads .env.local if it exists).

import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import handler from "./api/generate.js";

const DIST = resolve("dist");
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 256 * 1024;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

function sendJson(res, status, obj) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
}

function api(req, res) {
  const chunks = [];
  let size = 0;
  req.on("data", (c) => {
    size += c.length;
    if (size > MAX_BODY) {
      sendJson(res, 413, { error: "Request is too large." });
      req.destroy();
      return;
    }
    chunks.push(c);
  });
  req.on("end", async () => {
    if (res.writableEnded) return;
    let status = 200;
    try {
      await handler(
        { method: req.method, headers: req.headers, body: Buffer.concat(chunks).toString("utf8") },
        {
          status(code) {
            status = code;
            return this;
          },
          json(obj) {
            sendJson(res, status, obj);
          },
        }
      );
    } catch (e) {
      sendJson(res, 500, { error: `Server error: ${e.message}` });
    }
  });
}

async function staticFile(pathname, res) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    rel = "/";
  }
  let file = resolve(join(DIST, rel));
  if (file !== DIST && !file.startsWith(DIST + sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  if (file === DIST || !extname(file)) file = join(DIST, "index.html");
  try {
    const data = await readFile(file);
    const hashed = file.includes(`${sep}assets${sep}`);
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname === "/api/generate") return api(req, res);
    if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
    return staticFile(pathname, res);
  })
  .listen(PORT, () => {
    console.log(`Content Studio running at http://localhost:${PORT}`);
    if (!process.env.ANTHROPIC_API_KEY) console.warn("Warning: ANTHROPIC_API_KEY is not set. Runs will fail until it is.");
    if (!process.env.STUDIO_ACCESS_CODE) console.warn("Note: STUDIO_ACCESS_CODE is not set. Anyone who can reach this server can spend your API credits.");
  });
