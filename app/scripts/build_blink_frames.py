from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "app"
OUT = APP / "src" / "assets" / "frames"

# Use the generated blink only for the eyelids. Masking it over the original normal frame
# keeps every other pixel of the body 100% identical, so a blink never makes the sprite jitter.
jobs = [
    {
        "name": "milk",
        "base": ROOT / "表情差分" / "奶茶_平常_透明.png",
        "blink": ROOT / "表情差分" / "raw" / "blink_milk_v1_cutout.png",
        "boxes": [(530, 620, 808, 916), (942, 620, 1220, 916)],
        "preview": ROOT / "preview" / "blink_composite_milk.png",
    },
    {
        "name": "naic",
        "base": ROOT / "异教徒naic" / "naic_平常_透明.png",
        "blink": ROOT / "异教徒naic" / "raw" / "blink_naic_v1_cutout.png",
        "boxes": [(530, 700, 800, 918), (950, 700, 1220, 918)],
        "preview": ROOT / "preview" / "blink_composite_naic.png",
    },
]

for job in jobs:
    base = Image.open(job["base"]).convert("RGBA")
    blink = Image.open(job["blink"]).convert("RGBA")
    assert base.size == blink.size
    mask = Image.new("L", base.size, 0)
    d = ImageDraw.Draw(mask)
    for box in job["boxes"]:
        d.rounded_rectangle(box, radius=48, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(6))
    m = np.asarray(mask, dtype=np.float32)[..., None] / 255.0
    a = np.asarray(base, dtype=np.float32)
    b = np.asarray(blink, dtype=np.float32)
    rgb = a[..., :3] * (1.0 - m) + b[..., :3] * m
    # Keep the original silhouette alpha exactly (both are opaque in the mask region).
    rgba = np.dstack([rgb, a[..., 3]]).clip(0, 255).astype(np.uint8)
    full = Image.fromarray(rgba, "RGBA")
    full.save(ROOT / "preview" / f"blink_{job['name']}_full.png", optimize=True)
    small = full.resize((750, 1000), Image.LANCZOS)
    small.save(OUT / f"{job['name']}_blink.png", optimize=True)

    # Comparison sheet: normal / blink at 100% in the face region.
    box = (480, 620, 1320, 1120)
    def on_light(image):
        crop = image.crop(box)
        bg = Image.new("RGBA", crop.size, (245, 237, 231, 255))
        return Image.alpha_composite(bg, crop).convert("RGB")
    sheet = Image.new("RGB", (840, 1010), (245, 237, 231))
    sheet.paste(on_light(base), (0, 0))
    sheet.paste(on_light(full), (0, 505))
    sheet.save(job["preview"])
    print(job["name"], "->", OUT / f"{job['name']}_blink.png")
