"use strict";

// Pure catalog + state helpers. No Electron types are imported here so this file can be unit-tested by plain Node.

const CHARACTERS = Object.freeze({
  milk: Object.freeze({
    id: "milk",
    name: "奶茶",
    blinkFile: "milk_blink.png",
    seatedFile: "milk_seated.png",
    seatedBlinkFile: "milk_seated_blink.png",
    gazeLeftFile: "milk_gaze_left.png",
    gazeRightFile: "milk_gaze_right.png",
    seatedGazeLeftFile: "milk_seated_gaze_left.png",
    seatedGazeRightFile: "milk_seated_gaze_right.png",
    expressions: Object.freeze([
      Object.freeze({ key: "milk_normal", label: "平常", file: "milk_normal.png", bubble: "嗯？怎么啦？" }),
      Object.freeze({ key: "milk_sugar", label: "犯糖", file: "milk_sugar.png", bubble: "啊……？我、我吗……" }),
      Object.freeze({ key: "milk_eureka", label: "恍然大悟", file: "milk_eureka.png", bubble: "欸——原来是这样吗！" }),
    ]),
    lines: Object.freeze({
      head: Object.freeze([
        "嘿嘿……再摸一下也可以。",
        "唔，头发会被你摸乱的……不过没关系。",
        "手好暖呀。",
        "摸头的话……要多摸一会儿哦。",
      ]),
      body: Object.freeze([
        "呀！别、别突然戳我……",
        "那里很痒的啦。",
        "怎么啦？想喝奶茶了吗？",
        "唔……是在和我玩吗？",
      ]),
      tail: Object.freeze([
        "尾巴不可以乱碰啦！",
        "毛、毛要炸起来了……",
        "喵——尾巴不是玩具。",
        "只许轻轻摸一下。",
      ]),
      head2: Object.freeze([
        "唔……再、再摸一会儿……也可以。",
        "嘿嘿……这里，有点舒服……",
      ]),
      head3: Object.freeze([
        "呜……别、别停下来呀……",
        "再摸下去……我、我要化掉了……",
      ]),
      body2: Object.freeze([
        "呀……你、你故意的吧？",
        "那里真的……很、很怕痒啦。",
      ]),
      body3: Object.freeze([
        "噗……别、别挠了！我、我要笑出来了……",
        "呜……再戳我、我就躲起来……",
      ]),
      tail2: Object.freeze([
        "唔……尾巴，要竖起来了……",
        "别、别又碰那里……",
      ]),
      tail3: Object.freeze([
        "喵——！再、再碰的话……我真的要生气了哦！",
        "尾、尾巴不是给你这样玩的啦！",
      ]),
      drag: Object.freeze([
        "欸欸——要带我去哪？",
        "哇啊，轻一点……",
        "要飞起来了……",
      ]),
      drop: Object.freeze([
        "安全着陆。",
        "呼……脚踏实地真好。",
      ]),
      idle: Object.freeze([
        "今天也要好好吃饭呀。",
        "我就在这里陪你。",
        "唔……有点想吃甜的了。",
        "你忙你的，我帮你看着桌面。",
        "窗外的风好舒服。",
        "盯着屏幕太久的话，要记得眨眼睛哦。",
      ]),
      thoughts: Object.freeze([
        "唔……刚才是不是笑得有点傻呀。",
        "其实……被你摸头的时候，我有一点点开心。",
        "要不要提醒你喝口水呢……还是算了。",
        "如果我也能帮上你的忙，就好了。",
        "嘿嘿……今天的我，是不是也很可爱？",
      ]),
      thoughtsMorning: Object.freeze([
        "早上的光……软软的，好想再赖一小会儿。",
        "今天也，要从一杯温水开始呀。",
      ]),
      thoughtsEvening: Object.freeze([
        "天快黑了……今天的你，累不累呀？",
        "晚风凉凉的，记得加件外套哦。",
      ]),
      thoughtsLateNight: Object.freeze([
        "这么晚还没睡呀……我陪你把这一小段忙完。",
        "唔……再熬夜的话，明天会没精神的哦。",
      ]),
      thoughtsAfterTouch: Object.freeze([
        "刚才被摸头的地方……好像还留着一点暖意。",
        "嘿嘿……下次再摸得轻一点，也不介意。",
      ]),
      bondUp: Object.freeze([
        "嘿嘿……我们是不是，更亲近一点了？",
        "谢谢你一直陪我。你的事，我都有好好记住哦。",
      ]),
      sleepy: Object.freeze([
        "哈啊……有一点困了。",
        "就眯一小会儿……",
        "眼皮好重……",
      ]),
      wakeNatural: Object.freeze([
        "唔……睡了一小会儿。",
        "嗯？我醒着，我刚才醒着。",
        "呼……精神多了。",
      ]),
      wakeManual: Object.freeze([
        "唔……我醒了，我醒了。",
        "啊，被你发现了……",
        "嗯？怎么啦，我没睡着。",
      ]),
    }),
  }),
  naic: Object.freeze({
    id: "naic",
    name: "异教徒 naic",
    blinkFile: "naic_blink.png",
    seatedFile: "naic_seated.png",
    seatedBlinkFile: "naic_seated_blink.png",
    gazeLeftFile: "naic_gaze_left.png",
    gazeRightFile: "naic_gaze_right.png",
    seatedGazeLeftFile: "naic_seated_gaze_left.png",
    seatedGazeRightFile: "naic_seated_gaze_right.png",
    expressions: Object.freeze([
      Object.freeze({ key: "naic_normal", label: "平常", file: "naic_normal.png", bubble: "……看什么。" }),
      Object.freeze({ key: "naic_forced", label: "强颜欢笑", file: "naic_forced.png", bubble: "……我没事。" }),
      Object.freeze({ key: "naic_threat", label: "威胁", file: "naic_threat.png", bubble: "你的账，还没清呢。" }),
    ]),
    lines: Object.freeze({
      head: Object.freeze([
        "……手拿开。",
        "……只准摸一下。",
        "胆子不小。",
        "别得寸进尺。",
      ]),
      body: Object.freeze([
        "别碰。",
        "……你想被记账吗。",
        "手，往哪放呢。",
        "……下不为例。",
      ]),
      tail: Object.freeze([
        "尾巴不是给你玩的。",
        "……松手。",
      ]),
      head2: Object.freeze([
        "……还摸？",
        "……手，胆子越来越大了。",
      ]),
      head3: Object.freeze([
        "……够了。",
        "……再摸，后果自负。",
      ]),
      body2: Object.freeze([
        "……别得寸进尺。",
        "……第二次了。",
      ]),
      body3: Object.freeze([
        "……你是真的不怕我。",
        "……下不为例，说第三遍就没有了。",
      ]),
      tail2: Object.freeze([
        "……还敢碰。",
        "……手，不想要了？",
      ]),
      tail3: Object.freeze([
        "……够了。",
        "……最后警告。",
      ]),
      drag: Object.freeze([
        "……要带我去哪。",
        "别拎着我。",
      ]),
      drop: Object.freeze([
        "……到了？",
        "脚沾地了。",
      ]),
      idle: Object.freeze([
        "……看什么。",
        "别盯着屏幕看太久。",
        "账，还没清。",
        "安静一点。",
        "……我在。",
        "别把时间浪费在我身上。",
      ]),
      thoughts: Object.freeze([
        "……那家伙，今天会不会来搭话。",
        "……才没有在等谁。",
        "……刚才是不是说得太重了。",
        "……要是他先开口，就勉强听一句。",
        "……这笔账，记着记着，好像也没那么生气了。",
      ]),
      thoughtsMorning: Object.freeze([
        "……早晨的空气，还算清醒。",
        "……别空着肚子出门。",
      ]),
      thoughtsEvening: Object.freeze([
        "……天黑了。手上的事，收一收。",
        "……夜风起来，披件衣服。",
      ]),
      thoughtsLateNight: Object.freeze([
        "……这么晚还不睡，是嫌明天不够累？",
        "……我只等到这里。剩下的，明天再说。",
      ]),
      thoughtsAfterTouch: Object.freeze([
        "……刚才，手放在哪里了。",
        "……算了。只此一次。",
      ]),
      bondUp: Object.freeze([
        "……别误会。只是记了你一笔好的。",
        "……你还在。那就，再多待一会儿。",
      ]),
      sleepy: Object.freeze([
        "……闭目养神。",
        "……安静一会儿。",
        "只是稍微闭一下眼。",
      ]),
      wakeNatural: Object.freeze([
        "……时间到了。",
        "……休息结束。",
        "……嗯，醒了。",
      ]),
      wakeManual: Object.freeze([
        "……我没睡。",
        "……只是闭目养神。",
        "……有事？",
      ]),
    }),
  }),
  disguise: Object.freeze({
    id: "disguise",
    name: "伪装女仆 naic",
    blinkFile: "naic_disguise_blink.png",
    gazeLeftFile: "naic_disguise_gaze_left.png",
    gazeRightFile: "naic_disguise_gaze_right.png",
    // Her own look stays glasses-free and cool-eyed; only the maid outfit/hair is borrowed.
    seatedFile: "naic_disguise_seated.png",
    seatedBlinkFile: "naic_disguise_seated_blink.png",
    seatedGazeLeftFile: "naic_disguise_seated_gaze_left.png",
    seatedGazeRightFile: "naic_disguise_seated_gaze_right.png",
    expressions: Object.freeze([
      Object.freeze({ key: "naic_disguise", label: "努力伪装", file: "naic_disguise.png", bubble: "你、你好……那、那个……请、请多关照。" }),
    ]),
    lines: Object.freeze({
      head: Object.freeze([
        "嘿、嘿嘿……那、那个……再、再摸一下，也、也可以。",
        "唔……头、头发会乱的……不、不过，没关系。",
        "手……手、好暖呀。",
      ]),
      body: Object.freeze([
        "呀！别、别突然……突、突然戳我……",
        "那、那里……很、很痒的啦。",
        "怎、怎么啦？想、想喝点甜的吗？",
      ]),
      tail: Object.freeze([
        "尾、尾巴……不、不可以乱碰啦！",
        "毛、毛要……要炸起来了……",
        "只、只许……轻轻、轻轻摸一下。",
      ]),
      head2: Object.freeze([
        "唔……再、再摸一会儿……也、也可以。",
        "嘿、嘿嘿……有、有点舒服……",
      ]),
      head3: Object.freeze([
        "呜……别、别停下来呀……",
        "再、再摸下去……我、我要化掉了……",
      ]),
      body2: Object.freeze([
        "呀……你、你故意的吧？",
        "那、那里真的……很、很怕痒啦。",
      ]),
      body3: Object.freeze([
        "噗……别、别挠了！我、我要笑出来了……",
        "呜……再、再戳我……我、我就躲起来……",
      ]),
      tail2: Object.freeze([
        "唔……尾、尾巴，要竖起来了……",
        "别、别又碰那里……",
      ]),
      tail3: Object.freeze([
        "喵——！再、再碰的话……我、我真的要生气了哦！",
        "尾、尾巴不是给你这样玩的啦！",
      ]),
      drag: Object.freeze([
        "欸、欸欸——要、要带我去哪？",
        "轻、轻一点……好、好晃……",
        "要、要飞、飞起来了……",
      ]),
      drop: Object.freeze([
        "安、安全着陆。……呼。",
        "呼……脚、脚踏实地，真、真好。",
      ]),
      idle: Object.freeze([
        "今、今天也……要、要好好吃饭呀。",
        "我、我……我就在这里陪你。",
        "唔……有、有点想吃甜的了。",
        "你、你忙你的……我、我帮你看着桌面。",
        "窗、窗外的风……好、好舒服。",
        "盯、盯着屏幕……太久的话，要、要记得眨眼睛哦。",
      ]),
      thoughts: Object.freeze([
        "如、如果……能、能帮上你的忙……就、就好了。",
        "刚、刚才……有没有、说错话呢……",
        "唔……我、我这样……是不是、太严肃了……",
        "如、如果……你、你不嫌弃的话……多、多待一会儿……也、也可以。",
        "嘿、嘿嘿……被、被摸头的时候……好像、好像有点安心。",
      ]),
      thoughtsMorning: Object.freeze([
        "早、早上好……今、今天也、也请多关照……",
        "唔……早、早饭……要、要记得吃哦。",
      ]),
      thoughtsEvening: Object.freeze([
        "天、天黑了……你、你今天、辛不辛苦呀？",
        "晚、晚上凉……要、要加、加件衣服……",
      ]),
      thoughtsLateNight: Object.freeze([
        "这、这么晚了……还、还没睡吗……我、我陪、陪你一会儿……",
        "再、再熬夜……明、明天会、会没精神的哦……",
      ]),
      thoughtsAfterTouch: Object.freeze([
        "刚、刚才……被、被摸头的地方……还、还暖暖的……",
        "嘿、嘿嘿……下、下次……轻、轻一点，也、也可以……",
      ]),
      bondUp: Object.freeze([
        "刚、刚才……我、我是不是……被你看见了一点……",
        "这、这不算什么……只是、只是账上……多了一笔。",
      ]),
      sleepy: Object.freeze([
        "哈、哈啊……有、有一点困了。",
        "就、就眯……眯一小会儿……",
        "眼、眼皮……好重……",
      ]),
      wakeNatural: Object.freeze([
        "唔……睡、睡了一小会儿。",
        "嗯？我、我醒着……我刚才醒着。",
        "呼……精、精神多了。",
      ]),
      wakeManual: Object.freeze([
        "唔……我醒了……我、我醒了。",
        "嗯？怎、怎么啦……我、我没睡着。",
        "啊，我、我醒着……刚才、刚才只是闭了闭眼。",
      ]),
    }),
  }),
});

