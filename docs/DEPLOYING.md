# Deploying

The studio is a static build plus one server function. The function holds your API key and builds the prompt. Wherever you host it, the key goes in the host's environment, never in the code.

## Settings

| Variable | Required | What it does |
|----------|----------|--------------|
| `ANTHROPIC_API_KEY` | Yes | Your Claude API key |
| `STUDIO_ACCESS_CODE` | On any public deploy | Visitors must enter this before a run goes through |
| `ANTHROPIC_MODEL` | No | Overrides the default model, `claude-sonnet-5-5` |
| `ANTHROPIC_BASE_URL` | No | Sends requests to an API gateway instead of `api.anthropic.com` |
| `PORT` | No | Port for `server.js`. Defaults to 3000 |

## Set the access code

Every run bills your key. A deployed studio with no access code is a free writing tool for whoever finds the address, paid for by you.

Set `STUDIO_ACCESS_CODE` to any phrase. The first run from a new browser gets a 401, the studio shows an access code field, and the visitor types the phrase. The server compares it in constant time.

This is a shared passphrase. It keeps strangers out. It doesn't give you per-person accounts or usage limits, so for a team of any size put the studio behind your host's access control or your SSO proxy as well.

## Vercel

```bash
npm i -g vercel
vercel
vercel env add ANTHROPIC_API_KEY
vercel env add STUDIO_ACCESS_CODE
vercel --prod
```

Vercel builds the app with `npm run build` and deploys `api/generate.js` as a function. `vercel.json` asks for a 120-second function limit because long formats take a while without streaming. Check that your plan allows it, and lower the number if it doesn't.

## Any Node host

```bash
npm ci
npm run build
ANTHROPIC_API_KEY=... STUDIO_ACCESS_CODE=... npm start
```

`server.js` serves `dist/` and the API from one process. It has no runtime dependencies, so the host needs Node 22 and these paths from the repo: `dist/`, `api/`, `src/`, `server.js`, and `package.json`.

`npm start` also reads `.env.local` if the file exists, which is handy on a VM. On a platform with its own environment settings (Render, Fly.io, Railway, a container), set the variables there and skip the file.

Put it behind HTTPS. The access code travels in a request header, and without TLS it travels in the clear.

## Other serverless hosts

`api/generate.js` exports one function that takes `(req, res)`:

- it reads `req.method`, `req.headers`, and `req.body` (a parsed object or a JSON string)
- it answers with `res.status(code).json(object)`

Netlify Functions, Cloudflare Workers, and AWS Lambda use different signatures, so wrap the handler in a small adapter for your host. `vite.config.js` and `server.js` each contain a working adapter of about ten lines you can copy from. The handler imports `node:crypto`, so a Workers deploy needs Node compatibility turned on.

## What's been tested

The dev server, the production build, and `server.js` are tested in this repo: unit tests cover the handler, and the full flow (generate, gate check, fix pass, history) was driven in a browser against a stand-in API. The Vercel path follows Vercel's standard layout for a Vite app with an `api/` folder. Run one real request after your first deploy to confirm the key and the function limit are set.
