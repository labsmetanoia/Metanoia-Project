#!/usr/bin/env python3
"""Wire the lesson films into the course registries and the asset manifest.

  python3 scripts/films/lesson/wire.py            write
  python3 scripts/films/lesson/wire.py --check    report only

For every film page in this folder (pack-M-L.html, rope-M-L.html, route-M-L.html) whose renders exist in
prototype/assets/lms/films/, this sets the film as the opening block of its lesson (videos,
videosPlacement 'opening', videosKicker, videosIntro) and adds or refreshes its rows in
prototype/assets/asset-manifest.json. Pages without both renders are listed and skipped. Running it again
changes nothing.
"""
import glob, json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))
FILMS = os.path.join(ROOT, 'prototype', 'assets', 'lms', 'films')
SLUG = {'pack': 'the-pack', 'rope': 'the-rope', 'route': 'the-route'}
KICKER = {'en': 'Watch first · Lesson film', 'id': 'Tonton dulu · Film pelajaran'}
INTRO = {
    'en': 'A short film opens this lesson: “%s”. It shows the lesson’s main idea as one story, with a voice that reads the subtitles. Watch it, then work through the slides and the reading below.',
    'id': 'Pelajaran ini dibuka dengan film singkat: “%s”. Film ini menunjukkan gagasan utama pelajaran dalam satu kisah, dengan suara yang membacakan subtitelnya. Tonton dulu, lalu pelajari slide dan bacaan di bawahnya.',
}
SOURCE = 'Metanoia Labs (created in-repo: scripts/films/module/render.js from scripts/films/lesson/%s.html)'
PROOF = 'n/a — written, drawn, scored and rendered for this project; see %s-script.md'
DRAWN = ('Drawn by scripts/films/talk/kit.js and scripts/films/module/base.js from shapes and open-licence fonts '
         '(Playfair Display, Caveat, Roboto Condensed, JetBrains Mono).')
LANGS = (('en', 'English'), ('id', 'Bahasa Indonesia'))


def films():
    out = []
    pages = [p for p in glob.glob(os.path.join(HERE, '*.html')) if re.search(r'-\d+-\d+\.html$', p)]
    for path in sorted(pages, key=lambda p: (os.path.basename(p).split('-')[0], [int(x) for x in re.findall(r'-(\d+)', os.path.basename(p))])):
        page = os.path.basename(path)[:-5]
        src = open(path, encoding='utf-8').read()
        m = re.search(r"lfilm\(\{\s*id:\s*'([^']+)',\s*look:\s*'(\w+)',\s*module:\s*(\d+),\s*lesson:\s*'([\d.]+)',\s*title:\s*\['((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\]", src)
        if not m:
            sys.exit('cannot read the film header of ' + page)
        out.append({'page': page, 'id': m.group(1), 'look': m.group(2), 'module': int(m.group(3)), 'lesson': m.group(4),
                    'title': {'en': m.group(5).replace("\\'", "'"), 'id': m.group(6).replace("\\'", "'")}})
    return out


