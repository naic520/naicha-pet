# 奶茶 · 小号全身桌宠形象（第 4 稿）

## 定稿方向

蓝本为第 3 稿的简化平涂 Q 版，衣着按第 4 稿换成**维多利亚女仆装 + 白手套**。

- 约 2 头身，圆脸、大头、短手短脚，正面站姿，全身从耳尖到鞋底完整。
- 发型改成大开大合的刘海、两侧短侧发和两条短短的低双马尾；没有原先那些细长发丝。
- 保留：奶白毛、白猫耳（墨黑耳尖）、玫瑰粉红爱心瞳、玫瑰粉圆框眼镜、两朵粉花发饰、白尾巴。
- 衣着：深炭棕高领长袖维多利亚连衣裙、白色荷叶边围裙、白色蕾丝女仆头饰、酒红领结、**白色手套**、白袜、深色粉色系带短靴。
- 画法：粗而干净的暖棕线条、平涂色块、极少阴影；没有蕾丝洞、刺绣、拉链、抽绳等碎细节，240px 高时仍能辨认。

## 成品文件

| 文件 | 用途 |
| --- | --- |
| `奶茶桌宠_全身立绘_透明.png` | 母版：1568 × 2344，RGBA PNG，透明背景，四周 64px 透明留边 |
| `奶茶桌宠_小号240px高_透明.png` | 小号透明 PNG，人物约 240px 高，182 × 272 |
| `奶茶桌宠_全身预览.png` | 浅暖底上的全身预览 |
| `奶茶桌宠_桌面大小预览.png` | 模拟桌面上 180 / 240 / 320px 三种高度的观感 |

## 稿次说明

- `raw/v4_a.jpg`：**最终采用稿**（简化女仆装 + 白手套）。
- `raw/v3_a.jpg`：简化平涂测试稿（连帽裙），比例和画风被 v4 沿用，衣着已替换。
- `raw/v2_a.jpg`：第 2 稿（较细的 Q 版，双马尾连帽裙），被批评细节仍偏多。
- `raw/v1_a.jpg`、`raw/v1_b.jpg`：第 1 版，比例和气质不合格，已弃用。
- `prompt.txt`、`prompt_v2.txt`、`prompt_v3.txt`、`prompt_v4.txt`：各稿提示词。
- `refs/`：奶茶设定参考、裁剪后的维多利亚女仆正面参考。
- `cutout.py`、`preview_v2.py`、`finalize.py`：绿幕抠透明、预览、输出脚本。

## 追加：表情差分（6 张透明 PNG）

奶茶新增两张：

- `表情差分/奶茶_犯糖_透明.png` — 双眼放空（高光变淡、心形瞳变浅）、一只白手套抬起来指着自己、嘴角流口水，配一滴汗。
- `表情差分/奶茶_恍然大悟_透明.png` — 眼睛重新亮起来、张嘴“哦”的样子、食指竖起，右上角加了两颗小星光。

异教徒 naic 是另一个新形象，不是换色：没有眼镜、脸更冷、深酒红眼配小白心瞳，兜帽是深炭色秘教长袍，袖口和下摆有银灰几何纹，领口是酒红胸针。

- `异教徒naic/naic_平常_透明.png` — 基础冷脸，双手空着。
- `异教徒naic/naic_强颜欢笑_透明.png` — **不张嘴**：嘴唇闭紧成一条**很小、近乎平直、只带一点柔和弧度**的嘴线，不打弯也不发抖；两只手的食指捏住这条小嘴线的两端往外拉，想把嘴角拉成微笑，但只能拉成这样；眼睛委屈带泪、脸侧有汗。想笑却做不到。
- `异教徒naic/naic_威胁_透明.png` — 压眉、眼泛红光、露出小尖牙，身后暗酒红/黑焰、几颗小菱形星。**没有武器、没有血**。

这 6 张都是 1752 × 2336 的 RGBA PNG，同一套使用同一个画布，切换时位置不会跳。奶茶和异教徒 naic 各是一套；`预览_奶茶_三个表情.png`、`预览_异教徒naic_三个表情.png`、`预览_240px实际大小.png` 是拼好的预览。