const FORM_ORDER = Object.freeze(["milk", "naic", "disguise"]);
const SIZES = Object.freeze([220]);
const DEFAULT_STATE = Object.freeze({ character: "milk", expression: 0, size: 220, topmost: true, dock: "bottom" });
const BOND_MAX = 100;
const BOND_DAILY_CAP = 30;
const BOND_LEVELS = Object.freeze([
  Object.freeze({ level: 1, min: 0, key: "new", label: "初识" }),
  Object.freeze({ level: 2, min: 8, key: "familiar", label: "熟悉" }),
  Object.freeze({ level: 3, min: 24, key: "close", label: "亲近" }),
  Object.freeze({ level: 4, min: 48, key: "trusted", label: "信赖" }),
  Object.freeze({ level: 5, min: 76, key: "bonded", label: "羁绊" }),
  Object.freeze({ level: 6, min: 100, key: "special", label: "很重要" }),
]);

function bondDayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function normalizeBond(raw, now = new Date()) {
  const input = raw && typeof raw === "object" ? raw : {};
  const points = Number.isFinite(input.points) ? Math.max(0, Math.min(BOND_MAX, Math.floor(input.points))) : 0;
  const today = bondDayKey(now);
  const sameDay = input.day === today;
  const earnedToday = sameDay && Number.isFinite(input.earnedToday)
    ? Math.max(0, Math.min(BOND_DAILY_CAP, Math.floor(input.earnedToday)))
    : 0;
  return { points, day: today, earnedToday };
}

