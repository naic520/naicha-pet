from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

BASE = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
NAME = sys.argv[1] if len(sys.argv) > 1 else "v2_a"
tag = sys.argv[2] if len(sys.argv) > 2 else "v2"
im = Image.open(BASE / "preview" / f"{NAME}_cutout_raw.png").convert("RGBA")
w, h = im.size

# Trim transparent margins, then add a modest even margin for a clean review image.
ys, xs = np.where(np.asarray(im)[..., 3] > 0)
pad = 56
trim = im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
canvas = Image.new("RGBA", (trim.width + pad * 2, trim.height + pad * 2), (0, 0, 0, 0))
canvas.alpha_composite(trim, (pad, pad))

def on_bg(color, img):
    bg = Image.new("RGBA", img.size, color + (255,))
    return Image.alpha_composite(bg, img).convert("RGB")

light = on_bg((243, 237, 231), canvas)
dark = on_bg((43, 38, 51), canvas)
light.thumbnail((900, 1200), Image.LANCZOS)
dark.thumbnail((900, 1200), Image.LANCZOS)
light.save(BASE / "preview" / f"{tag}_light.png")
dark.save(BASE / "preview" / f"{tag}_dark.png")

small = canvas.resize((round(canvas.width * 240 / canvas.height), 240), Image.LANCZOS)
small.save(BASE / "preview" / f"{tag}_240h.png")
print("v2 previews saved", canvas.size)