原始生成图在 `表情差分/raw/`、`异教徒naic/raw/`，提示词同目录；`key_green.py` 负责绿幕抠透明，`make_expression_sheets.py` 负责复制并对齐成品、生成预览。

## 当前状态（v0.17.3）

- **v0.17.3 读到 naic 补全包并校正口径**：还读了 `D:\专用\naic奶茶_补全包` 的《人物档案》《运行细则》《创作指引与成长弧光》《生平与时间线》。奶茶补上正典的“轻快、带点迷糊”和慢软并存的少女感（不是阴沉苦情，也不是亢奋客服）；naic 更强调“能沉默就不多说、眼里狠利、拒绝让人记住这时的自己”，仍保留救命时怕伤到在乎之人的疏离。这份补全包是跑团/写作细则，战斗数值、债痕墨痕等不塞进日常聊天 prompt。

- **v0.17.2 人设改用正典重写**：读完 D:\专用 的《naic（奶茶）·角色设定·正式版》《角色卡-naic（奶茶）》《OC设定集-naic（奶茶）》后替换了之前手写的“元气/傲娇”版。奶茶：实龄7岁、慢软礼貌怕麻烦、想要被爱却笨拙、爱吃奶油、被夸摸头会当机、眼镜是运线滤网+护符；不是营业型元气客服。naic：与奶茶同体底层真我、知道全部记忆、冷淡精确、嗜血收账但怕伤到在意的人所以疏离；被问名字答 naic，“奶茶是谁”答“她是我……想成为的样子。”。伪装女仆 naic：奶茶的女仆装/双马尾、无眼镜深红冷眼木头脸、拘谨，带奶茶记忆却努力用温软口吻；明显结巴，禁词增加“模仿/扮演”，重试一次否则兜底。真实程序验证：naic 形态问“奶茶是谁？”约0.46s 回正典句；直连 Qwen 冒烟奶茶答“我七岁/奶油蛋糕/眼镜过滤运线”，naic答“naic/保持距离不是怕自己受伤而是怕伤到你”，伪装套话违规时重试可得到合规结巴句。


- **v0.17.0 接入本机 Qwen 自动回复**：主进程新增 `src/qwen-bridge.js`，默认 POST `http://127.0.0.1:11434/api/chat`（Ollama），模型 `qwen2.5-zh:latest`（实测 Q4_K_M、7.6B，热身后约0.3–1.4秒一条短回复）。桌面 `Ctrl+Alt+T` 的 user 消息现在会自动排队调用本地 Qwen，按发送时形态选人设的 system prompt（奶茶：温柔元气；异教徒 naic：冷淡嘴硬；伪装女仆 naic：明显结巴、克制温和，带奶茶记忆但不提禁词）；最近14条上下文、串行队列、90秒超时；回复写入 `role:"pet", source:"qwen"` 并触发全部层共同容器的弹跳和气泡。失败/伪装形态禁词或结巴检查不过→重试一次→角色化兜底 `source:"qwen-fallback"`，不会卡等待。`/status` 新增 `localReply` 状态；可用环境变量 `NAICHA_QWEN_MODEL`/`NAICHA_QWEN_URL` 换本地模型，`NAICHA_LOCAL_LLM=0` 关闭自动回复改用外部客户端。真实程序验证：伪装形态输入“今天好累啊，不太想动。”约1.08s得到结巴回复并显示在气泡；三形态各3条直连 Ollama smoke 全部通过人设/禁词检查。

- **v0.16.1 找到“动画在动、底图静止”的真正残因：全帧 gaze/blink 叠层没跟 sprite 一起动**：`sprite-gaze.png`/`sprite-blink.png` 不是纯眼睛透明小图，而是整张不透明立绘（不透明像素 359,976，与 base 仅眼区不同）。此前 WAAPI 小动作只作用在 `#sprite`，opacity=1 的 `#sprite-gaze` 全帧副本留在原处盖住正在动的底图，所以看着有静止底子/多图；三形态共用这层，所以不是拆件问题。v0.16.1 在 `#pet-breath` 内加共同容器 `#sprite-motion` 包住所有整帧层（base/gaze/blink/rig），`animateSprite()` 的取消和 `animate()` 都改为作用于这个容器，子层不再各自做 transform。实测 gaze opacity=1 可见时 POST /say 触发弹跳：调用日志只有 `id:'sprite-motion', duration:280`，#sprite/#sprite-gaze 均 0 条自身动画，全部随容器一起动。

