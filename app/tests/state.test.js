"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  CHARACTERS,
  FORM_ORDER,
  SIZES,
  DEFAULT_STATE,
  BOND_MAX,
  BOND_DAILY_CAP,
  normalizeState,
  normalizeBond,
  bondInfo,
  addBond,
  currentExpression,
  nextExpression,
  toggleCharacter,
  stateForRenderer,
  characterCatalog,
} = require("../src/state");

// Defaults and validation.
assert.deepEqual(normalizeState(undefined), DEFAULT_STATE);
assert.deepEqual(normalizeState({ character: "nope", expression: 99, size: 999, topmost: "no" }), {
  character: "milk",
  expression: 0,
  size: 220,
  topmost: true,
  dock: "bottom",
});
const saved = normalizeState({ character: "naic", expression: 2, size: 320, topmost: false, dock: "free", position: { x: 123.4, y: 50.6 }, junk: 1 });
assert.deepEqual(saved, { character: "naic", expression: 2, size: 220, topmost: false, dock: "free", position: { x: 123, y: 51 } });
assert.equal(normalizeState({ size: 260 }).size, 220);
assert.equal(normalizeState({ size: 320 }).size, 220);
assert.equal("junk" in saved, false);
assert.equal(normalizeState({ dock: "nowhere" }).dock, "bottom");

// Expression cycling walks the current form only and wraps.
assert.deepEqual(nextExpression({ character: "milk", expression: 0 }), { ...normalizeState({}), expression: 1 });
assert.deepEqual(nextExpression({ character: "milk", expression: 2 }), { ...normalizeState({}), expression: 0 });
const naic = normalizeState({ character: "naic", expression: 1, size: 220, topmost: false });
assert.equal(nextExpression(naic).character, "naic");
assert.equal(nextExpression(naic).expression, 2);
assert.equal(nextExpression({ ...naic, expression: 2 }).expression, 0);
assert.equal(nextExpression({ character: "milk", expression: 2 }).character, "milk");

// Hotkey form toggle: milk ⇄ naic keep parallel slots, then a standalone disguise form, then milk.
assert.deepEqual(toggleCharacter({ character: "milk", expression: 0 }), { ...normalizeState({}), character: "naic" });
assert.equal(toggleCharacter({ character: "milk", expression: 1 }).character, "naic");
assert.equal(toggleCharacter({ character: "milk", expression: 1 }).expression, 1);
assert.equal(toggleCharacter({ character: "naic", expression: 2 }).character, "disguise");
assert.equal(toggleCharacter({ character: "naic", expression: 2 }).expression, 0);
assert.equal(toggleCharacter({ character: "naic", expression: 0 }).expression, 0);
assert.equal(toggleCharacter({ character: "disguise", expression: 0 }).character, "milk");
assert.equal(toggleCharacter({ character: "disguise", expression: 0 }).expression, 0);
assert.equal(nextExpression({ character: "disguise", expression: 0 }).expression, 0);
assert.equal(normalizeState({ character: "disguise", expression: 2 }).expression, 0);

// Renderer data never leaks saved position.
assert.deepEqual(Object.keys(stateForRenderer(saved)).sort(), ["character", "dock", "expression", "size", "topmost"]);
assert.equal(stateForRenderer(saved).dock, "free");