function bondInfo(points) {
  const safe = Number.isFinite(points) ? Math.max(0, Math.min(BOND_MAX, Math.floor(points))) : 0;
  let index = 0;
  for (let i = 0; i < BOND_LEVELS.length; i += 1) {
    if (safe >= BOND_LEVELS[i].min) index = i;
  }
  const current = BOND_LEVELS[index];
  const next = BOND_LEVELS[index + 1] || null;
  return {
    points: safe,
    max: BOND_MAX,
    level: current.level,
    key: current.key,
    label: current.label,
    nextAt: next ? next.min : null,
    nextLabel: next ? next.label : null,
    progressPct: next ? Math.round(((safe - current.min) / (next.min - current.min)) * 100) : 100,
  };
}

function addBond(raw, amount, now = new Date()) {
  const before = normalizeBond(raw, now);
  const requested = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  const delta = Math.min(requested, BOND_MAX - before.points, BOND_DAILY_CAP - before.earnedToday);
  const next = { points: before.points + delta, day: before.day, earnedToday: before.earnedToday + delta };
  return {
    bond: next,
    delta,
    info: bondInfo(next.points),
    levelUp: bondInfo(next.points).level > bondInfo(before.points).level,
    cappedByDaily: delta < requested && before.earnedToday >= BOND_DAILY_CAP,
    cappedByMax: delta < requested && next.points >= BOND_MAX,
  };
}