- **v0.16.0 双向对话收件箱 + 上下文小心思 + 小动作随机袋**：桌面输入框不再把用户文字当桌宠台词直接显示，而是以 `role:"user"` 进入主进程内存消息日志；外部客户端用 `GET /messages?after=N` 增量取用户消息，再用 `POST /say` 回复（role:"pet"、返回消息 id、最多保留200条、重启清空）。输入框发送后显示“已发送，等她回应…”，收到 `/say` 后恢复，并触发 280ms sprite 回应弹跳。新增 `/messages` 与 `lastMessageId`，现在 `/say` 响应带 `id`。小心思按时段（早5–11、晚17–23、深夜23–5）与最近24秒被摸过头优先抽取新增的 `thoughtsMorning/Evening/LateNight/AfterTouch`（每形态各2条，伪装台词仍全部带结巴且守禁词规则）；实测23点出现奶荼深夜台词。待机小动作从固定顺序改成每轮洗牌袋，六种动作不连续重复。v0.15.0的整帧单动画约束保持不变。

- **v0.15.0 关闭重影试验，改为稳定整帧 + 新微动作 + 对话接口**：`ENABLE_RIG_PILOT=false`，奶茶头尾拆件动画停用留档；三形态都走整帧。按用户反馈（另外两个形态也有多图），确认问题在共用的动画淡出而非切块：`crossfadeTo` 不再用 `sprite-prev` 旧整帧叠着淡出，直接硬切新整帧；眨眼/眼神层去掉 opacity 过渡；所有 `sprite.animate` 小动作统一走 `animateSprite()`，开始新动作前取消上一段 transform 动画，同一时刻只保留一个主变形动画。整帧待机动作加上 `sway`（左右轻晃）和 `perk`（踮一下）轮换；待机独白约 40% 走各形态的 `lines.thoughts`（每形态5条）显示为虚线淡紫气泡。对话接口：`127.0.0.1:17321` 的 `GET /status`、`POST /say {"text":"…"}`；桌面 `Ctrl+Alt+T` 或右键/托盘「和她说句话…」打开输入框，回车发送，Esc/× 关闭。详见 `对话接口.md`。

- **v0.14.7 当时对 rig 路径的过渡修复（后续确认不是根因）**：`.sprite-layer` 原本有 `transition: opacity 160ms ease`。rig-active 一加上，旧整帧并没有立刻消失，而是在 160ms 内淡出；同时 rig 的头、尾已经开始旋转（rig 图层自身也在 160ms 内淡入）。这段时间旧整帧静止叠加在正在动的头上，像多张图片。之前只采样动画 225ms 以后，恰好错过这个窗口。修复：新增 `body.rig-transition-off .sprite-layer{transition:none!important}`，startRigHeadNod() 在加 rig-active 前加 transition-off，双 rAF 后移除；finishIdleFidget() 同样先加 transition-off，切回整帧后双 rAF 再移除。真实程序在 rig 动画 time=0 采到：classes=`rig-transition-off rig-active`，sprite 等旧层 opacity 全为 0、rig 三层全为1、transitionProperty 全为 none。此前 v0.14.5/v0.14.6 的蒙版裁剪仍保留（尾/头严格不相交），但重影根因是 opacity 过渡。

- **v0.14.6 头部静态碎边修复**：v0.14.5 虽然移除了重复头部带，但 y469–480 的下巴/发梢原像素仍静态留在 body 中，轻角度时几乎看不到，峰值会成淡的第二层轮廓。现在 head 剪切线从 y468 下移到 y480，body 从 y481 开始，两层严格不相交。真实窗口 533ms（头 +1.07°、尾 −2.02°）的浅底放大截图已看不到静态第二套边缘；0.14.5 的尾巴全量移除保持。

