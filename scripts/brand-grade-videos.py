#!/usr/bin/env python3
"""
Regrade the earlier lesson films of The Map into a palette of their own: ivory, gold and navy.

For every film a lesson lists under `videoBlocks` (assets/lms/the-map/<name>.mp4 or <name>-brand.mp4)
this writes <name>-brand.mp4 from the ungraded <name>.mp4: same frames, same timing, audio copied
bit-exact. Only the colour changes, and it changes by the kind of picture:

  drawn shots   flat illustration and title cards. The blue and cyan scheme is replaced: bright blues
                become gold, pale blues become sand (tonal order kept, so text stays readable), white becomes the
                site's warm ivory (--text #F5EFE6), dark blue and black settle on navy (--bg #0B1120).
  filmed shots  camera footage. Natural colour is kept (skin, wood, plants), with navy in the shadows,
                gold (--gold #C9A84C) in the highlights, calmer blues and a firmer contrast curve.

Many films move between the two, so the look is chosen per shot. The film is read once at thumbnail
size. A frame counts as filmed when any vertical quarter of it is mostly soft texture (the gentle
pixel-to-pixel change of camera footage), which also catches split screens with a speaker beside a
text panel; otherwise it is drawn (flat areas and hard edges). Frame labels are smoothed over about
half a second, a change of look is moved onto the cut when there is one nearby, and a stretch too close
to call keeps the look of the stretch before it. A film that is almost all drawn is drawn throughout.
Each look is one
colour lookup table, so every shot of a kind gets the same treatment.

Usage:  python3 scripts/brand-grade-videos.py [--plan] [--posters DIR] [--no-films] [--jobs 2] [name ...]
        --plan          only print each film's shots and looks
        --posters DIR   also write each film's poster, graded from the ungraded image of the same name in DIR
        --no-films      leave the films as they are (posters only)
Requires: ffmpeg (libx264, lut3d), numpy
"""
import json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'prototype', 'assets', 'lms', 'the-map')
NAVY = np.array([0x0B, 0x11, 0x20], np.float32) / 255
GOLD = np.array([0xC9, 0xA8, 0x4C], np.float32) / 255
IVORY = np.array([0xF5, 0xEF, 0xE6], np.float32) / 255
W = np.array([.2126, .7152, .0722], np.float32)
TW, TH = 160, 90         # thumbnail size the shots are read at
CAMERA = .62             # a frame is filmed when a quarter of it is at least this soft (drawn frames measure up to .60, filmed ones .64 and up)
UNSURE = (.50, .72)      # a stretch whose middle value falls in here is too close to call (dense drawings, footage under a graphic)
MINOR = .08              # a film with less filmed time than this share is treated as drawn throughout
SMOOTH, SHORT, SNAP = 15, 12, 8   # frames: majority window, shortest run that keeps its own look, reach for a nearby cut


