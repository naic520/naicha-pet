"use strict";

// Tiny CDP client used only for local verification of the running pet window.
// Usage: node scripts/cdp-eval.js <port> <expression-file-or-inline-js> [screenshot.png]

const fs = require("node:fs");

async function main() {
  const port = Number(process.argv[2] || 9333);
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = pages.find((p) => p.type === "page");
  if (!page) throw new Error("No page target");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send("Runtime.enable");
  await send("Page.enable");

  let expr = process.argv[3] || "1+1";
  if (fs.existsSync(expr)) expr = fs.readFileSync(expr, "utf8");
  const evaluation = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (evaluation.exceptionDetails) {
    console.error("Evaluation exception:", JSON.stringify(evaluation.exceptionDetails, null, 2));
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify(evaluation.result.value, null, 2));
  }
  if (process.argv[4]) {
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, fromSurface: true });
    fs.writeFileSync(process.argv[4], Buffer.from(shot.data, "base64"));
    console.log("screenshot:", process.argv[4]);
  }
  ws.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