- **v0.14.5 尾巴峰值去重影**：v0.14.4 保留的 body 尾根 x<585 在尾巴转到 −2.2° 峰值时仍会露出一截静态尾根。此版把扩大后的整个 tail mask（含外描边）全部从 body 移除，body 不再留任何尾根像素；尾巴图层放在 body 下方，静止时补回原图。真实程序在 head time≈521ms、tail ≈−2.19° 的峰值截图只剩一条尾巴轮廓。

- **v0.14.4 尾巴残影修正**：v0.14.3 的尾巴蒙版只盖住内部+4px，body 外侧还留了一圈静态描边，所以转动时尾巴旁还能看到第二道尾。现在蒙版扩到 MaxFilter19 覆盖整圈外描边，并将 x≥585 的全部外尾像素从 body 移除；x<585 的根仍留在 body 里并被身体层和裙摆遮住。真实窗口动画第 250ms 截图检查尾巴只剩一条。

- **v0.14.3 重影修复**：重建 rig 图层——`body` 从 y≥469 开始，不再保留 y446–468 的重复头部像素；`tail` 从 body 中全部去除，不再留静止尾根副本。静止合成只剩抗锯齿 alpha 的极小舍入差；真实窗口第 220ms 截图复核头部/尾巴轮廓单层、无重影。头部和尾巴仍按各自转轴运动，依然只用于奶茶平常站立待机 tilt。


- **v0.14.1 左右手部候选图层**：从白色手套/袖口的亮色内部做连通域（每侧约4.6k像素）再膨胀4px带上墨线，得到 `milk_normal_hand_left_candidate.png`（bbox 137,632–236,716）与 `milk_normal_hand_right_candidate.png`（514,632–613,716），彩图见 `preview/rig_hand_mask_qa.png`（左绿右蓝）。目前只含白手套+荷叶边袖口，袖子与手臂主体仍在 body；拟用腕轴左(206,651)/右(544,651)。**仍是候选资产，未接入动作**；下一步补袖口下被遮的底层再拆上臂。

- **v0.14.0 独立尾巴图层已接入**：`milk_normal_tail.png` 从奶油内部洪泛 (3750px)+膨胀4px得到，尾根 x<585 留在 body 做遮挡；身体层去掉外部尾巴外描边。渲染器新增 `#rig-tail`（z-index 5，在 body 6 之下、head 7 之下顺序叠加），奶荼平常站立待机 tilt 时头 0→1.2°→−0.65°→0 与尾巴 0→−2.2°→1.6°→−0.5°→0 两个独立 WAAPI 同时 1250ms 运行，绕各自转轴。真实窗口实测第225ms头矩阵≈+0.188°、尾≈−0.402°、双动画 running、整帧透明度0；1.25s后rig class/源都清除、整帧恢复。仅此状态用拆件，其余回退整帧。

- **v0.13.1 尾巴拆分候选**：从尾巴奶油色内部做洪泛连通（3750px，bbox 554,745–642,814）再向外扩 4px 得候选蒙版（550,741–646,818），生成 `milk_normal_tail_candidate.png` 与蒙版验收图 `preview/rig_tail_mask_qa.png`，manifest 暂记尾根 pivot (556,797)。**仅候选资产，尚未替换 rig 的 body/tail、未接入动作**；下一步补裙摆压住的尾根底层并测试尾巴小摆。

透明桌宠程序已做好并安装：桌面上有「奶茶桌宠」快捷方式，具体操作看 `使用说明.md`；社区调研看 `大肥鱼桌宠调研.md`。

