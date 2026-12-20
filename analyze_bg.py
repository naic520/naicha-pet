from PIL import Image
import numpy as np
from pathlib import Path

base = Path(r"D:\专用\out\naic奶茶桌宠_20261220")
for name in ["v1_a.jpg", "v1_b.jpg"]:
    im = Image.open(base / "raw" / name).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    excess = g - np.maximum(r, b)
    print("===", name, im.size, im.format)
    for py, px in [(0, 0), (0, im.width - 1), (im.height - 1, 0), (im.height - 1, im.width - 1), (im.height // 2, 0)]:
        print(" corner", (px, py), tuple(int(v) for v in a[py, px]))
    for t in [-10, 0, 10, 20, 40, 80, 120, 200]:
        print(f"  excess>{t}: {(excess > t).mean() * 100:.2f}%")
    hist, edges = np.histogram(excess, bins=[-300, -21, -1, 9, 19, 39, 79, 119, 199, 256])
    print("  histogram bins [-inf,-21,-1,9,19,39,79,119,199,inf]:", hist.tolist())
    # detect strongly green pixels enclosed in foreground? bounding box of background and foreground
    fg = excess < 20
    ys, xs = np.where(fg)
    print("  bbox excess<20:", xs.min(), ys.min(), xs.max(), ys.max())
    # sample suspected boundary values
    for t in [20, 40, 80]:
        sel = (excess >= t - 5) & (excess < t + 5)
        if sel.any():
            print(f"  sample around excess={t}:", a[sel][:: max(1, sel.sum() // 5)][:5].tolist())
