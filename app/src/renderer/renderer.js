"use strict";

(() => {
  const root = document.documentElement;
  const petSlot = document.getElementById("pet-slot");
  const spriteMotion = document.getElementById("sprite-motion");
  const sprite = document.getElementById("sprite");
  const spritePrev = document.getElementById("sprite-prev");
  const gazeLayer = document.getElementById("sprite-gaze");
  const blinkLayer = document.getElementById("sprite-blink");
  const rigBody = document.getElementById("rig-body");
  const rigHead = document.getElementById("rig-head");
  const rigTail = document.getElementById("rig-tail");
  const bubble = document.getElementById("bubble");
  const bubbleText = document.getElementById("bubble-text");
  const dialogueForm = document.getElementById("dialogue-form");
  const dialogueInput = document.getElementById("dialogue-input");
  const dialogueClose = document.getElementById("dialogue-close");
  const bondChip = document.getElementById("bond-chip");
  const bondLabel = document.getElementById("bond-label");
  const bondScore = document.getElementById("bond-score");
  const bondFill = document.getElementById("bond-fill");
  const bondGain = document.getElementById("bond-gain");

  const IMAGE_DIR = new URL("../assets/frames/", location.href);
  const RIG_DIR = new URL("../assets/rig/", location.href);
  // Layered rig is parked until the skeleton/mesh pass; the whole-frame fallback is
  // the only shipping path for now (no ghost copies while a workaround is unfinished).
  const ENABLE_RIG_PILOT = false;
  const imagePromises = new Map();

  const hitCanvas = document.createElement("canvas");
  hitCanvas.width = 96;
  hitCanvas.height = 128;
  const hitContext = hitCanvas.getContext("2d", { willReadFrequently: true });
  let hitAlpha = null;

  let catalog = [];
  let state = null;
  let displayedFile = null;
  let renderSeq = 0;
  let fadeCleanupTimer = null;

  let bubbleTimer = null;
  let dialogueOpen = false;
  let dialogueWaiting = false;
  let bondGainTimer = null;
  let bondPulseTimer = null;
  let bondCelebrateTimer = null;
  let bondCelebratePending = false;
  let interactive = false;
  let pointerDown = false;
  let dragStarted = false;
  let dragOrigin = { x: 0, y: 0 };
  let dragLastX = 0;
  let dragLastTime = 0;
  let dragVelocity = 0;
  let touchZone = "body";
  let idleTalkTimer = null;
  let napCheckTimer = null;
  let napWakeTimer = null;
  let napZzzTimer = null;
  let napActive = false;
  let suppressTouchOnce = false;
  let lastCursorActivity = performance.now();
  let lastCursorX = 0;
  const NAP_IDLE_MS = 30000;
  const NAP_DURATION_MS = 60000;
  const lastLineByZone = new Map();

  let blinkTimer = null;
  let blinkHideTimer = null;
  let blinkAgainTimer = null;
  let gazeDirection = "center";
  let idleGaze = null;
  let idleFidgetTimer = null;
  let idleFidgetEndTimer = null;
  let idleFidgetActive = false;
  let idleFidgetBag = [];
  let lastIdleFidgetAction = null;
  let idleFidgetAnimation = null;
  let rigActive = false;
  let rigHeadAnimation = null;
  let rigTailAnimation = null;
  let interactionStreak = { zone: null, count: 0, lastAt: 0 };
  let interactionCooldownUntil = 0;
  let lastTouchAt = 0;

  function currentForm() {
    return catalog.find((item) => item.id === state.character) || catalog[0];
  }

  function currentEntry() {
    const form = currentForm();
    return form ? form.expressions[state.expression] : null;
  }

  function isSeated(next = state) {
    if (!next || next.dock !== "bottom" || next.expression !== 0 || next.sitBlocked) return false;
    const form = catalog.find((item) => item.id === next.character);
    return Boolean(form && form.seatedFile);
  }

  function seatAnchorPercent(size) {
    if (size >= 320) return 83.5;
    if (size <= 220) return 76.8;
    return 80;
  }

  function displayFileFor(next, form, entry) {
    return isSeated(next) && form.seatedFile ? form.seatedFile : entry.file;
  }

  function blinkFileFor(next, form) {
    return isSeated(next) && form.seatedBlinkFile ? form.seatedBlinkFile : form.blinkFile;
  }

  function updateGaze(next = state) {
    const form = currentForm();
    const direction = idleGaze || gazeDirection;
    if (!form || !next || next.expression !== 0 || direction === "center" || pointerDown) {
      gazeLayer.classList.remove("visible");
      return;
    }
    const seated = isSeated(next);
    const file = direction === "left"
      ? (seated ? form.seatedGazeLeftFile : form.gazeLeftFile)
      : (seated ? form.seatedGazeRightFile : form.gazeRightFile);
    if (!file) {
      gazeLayer.classList.remove("visible");
      return;
    }
    const url = imageUrl(file);
    if (gazeLayer.getAttribute("src") !== url) gazeLayer.src = url;
    gazeLayer.classList.add("visible");
  }

  function imageUrl(file) {
    return new URL(file, IMAGE_DIR).href;
  }

  function loadImage(url) {
    if (!imagePromises.has(url)) {
      imagePromises.set(
        url,
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = url;
        })
      );
    }
    return imagePromises.get(url);
  }

  function randomBetween(min, max) {
    return Math.round(min + Math.random() * (max - min));
  }

  function drawHitMask(image) {
    if (!image || !image.naturalWidth) {
      hitAlpha = null;
      return;
    }
    hitContext.clearRect(0, 0, hitCanvas.width, hitCanvas.height);
    hitContext.drawImage(image, 0, 0, hitCanvas.width, hitCanvas.height);
    hitAlpha = hitContext.getImageData(0, 0, hitCanvas.width, hitCanvas.height).data;
  }

  function isOverPet(clientX, clientY) {
    if (!hitAlpha) return false;
    const rect = petSlot.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    if (nx < 0 || nx >= 1 || ny < 0 || ny >= 1) return false;
    const px = Math.floor(nx * hitCanvas.width);
    const py = Math.floor(ny * hitCanvas.height);
    let max = 0;
    for (let oy = -1; oy <= 1; oy += 1) {
      const y = py + oy;
      if (y < 0 || y >= hitCanvas.height) continue;
      for (let ox = -1; ox <= 1; ox += 1) {
        const x = px + ox;
        if (x < 0 || x >= hitCanvas.width) continue;
        const a = hitAlpha[(y * hitCanvas.width + x) * 4 + 3];
        if (a > max) max = a;
      }
    }
    return max > 24;
  }

  function setInteractive(next) {
    const value = Boolean(next);
    if (value === interactive) return;
    interactive = value;
    document.body.classList.toggle("hot", value);
    window.petAPI.setInteractive(value);
  }

  function positionBubble() {
    // The visible sprite may sit at the screen edge while transparent window
    // margins overhang off-screen. Keep the whole bubble inside the on-screen
    // slice of this window, and move only its tail so it still points at the pet.
    const screenLeft = Number.isFinite(window.screenX) ? window.screenX : 0;
    const visibleLeft = Math.max(0, -screenLeft);
    const visibleRight = Math.min(window.innerWidth, screen.availWidth - screenLeft);
    const visibleWidth = Math.max(80, visibleRight - visibleLeft);
    const maxBubbleWidth = Math.max(72, Math.min(330, visibleWidth - 16));
    bubble.style.maxWidth = `${maxBubbleWidth}px`;
    bubble.style.left = "50%";
    bubble.style.removeProperty("--bubble-arrow-left");
    const width = Math.min(bubble.offsetWidth, maxBubbleWidth);
    const half = width / 2;
    const slotRect = petSlot.getBoundingClientRect();
    const petCenter = slotRect.left + slotRect.width / 2;
    const minCenter = visibleLeft + 8 + half;
    const maxCenter = visibleRight - 8 - half;
    const center = Math.min(Math.max(petCenter, minCenter), Math.max(minCenter, maxCenter));
    bubble.style.left = `${center}px`;
    const arrowLeft = Math.min(Math.max(petCenter - (center - half), 18), Math.max(18, width - 18));
    bubble.style.setProperty("--bubble-arrow-left", `${arrowLeft.toFixed(1)}px`);
  }

  function showBubble(text, duration = 2600, kind = "speech") {
    if (!text) return;
    clearTimeout(bubbleTimer);
    bubbleText.textContent = text;
    bubble.classList.toggle("thought", kind === "thought");
    bubble.classList.add("visible");
    bubble.setAttribute("aria-hidden", "false");
    positionBubble();
    bubbleTimer = setTimeout(hideBubble, duration);
  }

  function hideBubble() {
    clearTimeout(bubbleTimer);
    bubbleTimer = null;
    bubble.classList.remove("visible");
    bubble.setAttribute("aria-hidden", "true");
  }

  function scheduleBondCelebration() {
    bondCelebratePending = true;
    clearTimeout(bondCelebrateTimer);
    const tryShow = () => {
      if (!bondCelebratePending) return;
      if (!state || pointerDown || document.hidden || dialogueWaiting) {
        bondCelebrateTimer = setTimeout(tryShow, 400);
        return;
      }
      // A level-up is worth waking her for; otherwise a nap (whose "z z Z"
      // bubble stays up for a minute) or a dashed idle-thought bubble would
      // starve this queued line indefinitely.
      const justWoke = napActive;
      if (napActive) wakeFromNap("manual");
      if (bubble.classList.contains("visible") && !justWoke && !bubble.classList.contains("thought")) {
        bondCelebrateTimer = setTimeout(tryShow, 400);
        return;
      }
      bondCelebratePending = false;
      if (bubble.classList.contains("visible")) hideBubble();
      const line = pickLine(currentForm(), "bondUp");
      if (!line) return;
      showBubble(line, 3400, "speech");
      pop();
    };
    bondCelebrateTimer = setTimeout(tryShow, 500);
  }

  function applyBond(info, delta = 0, levelUp = false) {
    if (!info) return;
    const max = info.max || 100;
    bondLabel.textContent = info.label;
    bondScore.textContent = `${info.points}/${max}`;
    const percent = max > 0 ? Math.max(0, Math.min(100, (info.points / max) * 100)) : 0;
    bondFill.style.setProperty("--bond-progress", `${percent}%`);
    bondFill.style.height = `${percent}%`;
    bondChip.title = `羁绊值 ${info.points}/${max} · 今日已获得 ${info.earnedToday || 0}/${info.dailyCap || 30}`;
    if (delta > 0) {
      bondGain.textContent = `+${delta}`;
      clearTimeout(bondGainTimer);
      clearTimeout(bondPulseTimer);
      bondChip.classList.remove("pulse");
      void bondChip.offsetWidth;
      bondChip.classList.add("pulse");
      bondGainTimer = setTimeout(() => { bondGain.textContent = ""; }, 950);
      bondPulseTimer = setTimeout(() => bondChip.classList.remove("pulse"), 500);
    }
    if (levelUp) {
      bondChip.classList.add("celebrate");
      scheduleBondCelebration();
    }
  }

  function animateSprite(frames, options) {
    if (typeof spriteMotion.animate !== "function") return null;
    // One transform animation owner at a time. Starting a new gesture cancels the
    // previous one instead of letting both interpolate the same drawing. The
    // wrapper carries every visible full-frame overlay, so a gaze/blink copy
    // can never stay behind as a stationary layer while the base sprite moves.
    for (const animation of spriteMotion.getAnimations()) {
      try { animation.cancel(); } catch { /* already finished */ }
    }
    return spriteMotion.animate(frames, options);
  }

  function pop() {
    if (typeof sprite.animate !== "function") return;
    animateSprite(
      [
        { transform: "translateY(0) scale(1) rotate(0deg)" },
        { transform: "translateY(-4px) scale(1.026) rotate(-1.2deg)", offset: 0.38 },
        { transform: "translateY(0) scale(1) rotate(0deg)" },
      ],
      { duration: 280, easing: "cubic-bezier(0.22, 1.2, 0.36, 1)" }
    );
  }

  function petZoneAt(clientX, clientY) {
    if (!isOverPet(clientX, clientY)) return null;
    const rect = petSlot.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    if (ny < 0.46) return "head";
    const form = currentForm();
    // 奶茶 has a visible tail curling out on the viewer's right; naic's is hidden by the robe.
    if (form && (form.id === "milk" || form.id === "disguise") && nx > 0.72 && ny > 0.5) return "tail";
    return "body";
  }

  function pickLine(form, zone) {
    const lines = form && form.lines ? form.lines[zone] : null;
    if (!lines || !lines.length) return "";
    let index = Math.floor(Math.random() * lines.length);
    const key = `${form.id}:${zone}`;
    if (lines.length > 1 && index === lastLineByZone.get(key)) index = (index + 1) % lines.length;
    lastLineByZone.set(key, index);
    return lines[index];
  }

  function pickIdleThought(form) {
    if (!form || !form.lines) return "";
    const hour = new Date().getHours();
    const pools = [];
    if (hour >= 5 && hour < 11) pools.push("thoughtsMorning");
    else if ((hour >= 17 && hour < 23)) pools.push("thoughtsEvening");
    else if (hour >= 23 || hour < 5) pools.push("thoughtsLateNight");
    if (performance.now() - lastTouchAt < 24000) pools.push("thoughtsAfterTouch");
    pools.push("thoughts");
    const pool = pools[Math.floor(Math.random() * pools.length)];
    return pickLine(form, pool);
  }

  function wiggle(strength = 1) {
    if (typeof sprite.animate !== "function") return;
    animateSprite(
      [
        { transform: "rotate(0deg) translateY(0)" },
        { transform: `rotate(${(-2.6 * strength).toFixed(2)}deg) translateY(-2px)` },
        { transform: `rotate(${(2.2 * strength).toFixed(2)}deg) translateY(0)` },
        { transform: `rotate(${(-1.2 * strength).toFixed(2)}deg)` },
        { transform: "rotate(0deg)" },
      ],
      { duration: 480, easing: "ease-in-out" }
    );
  }

  function patPress() {
    if (typeof sprite.animate !== "function") return;
    animateSprite(
      [
        { transform: "translateY(0) scale(1, 1)" },
        { transform: "translateY(2px) scale(1.018, 0.982)" },
        { transform: "translateY(-1px) scale(1, 1)" },
        { transform: "translateY(0) scale(1, 1)" },
      ],
      { duration: 380, easing: "ease-out" }
    );
  }

  function landingSquash() {
    if (typeof sprite.animate !== "function") return;
    animateSprite(
      [
        { transform: "translateY(-3px) scale(1.008, 0.994)" },
        { transform: "translateY(2px) scale(1.024, 0.974)", offset: 0.45 },
        { transform: "translateY(-1px) scale(0.996, 1.004)", offset: 0.75 },
        { transform: "translateY(0) scale(1, 1)" },
      ],
      { duration: 420, easing: "cubic-bezier(0.2, 0.7, 0.25, 1)" }
    );
  }

  function happySquirm() {
    if (typeof sprite.animate !== "function") return;
    animateSprite(
      [
        { transform: "rotate(0deg) translateY(0) scale(1)" },
        { transform: "rotate(-2deg) translateY(-2px) scale(1.018)", offset: 0.25 },
        { transform: "rotate(2deg) translateY(0) scale(1.012)", offset: 0.55 },
        { transform: "rotate(-1deg) translateY(-1px) scale(1.006)", offset: 0.8 },
        { transform: "rotate(0deg) translateY(0) scale(1)" },
      ],
      { duration: 680, easing: "ease-in-out" }
    );
  }

  function nextInteractionLevel(zone) {
    const now = performance.now();
    if (now < interactionCooldownUntil) return 1;
    if (interactionStreak.zone === zone && now - interactionStreak.lastAt <= 3600) {
      interactionStreak.count += 1;
    } else {
      interactionStreak.zone = zone;
      interactionStreak.count = 1;
    }
    interactionStreak.lastAt = now;
    if (interactionStreak.count >= 3) {
      interactionStreak = { zone: null, count: 0, lastAt: 0 };
      interactionCooldownUntil = now + 1800;
      return 3;
    }
    return interactionStreak.count;
  }

  function holdClosedEyes(duration) {
    if (!canBlink()) return;
    const form = currentForm();
    if (!form) return;
    const file = blinkFileFor(state, form);
    if (!file) return;
    const url = imageUrl(file);
    if (blinkLayer.getAttribute("src") !== url) blinkLayer.src = url;
    clearTimeout(blinkHideTimer);
    blinkLayer.classList.add("visible");
    blinkHideTimer = setTimeout(() => {
      blinkLayer.classList.remove("visible");
      if (state && state.expression === 0) scheduleBlink(randomBetween(1700, 3400));
    }, duration);
  }

  function touchResponse(zone) {
    const form = currentForm();
    if (!form) return;
    const level = nextInteractionLevel(zone);
    lastTouchAt = performance.now();
    if (typeof window.petAPI.touchBond === "function") window.petAPI.touchBond().catch(() => {});
    const text = pickLine(form, level === 1 ? zone : `${zone}${level}`) || pickLine(form, zone);
    const soft = state.character === "milk" || state.character === "disguise";
    stopBlinkTimers();
    hideBubble();
    if (text) showBubble(text, level === 3 ? 3600 : 2800);
    if (zone === "head") {
      if (level === 1) {
        patPress();
        holdClosedEyes(950);
      } else if (soft) {
        happySquirm();
        holdClosedEyes(level === 2 ? 1500 : 2200);
      } else if (level === 2) {
        patPress();
        holdClosedEyes(1250);
      } else {
        wiggle(0.95);
        scheduleBlink(randomBetween(1100, 2400));
      }
    } else if (zone === "tail") {
      wiggle(level === 1 ? 1.3 : level === 2 ? 1.65 : 2.0);
      scheduleBlink(randomBetween(1400, 3000));
    } else {
      wiggle(level === 1 ? 0.75 : level === 2 ? 1.05 : 1.45);
      scheduleBlink(randomBetween(1400, 3000));
    }
  }

  function scheduleIdleTalk(delay) {
    clearTimeout(idleTalkTimer);
    idleTalkTimer = setTimeout(() => {
      idleTalkTimer = null;
      if (state && state.expression === 0 && !pointerDown && !document.hidden && !napActive && !bubble.classList.contains("visible")) {
        const form = currentForm();
        const thinking = Boolean(form && form.lines && form.lines.thoughts && form.lines.thoughts.length && Math.random() < 0.4);
        const line = thinking ? pickIdleThought(form) : pickLine(form, "idle");
        if (line) showBubble(line, thinking ? 5200 : 4200, thinking ? "thought" : "speech");
      }
      scheduleIdleTalk(randomBetween(26000, 50000));
    }, delay);
  }

  function startNap() {
    if (napActive || !state || state.expression !== 0 || pointerDown || document.hidden) return;
    const form = currentForm();
    if (!form) return;
    const duration = NAP_DURATION_MS;
    clearTimeout(idleFidgetTimer);
    idleFidgetTimer = null;
    finishIdleFidget();
    napActive = true;
    stopBlinkTimers();
    document.body.classList.add("dozing", "napping");
    const line = pickLine(form, "sleepy");
    if (line) showBubble(line, 2600);
    // Close the eyes for the whole short rest, then sleepily wake up on our own.
    holdClosedEyes(duration);
    napWakeTimer = setTimeout(() => {
      napWakeTimer = null;
      wakeFromNap("natural");
    }, duration);
    napZzzTimer = setTimeout(() => {
      napZzzTimer = null;
      if (napActive) showBubble(state && state.character === "naic" ? "……z z Z……" : "z z Z……", Math.max(900, duration - 2300));
    }, 2600);
  }

  function wakeFromNap(reason = "natural") {
    if (!napActive) return false;
    napActive = false;
    clearTimeout(napWakeTimer);
    clearTimeout(napZzzTimer);
    napWakeTimer = null;
    napZzzTimer = null;
    document.body.classList.remove("dozing", "napping");
    stopBlinkTimers();
    lastCursorActivity = performance.now();
    if (reason !== "state") {
      const form = currentForm();
      const line = pickLine(form, reason === "natural" ? "wakeNatural" : "wakeManual");
      if (line) showBubble(line, 2600);
    }
    if (state && state.expression === 0 && !pointerDown && !document.hidden) scheduleBlink(randomBetween(1200, 2400));
    scheduleNapCheck(randomBetween(7000, 11000));
    scheduleIdleFidget(randomBetween(7000, 12000));
    return true;
  }

  function scheduleNapCheck(delay = randomBetween(3500, 6000)) {
    clearTimeout(napCheckTimer);
    napCheckTimer = setTimeout(() => {
      napCheckTimer = null;
      const quietFor = performance.now() - lastCursorActivity;
      const eligible = Boolean(
        !napActive && state && state.expression === 0 && !pointerDown && !document.hidden &&
        quietFor >= NAP_IDLE_MS
      );
      if (eligible) {
        startNap();
        return;
      }
      const remaining = NAP_IDLE_MS - quietFor;
      scheduleNapCheck(remaining > 0 ? Math.max(1200, Math.min(7000, remaining + randomBetween(300, 1300))) : randomBetween(4000, 6500));
    }, delay);
  }

  // ---------- small awake idle gestures (before the long nap) ----------------

  function isRigPilot() {
    return Boolean(ENABLE_RIG_PILOT && state && state.character === "milk" && state.expression === 0 && !isSeated(state));
  }

  async function startRigHeadNod() {
    if (!isRigPilot() || pointerDown || napActive) {
      finishIdleFidget();
      return;
    }
    stopBlinkTimers();
    gazeLayer.classList.remove("visible");
    const bodyUrl = new URL("milk_normal_body.png", RIG_DIR).href;
    const headUrl = new URL("milk_normal_head.png", RIG_DIR).href;
    const tailUrl = new URL("milk_normal_tail.png", RIG_DIR).href;
    const [bodyImage, headImage, tailImage] = await Promise.all([loadImage(bodyUrl), loadImage(headUrl), loadImage(tailUrl)]);
    if (!bodyImage || !headImage || !tailImage || !idleFidgetActive || pointerDown || napActive || !isRigPilot()) {
      finishIdleFidget();
      return;
    }
    rigBody.src = bodyUrl;
    rigHead.src = headUrl;
    rigTail.src = tailUrl;
    rigActive = true;
    // Hard-cut over from the whole frame: don't let the regular layers fade
    // out during the first 160ms while the rig parts are already moving.
    document.body.classList.add("rig-transition-off");
    document.body.classList.add("rig-active");
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("rig-transition-off")));
    // Browser-native transform on the split head layer, pivot 50% / 46% (=375,460).
    rigHeadAnimation = rigHead.animate(
      [
        { transform: "rotate(0deg)" },
        { transform: "rotate(1.2deg)", offset: 0.42 },
        { transform: "rotate(-0.65deg)", offset: 0.74 },
        { transform: "rotate(0deg)" },
      ],
      { duration: 1250, easing: "ease-in-out" }
    );
    // Tail is a separate layer behind the body, pivoting at (580,790).
    rigTailAnimation = rigTail.animate(
      [
        { transform: "rotate(0deg)" },
        { transform: "rotate(-2.2deg)", offset: 0.36 },
        { transform: "rotate(1.6deg)", offset: 0.68 },
        { transform: "rotate(-0.5deg)", offset: 0.86 },
        { transform: "rotate(0deg)" },
      ],
      { duration: 1250, easing: "ease-in-out" }
    );
    idleFidgetEndTimer = setTimeout(finishIdleFidget, 1250);
  }

  function finishIdleFidget() {
    clearTimeout(idleFidgetEndTimer);
    idleFidgetEndTimer = null;
    idleFidgetActive = false;
    idleGaze = null;
    const hadRig = rigActive;
    if (idleFidgetAnimation) {
      try { idleFidgetAnimation.cancel(); } catch { /* already finished */ }
      idleFidgetAnimation = null;
    }
    if (rigHeadAnimation) {
      try { rigHeadAnimation.cancel(); } catch { /* already finished */ }
      rigHeadAnimation = null;
    }
    if (rigTailAnimation) {
      try { rigTailAnimation.cancel(); } catch { /* already finished */ }
      rigTailAnimation = null;
    }
    if (rigActive || rigHead.getAttribute("src")) {
      rigActive = false;
      document.body.classList.add("rig-transition-off");
      document.body.classList.remove("rig-active");
      rigHead.removeAttribute("src");
      rigBody.removeAttribute("src");
      rigTail.removeAttribute("src");
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("rig-transition-off")));
    }
    delete document.body.dataset.idleAction;
    root.style.setProperty("--idle-tilt", "0deg");
    root.style.setProperty("--idle-y", "0px");
    updateGaze(state);
    if (hadRig && state && state.expression === 0 && !pointerDown && !document.hidden) {
      scheduleBlink(randomBetween(900, 1800));
    }
  }

  function runIdleFidget() {
    if (idleFidgetActive || napActive || pointerDown || !state || state.expression !== 0 || document.hidden) return;
    if (!idleFidgetBag.length) {
      idleFidgetBag = ["glance-left", "tilt", "glance-right", "stretch", "sway", "perk"];
      for (let i = idleFidgetBag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [idleFidgetBag[i], idleFidgetBag[j]] = [idleFidgetBag[j], idleFidgetBag[i]];
      }
      if (idleFidgetBag[0] === lastIdleFidgetAction) {
        [idleFidgetBag[0], idleFidgetBag[1]] = [idleFidgetBag[1], idleFidgetBag[0]];
      }
    }
    const action = idleFidgetBag.shift();
    lastIdleFidgetAction = action;
    idleFidgetActive = true;
    document.body.dataset.idleAction = action;
    if (action === "tilt" && isRigPilot()) {
      void startRigHeadNod();
      return;
    }
    if (action === "glance-left" || action === "glance-right") {
      const left = action === "glance-left";
      idleGaze = left ? "left" : "right";
      root.style.setProperty("--idle-tilt", `${left ? -2.4 : 2.4}deg`);
      root.style.setProperty("--idle-y", "-1px");
      updateGaze(state);
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 1450);
    } else if (action === "tilt") {
      const soft = state.character === "milk" ? 2.8 : 2.2;
      root.style.setProperty("--idle-tilt", `${soft}deg`);
      root.style.setProperty("--idle-y", "1px");
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 1250);
    } else if (action === "stretch") {
      if (typeof sprite.animate === "function") {
        idleFidgetAnimation = animateSprite(
          [
            { transform: "scale(1, 1) translateY(0)" },
            { transform: "scale(0.986, 1.028) translateY(-2px)", offset: 0.42 },
            { transform: "scale(1.012, 0.992) translateY(1px)", offset: 0.74 },
            { transform: "scale(1, 1) translateY(0)" },
          ],
          { duration: 980, easing: "ease-in-out" }
        );
      }
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 1000);
    } else if (action === "sway" && typeof sprite.animate === "function") {
      // A quiet side-to-side sway, as if thinking of something and rocking a little.
      idleFidgetAnimation = animateSprite(
        [
          { transform: "rotate(0deg) translateY(0)" },
          { transform: "rotate(-1.3deg) translateY(-1px)", offset: 0.28 },
          { transform: "rotate(1.1deg) translateY(0)", offset: 0.64 },
          { transform: "rotate(-0.4deg) translateY(0)", offset: 0.84 },
          { transform: "rotate(0deg) translateY(0)" },
        ],
        { duration: 1120, easing: "ease-in-out" }
      );
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 1140);
    } else if (action === "perk") {
      // A tiny "oh?" perk-up: rise on tiptoe, then settle back.
      if (typeof sprite.animate === "function") {
        idleFidgetAnimation = animateSprite(
          [
            { transform: "translateY(0) scale(1, 1)" },
            { transform: "translateY(-1.5px) scale(1.012, 1.022)", offset: 0.3 },
            { transform: "translateY(0.5px) scale(0.998, 0.994)", offset: 0.62 },
            { transform: "translateY(0) scale(1, 1)" },
          ],
          { duration: 860, easing: "ease-in-out" }
        );
      }
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 880);
    } else {
      idleFidgetEndTimer = setTimeout(finishIdleFidget, 880);
    }
  }

  function scheduleIdleFidget(delay = randomBetween(8000, 14000)) {
    clearTimeout(idleFidgetTimer);
    idleFidgetTimer = setTimeout(() => {
      idleFidgetTimer = null;
      const quietFor = performance.now() - lastCursorActivity;
      const eligible = Boolean(
        state && state.expression === 0 && !pointerDown && !document.hidden &&
        !napActive && !dragStarted && !idleFidgetActive && quietFor >= 6500
      );
      if (eligible) runIdleFidget();
      scheduleIdleFidget(eligible ? randomBetween(8000, 13000) : randomBetween(3000, 6000));
    }, delay);
  }

  // ---------- blinking -----------------------------------------------------

  function canBlink() {
    return Boolean(state && state.expression === 0 && !pointerDown && !document.hidden);
  }

  function stopBlinkTimers() {
    clearTimeout(blinkTimer);
    clearTimeout(blinkHideTimer);
    clearTimeout(blinkAgainTimer);
    blinkTimer = null;
    blinkHideTimer = null;
    blinkAgainTimer = null;
    blinkLayer.classList.remove("visible");
  }

  function doBlink() {
    if (!canBlink()) return;
    const form = currentForm();
    if (!form) return;
    const file = blinkFileFor(state, form);
    if (!file) return;
    const url = imageUrl(file);
    if (blinkLayer.getAttribute("src") !== url) blinkLayer.src = url;
    blinkLayer.classList.add("visible");
    clearTimeout(blinkHideTimer);
    blinkHideTimer = setTimeout(() => {
      blinkLayer.classList.remove("visible");
    }, 92);
  }

  function scheduleBlink(delay) {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      blinkTimer = null;
      if (canBlink()) {
        doBlink();
        // One out of five blinks is a quick double blink.
        if (Math.random() < 0.2) {
          blinkAgainTimer = setTimeout(() => {
            if (canBlink()) doBlink();
          }, 235);
        }
      }
      if (state && state.expression === 0) scheduleBlink(randomBetween(2400, 5600));
    }, delay);
  }

  // ---------- frame switching ---------------------------------------------

  function clearFade() {
    clearTimeout(fadeCleanupTimer);
    fadeCleanupTimer = null;
    spritePrev.style.transition = "none";
    spritePrev.style.opacity = "0";
    spritePrev.removeAttribute("src");
    sprite.style.transition = "";
    sprite.style.opacity = "1";
  }

  function crossfadeTo(newUrl) {
    // Single-frame invariant: never keep the previous drawing visible while the
    // next one paints. The old overlay implementation kept two whole images on
    // screen for ~150ms, which read as a second/ghost sprite on every form.
    clearFade();
    sprite.src = newUrl;
  }

  async function applyState(next) {
    const previousKey = state ? `${state.character}:${state.expression}` : null;
    const previousDisplayedFile = displayedFile;
    state = next;
    if (napActive) wakeFromNap("state");
    finishIdleFidget();
    interactionStreak = { zone: null, count: 0, lastAt: 0 };
    interactionCooldownUntil = 0;
    const nextKey = `${state.character}:${state.expression}`;
    const expressionChanged = previousKey !== null && previousKey !== nextKey;
    const seated = isSeated(state);

    root.style.setProperty("--pet-size", `${state.size}px`);
    root.style.setProperty("--seat-anchor", `${seatAnchorPercent(state.size)}%`);
    document.body.classList.toggle("form-naic", state.character === "naic");
    document.body.classList.toggle("form-disguise", state.character === "disguise");
    document.body.classList.toggle("seated", seated);
    document.body.classList.remove("dozing");

    const entry = currentEntry();
    if (!entry) return;
    const form = currentForm();
    const displayFile = displayFileFor(state, form, entry);
    const poseChanged = previousDisplayedFile !== null && previousDisplayedFile !== displayFile;
    const changed = expressionChanged || poseChanged;
    const url = imageUrl(displayFile);
    const seq = ++renderSeq;
    const image = await loadImage(url);
    if (seq !== renderSeq || !state) return;

    if (changed) {
      stopBlinkTimers();
      // Picked straight up from the seat (main sends dock:free while the pointer is
      // still down): swap to the standing drawing in one frame. Do not blend the two
      // poses or hide the drag line here, otherwise the lift visibly flashes.
      const instantLift = poseChanged && !expressionChanged && document.body.classList.contains("dragging");
      if (!instantLift) hideBubble();
      if (instantLift) {
        clearFade();
        sprite.src = url;
      } else {
        crossfadeTo(url);
      }
      displayedFile = displayFile;
      sprite.alt = `${form.name} · ${entry.label}`;
      drawHitMask(image);
      const blinkFile = blinkFileFor(state, form);
      if (blinkFile) blinkLayer.src = imageUrl(blinkFile);
      if (expressionChanged) {
        pop();
        showBubble(entry.bubble, 2800);
      }
      if (state.expression === 0 && !pointerDown) scheduleBlink(randomBetween(900, 1900));
    } else if (!sprite.getAttribute("src")) {
      clearFade();
      sprite.src = url;
      displayedFile = displayFile;
      sprite.alt = `${form.name} · ${entry.label}`;
      drawHitMask(image);
      const blinkFile = blinkFileFor(state, form);
      if (blinkFile) blinkLayer.src = imageUrl(blinkFile);
    } else if (!hitAlpha && image) {
      drawHitMask(image);
    }
    updateGaze(state);
  }

  // ---------- pointer interaction -----------------------------------------

  function resetTilt() {
    root.style.setProperty("--tilt", "0deg");
    root.style.setProperty("--shift-x", "0px");
  }

  function bindPointerEvents() {
    document.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      if (!isOverPet(event.clientX, event.clientY)) return;
      event.preventDefault();
      pointerDown = true;
      dragStarted = false;
      dragOrigin = { x: event.screenX, y: event.screenY };
      dragVelocity = 0;
      touchZone = petZoneAt(event.clientX, event.clientY) || "body";
      if (idleFidgetActive) finishIdleFidget();
      resetTilt();
      if (napActive) {
        suppressTouchOnce = true;
        wakeFromNap("manual");
      } else {
        stopBlinkTimers();
      }
      document.body.classList.remove("dozing");
      lastCursorActivity = performance.now();
      try {
        petSlot.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is a convenience; drag still works without it */
      }
      window.petAPI.dragStart();
    });

    document.addEventListener("pointermove", (event) => {
      if (pointerDown) {
        if (!dragStarted) {
          const distance = Math.hypot(event.screenX - dragOrigin.x, event.screenY - dragOrigin.y);
          if (distance > 3) {
            dragStarted = true;
            document.body.classList.add("dragging");
            hideBubble();
            gazeLayer.classList.remove("visible");
            dragLastX = event.screenX;
            dragLastTime = performance.now();
            const form = currentForm();
            if (form) {
              const line = pickLine(form, "drag");
              if (line) showBubble(line, 1800);
            }
          }
        }
        if (dragStarted) {
          const now = performance.now();
          const dt = Math.max(8, now - dragLastTime);
          const vx = ((event.screenX - dragLastX) / dt) * 1000;
          dragVelocity = dragVelocity * 0.55 + vx * 0.45;
          const tilt = Math.max(-9, Math.min(9, -dragVelocity / 95));
          root.style.setProperty("--tilt", `${tilt.toFixed(2)}deg`);
          root.style.setProperty("--shift-x", `${Math.max(-6, Math.min(6, -tilt * 0.7)).toFixed(2)}px`);
          dragLastX = event.screenX;
          dragLastTime = now;
          window.petAPI.dragMove();
          if (bubble.classList.contains("visible")) positionBubble();
          return;
        }
        return;
      }
      setInteractive(dialogueOpen || isOverPet(event.clientX, event.clientY));
    });

    document.addEventListener("pointerup", async (event) => {
      if (event.button !== 0 || !pointerDown) return;
      pointerDown = false;
      const wasDragging = dragStarted;
      dragStarted = false;
      document.body.classList.remove("dragging");
      try {
        petSlot.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
      let result = { moved: false };
      try {
        result = await window.petAPI.dragEnd();
      } catch {
        /* keep the pet usable even if the end-drag IPC fails */
      }
      const suppressTouch = suppressTouchOnce;
      suppressTouchOnce = false;
      if (!result.moved && !wasDragging && !suppressTouch) {
        // Left click is a friendly poke, not an expression switch. Switching lives on hotkeys/menu.
        touchResponse(touchZone);
      } else if (result.moved || wasDragging) {
        resetTilt();
        landingSquash();
      }
      setInteractive(dialogueOpen || isOverPet(event.clientX, event.clientY));
      if (state && state.expression === 0) scheduleBlink(randomBetween(1200, 2800));
      updateGaze(state);
    });

    document.addEventListener("pointercancel", async () => {
      if (!pointerDown) return;
      pointerDown = false;
      dragStarted = false;
      suppressTouchOnce = false;
      document.body.classList.remove("dragging");
      resetTilt();
      try {
        await window.petAPI.dragEnd();
      } catch {
        /* ignore */
      }
      if (state && state.expression === 0) scheduleBlink(randomBetween(1200, 2800));
      updateGaze(state);
    });

    document.documentElement.addEventListener("mouseleave", () => {
      if (!pointerDown && !dialogueOpen) setInteractive(false);
    });

    window.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      if (isOverPet(event.clientX, event.clientY)) window.petAPI.showMenu();
    });

    window.petAPI.onCursor(({ dx }) => {
      if (pointerDown) return;
      const x = Math.max(-1, Math.min(1, Number(dx) || 0));
      root.style.setProperty("--tilt", `${(x * 2.4).toFixed(2)}deg`);
      root.style.setProperty("--shift-x", `${(x * 3.8).toFixed(2)}px`);
      const cursorMoved = Math.abs(x - lastCursorX) > 0.005;
      lastCursorX = x;
      if (cursorMoved) {
        lastCursorActivity = performance.now();
        if (napActive) {
          wakeFromNap("manual");
          return;
        }
        if (idleFidgetActive) finishIdleFidget();
      }
      let nextGaze = gazeDirection;
      if (x < -0.18) nextGaze = "left";
      else if (x > 0.18) nextGaze = "right";
      else if (Math.abs(x) < 0.1) nextGaze = "center";
      if (nextGaze !== gazeDirection) {
        gazeDirection = nextGaze;
        updateGaze(state);
      }
    });
  }

  // ---------- local dialogue input -----------------------------------------

  function setDialogueOpen(open) {
    const next = Boolean(open);
    if (next === dialogueOpen) return;
    dialogueOpen = next;
    dialogueForm.hidden = !next;
    document.body.classList.toggle("dialogue-open", next);
    window.petAPI.setDialogueOpen(next);
    if (next) {
      if (idleFidgetActive) finishIdleFidget();
      hideBubble();
      setInteractive(true);
      requestAnimationFrame(() => dialogueInput.focus());
    } else {
      dialogueInput.blur();
      setInteractive(false);
    }
  }

  function speakDialogue(rawText) {
    const text = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!text) return false;
    if (napActive) wakeFromNap("manual");
    lastCursorActivity = performance.now();
    if (idleFidgetActive) finishIdleFidget();
    const duration = Math.min(15000, Math.max(3000, 2300 + Array.from(text).length * 95));
    showBubble(text, duration, "speech");
    setDialogueWaiting(false);
    pop();
    return true;
  }

  function setDialogueWaiting(waiting) {
    dialogueWaiting = Boolean(waiting);
    dialogueInput.placeholder = dialogueWaiting ? "已发送，等她回应…" : "和她说句话…";
    dialogueForm.classList.toggle("waiting", dialogueWaiting);
  }

  function bindDialogueInput() {
    dialogueForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const text = dialogueInput.value.replace(/\s+/g, " ").trim();
      if (!text) {
        dialogueInput.focus();
        return;
      }
      dialogueInput.value = "";
      dialogueInput.focus();
      const result = await window.petAPI.sendUserMessage(text);
      if (result && result.ok) setDialogueWaiting(true);
    });
    dialogueClose.addEventListener("click", () => setDialogueOpen(false));
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dialogueOpen) {
        event.preventDefault();
        setDialogueOpen(false);
      }
    });
    window.petAPI.onDialogueOpen(() => setDialogueOpen(true));
    window.petAPI.onDialogue(({ text, duration }) => {
      if (!speakDialogue(text)) return;
      // An incoming API line replaces the preliminary duration with the sender's choice.
      if (Number.isFinite(duration)) {
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(hideBubble, duration);
      }
    });
  }

  async function init() {
    const bootstrap = await window.petAPI.getBootstrap();
    catalog = bootstrap.catalog;
    applyBond(bootstrap.bond);

    // Warm the image cache so expression switches and blinks are immediate.
    for (const form of catalog) {
      for (const expression of form.expressions) loadImage(imageUrl(expression.file));
      if (form.blinkFile) loadImage(imageUrl(form.blinkFile));
      if (form.seatedFile) loadImage(imageUrl(form.seatedFile));
      if (form.seatedBlinkFile) loadImage(imageUrl(form.seatedBlinkFile));
      for (const field of ["gazeLeftFile", "gazeRightFile", "seatedGazeLeftFile", "seatedGazeRightFile"]) {
        if (form[field]) loadImage(imageUrl(form[field]));
      }
    }
    loadImage(new URL("milk_normal_body.png", RIG_DIR).href);
    loadImage(new URL("milk_normal_head.png", RIG_DIR).href);
    loadImage(new URL("milk_normal_tail.png", RIG_DIR).href);

    bindPointerEvents();
    bindDialogueInput();
    window.petAPI.onState((next) => {
      applyState(next);
    });
    window.petAPI.onBond((payload) => {
      if (payload) applyBond(payload.bond, payload.delta, payload.levelUp);
    });

    await applyState(bootstrap.state);
    scheduleBlink(randomBetween(1500, 3200));
    scheduleIdleTalk(randomBetween(14000, 24000));
    scheduleNapCheck(randomBetween(3500, 6000));
    scheduleIdleFidget(randomBetween(8000, 14000));
    setTimeout(() => {
      if (state.character === "milk" && state.expression === 0) {
        showBubble("按 Ctrl+Alt+M 切换形态，Ctrl+Alt+E 换表情。", 5200);
      }
    }, 500);
  }

  window.addEventListener("DOMContentLoaded", () => {
    init().catch((error) => {
      document.title = `奶茶桌宠 - 启动失败：${error && error.message ? error.message : error}`;
      console.error(error);
    });
  });
})();
