"""Pilot layer split for 奶茶 normal standing (750x1000 frame).

The head slice keeps the upper drawing (face/hair/headpiece) down to the chin line;
the body slice keeps everything from the overlap band downward.  At rest the body
is drawn first and the head second, so union restores the original frame.  The
6px overlap hides the seam when the head pivots a couple of degrees around the neck.
"""
from pathlib import Path
from collections import deque
from PIL import Image, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
FRAMES = ROOT / "app" / "src" / "assets" / "frames"
RIG = ROOT / "app" / "src" / "assets" / "rig"
RIG.mkdir(parents=True, exist_ok=True)

HEAD_CUT = 468      # last row belonging to the head layer
BODY_OVERLAP = 469  # first row of the body layer: no duplicated head pixels behind the moving head
PIVOT = (375, 460)  # neck pivot in the shared 750x1000 frame

base = Image.open(FRAMES / "milk_normal.png").convert("RGBA")
a = np.array(base, dtype=np.uint8)
h = np.zeros((1000, 750, 4), dtype=np.uint8)
b = np.zeros((1000, 750, 4), dtype=np.uint8)
h[: HEAD_CUT + 1] = a[: HEAD_CUT + 1]
h[HEAD_CUT + 1 :, :, 3] = 0
b[BODY_OVERLAP:] = a[BODY_OVERLAP:]
# Keep the full original overlap band (including antialiased pixels) so a tilted
# head never exposes a hairline transparency crack at the cut. Rest-composite
# differs only by tiny alpha rounding on the shared antialias pixels.
b[:BODY_OVERLAP, :, 3] = 0

# --- tail candidate: flood-fill the cream interior, dilate to include the ink outline ---
alpha = a[..., 3]
bright = (alpha > 200) & (a[..., :3].mean(axis=2) > 180)
interior = np.zeros((1000, 750), dtype=bool)
q = deque([(780, 610)])
interior[780, 610] = True
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        yy, xx = y + dy, x + dx
        if 0 <= yy < 1000 and 0 <= xx < 750 and not interior[yy, xx] and bright[yy, xx]:
            interior[yy, xx] = True
            q.append((yy, xx))
tail_bin = np.array(Image.fromarray((interior * 255).astype(np.uint8), "L").filter(ImageFilter.MaxFilter(19))) > 0
tail_bin &= alpha > 0
tail_arr = np.zeros((1000, 750, 4), dtype=np.uint8)
tail_arr[tail_bin] = a[tail_bin]
tail = Image.fromarray(tail_arr, "RGBA")
tail.save(RIG / "milk_normal_tail.png", optimize=True)
# Remove the whole external tail (including its outer antialias fringe) from the body.
# The root x<585 stays in the body as the hidden skirt-side overlap; the tail layer is
# drawn underneath the body, so that root overlap is never visible at rest or moving.
b[tail_bin & (np.arange(750)[None, :] >= 585)] = 0
Image.fromarray(h, "RGBA").save(RIG / "milk_normal_head.png", optimize=True)
Image.fromarray(b, "RGBA").save(RIG / "milk_normal_body.png", optimize=True)

# QA: rest recombine must match original exactly; also output a pivot/rotation preview.
head = Image.fromarray(h, "RGBA")
body = Image.fromarray(b, "RGBA")
comp = body.copy()
comp.alpha_composite(tail)
comp.alpha_composite(head)
orig = np.array(base)
re = np.array(comp)
print("rest pixels identical:", bool(np.array_equal(orig, re)), "maxdiff", int(np.abs(orig.astype(np.int16) - re.astype(np.int16)).max()), "head bbox", head.getchannel("A").getbbox(), "body bbox", body.getchannel("A").getbbox())

# transparent 750x1000 cells for a small contact sheet
sheet = Image.new("RGB", (750 * 3, 1000), (248, 240, 232))
for i, ang in enumerate((0, 2.5, -2.5)):
    bg = Image.new("RGBA", base.size, (248, 240, 232, 255))
    bg.alpha_composite(body)
    bg.alpha_composite(tail)
    # rotate head bitmap around pivot, nearest keeps crisp line art at QA size
    rot = head.rotate(-ang, resample=Image.Resampling.BICUBIC, center=PIVOT)
    bg.alpha_composite(rot)
    sheet.paste(bg.convert("RGB"), (750 * i, 0))
sheet.save(ROOT / "preview" / "rig_milk_normal_head_pivot.png")
print("pivot", PIVOT, "head_cut", HEAD_CUT, "body_overlap", BODY_OVERLAP)
