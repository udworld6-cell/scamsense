#!/usr/bin/env python3
"""Draw the ScamSense PNG app icons (192 and 512 px) without any image library.

The icons match icons/icon.svg: a teal rounded square, a white shield and a teal check mark.
Run: python tools/make_icons.py
"""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "icons"

SHIELD = [
    (0.50, 0.13), (0.82, 0.25), (0.82, 0.52), (0.75, 0.69), (0.63, 0.81),
    (0.50, 0.88), (0.37, 0.81), (0.25, 0.69), (0.18, 0.52), (0.18, 0.25),
]
CHECK = [((0.24, 0.50), (0.295, 0.577)), ((0.295, 0.577), (0.405, 0.395))]
CHECK_HALF_WIDTH = 0.038
BG_A = (18, 147, 140)
BG_B = (11, 110, 105)


def in_polygon(px: float, py: float, poly) -> bool:
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def seg_distance(px: float, py: float, a, b) -> float:
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    cx, cy = ax + t * dx, ay + t * dy
    return ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5


def sample(px: float, py: float):
    """Return (r, g, b, alpha) for a point in [0, 1] x [0, 1]."""
    # Rounded square via a superellipse, centred at 0.5 with half-size 0.5.
    x = (px - 0.5) * 2.0
    y = (py - 0.5) * 2.0
    if abs(x) ** 6 + abs(y) ** 6 > 1.0:
        return (0, 0, 0, 0)
    t = (px + py) / 2.0
    bg = tuple(round(BG_A[i] + (BG_B[i] - BG_A[i]) * t) for i in range(3))
    if in_polygon(px, py, SHIELD):
        if any(seg_distance(px, py, a, b) <= CHECK_HALF_WIDTH for a, b in CHECK):
            return (11, 110, 105, 255)
        return (255, 255, 255, 255)
    return (bg[0], bg[1], bg[2], 255)


def render(size: int, ss: int = 3) -> bytes:
    rows = bytearray()
    inv = 1.0 / (size * ss)
    for y in range(size):
        rows.append(0)  # PNG filter: none
        for x in range(size):
            r = g = b = a = 0
            for sy in range(ss):
                for sx in range(ss):
                    px = (x * ss + sx + 0.5) * inv
                    py = (y * ss + sy + 0.5) * inv
                    sr, sg, sb, sa = sample(px, py)
                    # premultiply for correct edges
                    r += sr * sa
                    g += sg * sa
                    b += sb * sa
                    a += sa
            n = ss * ss
            if a == 0:
                rows.extend((0, 0, 0, 0))
            else:
                rows.extend((round(r / a), round(g / a), round(b / a), round(a / n)))
    return bytes(rows)


def write_png(path: Path, size: int) -> None:
    raw = render(size)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        target = OUT_DIR / f"icon-{size}.png"
        write_png(target, size)
        print(f"Wrote {target.relative_to(ROOT)} ({target.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
