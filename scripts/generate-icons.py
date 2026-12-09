"""Draws the app icons: a two-leaf sprout on the brand navy. Original artwork, no licensing.

Run from the repo root: python scripts/generate-icons.py
"""

from PIL import Image, ImageDraw

NAVY = (34, 57, 99, 255)  # matches the splash background in app.json
LEAF = (110, 214, 120, 255)
LEAF_DARK = (66, 176, 90, 255)
STEM = (86, 190, 100, 255)
SOIL = (255, 205, 90, 255)
SCALE = 4  # supersampling for smooth edges


def leaf(size, box, angle, colour):
    """A leaf is an ellipse rotated about its own centre."""
    cx, cy, w, h = (v * size for v in box)
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=colour)
    return layer.rotate(angle, center=(cx, cy), resample=Image.BICUBIC)


def sprout(px, mono=False):
    size = px * SCALE
    art = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    white = (255, 255, 255, 255)
    draw = ImageDraw.Draw(art)
    draw.rounded_rectangle(
        [0.47 * size, 0.46 * size, 0.53 * size, 0.76 * size],
        radius=0.03 * size,
        fill=white if mono else STEM,
    )
    art.alpha_composite(leaf(size, (0.36, 0.42, 0.34, 0.19), -32, white if mono else LEAF))
    art.alpha_composite(leaf(size, (0.64, 0.36, 0.36, 0.21), 36, white if mono else LEAF_DARK))
    ImageDraw.Draw(art).pieslice(
        [0.30 * size, 0.70 * size, 0.70 * size, 0.90 * size],
        180,
        360,
        fill=white if mono else SOIL,
    )
    return art.resize((px, px), Image.LANCZOS)


def on_navy(px, art_scale=1.0):
    base = Image.new('RGBA', (px, px), NAVY)
    inner = int(px * art_scale)
    offset = (px - inner) // 2
    base.alpha_composite(sprout(inner), (offset, offset))
    return base


def padded(px, art_scale, mono=False):
    """Transparent canvas with the art inside the adaptive-icon safe zone."""
    base = Image.new('RGBA', (px, px), (0, 0, 0, 0))
    inner = int(px * art_scale)
    offset = (px - inner) // 2
    base.alpha_composite(sprout(inner, mono), (offset, offset))
    return base


OUT = 'assets/images/'
on_navy(1024).save(OUT + 'icon.png')
padded(512, 0.78).save(OUT + 'android-icon-foreground.png')
Image.new('RGBA', (512, 512), NAVY).save(OUT + 'android-icon-background.png')
padded(432, 0.78, mono=True).save(OUT + 'android-icon-monochrome.png')
sprout(228).save(OUT + 'splash-icon.png')
on_navy(48).save(OUT + 'favicon.png')
print('icons written')
