from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "app"
OUT = APP / "src" / "assets" / "frames"
OUT.mkdir(parents=True, exist_ok=True)


def normalize_to_frame(src):
    """Map a master onto the shared 750x1000 frame canvas, keeping the chibi's drawn proportions."""
    im = Image.open(src).convert("RGBA")
    # The 1664x2496 milk master came back slightly narrower than the original 750:1000
    # character canvas. Letterboxing it preserved that slimmer aspect and made 奶茶 look
    # too tall; map the full master to 750x1000 directly so her face/body width matches
    # the standing reference again.
    canvas = im.resize((750, 1000), Image.LANCZOS)
    return canvas, 750.0 / im.width, 1000.0 / im.height


# Milk uses the second, more clearly seated draft (knees apart, feet swung).
milk_base, milk_sx, milk_sy = normalize_to_frame(ROOT / "表情差分" / "raw" / "seated_milk_v2_cutout.png")
milk_base.save(OUT / "milk_seated.png", optimize=True)
naic_base, naic_sx, naic_sy = normalize_to_frame(ROOT / "异教徒naic" / "raw" / "seated_naic_v2_cutout.png")
naic_base.save(OUT / "naic_seated.png", optimize=True)
print("milk_seated", milk_base.getchannel("A").getbbox(), "scale", round(milk_sx, 4), round(milk_sy, 4))
print("naic_seated", naic_base.getchannel("A").getbbox(), "scale", round(naic_sx, 4), round(naic_sy, 4))

# Eyelids-only composites so a seated blink keeps the sitting pose 100% intact.
jobs = [
    {
        "base": milk_base,
        "blink_src": ROOT / "表情差分" / "raw" / "seated_milk_v2_blink_v1_cutout.png",
        "out": OUT / "milk_seated_blink.png",
        # boxes in the source master's own pixels
        "boxes_full": [(500, 585, 1160, 935)],
        "sx": milk_sx,
        "sy": milk_sy,
        "preview": ROOT / "preview" / "seated_blink_composite_milk.png",
    },
    {
        "base": naic_base,
        "blink_src": ROOT / "异教徒naic" / "raw" / "seated_naic_blink_v1_cutout.png",
        "out": OUT / "naic_seated_blink.png",
        "boxes_full": [(530, 620, 1230, 930)],
        "sx": naic_sx,
        "sy": naic_sy,
        "preview": ROOT / "preview" / "seated_blink_composite_naic.png",
    },
]
for job in jobs:
    base = job["base"]
    blink = normalize_to_frame(job["blink_src"])[0]
    mask = Image.new("L", base.size, 0)
    d = ImageDraw.Draw(mask)
    for (x0, y0, x1, y1) in job["boxes_full"]:
        box = (
            round(x0 * job["sx"]),
            round(y0 * job["sy"]),
            round(x1 * job["sx"]),
            round(y1 * job["sy"]),
        )
        d.rounded_rectangle(box, radius=20, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2.5))
    m = np.asarray(mask, dtype=np.float32)[..., None] / 255.0
    a = np.asarray(base, dtype=np.float32)
    b = np.asarray(blink, dtype=np.float32)
    rgb = a[..., :3] * (1.0 - m) + b[..., :3] * m
    rgba = np.dstack([rgb, a[..., 3]]).clip(0, 255).astype(np.uint8)
    full = Image.fromarray(rgba, "RGBA")
    full.save(job["out"], optimize=True)

    # comparison: normalized base and composite, face close-up
    preview = Image.new("RGBA", base.size, (245, 237, 231, 255))
    preview.alpha_composite(base)
    preview2 = Image.new("RGBA", base.size, (245, 237, 231, 255))
    preview2.alpha_composite(full)
    sheet = Image.new("RGB", (900, 1380), (245, 237, 231))
    for i, im in enumerate((preview, preview2)):
        # crop around face in normalized 750x1000 coordinates
        face = im.crop((160, 210, 610, 555)).resize((900, 690), Image.LANCZOS).convert("RGB")
        sheet.paste(face, (0, i * 690))
    sheet.save(job["preview"])
    print("wrote", job["out"].name)
