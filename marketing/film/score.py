"""Original score for the Metanoia Labs brand film, synthesised from scratch with numpy.
No samples, no loops, no third-party audio. 120 bpm, so a beat is half a second and every cut of the film
falls on one.   usage: score.py <out.wav>"""
import sys, wave, numpy as np
SR = 44100; DUR = 30.6; N = int(DUR * SR); rng = np.random.default_rng(11)
mix = np.zeros((N, 2))
def tt(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def put(t, sig, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[:N - i]; mix[i:i + len(sig), 0] += sig * gain * (1 - max(0, pan)); mix[i:i + len(sig), 1] += sig * gain * (1 + min(0, pan))
def lp(x, n):
    if n <= 1: return x
    c = np.cumsum(np.concatenate([[0.0], x])); y = (c[n:] - c[:-n]) / n
    return np.concatenate([np.full(n - 1, y[0]), y])[:len(x)]
def pad(notes, d, bright=1.0):          # slow, warm chord
    t = tt(d); e = np.minimum(t / (d * .35), 1) * np.minimum((d - t) / (d * .3), 1); out = np.zeros(len(t))
    for m in notes:
        f = hz(m)
        for det in (-.004, 0, .005):
            for h, a in ((1, 1), (2, .32 * bright), (3, .14 * bright), (4, .06 * bright)): out += a * np.sin(2 * np.pi * f * h * (1 + det) * t + rng.uniform(0, 6.28))
    return out * e / (len(notes) * 3)
def piano(m, d=2.4):
    t = tt(d); f = hz(m); e = np.minimum(t / .004, 1) * np.exp(-t / (.9 if m > 60 else 1.4))
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-t / .5) + .22 * np.sin(6 * np.pi * f * t) * np.exp(-t / .25) + .08 * np.sin(8 * np.pi * f * 1.001 * t) * np.exp(-t / .12)) * e
def pluck(m, d=.42):
    t = tt(d); f = hz(m); e = np.minimum(t / .003, 1) * np.exp(-t / .13)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t / .05)) * e
def bass(m, d):
    t = tt(d); f = hz(m); e = np.minimum(t / .01, 1) * np.minimum((d - t) / .06, 1)
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * e
def kick(): t = tt(.32); f = 44 + 80 * np.exp(-t / .03); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .13)
def boom(): t = tt(2.6); f = 34 + 40 * np.exp(-t / .08); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .8)
def riser(d): t = tt(d); x = lp(rng.standard_normal(len(t)), 3); return (x - lp(x, 60)) * (t / d) ** 2.2
def shimmer(m, d=2.2):
    t = tt(d); out = np.zeros(len(t))
    for k, mm in enumerate((m, m + 7, m + 12, m + 16, m + 19)): out += np.sin(2 * np.pi * hz(mm) * t + k) * np.exp(-t / (.5 + .2 * k))
    return out * np.minimum(t / .02, 1) / 5