function normalizeState(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const character = Object.prototype.hasOwnProperty.call(CHARACTERS, input.character) ? input.character : DEFAULT_STATE.character;
  const list = CHARACTERS[character].expressions;
  const expression = Number.isInteger(input.expression) && input.expression >= 0 && input.expression < list.length
    ? input.expression
    : 0;
  const size = SIZES.includes(input.size) ? input.size : DEFAULT_STATE.size;
  const topmost = input.topmost !== false;
  const dock = input.dock === "free" ? "free" : "bottom";
  const state = { character, expression, size, topmost, dock };
  if (input.position && Number.isFinite(input.position.x) && Number.isFinite(input.position.y)) {
    state.position = { x: Math.round(input.position.x), y: Math.round(input.position.y) };
  }
  return state;
}

function currentExpression(state) {
  const safe = normalizeState(state);
  return CHARACTERS[safe.character].expressions[safe.expression];
}

function nextExpression(state) {
  const safe = normalizeState(state);
  const count = CHARACTERS[safe.character].expressions.length;
  return { ...safe, expression: (safe.expression + 1) % count };
}

function toggleCharacter(state) {
  const safe = normalizeState(state);
  const character = FORM_ORDER[(FORM_ORDER.indexOf(safe.character) + 1) % FORM_ORDER.length];
  // milk ↔ naic share three parallel expression slots; the standalone disguise form has
  // one pose, so entering it resets to 0 and leaving it starts milk at normal again.
  const expression = Math.min(safe.expression, CHARACTERS[character].expressions.length - 1);
  return { ...safe, character, expression };
}

