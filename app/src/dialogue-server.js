"use strict";

const http = require("node:http");

const DEFAULT_DIALOGUE_PORT = 17321;
const MAX_BODY_BYTES = 8192;
const MAX_TEXT_LENGTH = 280;

function cleanDialogueText(value) {
  if (typeof value !== "string") return { error: "text must be a string" };
  const text = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return { error: "text must not be empty" };
  if (Array.from(text).length > MAX_TEXT_LENGTH) return { error: `text is longer than ${MAX_TEXT_LENGTH} characters` };
  return { text };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function createDialogueServer({ port = DEFAULT_DIALOGUE_PORT, getStatus, getMessages, onSay }) {
  let server = null;
  const handler = (req, res) => {
    // Loopback only. Rejecting foreign Host headers also blocks browser DNS-rebinding pages.
    const host = String(req.headers.host || "");
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host)) {
      sendJson(res, 403, { ok: false, error: "loopback host only" });
      return;
    }
    let url;
    try {
      url = new URL(req.url, "http://127.0.0.1");
    } catch {
      sendJson(res, 400, { ok: false, error: "bad url" });
      return;
    }
    if (url.pathname === "/health" || url.pathname === "/status") {
      if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        sendJson(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      try {
        sendJson(res, 200, { ok: true, app: "naicha-pet", ...getStatus() });
      } catch {
        sendJson(res, 500, { ok: false, error: "status unavailable" });
      }
      return;
    }
    if (url.pathname === "/messages") {
      if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        sendJson(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      const rawAfter = url.searchParams.get("after");
      const after = rawAfter === null || rawAfter === "" ? 0 : Number(rawAfter);
      if (!Number.isFinite(after) || after < 0) {
        sendJson(res, 400, { ok: false, error: "after must be a non-negative number" });
        return;
      }
      try {
        const result = typeof getMessages === "function" ? getMessages(Math.floor(after)) : { messages: [], next: Math.floor(after) };
        sendJson(res, 200, { ok: true, ...result });
      } catch {
        sendJson(res, 500, { ok: false, error: "messages unavailable" });
      }
      return;
    }
    if (url.pathname === "/say") {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        sendJson(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      if (!String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
        sendJson(res, 415, { ok: false, error: "Content-Type must be application/json" });
        return;
      }
      const chunks = [];
      let bytes = 0;
      let tooLarge = false;
      req.on("data", (chunk) => {
        bytes += chunk.length;
        if (bytes > MAX_BODY_BYTES) tooLarge = true;
        else chunks.push(chunk);
      });
      req.on("end", () => {
        if (tooLarge) {
          sendJson(res, 413, { ok: false, error: `body is larger than ${MAX_BODY_BYTES} bytes` });
          return;
        }
        let body;
        try {
          body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        } catch {
          sendJson(res, 400, { ok: false, error: "invalid JSON" });
          return;
        }
        const checked = cleanDialogueText(body && body.text);
        if (checked.error) {
          sendJson(res, 400, { ok: false, error: checked.error });
          return;
        }
        const text = checked.text;
        const requested = Number(body.duration);
        const duration = Number.isFinite(requested)
          ? Math.max(1200, Math.min(15000, Math.round(requested)))
          : Math.min(12000, Math.max(2600, 2300 + Array.from(text).length * 95));
        try {
          const delivered = onSay({ text, duration });
          if (delivered === false) {
            sendJson(res, 503, { ok: false, error: "pet renderer is not available" });
            return;
          }
          sendJson(res, 202, {
            ok: true,
            accepted: true,
            text,
            duration,
            id: delivered && Number.isInteger(delivered.id) ? delivered.id : null,
          });
        } catch {
          sendJson(res, 500, { ok: false, error: "could not deliver dialogue" });
        }
      });
      return;
    }
    sendJson(res, 404, { ok: false, error: "not found" });
  };

  return {
    async start() {
      server = http.createServer(handler);
      await new Promise((resolve, reject) => {
        const onError = (error) => reject(error);
        server.once("error", onError);
        server.listen(port, "127.0.0.1", () => {
          server.removeListener("error", onError);
          resolve();
        });
      });
      return { host: "127.0.0.1", port: server.address().port };
    },
    async stop() {
      if (!server) return;
      const closing = server;
      server = null;
      await new Promise((resolve) => closing.close(() => resolve()));
    },
  };
}

module.exports = { DEFAULT_DIALOGUE_PORT, MAX_TEXT_LENGTH, MAX_BODY_BYTES, cleanDialogueText, createDialogueServer };