B = .5
# chords: (start second, length, bass note, pad notes, arpeggio notes)
Dm = (38, [50, 57, 62, 65], [62, 65, 69, 72]); Bb = (34, [46, 53, 58, 62], [58, 62, 65, 70]); F = (41, [53, 57, 60, 65], [60, 65, 69, 72]); C = (36, [48, 55, 60, 64], [60, 64, 67, 72])
# 1 · the cold open: a low drone and a rise into the first cut
put(0, pad([26, 38], 2.2, .4), 1.1); put(.3, riser(1.2), .06)
# 2 · the question: sparse piano over a quiet pad (1.5 to 6.5)
put(1.5, pad(Dm[1], 3.6, .5), .55); put(5.0, pad(Bb[1], 1.9, .5), .5)
for t, m in ((1.5, 69), (2.5, 65), (3.0, 62), (4.0, 64), (5.0, 65), (5.5, 62), (6.0, 58)): put(t, piano(m), .34, (-.3 if m % 2 else .3))
put(5.5, riser(1.0), .07)
# 3 · the mark appears (6.5): a deep hit, a shimmer, a held chord
put(6.5, boom(), .9); put(6.5, shimmer(74), .22); put(6.5, pad([38, 50, 57, 62, 65, 69], 2.3, .9), .75); put(6.5, piano(50, 3), .4); put(7.5, piano(69), .3, .3); put(8.0, piano(74), .3, -.3)
put(7.7, riser(.8), .06)
# 4 · the expedition (8.5 to 19.5): pulse, bass, arpeggio, a chord every two seconds
prog = [(8.5, Dm), (10.5, Bb), (12.5, F), (14.5, C), (16.5, Dm), (18.5, Bb)]
for i, (t0, (b, p, a)) in enumerate(prog):
    d = 2.0 if t0 < 18.5 else 1.0; lift = min(1.0, .55 + .09 * i)
    put(t0, pad(p, d + .3, .7 + .1 * i), .5 * lift)
    for k in range(int(d / B)):
        put(t0 + k * B, kick(), .5 * lift); put(t0 + k * B, bass(b if k % 4 != 3 else b + 7, B * .92), .34)
    for k in range(int(d / (B / 2))):
        n = a[(k * 3) % 4] + (12 if (k % 8) >= 4 and i >= 2 else 0); put(t0 + k * B / 2, pluck(n), .2 * lift, (-.45 if k % 2 else .45))
    if i % 2 == 0: put(t0, piano(a[2] + 12, 2), .2 * lift)
put(18.5, riser(1.0), .11)
# 5 · the summit (19.5): the major lift
put(19.5, boom(), .7); put(19.5, shimmer(77, 3), .26)
for t0, (b, p, a), d in ((19.5, F, 1.5), (21.0, C, 1.5)):
    put(t0, pad(p + [p[1] + 12, p[3] + 12], d + .4, 1.2), .78)
    for k in range(int(d / B)): put(t0 + k * B, kick(), .55); put(t0 + k * B, bass(b, B * .92), .38)
    for k in range(int(d / (B / 2))): put(t0 + k * B / 2, pluck(a[(k * 3) % 4] + 12), .24, (-.5 if k % 2 else .5))
    put(t0, piano(a[3] + 12, 2.2), .32)
# 6 · the wall (22.5 to 26): two chords climbing into the end
for t0, (b, p, a), d in ((22.5, Bb, 2.0), (24.5, C, 1.5)):
    put(t0, pad(p + [p[2] + 12], d + .4, 1.0), .66)
    for k in range(int(d / B)): put(t0 + k * B, kick(), .5); put(t0 + k * B, bass(b, B * .92), .36)
    for k in range(int(d / (B / 2))): put(t0 + k * B / 2, pluck(a[k % 4] + 12 + (12 if k >= 4 and t0 > 24 else 0)), .22, (-.5 if k % 2 else .5))
put(24.7, riser(1.3), .13)
# 7 · the end card (26): resolve, a three-note motif, let it ring
put(26.0, boom(), .6); put(26.0, pad([41, 53, 57, 60, 65, 69], 4.4, .9), .7); put(26.0, shimmer(77, 3.2), .2)
for t, m in ((26.0, 65), (26.5, 69), (27.0, 72), (28.0, 77), (28.5, 72), (29.0, 69)): put(t, piano(m, 3), .34, (-.25 if m % 2 else .25))
put(29.0, piano(53, 3), .3)
# a little room, a gentle limit, fade the very end
for dly, g in ((.11, .16), (.23, .1), (.37, .06)):
    k = int(dly * SR); mix[k:] += mix[:-k][:, ::-1] * g
mix = np.tanh(mix * 1.15) * .86
fade = np.minimum(1, (DUR - np.arange(N) / SR) / 1.2).clip(0, 1); mix *= fade[:, None]
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes()); w.close()