- 源码在 `app/`（Electron），成品在 `dist/NaichaPet-win32-x64/`，并已安装到 `%LOCALAPPDATA%\Programs\NaichaPet`。
- 全局快捷键：`Ctrl+Alt+M` 切换奶茶⇄异教徒 naic，`Ctrl+Alt+E` 换下一个表情，`Ctrl+Alt+1/2/3` 直接选当前形态的三个表情，`Ctrl+Alt+0` 召回并坐到任务栏右下角。
- 左键不再切表情：单击只是戳一下（小弹跳 + 台词）；按住拖动可移动。拖到屏幕下方会自动吸附，脚底贴在任务栏上沿；拖动及窗口尺寸都有限制，不会再拖丢。窗口被拉伸会自动恢复设计尺寸。
- 奶茶 / naic 的平常表情会随机眨眼（偶尔双眨），表情切换有 150ms 淡入淡出；仍有呼吸、鼠标轻微倾斜、眼神跟随和点击弹跳；透明区域鼠标可穿透。
- **v0.4.0 坐姿**：新增 `milk_seated.png` / `naic_seated.png`（坐姿 + 各自闭眼帧）。坐任务栏的平常表情显示专用坐姿（手放腿上、裙摆搭边、靴子垂在任务栏前）；换到反应表情时站到任务栏上；拖离任务栏恢复站姿。坐线锚点在 750×1000 画布的 85% 处，窗口位置随状态一起调整。
- **v0.4.1 置顶**：用 `setAlwaysOnTop(true, 'screen-saver', 1)` 盖到任务栏之上，避免坐姿的小腿被任务栏遮住。
- **v0.4.2 坐姿改进**：奶茶改用第二版坐姿原画（双膝略分开、双脚一高一低、靴子角度不同，更像垂着脚）及新的坐姿闭眼帧；`build_seated_frames.py` 统一做 750×1000 居中适配。
- **v0.5.0 / v0.5.1 互动与落地感**：分部位点击（头/身体/奶茶尾巴）各有台词与不同小动作；平常态空闲时随机冒一句台词（无大模型，本地台词池）。坐姿锚点按下移（260px→80%，220px→76.8%，320px→83.5%），裙摆压过任务栏上沿；加坐面接触阴影减浮空感。奶茶坐姿改回 750×1000 全幅适配，宽度/头身比与站立版一致。
- **v0.5.2 置顶守护**：每 300ms 重新 `setAlwaysOnTop(true,'screen-saver',1)` + `moveTop()`（用户关掉置顶或隐藏时跳过），修复点击任务栏一次后任务栏又盖住坐姿的问题。
- **v0.6.0 拖拽反馈**：拖动时人物按速度方向晃摆、显示拖拽台词；从椅边拎起切站立立绘；松手有落地回弹，落回任务栏恢复坐姿。新增 `drag` / `drop` 台词池。
- **v0.7.0 固定 220px + 屏幕贴边**：`SIZES=[220]`、默认 220。`horizontalVisualPadding()` 按立绘 alpha 轮廓算左右留白；`clampX()`、默认坐姿位置都改为允许透明窗口边伸出屏幕，人物轮廓贴边（默认距右 6px）。贴边时 `positionBubble()` 收窄气泡并换行、偏移箭头仍指人物。
- **v0.8.0 眼神跟随**：新增 8 张眼神差分（奶茶/naic × 站立/坐姿 × 看左/看右），由 `build_gaze_frames.py` 用眨眼差分只取眼部区域叠回原帧。光标在人物水平中心 ±0.18 以外时换对应方向的眼，回到 ±0.10 内看正前，中间留迟滞避免抖动；只有平常表情启用，闭眼眨眼层仍在最上面，坐/站切换会自动换对应差分。naic 的眼神差分保持无眼镜和偏冷的半睁眼酒红瞳；视线只动眼睛，头身不转。
- **v0.9.0 待机打瞌睡**：光标安静、无点击、无台词气泡时，约 34–48 秒后闭眼放慢呼吸 2.6 秒并冒 `sleepy` 台词；光标活动后延后，交互即醒。新增 `sleepy` 台词池（各 3 句）。
- **v0.9.1 站起冷却/拖动修复**：移除渲染器手动的异步立绘 lift，改为主进程在 `drag-move` 首次识别到从坐姿拖起时立刻 `state.dock='free'`、设置 `standUntil = now + 4000`、按站姿 `feetInset` 重算站高并广播；渲染器在 `dragging` 中姿态变化直接换 `sprite.src` 单帧硬切、不隐藏拖拽台词。`publicState.sitBlocked` 暴露冷却；冷却内即使 dock:bottom/平常表情也显示站立，到期由 `scheduleStandRecovery()` 重定位、广播并坐下。`Ctrl+Alt+0` 清冷却立即坐。
- **v0.10.0–v0.10.2 一分钟打盹与独立伪装形态**：`NAP_IDLE_MS=30000`、固定 `NAP_DURATION_MS=60000`。30 秒无指针活动/点击后闭眼打盹，开头说 `sleepy` 台词、2.6 秒后气泡变 zZz；用当前形态的闭眼帧，`body.dozing.napping` 下呼吸变 8.4 秒并加 `napNod` 低头倾斜动画。`napWakeTimer` 60 秒自然醒（`wakeNatural` 台词），鼠标一移动或点击即 `wakeFromNap('manual')` 醒（`wakeManual`）；醒来瞬间会重置活动计时，让下一次短休需再等约半分钟。点着醒来的那一下只叫醒，不再顺手摸头。伪装形态 `disguise` 加入 `FORM_ORDER`（`Ctrl+Alt+M` 循环：奶茶→naic→伪装女仆→奶茶）；单独只有「努力伪装」一个表情，单独有全套站/坐、闭眼、左右看与 9 组台词资源。她入座仍走 `seatedFile` 检查、主进程 `isSeatedNow()` 与坐线 `0.768`；不再是“没有坐姿的第三形态”。
- **v0.10.3 拘谨坐姿/不露馅台词**：`naic_disguise_seated.png` 换成 `disguise_seated_v2` 正经坐姿（原文 `seated_naic_v2.jpg` 提供体态：挺直、膝盖并拢、双手并放、靴子齐平）；`disguise_seated_v1_blink.jpg`（v2 的闭眼重生成）只叠眼皮生成坐姿闭眼帧，`gaze_work/naic_disguise_seated_*` 重新生成左右看帧，`build_gaze_frames` 重跑。伪装台词池全部改成不自认在装/练习的说法，测试校验不出现“装、练习、大概、学得、语气”这些字眼；仍保留轻微结巴与短句的僵硬感。
- **v0.10.4 记忆式复刻说话**：`disguise` 的 bubble 与 9 组台词全部改写为奶茶平时语气的复刻（好好吃饭、陪你、想吃甜、眨眼睛、安全着陆、犯困…），带些许结巴/停顿，但不出现“奶茶”二字、不承认在装或练习；测试新增禁词“奶茶”。坐姿新稿闭眼/眼神帧沿用。
- **v0.10.5 更明显的结巴复刻**：`disguise` 全部对白加强犹豫重复（如“今、今天也……要、要好好吃饭呀。”）；测试新增正向约束——每句都有顿号/省略号等停顿，至少 70% 台词含中文重复起音。内容与关怀语气仍取自奶茶，但不会出现“奶茶”或自认在装。
- **v0.11.0 醒着时的待机小动作**：`renderer` 新增 `scheduleIdleFidget` / `runIdleFidget` / `finishIdleFidget`。静止≥6.5s 且非打盹时按 `glance-left → glance-right → tilt → stretch` 轮换：眼神差分 + `--idle-tilt` ±2.4°/`--idle-y` −1px；轻歪头 +2.2–2.8°；或 980ms `sprite.animate` 舒展。`#pet-tilt` 改用 `rotate(calc(var(--tilt) + var(--idle-tilt)))` 与 `--idle-y`，和光标跟随独立。点击/拖拽/光标移动/形态切换/打盹都会收掉动作；`body.dataset.idleAction` 仅用于验证时读取，结束会清除。
- **v0.12.0 连续触摸的情绪分层**：`nextInteractionLevel(zone)` 用 `interactionStreak` 记录同部位 3.6s 内连击；第 2/3 层读取 `head2/head3/body2/body3/tail2/tail3` 台词；第 3 层后清零并进入 1.8s `interactionCooldownUntil`。动画分层：奶茶/伪装的摸头 1→2→3 层闭眼 950→1500→2200ms，2/3 层加 680ms `happySquirm`；naic 第 2 层闭眼 1250ms、第 3 层改睁眼 `wiggle(0.95)`。身体晃动 0.75→1.05→1.45，尾巴 1.3→1.65→2.0，第三层气泡 3600ms。状态广播/换形态/换姿势会重置连击。三种形态各增加 12 条分层台词。
- **v0.12.1 拆件打样（未接入）**：`app/scripts/build_rig_pilot.py` 从 `milk_normal.png` 产出 `app/src/assets/rig/milk_normal_head.png`（y≤468）与 `milk_normal_body.png`（y≥446 宽重叠），`milk_normal.rig.json` 记录 pivot (375,460)、建议最大 2°。`preview/rig_milk_normal_head_pivot.png`、`_neck_zoom.png`、`head_nod.gif` 供检查。PIL 旋转预览在 ±2.5° 可见沿剪线的细亮缝，因此**尚未替换任何整帧、renderer 没有读取 rig 文件**；下一步先在浏览器原生 transform 下验证/修接缝，再拆手臂/尾巴。
- **v0.12.2 拆件浏览器接缝 QA**：`split_work/rig_browser_qa.html` 与 `rig_browser_angles.html` 用本机 Edge headless 加载两层 PNG 并原生 rotate；截图 `preview/rig_browser_head_pivot.png`、`rig_browser_neck_zoom.png`、`rig_browser_angles.png`、`rig_browser_angles_zoom.png`。结论：±1.2° 无明显缝，≥1.6° 出现 hairline；manifest `maxDegrees=1.2`。仍**未接入 renderer**，程序继续显示整帧；随后接 head-only 轻点头并拆手臂/尾巴。
- **v0.13.0 头部拆件已接入真实 renderer**：index.html 新增 `#rig-body`/`#rig-head` 图层；`body.rig-active` 时隐藏整帧/眼神层，只用 `milk_normal_body.png`、`milk_normal_head.png`。`startRigHeadNod()` 在 idle fidget 的 `tilt` 且 `isRigPilot()`（仅奶茶、平常、站立）时调用 `rigHead.animate` 做 1250ms 0→1.2°→−0.65°→0，`transform-origin:50% 46%` 即 (375,460)。`finishIdleFidget()` 取消动画/移除 rig-active/清 src，恢复整帧、眨眼调度与眼神跟随。动作顺序改为 glance-left→tilt→glance-right→stretch，间隔 8–13s。真实窗口已观察到 rig-active=true、sprite opacity 0、gaze 隐藏、头部 WAAPI 运行；结束后整帧 opacity 1、gaze 恢复。眼、手臂、尾巴仍是下一步；本版只奶茶平常站立启用，其余走整帧回退。
- **程序内置的 naic 伪装形态**：`naic_disguise.png`（站立）、`naic_disguise_blink.png`、`naic_disguise_gaze_left/right.png`；`naic_disguise_seated.png`（正经坐姿：双手放腿、裙摆压边、双膝略分、垂脚）、`naic_disguise_seated_blink.png`、`naic_disguise_seated_gaze_left/right.png`。全为 750×1000 透明帧，无眼镜、深酒红半睁冷眼、平嘴木头脸。`build_disguise_blink.py` 只叠眼皮；`build_gaze_frames.py` 已覆盖到 6 套眼睛蒙版。
- 原独立美术 `异教徒naic/naic_伪装奶茶_女仆透明.png`（第四稿）和预览仍保留；程序用的是据此缩到 750×1000 的上述帧。
- 现在共 28 张透明帧：7 张表情（含伪装女仆）、3 站闭眼 + 3 坐姿 + 3 坐闭眼、12 张左右看眼神差分；仍是表情差分 + CSS 动效，未接真正拆件/Live2D 骨骼。已有摸头/身体/尾巴/拖拽/落地、随机本地台词、一分钟打盹。

## 追加：naic 伪装奶茶的女仆形态（未接入程序）

- `异教徒naic/naic_伪装奶茶_女仆透明.png` — 第四稿：naic 穿着奶茶的女仆装和发型（不戴眼镜，naic 本体没有眼镜），眼神偏冷，半睁的深酒红眼带小心形瞳；不咧嘴、不脸红不出汗，只是安静的、带一点点表情的木头脸。她在努力学奶茶的语气，但表情不太跟得上。
- `预览_naic伪装奶茶女仆.png`、`异教徒naic/naic_伪装奶茶_女仆_240px透明.png`。