// Catalog has seven expression frames (including the standalone disguise maid) plus two blinks.
const catalog = characterCatalog();
assert.deepEqual(catalog.map((x) => x.id), FORM_ORDER);
assert.deepEqual(FORM_ORDER, ["milk", "naic", "disguise"]);
assert.deepEqual(SIZES, [220]);
const files = catalog.flatMap((form) => form.expressions.map((x) => x.file));
assert.equal(files.length, 7);
const blinkFiles = catalog.map((form) => form.blinkFile).filter(Boolean);
assert.deepEqual(blinkFiles, ["milk_blink.png", "naic_blink.png", "naic_disguise_blink.png"]);
for (const file of blinkFiles) {
  assert.ok(fs.existsSync(path.join(__dirname, "..", "src", "assets", "frames", file)), `missing blink frame: ${file}`);
  assert.ok(fs.statSync(path.join(__dirname, "..", "src", "assets", "frames", file)).size > 100 * 1024, `blink frame too small: ${file}`);
}
for (const form of catalog) {
  if (form.id === "disguise") {
    assert.equal(form.seatedFile, "naic_disguise_seated.png");
    assert.equal(form.blinkFile, "naic_disguise_blink.png");
    assert.equal(form.expressions.length, 1);
    assert.equal(form.expressions[0].file, "naic_disguise.png");
    assert.deepEqual(form.gazeLeftFile, "naic_disguise_gaze_left.png");
    assert.deepEqual(form.gazeRightFile, "naic_disguise_gaze_right.png");
  }
  for (const field of ["seatedFile", "seatedBlinkFile"]) {
    const file = form[field];
    assert.ok(file, `missing ${field} for ${form.id}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", "src", "assets", "frames", file)), `missing seated frame: ${file}`);
    assert.ok(fs.statSync(path.join(__dirname, "..", "src", "assets", "frames", file)).size > 100 * 1024, `seated frame too small: ${file}`);
  }
  for (const field of ["gazeLeftFile", "gazeRightFile", "seatedGazeLeftFile", "seatedGazeRightFile"]) {
    const file = form[field];
    assert.ok(file, `missing ${field} for ${form.id}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", "src", "assets", "frames", file)), `missing gaze frame: ${file}`);
    assert.ok(fs.statSync(path.join(__dirname, "..", "src", "assets", "frames", file)).size > 100 * 1024, `gaze frame too small: ${file}`);
  }
}
for (const file of files) {
  assert.ok(fs.existsSync(path.join(__dirname, "..", "src", "assets", "frames", file)), `missing frame: ${file}`);
  assert.ok(fs.statSync(path.join(__dirname, "..", "src", "assets", "frames", file)).size > 100 * 1024, `frame too small: ${file}`);
  assert.ok(!file.includes("..") && !file.includes("/"));
}
assert.equal(currentExpression({ character: "milk", expression: 1 }).key, "milk_sugar");
assert.equal(currentExpression({ character: "naic", expression: 2 }).key, "naic_threat");

// Every expression has visible UI copy.
for (const id of FORM_ORDER) {
  assert.ok(CHARACTERS[id].expressions.every((x) => x.label && x.bubble));
  for (const zone of ["head", "head2", "head3", "body", "body2", "body3", "tail", "tail2", "tail3", "drag", "drop", "idle", "thoughts", "sleepy", "wakeNatural", "wakeManual", "bondUp"]) {
    assert.ok(Array.isArray(CHARACTERS[id].lines[zone]) && CHARACTERS[id].lines[zone].length > 0, `${id} has no ${zone} lines`);
    assert.ok(CHARACTERS[id].lines[zone].every((line) => typeof line === "string" && line.length > 0));
  }
}
assert.equal(catalog[0].lines.head.length, 4);
assert.equal(catalog[1].lines.idle.length, 6);
for (const id of FORM_ORDER) assert.equal(CHARACTERS[id].lines.thoughts.length, 5);
for (const id of FORM_ORDER) {
  for (const zone of ["thoughtsMorning", "thoughtsEvening", "thoughtsLateNight", "thoughtsAfterTouch"]) {
    assert.equal(CHARACTERS[id].lines[zone].length, 2, `${id}.${zone}`);
  }
}
// The disguise form never says out loud that she is pretending / practising,
// and never refers to 奶茶 by name: she simply speaks in 奶茶's warm way.
const disguiseSpoken = [...Object.values(CHARACTERS.disguise.lines).flat(), CHARACTERS.disguise.expressions[0].bubble];
assert.ok(disguiseSpoken.every((line) => !/装|练习|大概|学得|语气|奶茶/.test(line)));
// Her imitation is audibly different: nearly every line has a halting syllable or pause.
assert.ok(disguiseSpoken.every((line) => /[、…—]/.test(line)));
const stuttered = disguiseSpoken.filter((line) => /[\u4e00-\u9fff]、[\u4e00-\u9fff]/.test(line)).length;
assert.ok(stuttered >= Math.ceil(disguiseSpoken.length * 0.7), `too few stuttering lines: ${stuttered}/${disguiseSpoken.length}`);

// Persistent bond value: clamped, daily cap resets on a new local day, six levels.
const day1 = new Date(2026, 11, 20, 23, 0, 0);
const day2 = new Date(2026, 11, 21, 0, 5, 0);
assert.deepEqual(normalizeBond(null, day1), { points: 0, day: "2026-12-20", earnedToday: 0 });
assert.equal(bondInfo(0).label, "初识");
assert.equal(bondInfo(7).level, 1);
assert.equal(bondInfo(8).label, "熟悉");
assert.equal(bondInfo(24).label, "亲近");
assert.equal(bondInfo(48).label, "信赖");
assert.equal(bondInfo(76).label, "羁绊");
assert.equal(bondInfo(BOND_MAX).label, "很重要");
assert.equal(bondInfo(BOND_MAX).nextAt, null);
let award = addBond(null, 5, day1);
assert.equal(award.delta, 5);
assert.equal(award.bond.points, 5);
assert.equal(award.levelUp, false);
award = addBond(award.bond, 5, day1);
assert.equal(award.bond.points, 10);
assert.equal(award.levelUp, true);
assert.equal(award.info.label, "熟悉");
for (let i = 0; i < 10; i += 1) award = addBond(award.bond, 5, day1);
assert.equal(award.bond.points, 30);
assert.equal(award.bond.earnedToday, 30);
const capped = addBond(award.bond, 5, day1);
assert.equal(capped.delta, 0);
assert.equal(capped.cappedByDaily, true);
const nextDay = addBond(capped.bond, 3, day2);
assert.equal(nextDay.delta, 3);
assert.equal(nextDay.bond.points, 33);
assert.equal(nextDay.bond.earnedToday, 3);
assert.equal(nextDay.bond.day, "2026-12-21");
const nearlyFull = addBond({ points: 98, day: "2026-12-21", earnedToday: 0 }, 5, day2);
assert.equal(nearlyFull.bond.points, BOND_MAX);
assert.equal(nearlyFull.delta, 2);
assert.equal(nearlyFull.cappedByMax, true);
assert.equal(nearlyFull.levelUp, true);
assert.ok(BOND_DAILY_CAP === 30 && BOND_MAX === 100);
console.log("bond assertions passed");
console.log("state.test.js: all assertions passed");
