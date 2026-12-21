"use strict";

const assert = require("node:assert/strict");
const {
  PERSONAS,
  toChatMessages,
  sanitizeModelText,
  disguiseReplyIsSafe,
  fallbackLine,
  requestQwenReply,
} = require("../src/qwen-bridge");

assert.deepEqual(Object.keys(PERSONAS), ["milk", "naic", "disguise"]);
assert.match(PERSONAS.milk.prompt, /奶茶/);
assert.match(PERSONAS.naic.prompt, /记账|记一笔/);
assert.match(PERSONAS.disguise.prompt, /结巴/);
assert.match(PERSONAS.milk.prompt, /实龄七岁/);
assert.match(PERSONAS.milk.prompt, /护符/);
assert.match(PERSONAS.milk.prompt, /奶油/);
assert.match(PERSONAS.naic.prompt, /不是怕自己受伤，而是怕自己伤到对方/);
assert.match(PERSONAS.naic.prompt, /她是我……想成为的样子/);
assert.match(PERSONAS.disguise.prompt, /从头到尾都是 naic，不是奶茶/);
assert.match(PERSONAS.disguise.prompt, /避免被对方发现/);
assert.match(PERSONAS.disguise.prompt, /视角、判断、记忆和戒备都属于 naic/);

const messages = toChatMessages("milk", [
  { role: "user", text: "我回来啦" },
  { role: "pet", text: "欢迎回来呀！" },
  { role: "system", text: "should be ignored" },
]);
assert.equal(messages[0].role, "system");
assert.deepEqual(messages.slice(1), [
  { role: "user", content: "我回来啦" },
  { role: "assistant", content: "欢迎回来呀！" },
]);
assert.equal(toChatMessages("disguise", messages).length, 1);
const bondMessages = toChatMessages("milk", [{ role: "user", text: "在吗" }], { label: "熟悉", points: 12, level: 2 });
assert.match(bondMessages[0].content, /关系阶段：熟悉（羁绊值 12\/100/);

assert.equal(sanitizeModelText("<think>internal</think>奶茶： 你好\n呀”"), "你好 呀");
assert.equal(sanitizeModelText("“今天也辛苦啦。”"), "今天也辛苦啦。");
assert.equal(Array.from(sanitizeModelText("好".repeat(200))).length, 120);
assert.equal(disguiseReplyIsSafe("我、我回来啦……你、你还好吗？"), true);
assert.equal(disguiseReplyIsSafe("奶茶回来啦。"), false);
assert.equal(disguiseReplyIsSafe("我只是在练习语气。"), false);
assert.equal(disguiseReplyIsSafe("我只是在模仿她。"), false);
assert.equal(disguiseReplyIsSafe("我回来啦。"), false);
assert.ok(fallbackLine("disguise").includes("、"));
assert.ok(fallbackLine("naic").length > 0);

(async () => {
  let captured = null;
  const okFetch = async (url, options) => {
    captured = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ message: { content: "欢迎回来呀！" }, eval_count: 12, total_duration: 500000000 }) };
  };
  const result = await requestQwenReply({
    character: "milk",
    history: [{ role: "user", text: "我回来啦" }],
    model: "qwen-test",
    endpoint: "http://127.0.0.1:19999/api/chat",
    fetchImpl: okFetch,
  });
  assert.equal(captured.url, "http://127.0.0.1:19999/api/chat");
  assert.equal(captured.body.model, "qwen-test");
  assert.equal(captured.body.stream, false);
  assert.equal(captured.body.messages[0].role, "system");
  assert.equal(result.text, "欢迎回来呀！");
  assert.equal(result.valid, true);
  assert.equal(result.totalMs, 500);

  const badFetch = async () => ({ ok: false, status: 500 });
  await assert.rejects(() => requestQwenReply({ character: "milk", history: [], fetchImpl: badFetch }), /HTTP 500/);
  console.log("qwen.test.js: all assertions passed");
})().catch((error) => { console.error(error); process.exitCode = 1; });