def seconds(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return None  # a file that is still being written


def clock(s):
    s = int(round(s))
    return '%d:%02d' % (s // 60, s % 60)


def load_registry(slug):
    path = os.path.join(ROOT, 'prototype', 'data', 'lms', slug + '.js')
    text = open(path, encoding='utf-8').read()
    key = "window.MT_LMS['%s'] = " % slug
    at = text.index(key) + len(key)
    body = text[at:].rstrip()
    return path, text[:at], json.loads(body[:-1])


def main():
    check = '--check' in sys.argv
    todo, regs, missing = [], {}, []
    for f in films():
        files = ['%s-%s%s' % (f['id'], lg, ext) for lg, _ in LANGS for ext in ('.mp4', '.vtt', '-poster.jpg')]
        if not all(os.path.exists(os.path.join(FILMS, x)) for x in files) or any(seconds(os.path.join(FILMS, x)) is None for x in files if x.endswith('.mp4')):
            missing.append(f['page'])
            continue
        todo.append(f)
    changed = 0
    for f in todo:
        slug = SLUG[f['look']]
        if slug not in regs:
            regs[slug] = load_registry(slug)
        reg = regs[slug][2]
        mod = [m for m in reg['modules'] if m.get('num') == f['module']]
        if not mod:
            sys.exit('%s: no module %d in %s' % (f['page'], f['module'], slug))
        hit = [l for l in mod[0]['lessons'] if l.get('n') == f['lesson']]
        if not hit:
            sys.exit('%s: no lesson %s in %s' % (f['page'], f['lesson'], slug))
        lesson = hit[0]
        base = '../../assets/lms/films/' + f['id']
        video = {
            'src': {lg: '%s-%s.mp4' % (base, lg) for lg, _ in LANGS},
            'poster': {lg: '%s-%s-poster.jpg' % (base, lg) for lg, _ in LANGS},
            'captions': {lg: '%s-%s.vtt' % (base, lg) for lg, _ in LANGS},
            'dur': {lg: clock(seconds(os.path.join(FILMS, '%s-%s.mp4' % (f['id'], lg)))) for lg, _ in LANGS},
            'title': f['title'],
        }
        want = {'videos': [video], 'videosPlacement': 'opening', 'videosKicker': KICKER, 'videosIntro': {lg: INTRO[lg] % f['title'][lg] for lg, _ in LANGS}}
        if any(lesson.get(k) != v for k, v in want.items()):
            changed += 1
            if not check:
                # keep the film block ahead of the slide deck in the lesson object, where the player reads it
                rest = {k: v for k, v in lesson.items() if k not in want}
                lesson.clear()
                for k, v in rest.items():
                    if k == 'readFirst':
                        lesson.update(want)
                    lesson[k] = v
                if 'videos' not in lesson:
                    lesson.update(want)
    if not check:
        for slug, (path, head, reg) in regs.items():
            open(path, 'w', encoding='utf-8').write(head + json.dumps(reg, indent=1, ensure_ascii=False) + ';\n')

    mpath = os.path.join(ROOT, 'prototype', 'assets', 'asset-manifest.json')
    man = json.load(open(mpath, encoding='utf-8'))
    rows = {r['file']: r for r in man['assets']}
    mchanged = 0
    for f in todo:
        for lg, name in LANGS:
            for ext, cat, note in (
                ('-poster.jpg', 'own-artwork', 'The title frame of the lesson film, for the player, %s. ' + DRAWN + ' No third-party script, footage, picture or sound.'),
                ('.mp4', 'video', 'Lesson film, %s, with music and sound effects. ' + DRAWN + ' Music and effects synthesised by scripts/films/collage/audio.py (no samples). No third-party script, footage, picture, voice or sound.'),
                ('.vtt', 'own-artwork', 'The narration lines of the film with their times, %s. Written for this lesson.'),
            ):
                rel = 'assets/lms/films/%s-%s%s' % (f['id'], lg, ext)
                row = {'file': rel, 'bytes': os.path.getsize(os.path.join(ROOT, 'prototype', rel)), 'category': cat, 'people': 'no',
                       'source': SOURCE % f['page'], 'licence': 'Owned', 'licence_proof': PROOF % f['id'], 'model_release': 'n/a',
                       'status': 'documented', 'notes': note % name}
                if rows.get(rel) != row:
                    mchanged += 1
                    if rel in rows:
                        rows[rel].clear(); rows[rel].update(row)
                    else:
                        man['assets'].append(row); rows[rel] = row
    if not check and mchanged:
        open(mpath, 'w', encoding='utf-8').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n')
    print('%d films rendered, %d lessons %s, %d manifest rows %s' % (len(todo), changed, 'to wire' if check else 'wired', mchanged, 'to write' if check else 'written'))
    if missing:
        print('not rendered yet: ' + ', '.join(missing))
    if check and (changed or mchanged or missing):
        sys.exit(1)


if __name__ == '__main__':
    main()
