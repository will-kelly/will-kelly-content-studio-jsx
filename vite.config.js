import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Runs api/generate.js inside the dev server, so the browser calls
// /api/generate locally the same way it does in production.
//
// Vite doesn't put .env values into process.env for server code, so this
// plugin loads them (all of them, not just VITE_ ones) before the handler
// runs. None of these values reach the client bundle.
function localApi(env) {
  return {
    name: "local-api",
    configureServer(server) {
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) process.env[k] = v;
      }

      server.middlewares.use("/api/generate", (req, res) => {
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", async () => {
          const send = (status, obj) => {
            res.statusCode = status;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(obj));
          };
          try {
            const { default: handler } = await server.ssrLoadModule("/api/generate.js");
            let status = 200;
            await handler(
              { method: req.method, headers: req.headers, body: Buffer.concat(chunks).toString("utf8") },
              {
                status(code) {
                  status = code;
                  return this;
                },
                json(obj) {
                  send(status, obj);
                },
              }
            );
          } catch (e) {
            send(500, { error: `Local API failed: ${e.message}` });
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi(loadEnv(mode, process.cwd(), ""))],
}));
