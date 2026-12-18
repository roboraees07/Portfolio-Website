"""Crop logo content tight and scale to fill a square tile (~90%)."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "public" / "media" / "experience"
NAMES = [
    "tubitak.png",
    "neuralogics.png",
    "ccript.png",
    "infaque.png",
    "comsats.png",
    "stixor.png",
    "arfa-karim.png",
    "alkhidmat-banoqabil.png",
    "ncra-aral.png",
]


def content_bbox(im: Image.Image, alpha_min: int = 12, white_min: int = 248):
    w, h = im.size
    minx, miny, maxx, maxy = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            r, g, b, a = im.getpixel((x, y))
            if a < alpha_min:
                continue
            if r >= white_min and g >= white_min and b >= white_min:
                continue
            minx = min(minx, x)
            miny = min(miny, y)
            maxx = max(maxx, x)
            maxy = max(maxy, y)
    if maxx < 0:
        return None
    # pad a few px
    pad = 2
    return (
        max(0, minx - pad),
        max(0, miny - pad),
        min(w, maxx + 1 + pad),
        min(h, maxy + 1 + pad),
    )


def normalize(path: Path, side: int = 512, fill: float = 0.9, min_height: float = 0.48) -> None:
    im = Image.open(path).convert("RGBA")
    box = content_bbox(im)
    if box is None:
        print(f"SKIP empty {path.name}")
        return
    cropped = im.crop(box)
    cw, ch = cropped.size
    target = int(side * fill)
    # Fit inside the square first…
    scale = min(target / cw, target / ch)
    # …then bump wide wordmarks so they keep readable height (crop sides if needed).
    min_h = int(side * min_height)
    if ch * scale < min_h:
        scale = min_h / ch
    nw = max(1, int(cw * scale))
    nh = max(1, int(ch * scale))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (side, side), (255, 255, 255, 0))
    if nw > side or nh > side:
        left = max(0, (nw - side) // 2)
        top = max(0, (nh - side) // 2)
        resized = resized.crop((left, top, left + min(side, nw), top + min(side, nh)))
        nw, nh = resized.size
    canvas.paste(resized, ((side - nw) // 2, (side - nh) // 2), resized)
    canvas.save(path, format="PNG", optimize=True)
    print(f"OK {path.name}: content {cw}x{ch} -> {nw}x{nh} on {side}x{side}")


def main() -> None:
    for name in NAMES:
        p = OUT / name
        if p.exists():
            normalize(p)


if __name__ == "__main__":
    main()
