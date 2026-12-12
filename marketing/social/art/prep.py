"""Prepare the pictures for the social kit. Everything comes out in grainy monochrome: gold is added by the
layout (torn gold paper, type), never by the photograph.

  photos   site photographs, cropped by the layout into torn rectangles          → ph-<name>.webp
  cut-outs subjects cut out of site photographs (transparent PNGs made once with the open-source rembg tool,
           model u2net) and the three cut-outs already used in the site's navigation → <name>.webp
  grain    the paper grain laid over every slide                                  → grain.png

    /usr/bin/python3 marketing/social/art/prep.py <folder of cut-out PNGs>
"""
import sys, os, random
from PIL import Image, ImageOps, ImageEnhance, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, '..', '..', '..', 'prototype', 'assets')
PHOTOS = {  # name: (file, gamma: below 1 lifts a dark picture)
    'trail': ('bg/hero.jpg', .8), 'ridge': ('bg/journey-start.jpg', .62), 'summit': ('bg/portal.jpg', .9), 'peak': ('bg/auth.jpg', .9),
    'offer': ('bg/stage-graduation.jpg', 1), 'stairs': ('bg/ep-stage-acceleration.jpg', 1), 'towers': ('bg/ep-stage-transition.jpg', .8),
    'doors': ('bg/ch1-realization.jpg', .8), 'crew': ('bg/alumni.jpg', .8), 'notes': ('bg/ep-stage-architecture.jpg', 1),
    'map': ('bg/compass.jpg', 1), 'pin': ('bg/fg-sprint-positioning.jpg', 1), 'deal': ('bg/fg-sprint-offer.jpg', 1),
    'arrow': ('bg/fg-sprint-direction.jpg', 1), 'target': ('pe/strategic-target-list.jpg', 1), 'range': ('bg/footer-background.jpg', .7),
    'rope': ('bg/rope-team.jpg', .5), 'gear': ('bg/pack.jpg', .5),
}
CUTS = {  # name: (cut-out file, mirror, largest side)
    'handshake': ('fg-sprint-offer.png', False, 900), 'point': ('fg-sprint-positioning.png', True, 900), 'pen': ('ep-stage-architecture.png', False, 900),
    'dart': ('strategic-target-list.png', False, 900), 'steps': ('fg-sprint-direction.png', False, 900), 'pack': ('pack.png', False, 900),
}
NAV = {'mountain': ('nav-mountain.png', 1300), 'climbers': ('nav-climbers.png', 1060), 'compass': ('nav-compass.png', 600)}
random.seed(7)


def grainy(g, gamma=1.0, amount=20):
    """a greyscale picture → high contrast, film grain"""
    g = ImageOps.autocontrast(g, cutoff=1.5)
    if gamma != 1: g = g.point(lambda v: int(255 * (v / 255) ** gamma))
    g = ImageEnhance.Contrast(g).enhance(1.25)
    noise = Image.effect_noise(g.size, amount)
    return ImageChops.overlay(g, noise).point(lambda v: min(255, int(v * 1.04)))


def photo(name, f, gamma):
    im = Image.open(os.path.join(ASSETS, f)).convert('L'); im.thumbnail((1200, 1200), Image.LANCZOS)
    out = grainy(im, gamma).convert('RGB'); p = os.path.join(HERE, 'ph-' + name + '.webp'); out.save(p, quality=66, method=6)
    print('photo', name, out.size, os.path.getsize(p) // 1024, 'KB')


def cut(name, im, side, gamma=1.0):
    im = im.convert('RGBA')
    a = im.getchannel('A').point(lambda v: 0 if v < 120 else 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))   # a clean edge, no haze
    box = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    out = grainy(im.convert('RGB').convert('L'), gamma, 16).convert('RGB'); out.putalpha(a); out = out.crop(box)
    out.thumbnail((side, side), Image.LANCZOS); p = os.path.join(HERE, name + '.webp'); out.save(p, quality=80, method=6)
    print('cut', name, out.size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    for name, (f, gamma) in PHOTOS.items(): photo(name, f, gamma)
    for name, (f, flip, side) in CUTS.items():
        im = Image.open(os.path.join(sys.argv[1], f)); cut(name, ImageOps.mirror(im) if flip else im, side)
    for name, (f, side) in NAV.items(): cut(name, Image.open(os.path.join(ASSETS, f)), side, .7)
    n = Image.effect_noise((320, 320), 34).convert('L')
    g = Image.new('LA', (320, 320)); g.putdata([(0 if v < 128 else 255, min(255, abs(v - 128) * 3)) for v in n.get_flattened_data()]); g.save(os.path.join(HERE, 'grain.png'), optimize=True)
    print('grain', os.path.getsize(os.path.join(HERE, 'grain.png')) // 1024, 'KB')
