from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

BASE = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
SRC = BASE / "preview" / "v1_b_cutout_raw.png"
im = Image.open(SRC).convert("RGBA")
w, h = im.size

def checker(w, h, cell=32, a=(224, 224, 224), b=(204, 204, 204)):
    yy, xx = np.indices((h, w))
    m = ((xx // cell) + (yy // cell)) % 2 == 0
    arr = np.empty((h, w, 3), dtype=np.uint8)
    arr[m] = a
    arr[~m] = b
    return Image.fromarray(arr, "RGB")

# Full body on checkerboard, downscaled for review.
bg = checker(w, h)
full = Image.alpha_composite(bg.convert("RGBA"), im).convert("RGB")
full.thumbnail((900, 1200), Image.LANCZOS)
full.save(BASE / "preview" / "check_full.png")

# Full body on a dark background: makes any green halo obvious.
dark = Image.new("RGBA", (w, h), (40, 36, 48, 255))
dark_comp = Image.alpha_composite(dark, im).convert("RGB")
dark_comp.thumbnail((900, 1200), Image.LANCZOS)
dark_comp.save(BASE / "preview" / "dark_full.png")

# 100% crops for edge QA: left hair edge + right tail edge on dark and light.
def comp_on(color):
    bg = Image.new("RGBA", (w, h), color + (255,))
    return Image.alpha_composite(bg, im).convert("RGB")

d = comp_on((40, 36, 48))
l = comp_on((242, 236, 228))
crops = [(120, 520, 720, 1120), (1050, 1750, 1650, 2350), (430, 420, 1030, 1020), (250, 1850, 850, 2336)]
for i, box in enumerate(crops):
    d.crop(box).save(BASE / "preview" / f"crop_dark_{i}.png")
    l.crop(box).save(BASE / "preview" / f"crop_light_{i}.png")

# Small-size previews: what 180, 240 and 320 px tall look like on a soft desktop.
W, H = 1600, 900
yy, xx = np.indices((H, W)).astype(np.float32)
top = np.array([60, 72, 100], dtype=np.float32)
bot = np.array([160, 116, 134], dtype=np.float32)
t = (yy / H)[..., None]
wall = (top * (1 - t) + bot * t).astype(np.uint8)
wallpaper = Image.fromarray(wall, "RGB").convert("RGBA")
# fake desktop: a translucent panel at left to suggest other windows
panel = Image.new("RGBA", (W, H), (0, 0, 0, 0))
pd = ImageDraw.Draw(panel)
pd.rounded_rectangle((70, 70, 900, 830), radius=28, fill=(20, 25, 38, 130))
pd.rectangle((70, 70, 900, 142), fill=(37, 47, 70, 190))
wallpaper = Image.alpha_composite(wallpaper, panel)

def place(img, height, x_right, y_bottom):
    rw = max(1, round(img.width * height / img.height))
    small = img.resize((rw, height), Image.LANCZOS)
    x = x_right - rw
    y = y_bottom - height
    tmp = Image.new("RGBA", wallpaper.size, (0, 0, 0, 0))
    tmp.alpha_composite(small, (x, y))
    return tmp

mock = wallpaper.copy()
for height, x_right, y_bottom in [(180, 1150, 760), (240, 1340, 760), (320, 1540, 780)]:
    mock = Image.alpha_composite(mock, place(im, height, x_right, y_bottom))
mock.convert("RGB").save(BASE / "preview" / "desktop_mock.png")

# Standalone 240px tall render for a clean look at target display size.
small = im.resize((round(w * 240 / h), 240), Image.LANCZOS)
sm_bg = Image.new("RGBA", (small.width + 80, 240 + 80), (54, 60, 82, 255))
sm_bg.alpha_composite(small, (40, 40))
sm_bg.convert("RGB").save(BASE / "preview" / "look_240h.png")
print("done")