function stateForRenderer(state) {
  const safe = normalizeState(state);
  return { character: safe.character, expression: safe.expression, size: safe.size, topmost: safe.topmost, dock: safe.dock };
}

function characterCatalog() {
  return FORM_ORDER.map((id) => ({
    id,
    name: CHARACTERS[id].name,
    blinkFile: CHARACTERS[id].blinkFile,
    seatedFile: CHARACTERS[id].seatedFile,
    seatedBlinkFile: CHARACTERS[id].seatedBlinkFile,
    gazeLeftFile: CHARACTERS[id].gazeLeftFile,
    gazeRightFile: CHARACTERS[id].gazeRightFile,
    seatedGazeLeftFile: CHARACTERS[id].seatedGazeLeftFile,
    seatedGazeRightFile: CHARACTERS[id].seatedGazeRightFile,
    lines: CHARACTERS[id].lines,
    expressions: CHARACTERS[id].expressions.map(({ key, label, bubble, file }) => ({ key, label, bubble, file })),
  }));
}

module.exports = {
  CHARACTERS,
  FORM_ORDER,
  SIZES,
  DEFAULT_STATE,
  BOND_MAX,
  BOND_DAILY_CAP,
  BOND_LEVELS,
  normalizeState,
  normalizeBond,
  bondInfo,
  addBond,
  currentExpression,
  nextExpression,
  toggleCharacter,
  stateForRenderer,
  characterCatalog,
};
