from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import shutil

ROOT = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
EX = ROOT / "表情差分"
NA = ROOT / "异教徒naic"

# Final aligned frames: same original 1752x2336 canvas for every expression in a set.
frames = {
    "milk_normal": (ROOT / "preview" / "v4_a_cutout_raw.png", EX / "奶茶_平常_透明.png"),
    "milk_sugar": (EX / "raw" / "sugar_v1_cutout.png", EX / "奶茶_犯糖_透明.png"),
    "milk_eureka": (EX / "raw" / "eureka_v1_cutout.png", EX / "奶茶_恍然大悟_透明.png"),
    "naic_normal": (NA / "raw" / "base_v1_cutout.png", NA / "naic_平常_透明.png"),
    "naic_forced": (NA / "raw" / "forced_smile_v3_cutout.png", NA / "naic_强颜欢笑_透明.png"),
    "naic_threat": (NA / "raw" / "threat_v1_cutout.png", NA / "naic_威胁_透明.png"),
}
for src, dst in frames.values():
    if src.resolve() != dst.resolve():
        shutil.copyfile(src, dst)

FONT_B = r"C:\Windows\Fonts\msyhbd.ttc"
FONT_R = r"C:\Windows\Fonts\msyh.ttc"

def gradient(w, h, c1, c2):
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    a = np.array(c1, dtype=np.float32)[None, None, :]
    b = np.array(c2, dtype=np.float32)[None, None, :]
    arr = (a * (1 - yy) + b * yy).astype(np.uint8)
    arr = np.broadcast_to(arr, (h, w, 3)).copy()
    return Image.fromarray(arr, "RGB").convert("RGBA")

def add_sprite(canvas, im, center_x, bottom_y, max_h, max_w):
    alpha = im.getchannel("A")
    bbox = alpha.getbbox()
    cut = im.crop(bbox)
    scale = min(max_h / cut.height, max_w / cut.width)
    nw, nh = round(cut.width * scale), round(cut.height * scale)
    cut = cut.resize((nw, nh), Image.LANCZOS)
    canvas.alpha_composite(cut, (round(center_x - nw / 2), bottom_y - nh))
    return nh

def center_text(draw, text, center_x, y, font, fill):
    box = draw.textbbox((0, 0), text, font=font)
    tw = box[2] - box[0]
    draw.text((round(center_x - tw / 2), y), text, font=font, fill=fill)

def make_sheet(out_path, bg_pair, heading, heading_color, label_color, items):
    W, H = 1600, 960
    canvas = gradient(W, H, *bg_pair)
    draw = ImageDraw.Draw(canvas)
    fh = ImageFont.truetype(FONT_B, 38)
    fl = ImageFont.truetype(FONT_B, 30)
    fs = ImageFont.truetype(FONT_R, 22)
    draw.text((64, 40), heading, font=fh, fill=heading_color)
    draw.text((66, 94), "同一套底图重绘 · 透明 PNG · 1752×2336 同画布", font=fs, fill=tuple(int(c * 0.72 + b * 0.28) for c, b in zip(heading_color, bg_pair[1])))
    centers = [285, 800, 1315]
    for cx, (key, label, sub) in zip(centers, items):
        add_sprite(canvas, Image.open(frames[key][1]).convert("RGBA"), cx, 790, 620, 460)
        center_text(draw, label, cx, 812, fl, label_color)
        center_text(draw, sub, cx, 864, fs, label_color)
    canvas.convert("RGB").save(out_path, optimize=True)

make_sheet(
    ROOT / "预览_奶茶_三个表情.png",
    ((247, 238, 231), (236, 218, 213)),
    "奶茶 · 桌宠表情差分",
    (82, 55, 57),
    (82, 55, 57),
    [("milk_normal", "平常", "最初的定稿形象"),
     ("milk_sugar", "犯糖", "双眼放空 · 指着自己 · 流口水"),
     ("milk_eureka", "恍然大悟", "欸，原来是这样吗！")],
)

make_sheet(
    ROOT / "预览_异教徒naic_三个表情.png",
    ((25, 22, 38), (55, 30, 48)),
    "异教徒 naic · 桌宠表情差分",
    (244, 219, 222),
    (244, 219, 222),
    [("naic_normal", "平常", "兜帽秘教徒 · 无眼镜 · 无武器"),
     ("naic_forced", "强颜欢笑", "闭着嘴，小嘴线近乎平直略带弧度 · 想笑却做不到"),
     ("naic_threat", "威胁", "冷眼尖牙 · 暗焰 · 无武器")],
)

# Also make a two-set small-size proof at the planned 240 px display height.
W, H = 1320, 620
canvas = gradient(W, H, (39, 44, 63), (89, 60, 79))
draw = ImageDraw.Draw(canvas)
fl = ImageFont.truetype(FONT_B, 26)
font_small = ImageFont.truetype(FONT_R, 20)
row1 = [("milk_normal", "平常"), ("milk_sugar", "犯糖"), ("milk_eureka", "恍然大悟")]
row2 = [("naic_normal", "平常"), ("naic_forced", "强颜欢笑"), ("naic_threat", "威胁")]
for row, items, top in [(1, row1, 34), (2, row2, 320)]:
    for i, (key, label) in enumerate(items):
        im = Image.open(frames[key][1]).convert("RGBA")
        bbox = im.getchannel("A").getbbox()
        cut = im.crop(bbox)
        # 240 px character height, width scaled proportionally
        nh = 240
        nw = round(cut.width * nh / cut.height)
        mini = cut.resize((nw, nh), Image.LANCZOS)
        cx = 220 + i * 440
        canvas.alpha_composite(mini, (round(cx - nw / 2), top))
        center_text(draw, label, cx, top + 246, font_small, (240, 230, 230))
canvas.convert("RGB").save(ROOT / "预览_240px实际大小.png", optimize=True)
print("sheets written")

# Quick alignment report.
for k, (_, p) in frames.items():
    im = Image.open(p)
    print(k, im.mode, im.size, 'bbox', im.getchannel('A').getbbox())
