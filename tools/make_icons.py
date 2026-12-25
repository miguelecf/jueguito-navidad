#!/usr/bin/env python3
"""
Genera los iconos PNG del PWA (sin dependencias externas) a partir de pixel art.
Uso: python3 tools/make_icons.py
Salida: public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png
"""
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"

# Paleta de los iconos
GOLD = (255, 204, 51)
CREAM = (255, 244, 220)
CELESTE = (201, 228, 248)

# Estrella de 9x9 (la misma del sprite 'estrella', con el centro blanco)
STAR9 = [
    "....Y....",
    "....Y....",
    "..Y.Y.Y..",
    "...YYY...",
    ".YYYWWYYY.",
    "...YYY...",
    "..Y.Y.Y..",
    "....Y....",
    "....Y....",
]

# Estrella de 16x16 para el icono maskable (cabe en la zona segura)
STAR16 = [
    "................",
    ".......YY.......",
    ".......YY.......",
    ".......YY.......",
    "..Y....YY....Y..",
    "...Y...YY...Y...",
    "....Y.YYYY.Y....",
    ".....YYYYYY.....",
    "..YYYYYWWYYYYY..",
    "..YYYYYWWYYYYY..",
    ".....YYYYYY.....",
    "....Y.YYYY.Y....",
    "...Y...YY...Y...",
    "..Y....YY....Y..",
    ".......YY.......",
    ".......YY.......",
]

BANDS = [
    (0, 8, (21, 63, 87)),
    (8, 16, (15, 44, 64)),
    (16, 24, (11, 32, 48)),
    (24, 32, (8, 23, 36)),
]

SMALL_STARS = [
    (4, 5, 2, CREAM),
    (26, 6, 2, GOLD),
    (5, 26, 2, CELESTE),
    (25, 25, 2, CREAM),
    (16, 1, 1, CREAM),
    (2, 15, 1, CELESTE),
    (29, 16, 1, CREAM),
    (15, 30, 1, GOLD),
]

COLORS = {"Y": GOLD, "W": CREAM, "C": CELESTE}


def make_grid(star, star_size, scale):
    grid = [[(10, 27, 42)] * 32 for _ in range(32)]
    for start, end, color in BANDS:
        for y in range(start, end):
            grid[y] = [color] * 32
    for sx, sy, sw, color in SMALL_STARS:
        for dy in range(sw):
            for dx in range(sw):
                if 0 <= sx + dx < 32 and 0 <= sy + dy < 32:
                    grid[sy + dy][sx + dx] = color
    origin = (32 - star_size * scale) // 2
    for ry, row in enumerate(star):
        for rx, ch in enumerate(row):
            if ch == ".":
                continue
            color = COLORS[ch]
            for dy in range(scale):
                for dx in range(scale):
                    px = origin + rx * scale + dx
                    py = origin + ry * scale + dy
                    if 0 <= px < 32 and 0 <= py < 32:
                        grid[py][px] = color
    return grid


def chunk(tag, data):
    return (
        struct.pack(">I", len(data))
        + tag
        + data
        + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def write_png(path, grid, size):
    raw = bytearray()
    for y in range(size):
        sy = y * 32 // size
        raw.append(0)  # filtro None
        for x in range(size):
            sx = x * 32 // size
            raw.extend(grid[sy][sx])
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )
    path.write_bytes(png)
    print(f"  {path.relative_to(ROOT)} — {size}x{size} ({len(png)} bytes)")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    regular = make_grid(STAR9, 9, 2)  # estrella de 18x18 en el centro
    maskable = make_grid(STAR16, 16, 1)  # estrella de 16x16 (zona segura)
    print("Generando iconos:")
    write_png(OUT / "icon-192.png", regular, 192)
    write_png(OUT / "icon-512.png", regular, 512)
    write_png(OUT / "icon-maskable-512.png", maskable, 512)
    write_png(OUT / "apple-touch-icon.png", regular, 180)


if __name__ == "__main__":
    main()
