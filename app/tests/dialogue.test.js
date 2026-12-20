"use strict";

const assert = require("node:assert/strict");
const { cleanDialogueText, createDialogueServer } = require("../src/dialogue-server");

assert.deepEqual(cleanDialogueText("  你好\n呀  "), { text: "你好 呀" });
assert.ok(cleanDialogueText("").error);
assert.ok(cleanDialogueText(undefined).error);
assert.ok(cleanDialogueText("x".repeat(281)).error);
assert.equal(cleanDialogueText("好".repeat(280)).text.length, 280);

(async () => {
  const said = [];
  const server = createDialogueServer({
    port: 0,
    getStatus: () => ({ version: "test", state: { character: "naic" }, visible: true, dialogueOpen: false }),
    getMessages: (after) => ({ messages: after < 2 ? [{ id: 2, role: "user", text: "在吗？" }] : [], next: Math.max(after, 2) }),
    onSay: (message) => { said.push(message); return { id: 42 }; },
  });
  const { host, port } = await server.start();
  assert.equal(host, "127.0.0.1");
  const base = `http://127.0.0.1:${port}`;
  try {
    let response = await fetch(`${base}/status`);
    assert.equal(response.status, 200);
    let body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.app, "naicha-pet");
    assert.equal(body.version, "test");

    response = await fetch(`${base}/say`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "  今天也辛苦啦。\n", duration: 500 }),
    });
    assert.equal(response.status, 202);
    body = await response.json();
    assert.equal(body.text, "今天也辛苦啦。");
    assert.equal(body.duration, 1200);
    assert.equal(body.id, 42);
    assert.deepEqual(said, [{ text: "今天也辛苦啦。", duration: 1200 }]);

    response = await fetch(`${base}/messages?after=0`);
    assert.equal(response.status, 200);
    body = await response.json();
    assert.deepEqual(body.messages, [{ id: 2, role: "user", text: "在吗？" }]);
    assert.equal(body.next, 2);
    response = await fetch(`${base}/messages?after=2`);
    body = await response.json();
    assert.deepEqual(body.messages, []);
    assert.equal(body.next, 2);
    response = await fetch(`${base}/messages?after=-1`);
    assert.equal(response.status, 400);

    response = await fetch(`${base}/say`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
    assert.equal(response.status, 400);
    response = await fetch(`${base}/say`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "  " }) });
    assert.equal(response.status, 400);
    response = await fetch(`${base}/say`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "x".repeat(281) }) });
    assert.equal(response.status, 400);
    response = await fetch(`${base}/say`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "hello" });
    assert.equal(response.status, 415);
    response = await fetch(`${base}/say`);
    assert.equal(response.status, 405);
    response = await fetch(`${base}/say`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "a".repeat(9000) }) });
    assert.equal(response.status, 413);
    response = await fetch(`${base}/nope`);
    assert.equal(response.status, 404);
    assert.equal(said.length, 1);
    console.log("dialogue.test.js: all assertions passed");
  } finally {
    await server.stop();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
