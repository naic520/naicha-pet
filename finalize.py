from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw

BASE = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
NAME = sys.argv[1] if len(sys.argv) > 1 else "v4_a"
src = Image.open(BASE / "preview" / f"{NAME}_cutout_raw.png").convert("RGBA")
a = np.asarray(src)
alpha = a[..., 3]

# Final master: trim to the real silhouette, add an even transparent safe margin.
nz = np.argwhere(alpha > 0)
(y0, x0), (y1, x1) = nz.min(axis=0), nz.max(axis=0)
tight = src.crop((int(x0), int(y0), int(x1) + 1, int(y1) + 1))
PAD = 64
master = Image.new("RGBA", (tight.width + 2 * PAD, tight.height + 2 * PAD), (0, 0, 0, 0))
master.paste(tight, (PAD, PAD))
master.save(BASE / "奶茶桌宠_全身立绘_透明.png", optimize=True)

# Small transparent sprite for direct desktop use (240 px character height + small safe margin).
small = Image.new("RGBA", (round(master.width * 272 / master.height), 272), (0, 0, 0, 0))
resized = master.resize((round(master.width * 240 / master.height), 240), Image.LANCZOS)
small.alpha_composite(resized, ((small.width - resized.width) // 2, 16))
small.save(BASE / "奶茶桌宠_小号240px高_透明.png", optimize=True)

# Soft warm preview on a plain background.
def on_bg(img, color):
    bg = Image.new("RGBA", img.size, color + (255,))
    return Image.alpha_composite(bg, img).convert("RGB")

preview = on_bg(master, (243, 237, 231))
preview.thumbnail((900, 1200), Image.LANCZOS)
preview.save(BASE / "奶茶桌宠_全身预览.png")

# A mock desktop showing the mascot at three practical display heights.
W, H = 1600, 900
yy, xx = np.indices((H, W)).astype(np.float32)
top = np.array([64, 76, 104], dtype=np.float32)
bot = np.array([164, 122, 138], dtype=np.float32)
t = (yy / H)[..., None]
wall = (top * (1 - t) + bot * t).astype(np.uint8)
wallpaper = Image.fromarray(wall, "RGB").convert("RGBA")
panel = Image.new("RGBA", (W, H), (0, 0, 0, 0))
pd = ImageDraw.Draw(panel)
pd.rounded_rectangle((70, 70, 900, 830), radius=28, fill=(20, 25, 38, 130))
pd.rectangle((70, 70, 900, 142), fill=(37, 47, 70, 190))
wallpaper = Image.alpha_composite(wallpaper, panel)
mock = wallpaper.copy()
for height, x_right, y_bottom in [(180, 1150, 760), (240, 1340, 760), (320, 1540, 780)]:
    rw = round(master.width * height / master.height)
    scaled = master.resize((rw, height), Image.LANCZOS)
    tile = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    tile.alpha_composite(scaled, (x_right - rw, y_bottom - height))
    mock = Image.alpha_composite(mock, tile)
mock.convert("RGB").save(BASE / "奶茶桌宠_桌面大小预览.png", optimize=True)

# QA stats after unmixing.
rgb = a[..., :3].astype(np.int16)
green_excess = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
vis = alpha > 0
partial = (alpha > 0) & (alpha < 255)
print("selected source", NAME)
print("master size", master.size, "tight", tight.size, "pad", PAD)
print("visible px", int(vis.sum()), "partial px", int(partial.sum()))
print("visible max green excess", int(green_excess[vis].max()), "partial max", int(green_excess[partial].max()))
print("alpha values", len(np.unique(alpha)), "small", small.size)
print("visible bounds in master", master.getchannel("A").getbbox())
