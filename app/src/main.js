"use strict";

const { app, BrowserWindow, Menu, Tray, nativeImage, ipcMain, screen, globalShortcut } = require("electron");
const path = require("node:path");
const Store = require("electron-store");
const { DEFAULT_DIALOGUE_PORT, createDialogueServer, cleanDialogueText } = require("./dialogue-server");
const { DEFAULT_QWEN_MODEL, DEFAULT_QWEN_URL, requestQwenReply, fallbackLine } = require("./qwen-bridge");
const { createFullscreenWatcher } = require("./fullscreen-watcher");
const {
  CHARACTERS,
  FORM_ORDER,
  SIZES,
  DEFAULT_STATE,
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
} = require("./state");

const WIN_W = 420;
const WIN_H = 500;
// Keep in sync with renderer/style.css. The 750x1000 frames have 23px of transparent
// air below the shoes (alpha bbox bottom = 977), which scales with --pet-size.
const PET_BOTTOM = 16;
const FRAME_BOTTOM_TRANSPARENT_RATIO = 0.023;
// Seated normal frames are normalized to a 750x1000 canvas. Lowering the anchor ratio
// sinks the sprite a little deeper behind the taskbar's top edge, so the hem of the skirt
// visibly overlaps the bar as if pressed by the seat edge. The 320px size uses a slightly
// higher line so its boot soles still fit above the bottom of the screen.
const SEATED_ANCHOR_RATIOS = Object.freeze({ 220: 0.768, 260: 0.80, 320: 0.835 });
const DOCK_SNAP_DISTANCE = 48;
const DEFAULT_EDGE_GAP = 6;
const STAND_COOLDOWN_MS = 4000;
// Union alpha bounding boxes of the 750x1000 frames, used to let the visible
// silhouette reach the screen edge while its transparent window margins overhang.
const VISUAL_BOUNDS = Object.freeze({
  milk: Object.freeze({ minX: 64, maxX: 686 }),
  naicNormal: Object.freeze({ minX: 123, maxX: 627 }),
  naicThreat: Object.freeze({ minX: 60, maxX: 689 }),
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.setPath("userData", path.join(app.getPath("appData"), "naic-milk-tea-pet"));
  app.setAppUserModelId("naic.milk-tea.pet");

  let win = null;
  let tray = null;
  let store = null;
  let state = null;
  let drag = null;
  let standUntil = 0;
  let standRecoveryTimer = null;
  let ignoringMouse = true;
  let cursorTimer = null;
  let topmostGuardTimer = null;
  let quitting = false;
  let hotkeyStatus = [];
  let fixedWindowSize = null;
  let dialogueOpen = false;
  let dialogueServer = null;
  let dialogueApi = { running: false, port: DEFAULT_DIALOGUE_PORT, error: null };
  const conversation = [];
  let nextMessageId = 1;
  let fullscreenWatcher = null;
  let gameSuspend = false;
  let gameResumeVisible = false;
  let localReply = {
    enabled: process.env.NAICHA_LOCAL_LLM !== "0",
    provider: "ollama",
    model: process.env.NAICHA_QWEN_MODEL || DEFAULT_QWEN_MODEL,
    endpoint: process.env.NAICHA_QWEN_URL || DEFAULT_QWEN_URL,
    status: "idle",
    pending: 0,
    lastError: null,
    lastLatencyMs: null,
  };
  let localReplyQueue = Promise.resolve();
  let bond = { points: 0, day: "", earnedToday: 0 };
  const bondCooldowns = new Map();

  function isFromPet(event) {
    return Boolean(win && !win.isDestroyed() && event.sender === win.webContents);
  }

  function isSitBlocked() {
    return Date.now() < standUntil;
  }

  // dock:bottom + normal is seated unless she has just stood up and is still in the
  // short "remain standing" cooldown. In that window she stands on the taskbar top.
  function isSeatedNow() {
    return Boolean(
      state && state.dock === "bottom" && state.expression === 0 && !isSitBlocked() &&
      CHARACTERS[state.character] && CHARACTERS[state.character].seatedFile
    );
  }

  function feetInset() {
    if (isSeatedNow()) return state.size * (1 - seatedAnchorRatio());
    return PET_BOTTOM + state.size * FRAME_BOTTOM_TRANSPARENT_RATIO;
  }

  function scheduleStandRecovery() {
    clearTimeout(standRecoveryTimer);
    standRecoveryTimer = null;
    if (!state || state.dock !== "bottom" || state.expression !== 0 || !isSitBlocked()) return;
    const wait = Math.max(0, standUntil - Date.now()) + 25;
    standRecoveryTimer = setTimeout(() => {
      standRecoveryTimer = null;
      if (!state || state.dock !== "bottom" || state.expression !== 0) return;
      if (drag) return; // dragEnd calls us again as soon as the drag finishes
      if (isSitBlocked()) {
        scheduleStandRecovery();
        return;
      }
      if (!win || win.isDestroyed()) return;
      const bounds = win.getBounds();
      const display = screen.getDisplayMatching(bounds);
      const y = dockedY(display, bounds);
      if (y !== bounds.y) win.setPosition(bounds.x, y, false);
      state = { ...state, position: { x: bounds.x, y } };
      saveState();
      broadcastState();
    }, wait);
  }

  function seatedAnchorRatio() {
    return (state && SEATED_ANCHOR_RATIOS[state.size]) || SEATED_ANCHOR_RATIOS[220];
  }

  function visualBounds() {
    if (state && state.character === "naic") {
      return state.expression === 2 ? VISUAL_BOUNDS.naicThreat : VISUAL_BOUNDS.naicNormal;
    }
    return VISUAL_BOUNDS.milk;
  }

  function horizontalVisualPadding(bounds) {
    const box = visualBounds();
    const size = state ? state.size : 220;
    const slotLeft = (bounds.width - size * 0.75) / 2;
    return {
      left: slotLeft + (size * box.minX) / 1000,
      right: bounds.width - (slotLeft + (size * box.maxX) / 1000),
    };
  }

  function dockedY(display, bounds) {
    // Feet rest on the top edge of a bottom taskbar (workArea already excludes it).
    const dockLine = display.workArea.y + display.workArea.height;
    return Math.round(dockLine - bounds.height + feetInset());
  }

  function primaryDockedPosition(bounds) {
    const display = screen.getPrimaryDisplay();
    return { x: dockedRightX(display, bounds), y: dockedY(display, bounds) };
  }

  function dockedRightX(display, bounds) {
    const wa = display.workArea;
    const padding = horizontalVisualPadding(bounds);
    return Math.round(wa.x + wa.width - bounds.width + padding.right - DEFAULT_EDGE_GAP);
  }

  function clampX(value, display, bounds) {
    const wa = display.workArea;
    const padding = horizontalVisualPadding(bounds);
    const minX = wa.x - padding.left;
    const maxX = wa.x + wa.width - bounds.width + padding.right;
    return Math.round(Math.min(Math.max(value, minX), Math.max(minX, maxX)));
  }

  function clampPosition(position) {
    const current = win && !win.isDestroyed() ? win.getBounds() : { width: WIN_W, height: WIN_H, x: 0, y: 0 };
    const width = current.width;
    const height = current.height;
    const rect = {
      x: Math.round(position.x),
      y: Math.round(position.y),
      width,
      height,
    };
    const display = screen.getDisplayNearestPoint({ x: rect.x + Math.round(width / 2), y: rect.y + Math.round(height / 2) });
    const best = display.workArea;
    return {
      x: clampX(rect.x, display, current),
      y: Math.min(Math.max(rect.y, best.y), Math.max(best.y, best.y + best.height - height)),
    };
  }

  function publicState() {
    return { ...stateForRenderer(state), sitBlocked: isSitBlocked() };
  }

  function saveState() {
    if (store) store.set("state", state);
  }

  function broadcastState() {
    if (win && !win.isDestroyed()) win.webContents.send("pet:state", publicState());
  }

  function patchState(patch) {
    const next = normalizeState({ ...state, ...patch });
    const topmostChanged = next.topmost !== state.topmost;
    const wasSeated = isSeatedNow();
    state = next;
    if (wasSeated && !isSeatedNow()) standUntil = Date.now() + STAND_COOLDOWN_MS;
    if (win && !win.isDestroyed() && state.dock === "bottom") {
      const bounds = win.getBounds();
      const display = screen.getDisplayMatching(bounds);
      const y = dockedY(display, bounds);
      if (y !== bounds.y) win.setPosition(bounds.x, y, false);
      state.position = { x: bounds.x, y };
    }
    saveState();
    if (topmostChanged) applyAlwaysOnTop();
    broadcastState();
    scheduleStandRecovery();
    rebuildTrayMenu();
  }

  function setIgnoreMouse(ignore) {
    if (!win || win.isDestroyed()) return;
    const value = Boolean(ignore);
    if (value === ignoringMouse) return;
    ignoringMouse = value;
    win.setIgnoreMouseEvents(value, { forward: true });
  }

  function applyAlwaysOnTop() {
    if (!win || win.isDestroyed()) return;
    if (state.topmost) {
      // Plain "floating" can sit below the Windows taskbar. The screen-saver level keeps
      // the dangling seated legs visible in front of it; turning topmost off resets it.
      win.setAlwaysOnTop(true, "screen-saver", 1);
    } else {
      win.setAlwaysOnTop(false);
    }
  }

  function reassertTopmost() {
    if (gameSuspend || !win || win.isDestroyed() || !win.isVisible() || !state || !state.topmost) return;
    // Clicking the taskbar can bring its topmost band back above us even though
    // isAlwaysOnTop() still reports true. Re-issue the high-level topmost placement
    // so the seated sprite does not get hidden behind the taskbar again.
    win.setAlwaysOnTop(true, "screen-saver", 1);
    win.moveTop();
  }

  function hidePet() {
    if (!win || win.isDestroyed()) return;
    drag = null;
    win.hide();
    rebuildTrayMenu();
  }

  function showPet() {
    if (gameSuspend) return;
    if (!win || win.isDestroyed()) return;
    if (!win.isVisible()) {
      win.showInactive();
      // A newly shown window starts click-through until the renderer sees the cursor on a solid pixel.
      ignoringMouse = false;
      setIgnoreMouse(true);
    } else {
      win.moveTop();
    }
    applyAlwaysOnTop();
    rebuildTrayMenu();
  }

  function setGameSuspend(next) {
    const value = Boolean(next);
    if (value === gameSuspend) return;
    if (value) {
      gameSuspend = true;
      drag = null;
      gameResumeVisible = Boolean(win && !win.isDestroyed() && win.isVisible());
      if (dialogueOpen && win && !win.isDestroyed()) win.setFocusable(false);
      if (win && !win.isDestroyed()) win.hide();
    } else {
      gameSuspend = false;
      if (gameResumeVisible && win && !win.isDestroyed()) {
        win.showInactive();
        ignoringMouse = false;
        setIgnoreMouse(true);
        applyAlwaysOnTop();
        win.moveTop();
        if (dialogueOpen) {
          win.setFocusable(true);
          win.focus();
        }
      }
      gameResumeVisible = false;
    }
    rebuildTrayMenu();
  }

  function startFullscreenWatcher() {
    try {
      fullscreenWatcher = createFullscreenWatcher(setGameSuspend, (error) => {
        console.error("Fullscreen watcher:", error.message || error);
      });
    } catch (error) {
      console.error("Could not start fullscreen watcher:", error);
    }
  }

  function openDialogue() {
    if (gameSuspend) return;
    if (!win || win.isDestroyed()) return;
    if (!win.isVisible()) showPet();
    dialogueOpen = true;
    win.setFocusable(true);
    win.show();
    win.focus();
    win.webContents.send("pet:open-dialogue");
    rebuildTrayMenu();
  }

  function closeDialogue() {
    if (!dialogueOpen) return;
    dialogueOpen = false;
    if (!win || win.isDestroyed()) return;
    win.setFocusable(false);
    rebuildTrayMenu();
  }

  function recordMessage(role, text, source, extra = {}) {
    const message = {
      id: nextMessageId++,
      role,
      text,
      source,
      at: new Date().toISOString(),
      ...extra,
    };
    conversation.push(message);
    if (conversation.length > 200) conversation.splice(0, conversation.length - 200);
    return message;
  }

  function messagesAfter(after) {
    const lastId = conversation.length ? conversation[conversation.length - 1].id : after;
    return { messages: conversation.filter((message) => message.id > after), next: Math.max(after, lastId) };
  }

  const BOND_RULES = Object.freeze({
    touch: Object.freeze({ points: 1, cooldownMs: 1200 }),
    chat: Object.freeze({ points: 1, cooldownMs: 0 }),
    reply: Object.freeze({ points: 2, cooldownMs: 0 }),
  });

  function bondSnapshot() {
    return { ...bondInfo(bond.points), earnedToday: bond.earnedToday, dailyCap: BOND_DAILY_CAP };
  }

  function broadcastBond(result) {
    if (!win || win.isDestroyed()) return;
    win.webContents.send("pet:bond", {
      bond: bondSnapshot(),
      delta: result ? result.delta : 0,
      levelUp: Boolean(result && result.levelUp),
      cappedByDaily: Boolean(result && result.cappedByDaily),
      cappedByMax: Boolean(result && result.cappedByMax),
    });
  }

  function awardBond(kind) {
    const rule = BOND_RULES[kind];
    if (!rule) return null;
    const now = Date.now();
    if (now - (bondCooldowns.get(kind) || 0) < rule.cooldownMs) return null;
    const result = addBond(bond, rule.points, new Date(now));
    const dayChanged = result.bond.day !== bond.day;
    bond = result.bond;
    bondCooldowns.set(kind, now);
    if (result.delta <= 0 && !dayChanged) return result;
    if (store) store.set("bond", bond);
    if (result.delta > 0) {
      broadcastBond(result);
      rebuildTrayMenu();
    }
    return result;
  }

  async function generateLocalReply(userMessage, character) {
    if (!localReply.enabled) return;
    localReply.status = "thinking";
    const startedAt = Date.now();
    const snapshot = conversation.filter((message) => message.id <= userMessage.id && (message.role === "user" || message.role === "pet"));
    try {
      let result = await requestQwenReply({
        character,
        history: snapshot,
        model: localReply.model,
        endpoint: localReply.endpoint,
        bond: bondInfo(bond.points),
      });
      if (!result.valid) {
        // The disguised-maid persona has strict wording. Give the model one
        // correction pass before falling back to a safe in-character line.
        result = await requestQwenReply({
          character,
          history: snapshot.concat([{
            role: "user",
            text: "（提醒：请重新回答上一条。必须明显结巴、有重复起音或停顿；不能出现“奶茶”“装”“练习”“大概”“学得”“语气”这些字词。只输出台词。）",
          }]),
          model: localReply.model,
          endpoint: localReply.endpoint,
          bond: bondInfo(bond.points),
        });
      }
      const usedFallback = !result.valid;
      const text = result.valid ? result.text : fallbackLine(character);
      const duration = Math.min(12000, Math.max(2600, 2300 + Array.from(text).length * 95));
      const petMessage = recordMessage("pet", text, usedFallback ? "qwen-fallback" : "qwen", { duration, character });
      if (!usedFallback) awardBond("reply");
      localReply.lastLatencyMs = Date.now() - startedAt;
      localReply.lastError = usedFallback ? "reply failed persona wording check" : null;
      if (win && !win.isDestroyed()) {
        if (!win.isVisible()) showPet();
        win.webContents.send("pet:say", { text, duration });
      }
      return petMessage;
    } catch (error) {
      localReply.lastError = error && (error.name === "AbortError" ? "qwen timeout" : error.message) || "qwen failed";
      const text = fallbackLine(character);
      const duration = Math.min(12000, Math.max(2600, 2300 + Array.from(text).length * 95));
      const petMessage = recordMessage("pet", text, "qwen-fallback", { duration, character });
      localReply.lastLatencyMs = Date.now() - startedAt;
      if (win && !win.isDestroyed()) win.webContents.send("pet:say", { text, duration });
      return petMessage;
    } finally {
      localReply.pending = Math.max(0, localReply.pending - 1);
      localReply.status = localReply.pending > 0 ? "queued" : "idle";
    }
  }

  function enqueueLocalReply(userMessage) {
    if (!localReply.enabled) return;
    localReply.status = "queued";
    localReply.pending += 1;
    const character = state && state.character ? state.character : "milk";
    localReplyQueue = localReplyQueue
      .then(() => generateLocalReply(userMessage, character))
      .catch((error) => console.error("Local reply queue error:", error));
  }

  function dialogueStatus() {
    return {
      version: app.getVersion(),
      state: publicState(),
      visible: Boolean(win && !win.isDestroyed() && win.isVisible()),
      dialogueOpen,
      lastMessageId: nextMessageId - 1,
      bond: bondSnapshot(),
      localReply: {
        enabled: localReply.enabled,
        provider: localReply.provider,
        model: localReply.model,
        status: localReply.status,
        pending: localReply.pending,
        lastError: localReply.lastError,
        lastLatencyMs: localReply.lastLatencyMs,
      },
    };
  }

  function startDialogueApi() {
    dialogueServer = createDialogueServer({
      port: DEFAULT_DIALOGUE_PORT,
      getStatus: dialogueStatus,
      getMessages: messagesAfter,
      onSay: ({ text, duration }) => {
        if (!win || win.isDestroyed()) return false;
        if (!win.isVisible()) showPet();
        const message = recordMessage("pet", text, "api", { duration });
        win.webContents.send("pet:say", { text, duration });
        return { id: message.id };
      },
    });
    dialogueServer.start().then(({ port }) => {
      dialogueApi = { running: true, port, error: null };
      console.log(`Naicha pet dialogue API: http://127.0.0.1:${port}`);
    }).catch((error) => {
      dialogueApi = { running: false, port: DEFAULT_DIALOGUE_PORT, error: error.code || error.message || "listen failed" };
      console.error("Could not start dialogue API:", error);
    });
  }

  function resetPosition() {
    if (!win || win.isDestroyed()) return;
    clearTimeout(standRecoveryTimer);
    standRecoveryTimer = null;
    standUntil = 0;
    state = { ...state, dock: "bottom" };
    const p = primaryDockedPosition(win.getBounds());
    win.setPosition(p.x, p.y, false);
    state.position = p;
    saveState();
    broadcastState();
    rebuildTrayMenu();
  }

  function loginOptions() {
    if (app.isPackaged) return {};
    return { path: process.execPath, args: [app.getAppPath()] };
  }

  function isAutoLaunchEnabled() {
    try {
      return Boolean(app.getLoginItemSettings(loginOptions()).openAtLogin);
    } catch {
      return false;
    }
  }

  function setAutoLaunch(enabled) {
    try {
      app.setLoginItemSettings({ ...loginOptions(), openAtLogin: Boolean(enabled) });
    } catch (error) {
      console.error("Could not update login item:", error);
    }
    rebuildTrayMenu();
  }

  function expressionLabel() {
    return currentExpression(state).label;
  }

  function buildMenu() {
    const visible = Boolean(win && !win.isDestroyed() && win.isVisible());
    const template = [
      { label: `奶茶桌宠 · ${CHARACTERS[state.character].name} · ${expressionLabel()}`, enabled: false },
      { label: `羁绊 · ${bondInfo(bond.points).label}（${bond.points}/100）· 今日已获得 ${bond.earnedToday}/${BOND_DAILY_CAP}`, enabled: false },
      { label: "快捷键  Ctrl+Alt+M 切形态 · Ctrl+Alt+E 换表情 · Ctrl+Alt+T 对话 · Ctrl+Alt+0 召回", enabled: false },
      { type: "separator" },
      ...FORM_ORDER.map((id) => ({
        label: CHARACTERS[id].name,
        submenu: CHARACTERS[id].expressions.map((expression, index) => ({
          label: expression.label,
          type: "radio",
          checked: state.character === id && state.expression === index,
          click: () => patchState({ character: id, expression: index }),
        })),
      })),
      { type: "separator" },
      { label: "和她说句话…  Ctrl+Alt+T", click: openDialogue },
      { type: "separator" },
      {
        label: "置顶显示",
        type: "checkbox",
        checked: state.topmost,
        click: (item) => patchState({ topmost: item.checked }),
      },
      {
        label: "大小",
        submenu: SIZES.map((size) => ({
          label: `${size}px`,
          type: "radio",
          checked: state.size === size,
          click: () => patchState({ size }),
        })),
      },
      { label: "回到屏幕右下角（坐到任务栏上）", click: resetPosition },
      {
        label: "开机自动启动",
        type: "checkbox",
        checked: isAutoLaunchEnabled(),
        click: (item) => setAutoLaunch(item.checked),
      },
      { type: "separator" },
      gameSuspend ? { label: "全屏应用中，已自动让位", enabled: false } : visible ? { label: "隐藏桌宠", click: hidePet } : { label: "显示桌宠", click: showPet },
      { type: "separator" },
      {
        label: "退出",
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ];
    return Menu.buildFromTemplate(template);
  }

  function rebuildTrayMenu() {
    if (!tray) return;
    tray.setContextMenu(buildMenu());
  }

  function createTray() {
    const icon = nativeImage.createFromPath(path.join(__dirname, "assets", "icon.png"));
    tray = new Tray(icon.resize({ width: 32, height: 32 }));
    tray.setToolTip("奶茶桌宠");
    tray.on("click", showPet);
    rebuildTrayMenu();
  }

  function createWindow() {
    const options = {
      width: WIN_W,
      height: WIN_H,
      transparent: true,
      backgroundColor: "#00000000",
      frame: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: state.topmost,
      hasShadow: false,
      focusable: false,
      show: false,
      title: "奶茶桌宠",
      icon: path.join(__dirname, "assets", "icon.ico"),
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
        spellcheck: false,
      },
    };
    win = new BrowserWindow(options);
    win.setMenuBarVisibility(false);
    win.setResizable(false);
    win.setMaximizable(false);
    win.setFullScreenable(false);
    win.on("will-resize", (event) => event.preventDefault());
    const initialSize = win.getBounds();
    fixedWindowSize = { width: initialSize.width, height: initialSize.height };
    // Some Windows drag/snap paths bypass will-resize. Re-assert the designed size on any
    // external resize so the CSS-pixel layout and taskbar math stay valid.
    win.on("resize", () => {
      if (!win || win.isDestroyed() || !fixedWindowSize) return;
      const b = win.getBounds();
      if (b.width === fixedWindowSize.width && b.height === fixedWindowSize.height) return;
      const corrected = {
        x: b.x,
        y: b.y,
        width: fixedWindowSize.width,
        height: fixedWindowSize.height,
      };
      if (state && state.dock === "bottom") {
        const display = screen.getDisplayMatching(corrected);
        corrected.x = clampX(corrected.x, display, corrected);
        corrected.y = dockedY(display, corrected);
        state.position = { x: corrected.x, y: corrected.y };
        saveState();
      }
      win.setBounds(corrected, false);
    });

    let position;
    const createdBounds = win.getBounds();
    if (state.dock === "bottom") {
      let display = screen.getPrimaryDisplay();
      if (state.position) {
        display = screen.getDisplayNearestPoint({
          x: state.position.x + createdBounds.width / 2,
          y: state.position.y + createdBounds.height / 2,
        });
      }
      const x = state.position
        ? clampX(state.position.x, display, createdBounds)
        : dockedRightX(display, createdBounds);
      position = { x, y: dockedY(display, createdBounds) };
    } else if (state.position) {
      position = clampPosition(state.position);
    } else {
      state = { ...state, dock: "bottom" };
      position = primaryDockedPosition(createdBounds);
    }
    state.position = position;
    win.setPosition(position.x, position.y, false);
    saveState();
    ignoringMouse = true;
    win.setIgnoreMouseEvents(true, { forward: true });
    win.loadFile(path.join(__dirname, "renderer", "index.html"));

    win.once("ready-to-show", () => {
      if (!win || win.isDestroyed()) return;
      win.showInactive();
      applyAlwaysOnTop();
      rebuildTrayMenu();
    });
    win.on("show", rebuildTrayMenu);
    win.on("hide", () => {
      drag = null;
      rebuildTrayMenu();
    });
    win.on("closed", () => {
      win = null;
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (event) => event.preventDefault());
  }

  function startCursorTicker() {
    if (cursorTimer) clearInterval(cursorTimer);
    cursorTimer = setInterval(() => {
      if (!win || win.isDestroyed() || !win.isVisible() || drag) return;
      if (!state || !state.topmost) return;
      const pt = screen.getCursorScreenPoint();
      const bounds = win.getBounds();
      const dx = Math.max(-1, Math.min(1, (pt.x - (bounds.x + bounds.width / 2)) / 250));
      win.webContents.send("pet:cursor", { dx });
    }, 50);
  }

  function registerIpc() {
    ipcMain.handle("pet:get-bootstrap", (event) => {
      if (!isFromPet(event)) return null;
      return { state: publicState(), catalog: characterCatalog(), sizes: SIZES, bond: bondSnapshot() };
    });

    ipcMain.handle("pet:cycle-expression", (event) => {
      if (!isFromPet(event)) return null;
      patchState(nextExpression(state));
      return publicState();
    });

    ipcMain.handle("pet:get-diagnostics", (event) => {
      if (!isFromPet(event) || !win || win.isDestroyed()) return null;
      const bounds = win.getBounds();
      const display = screen.getDisplayMatching(bounds);
      const wa = display.workArea;
      return {
        bounds,
        contentBounds: win.getContentBounds(),
        zoomFactor: win.webContents.getZoomFactor(),
        scaleFactor: display.scaleFactor,
        workArea: display.workArea,
        cursor: screen.getCursorScreenPoint(),
        ignoringMouse,
        visible: win.isVisible(),
        alwaysOnTop: win.isAlwaysOnTop(),
        dock: state.dock,
        size: state.size,
        feetInset: Number(feetInset().toFixed(2)),
        feetBottom: Number((bounds.y + bounds.height - feetInset()).toFixed(2)),
        workAreaBottom: wa.y + wa.height,
        seatedAnchor: isSeatedNow() ? seatedAnchorRatio() : null,
        sitBlocked: isSitBlocked(),
        standRemainingMs: Math.max(0, standUntil - Date.now()),
        dragging: Boolean(drag),
        draggedFromSeat: Boolean(drag && drag.lifted),
        dialogueApi: { ...dialogueApi },
        bond: bondSnapshot(),
        gameSuspend,
        hotkeys: hotkeyStatus.map(({ accelerator, ok }) => ({ accelerator, ok })),
      };
    });

    ipcMain.on("pet:set-interactive", (event, interactive) => {
      if (!isFromPet(event) || drag) return;
      setIgnoreMouse(!interactive);
    });

    ipcMain.on("pet:set-dialogue-open", (event, open) => {
      if (!isFromPet(event)) return;
      if (open) {
        if (!dialogueOpen) openDialogue();
      } else {
        closeDialogue();
      }
    });

    ipcMain.handle("pet:send-user-message", (event, rawText) => {
      if (!isFromPet(event)) return { ok: false, error: "unauthorized" };
      const checked = cleanDialogueText(rawText);
      if (checked.error) return { ok: false, error: checked.error };
      const message = recordMessage("user", checked.text, "desktop");
      awardBond("chat");
      enqueueLocalReply(message);
      return { ok: true, id: message.id, localReply: localReply.enabled };
    });

    ipcMain.handle("pet:touch-bond", (event) => {
      if (!isFromPet(event)) return { ok: false, delta: 0 };
      const result = awardBond("touch");
      return {
        ok: true,
        delta: result ? result.delta : 0,
        levelUp: Boolean(result && result.levelUp),
      };
    });

    ipcMain.on("pet:drag-start", (event) => {
      if (!isFromPet(event) || !win || win.isDestroyed()) return;
      const cursor = screen.getCursorScreenPoint();
      const bounds = win.getBounds();
      drag = { startCursor: cursor, startWindow: { x: bounds.x, y: bounds.y }, startBounds: bounds, snapped: state.dock === "bottom" };
    });

    ipcMain.on("pet:drag-move", (event) => {
      if (!isFromPet(event) || !drag || !win || win.isDestroyed()) return;
      if (!drag.lifted && isSeatedNow()) {
        // Picked up straight from the seated pose: switch to standing at once, whether
        // she's lifted into the air or just nudged sideways along the taskbar.
        drag.lifted = true;
        standUntil = Date.now() + STAND_COOLDOWN_MS;
        state = { ...state, dock: "free" };
        broadcastState();
      }
      const cursor = screen.getCursorScreenPoint();
      let x = Math.round(drag.startWindow.x + cursor.x - drag.startCursor.x);
      let y = Math.round(drag.startWindow.y + cursor.y - drag.startCursor.y);
      const display = screen.getDisplayNearestPoint(cursor);
      const dockLine = display.workArea.y + display.workArea.height;
      const feetY = y + drag.startBounds.height - feetInset();
      if (feetY >= dockLine - DOCK_SNAP_DISTANCE) {
        // Near the bottom edge her feet snap to the top of the taskbar and slide along it.
        x = clampX(x, display, drag.startBounds);
        y = dockedY(display, drag.startBounds);
        drag.snapped = true;
      } else {
        // Never let a free-floating drag leave the usable screen. Without this clamp a fast
        // downward sweep could move the window off-screen before the snap threshold is evaluated.
        x = clampX(x, display, drag.startBounds);
        const minY = display.workArea.y;
        const maxY = Math.max(minY, display.workArea.y + display.workArea.height - drag.startBounds.height);
        y = Math.min(Math.max(y, minY), maxY);
        drag.snapped = false;
      }
      win.setPosition(x, y, false);
    });

    ipcMain.handle("pet:drag-end", (event) => {
      if (!isFromPet(event) || !drag || !win || win.isDestroyed()) return { moved: false };
      const cursor = screen.getCursorScreenPoint();
      const moved = Math.hypot(cursor.x - drag.startCursor.x, cursor.y - drag.startCursor.y) > 3;
      const snapped = drag.snapped;
      const lifted = Boolean(drag.lifted);
      drag = null;
      if (moved) {
        let [x, y] = win.getPosition();
        state = { ...state, position: { x, y }, dock: snapped ? "bottom" : "free" };
        if (snapped) {
          if (lifted) standUntil = Date.now() + STAND_COOLDOWN_MS;
          // Re-seat with the right anchor for the new docked state (seated normal uses
          // the hip/seat line; reaction poses stand on the taskbar top as before).
          const display = screen.getDisplayNearestPoint(cursor);
          y = dockedY(display, win.getBounds());
          win.setPosition(x, y, false);
          state.position = { x, y };
        }
        saveState();
        broadcastState();
        scheduleStandRecovery();
      } else if (lifted) {
        state = { ...state, dock: "bottom" };
        broadcastState();
        scheduleStandRecovery();
      }
      return { moved, docked: snapped };
    });

    ipcMain.on("pet:show-context-menu", (event) => {
      if (!isFromPet(event) || !win || win.isDestroyed()) return;
      buildMenu().popup({ window: win });
    });
  }

  function registerHotkeys() {
    const definitions = [
      { accelerator: "CommandOrControl+Alt+M", run: () => patchState(toggleCharacter(state)) },
      { accelerator: "CommandOrControl+Alt+E", run: () => patchState(nextExpression(state)) },
      { accelerator: "CommandOrControl+Alt+1", run: () => patchState({ expression: 0 }) },
      { accelerator: "CommandOrControl+Alt+2", run: () => patchState({ expression: 1 }) },
      { accelerator: "CommandOrControl+Alt+3", run: () => patchState({ expression: 2 }) },
      { accelerator: "CommandOrControl+Alt+T", run: openDialogue },
      { accelerator: "CommandOrControl+Alt+0", run: () => resetPosition() },
    ];
    hotkeyStatus = definitions.map(({ accelerator, run }) => {
      let ok = false;
      try {
        ok = globalShortcut.register(accelerator, run);
      } catch (error) {
        console.error("Could not register shortcut:", accelerator, error);
      }
      if (!ok) console.error("Shortcut unavailable:", accelerator);
      return { accelerator, ok };
    });
  }

  app.on("second-instance", () => {
    if (!app.isReady()) return;
    if (!win) createWindow();
    else showPet();
  });

  app.whenReady().then(() => {
    store = new Store({ name: "settings", defaults: { state: DEFAULT_STATE } });
    state = normalizeState(store.get("state", DEFAULT_STATE));
    bond = normalizeBond(store.get("bond", {}));
    store.set("bond", bond);

    createTray();
    createWindow();
    registerIpc();
    registerHotkeys();
    startDialogueApi();
    startFullscreenWatcher();
    startCursorTicker();
    topmostGuardTimer = setInterval(reassertTopmost, 300);
  }).catch((error) => {
    console.error("Failed to start pet:", error);
    app.quit();
  });

  app.on("activate", () => {
    if (!app.isReady()) return;
    if (!win) createWindow();
    else showPet();
  });

  app.on("window-all-closed", () => {
    // Keep the tray icon and the pet alive even if the window is closed unexpectedly.
  });

  app.on("before-quit", () => {
    quitting = true;
    if (fullscreenWatcher) {
      fullscreenWatcher.stop();
      fullscreenWatcher = null;
    }
    if (cursorTimer) clearInterval(cursorTimer);
    cursorTimer = null;
    if (topmostGuardTimer) clearInterval(topmostGuardTimer);
    topmostGuardTimer = null;
    if (standRecoveryTimer) clearTimeout(standRecoveryTimer);
    standRecoveryTimer = null;
    if (dialogueServer) {
      dialogueServer.stop().catch(() => {});
      dialogueServer = null;
    }
  });

  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
  });
}