def rgb2hsv(x):
    mx = x.max(-1); mn = x.min(-1); d = mx - mn
    r, g, b = x[..., 0], x[..., 1], x[..., 2]; m = d > 1e-6; dd = np.where(m, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(m, h, 0), np.where(mx > 1e-6, d / np.where(mx > 1e-6, mx, 1), 0), mx


def hsv2rgb(h, s, v):
    h = (h % 360) / 60; i = np.floor(h); f = h - i
    p = v * (1 - s); q = v * (1 - s * f); t = v * (1 - s * (1 - f)); i = i.astype(int) % 6
    return np.stack([np.choose(i, [v, q, p, p, t, v]), np.choose(i, [t, v, v, q, p, p]), np.choose(i, [p, p, t, v, v, q])], -1)


def band(h, lo, hi, soft):
    """1 inside [lo, hi] degrees of hue, with soft edges"""
    return np.clip((h - (lo - soft)) / soft, 0, 1) * np.clip(((hi + soft) - h) / soft, 0, 1)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def drawn(x):
    """flat illustration: blue and cyan become gold and sand, white becomes ivory, darks become navy"""
    x = x.astype(np.float32); h, s, v = rgb2hsv(x); lum = x @ W
    cool = band(h, 172, 266, 20) * smooth(s, .035, .14)
    bright = smooth(v, .46, .72)                                   # dark blue stays: it is already navy
    full_colour = smooth(s, .14, .34)                              # 0 = a pale tint (it becomes pale sand), 1 = a full colour (it becomes gold)
    # the gold a cool colour turns into: hue by how cyan or violet it was, saturation a little lower
    gh = 41 + smooth(lum, .25, .70) * 5 - (h - 220) * .04
    gs = (s * 1.15 + .03) * (1 - full_colour) + np.clip(s * .78 + .16, .40, .82) * full_colour
    full = hsv2rgb(gh, gs, np.ones_like(v)); lf = full @ W
    # keep the tonal order: dark blue lifts to gold, mid blue stays readable on ivory, a pale tint keeps its lightness
    tgt = np.interp(lum, [0, .15, .30, .50, .75, 1], [.06, .34, .47, .58, .70, .80]).astype(np.float32) * full_colour + lum * .97 * (1 - full_colour)
    dark = full * (tgt / lf)[..., None]; t = np.clip((tgt - lf) / np.maximum(1 - lf, 1e-3), 0, 1)[..., None]
    gold = np.where((tgt <= lf)[..., None], dark, full + t * (1 - full))
    w = (cool * bright)[..., None]; x = x * (1 - w) + gold * w
    # dark blues: settle on the site's navy
    dk = (cool * (1 - bright))[..., None]; lum2 = (x @ W)[..., None]
    x = x * (1 - dk * .55) + dk * .55 * (NAVY * 1.6 + lum2 * np.array([.55, .70, 1.25], np.float32))
    # white and light grey to ivory; mid greys a touch warm
    lum2 = (x @ W)[..., None]; sat = x.max(-1, keepdims=True) - x.min(-1, keepdims=True); neutral = np.clip(1 - sat * 3.2, 0, 1)
    hi = np.clip((lum2 - .60) / .40, 0, 1) * neutral; x = x * (1 - hi * .66) + hi * .66 * (IVORY * lum2 * .975)
    mid = neutral * (1 - hi) * smooth(lum2, .12, .35); x = x * (1 - mid * .22) + mid * .22 * (lum2 * np.array([1.045, 1.0, .93], np.float32))
    # blacks lean navy
    lum2 = (x @ W)[..., None]; sh = np.clip(1 - lum2 / .30, 0, 1) ** 1.5 * neutral; x = x * (1 - sh * .5) + sh * .5 * (NAVY * .9 + lum2 * np.array([.85, .95, 1.2], np.float32))
    return np.clip(x, 0, 1)


def filmed(x):
    """camera footage: natural colour kept, navy in the shadows, gold in the highlights, calmer blues"""
    x = x.astype(np.float32); h, s, v = rgb2hsv(x); cool = band(h, 178, 262, 22) * np.clip(s / .25, 0, 1)
    x = hsv2rgb(h + (220 - h) * .45 * cool, s * (1 - .42 * cool), v * (1 - .12 * cool * s))
    lum = (x @ W)[..., None]; sat = x.max(-1, keepdims=True) - x.min(-1, keepdims=True)
    hi = np.clip((lum - .66) / .34, 0, 1) * np.clip(1 - sat * 3.2, 0, 1); x = x * (1 - hi * .5) + hi * .5 * (IVORY * lum * .98)
    x = np.clip(x, 0, 1); x = x * x * (3 - 2 * x) * .38 + x * .62
    lum = (x @ W)[..., None]; sh = np.clip(1 - lum / .45, 0, 1) ** 1.3; x = x * (1 - sh * .46) + sh * .46 * (NAVY + lum * np.array([.74, .92, 1.24], np.float32))
    hl = np.clip((lum - .52) / .48, 0, 1); x = x + hl * .13 * (GOLD - .50)
    h, s, v = rgb2hsv(np.clip(x, 0, 1)); warm = band(h, 8, 58, 14)[..., None]; lum = (x @ W)[..., None]; x = lum + (x - lum) * (.84 + .14 * warm)
    return np.clip(x, 0, 1)


def write_cube(path, fn, n=33):
    g = np.linspace(0, 1, n, dtype=np.float32); b, gg, r = np.meshgrid(g, g, g, indexing='ij')   # red varies fastest
    out = fn(np.stack([r, gg, b], -1).reshape(-1, 3))
    with open(path, 'w') as f:
        f.write('TITLE "Metanoia %s"\nLUT_3D_SIZE %d\n' % (fn.__name__, n))
        for row in out: f.write('%.6f %.6f %.6f\n' % tuple(row))


def texture(im):
    """soft-texture share of the softest vertical quarter of a picture (H x W x 3, 8 bit): pixels whose step to a neighbour is small but not zero"""
    i = im.astype(np.int16); gx = np.abs(i[:-1, 1:] - i[:-1, :-1]).sum(-1); gy = np.abs(i[1:, :-1] - i[:-1, :-1]).sum(-1)
    m = ((gx > 2) & (gx <= 30)) | ((gy > 2) & (gy <= 30)); w = m.shape[1]
    return max(float(m[:, k * w // 4:(k + 1) * w // 4].mean()) for k in range(4))


def thumbs(path):
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', path, '-map', '0:v:0', '-vf', 'scale=%d:%d:flags=area' % (TW, TH), '-fps_mode', 'passthrough',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=1 << 22)
    n = TW * TH * 3
    while True:
        raw = p.stdout.read(n)
        if len(raw) < n: break
        yield np.frombuffer(raw, np.uint8).reshape(TH, TW, 3)
    p.wait()


def shots(path):
    """(frame count, [[first frame, last frame, drawn?], ...])"""
    soft = []; diff = []; prev = None
    for im in thumbs(path):
        soft.append(texture(im)); xi = im[::2, ::2].astype(np.int16)
        diff.append(0. if prev is None else float(np.abs(xi - prev).mean())); prev = xi
    n = len(soft); diff = np.array(diff)
    if not n: raise SystemExit('no frames read from ' + path)
    cuts = [i for i in range(1, n) if diff[i] > 20 and diff[i] > 3 * (diff[max(0, i - 3):i].mean() + 1)]
    raw = (np.array(soft) < CAMERA).astype(np.float32); h = SMOOTH // 2          # 1 = drawn
    lab = np.convolve(np.pad(raw, h, mode='edge'), np.ones(SMOOTH, np.float32) / SMOOTH, mode='valid') > .5
    runs = []
    for i in range(n):
        if runs and runs[-1][2] == bool(lab[i]): runs[-1][1] = i
        else: runs.append([i, i, bool(lab[i])])
    seg = []
    for a, b, d in runs:                              # a run of under half a second takes the look before it
        if seg and (b - a + 1 < SHORT or seg[-1][2] == d): seg[-1][1] = b
        else: seg.append([a, b, d])
    if len(seg) > 1 and seg[0][1] - seg[0][0] + 1 < SHORT: seg[1][0] = 0; seg.pop(0)
    for k in range(1, len(seg)):                      # move each change onto the nearest cut, when one is close
        at = seg[k][0]; near = [c for c in cuts if abs(c - at) <= SNAP and seg[k - 1][0] < c <= seg[k][1]]
        if near: c = min(near, key=lambda c: abs(c - at)); seg[k][0] = c; seg[k - 1][1] = c - 1
    soft = np.array(soft); sure = [not UNSURE[0] <= float(np.median(soft[a:b + 1])) < UNSURE[1] for a, b, d in seg]
    for k in range(len(seg)):                         # a stretch that sits between the two groups takes the look before it (the first one, the look after it)
        if not sure[k] and k: seg[k][2] = seg[k - 1][2]
    if not sure[0] and len(seg) > 1: seg[0][2] = seg[1][2]
    if sum(b - a + 1 for a, b, d in seg if not d) < MINOR * n: return n, [[0, n - 1, True]]   # no real footage: a dense drawing was misread
    out = []
    for a, b, d in seg:
        if out and out[-1][2] == d: out[-1][1] = b
        else: out.append([a, b, d])
    return n, out


def films():
    """(name, poster file or None) for every earlier film a lesson lists"""
    s = open(os.path.join(ROOT, 'prototype', 'data', 'lms', 'the-map.js'), encoding='utf-8').read()
    head = "window.MT_LMS['the-map'] = "; a = s.index(head) + len(head); reg = json.loads(s[a:s.rstrip().rfind(';')])
    out = {}
    for m in reg['modules']:
        for l in m['lessons']:
            for blk in l.get('videoBlocks') or []:
                for v in blk['videos']:
                    src = v['src'] if isinstance(v['src'], str) else v['src']['en']
                    if 'assets/lms/the-map/' not in src: continue
                    name = re.sub(r'(-brand)?\.mp4$', '', os.path.basename(src))
                    poster = v.get('poster'); poster = poster if isinstance(poster, str) or poster is None else poster['en']
                    out[name] = os.path.basename(poster) if poster else None
    return out


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise SystemExit('ffmpeg failed: %s\n%s' % (' '.join(cmd[:8]), r.stderr[-800:]))


def chain(seg, cubes):
    """the filter chain for a film's shots: one table for a film of one kind, two switched by frame number otherwise"""
    kinds = {d for _, _, d in seg}
    if len(kinds) == 1: return 'lut3d=%s:interp=tetrahedral' % cubes[kinds.pop()]
    on = lambda want: '+'.join('between(n,%d,%d)' % (a, b) for a, b, d in seg if d == want)
    return ','.join("lut3d=%s:interp=tetrahedral:enable='%s'" % (cubes[k], on(k)) for k in (True, False))


def encode(name, cubes, plan=False):
    src = os.path.join(DIR, name + '.mp4'); dst = os.path.join(DIR, name + '-brand.mp4'); tmp = dst + '.tmp.mp4'
    if not os.path.exists(src): raise SystemExit('no ungraded source for ' + name)
    n, seg = shots(src); share = sum(b - a + 1 for a, b, d in seg if d) / max(n, 1)
    line = '%-38s %5d frames  drawn %3d%%  %s' % (name, n, round(share * 100), ' '.join('%s%d' % ('D' if d else 'F', a) for a, b, d in seg))
    if plan: return line
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-map', '0:v:0', '-map', '0:a?', '-vf', chain(seg, cubes),
         '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-fps_mode', 'passthrough', tmp])
    os.replace(tmp, dst)
    return line + '  %.1f MB' % (os.path.getsize(dst) / 1e6)


def grade_poster(name, poster, src_dir, cubes):
    """the poster takes the look of the shot it shows: the film frame nearest to it decides (poster images carry grain of their own, so they are not measured directly)"""
    src = os.path.join(src_dir, poster); dst = os.path.join(DIR, poster); tmp = dst + '.tmp.jpg'
    n, seg = shots(os.path.join(DIR, name + '.mp4')); kind = seg[0][2]
    if len(seg) > 1:
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-vf', 'scale=%d:%d:flags=area' % (TW, TH), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        mid = (slice(TH // 6, TH - TH // 6, 2), slice(TW // 6, TW - TW // 6, 2)); want = np.frombuffer(raw, np.uint8).reshape(TH, TW, 3)[mid].astype(np.int16)
        best = min((float(np.abs(im[mid].astype(np.int16) - want).mean()), i) for i, im in enumerate(thumbs(os.path.join(DIR, name + '.mp4'))))[1]
        kind = next(d for a, b, d in seg if a <= best <= b)
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-vf', 'lut3d=%s:interp=tetrahedral' % cubes[kind], '-q:v', '3', '-frames:v', '1', '-update', '1', tmp])
    os.replace(tmp, dst); return poster, kind


if __name__ == '__main__':
    args = sys.argv[1:]; plan = '--plan' in args; jobs = 2; posters = None
    if '--jobs' in args: i = args.index('--jobs'); jobs = int(args[i + 1]); del args[i:i + 2]
    if '--posters' in args: i = args.index('--posters'); posters = args[i + 1]; del args[i:i + 2]
    only = [a for a in args if not a.startswith('--')]
    todo = {k: v for k, v in films().items() if not only or k in only}
    tmpd = tempfile.mkdtemp(); cubes = {True: os.path.join(tmpd, 'drawn.cube'), False: os.path.join(tmpd, 'filmed.cube')}
    write_cube(cubes[True], drawn); write_cube(cubes[False], filmed)
    with ThreadPoolExecutor(jobs) as ex:
        for line in ex.map(lambda n: encode(n, cubes, plan), [] if '--no-films' in args else sorted(todo)): print(line, flush=True)
    if posters and not plan:
        jobs_p = [(n, p) for n, p in sorted(todo.items()) if p and os.path.exists(os.path.join(posters, p))]
        with ThreadPoolExecutor(jobs) as ex: done = dict(ex.map(lambda t: grade_poster(t[0], t[1], posters, cubes), jobs_p))
        print('posters graded', len(done), '· drawn look', sum(done.values()), '· filmed look', len(done) - sum(done.values()))
    print('films', 'planned' if plan else 'graded', len(todo))
