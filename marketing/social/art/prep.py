"""Prepare the collage pieces for the social kit.

Input: subjects cut out of the site's own photographs (transparent PNGs made with the open-source rembg tool,
model u2net) and the three gold cut-outs already used in the site's navigation. Output: small WebP files in this
folder. Photographs become cool monochrome, with anything yellow kept as trail gold; the gold artwork keeps its colour.

    /usr/bin/python3 marketing/social/art/prep.py <folder of cut-out PNGs>
"""
import sys, os, colorsys
from PIL import Image, ImageOps, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', '..', '..', 'prototype', 'assets')
CUTS = {  # name here: (cut-out file, flip, largest side)
    'handshake': ('fg-sprint-offer.png', False, 900), 'point': ('fg-sprint-positioning.png', True, 900),
    'pen': ('ep-stage-architecture.png', False, 900), 'dart': ('strategic-target-list.png', False, 900),
    'steps': ('fg-sprint-direction.png', False, 900), 'pack': ('pack.png', False, 900),
}
GOLD = {'mountain': ('nav-mountain.png', 1300), 'climbers': ('nav-climbers.png', 1060), 'compass': ('nav-compass.png', 558)}


def mono(im):
    im = im.convert('RGBA')
    a = im.getchannel('A').point(lambda v: 0 if v < 24 else v).filter(ImageFilter.GaussianBlur(0.6))
    box = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    rgb = im.convert('RGB')
    g = ImageOps.autocontrast(rgb.convert('L'), cutoff=1)
    g = ImageEnhance.Contrast(g).enhance(1.12)
    out = Image.merge('RGB', (g.point(lambda v: int(v * .93)), g.point(lambda v: int(v * .96)), g.point(lambda v: min(255, int(v * 1.03)))))
    px, src = out.load(), rgb.load()
    for y in range(im.height):
        for x in range(im.width):
            r, gg, b = src[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, gg / 255, b / 255)
            if s > .5 and .1 < h < .2 and v > .45:  # a yellow: keep it, as trail gold
                k = min(1.0, v * 1.05)
                px[x, y] = (int(238 * k), int(196 * k), int(84 * k))
    out.putalpha(a)
    return out.crop(box)


def save(im, name, side):
    im.thumbnail((side, side), Image.LANCZOS)
    im.save(os.path.join(HERE, name + '.webp'), quality=84, method=6)
    print(name, im.size, os.path.getsize(os.path.join(HERE, name + '.webp')) // 1024, 'KB')


if __name__ == '__main__':
    src = sys.argv[1]
    for name, (f, flip, side) in CUTS.items():
        im = mono(Image.open(os.path.join(src, f)))
        save(ImageOps.mirror(im) if flip else im, name, side)
    for name, (f, side) in GOLD.items():
        im = Image.open(os.path.join(ASSETS, f)).convert('RGBA')
        save(im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()), name, side)
