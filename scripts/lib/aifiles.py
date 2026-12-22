"""
Plain-text copies of the public site for AI assistants and answer engines.

Called by scripts/build-site.py after the pages are built. Everything written
here is a build output (git-ignored) made from the same registries as the HTML,
so a copy can never say something its page does not:

  prototype/llms.txt                         A map of the public pages and their markdown copies.
  prototype/llms-full.txt, llms-full.id.txt  The fact sheet and every Mind Palace piece in one file.
  prototype/ai.txt                           What an assistant may do with the public pages.
  prototype/ai-info.md, ai-info.id.md        The fact sheet: what Metanoia Labs is and is not.
  prototype/mind-palace/index.md             Every Mind Palace piece, with its copy.
  prototype/mind-palace/<slug>.md, .id.md    One piece, in English and in Indonesian.
  prototype/products/the-map/range/index.md  Every company in The Range, by industry.
  prototype/products/the-map/range/<slug>.md, .id.md   One company.

Only public pages are copied. Lessons, quizzes and member data are never read here.
Prices and payment methods are left to the pricing page, because an admin can change them.
"""
import os

SITE = 'https://metanoialabs.net'
MP_BASE = '/mind-palace/'
RANGE_BASE = '/products/the-map/range/'
CONTACT = 'hello@metanoialabs.net'
INSTAGRAM = 'https://www.instagram.com/metanoialabs_net/'

PRODUCTS = [
    ('the-map', 'The Map', ('Know yourself and how you work.', 'Mengenal diri dan cara kerjamu.')),
    ('the-pack', 'The Pack', ('CV, ATS, LinkedIn, cover letters and selection tests.', 'CV, ATS, LinkedIn, surat lamaran, dan tes seleksi.')),
    ('the-rope', 'The Rope', ('Interview practice, through to the offer.', 'Latihan wawancara sampai tawaran kerja.')),
    ('the-route', 'The Route', ('The first 90 days in a role, and after.', '90 hari pertama bekerja dan setelahnya.')),
    ('the-compass', 'The Compass', ('Your readiness, read from the evidence of your own work.', 'Kesiapanmu, dibaca dari bukti pekerjaanmu sendiri.')),
]

T = {
    'en': {
        'canonical': 'Canonical', 'published': 'Published', 'reviewed': 'Reviewed', 'by': 'By', 'min': 'min read', 'topic': 'Topic', 'format': 'Format',
        'what': 'What is happening', 'why': 'Why it matters', 'fw': 'The framework', 'ex': 'Worked example', 'means': 'What this means for you',
        'act': 'What to do', 'drill': 'Practice drill', 'timed': 'minutes, timed', 'model': 'A model answer', 'reflect': 'Reflect',
        'tools': 'Do it with Metanoia Labs', 'further': 'Further reading', 'sources': 'Sources and provenance',
        'no_sources': 'Editorial judgement; no external statistics are claimed.', 'written_for': 'Written for',
        'cite_mp': 'Source: Metanoia Labs, Mind Palace. Quote with attribution and link to the canonical page.',
        'other_lang': 'Bahasa Indonesia', 'industry': 'Industry', 'country': 'Country', 'bumn': 'State-owned (BUMN)', 'careers': 'Careers site',
        'last_reviewed': 'Last reviewed', 'source_type': 'Source type', 'areas': 'Business areas you can enter', 'roles': 'Roles you can explore here',
        'documented': 'documented process', 'typical': 'typical process shown', 'work': 'What the work is', 'tested': 'What gets tested',
        'programme': 'Programme', 'source': 'Source', 'hire': 'How they typically hire',
        'hire_doc': 'A sourced, documented process exists for this company; it is shown with the marked role on the page. The list below is the sector-typical shape for comparison.',
        'hire_typ': 'our reading, not their published process',
        'industry_note': 'What is different in this industry', 'prep': 'Preparation that maps to this company',
        'prep_note': 'Derived from the hiring stages above; each module prepares a specific stage.',
        'unavailable': 'Not yet available for this company',
        'unavailable_p': 'A sourced hiring process, published programme names and sourced eligibility criteria. We only publish what we can cite, so these stay empty until we can.',
        'about_page': 'About this page',
        'src': {'official': 'official company careers site', 'directory': 'company directory listing', 'press': 'press coverage', '': 'company website'},
    },
    'id': {
        'canonical': 'Kanonis', 'published': 'Terbit', 'reviewed': 'Ditinjau', 'by': 'Oleh', 'min': 'menit baca', 'topic': 'Topik', 'format': 'Format',
        'what': 'Apa yang terjadi', 'why': 'Mengapa penting', 'fw': 'Kerangkanya', 'ex': 'Contoh terurai', 'means': 'Apa artinya bagimu',
        'act': 'Apa yang harus dilakukan', 'drill': 'Latihan', 'timed': 'menit, berwaktu', 'model': 'Contoh jawaban', 'reflect': 'Renungkan',
        'tools': 'Kerjakan bersama Metanoia Labs', 'further': 'Bacaan lanjutan', 'sources': 'Sumber dan asal data',
        'no_sources': 'Pertimbangan editorial; tidak ada statistik eksternal yang diklaim.', 'written_for': 'Ditulis untuk',
        'cite_mp': 'Sumber: Metanoia Labs, Mind Palace. Kutip dengan menyebut sumber dan tautkan ke halaman kanonis.',
        'other_lang': 'English', 'industry': 'Industri', 'country': 'Negara', 'bumn': 'BUMN', 'careers': 'Situs karier',
        'last_reviewed': 'Terakhir ditinjau', 'source_type': 'Jenis sumber', 'areas': 'Area bisnis yang bisa kamu masuki', 'roles': 'Peran yang bisa kamu jelajahi di sini',
        'documented': 'proses terdokumentasi', 'typical': 'proses umum ditampilkan', 'work': 'Apa pekerjaannya', 'tested': 'Apa yang diuji',
        'programme': 'Program', 'source': 'Sumber', 'hire': 'Cara mereka biasanya merekrut',
        'hire_doc': 'Proses terdokumentasi yang bersumber tersedia untuk perusahaan ini; proses itu ditampilkan bersama peran bertanda di halaman. Daftar di bawah adalah bentuk umum sektor sebagai pembanding.',
        'hire_typ': 'pembacaan kami, bukan proses resmi mereka',
        'industry_note': 'Yang berbeda di industri ini', 'prep': 'Persiapan yang terpetakan ke perusahaan ini',
        'prep_note': 'Diturunkan dari tahap rekrutmen di atas; tiap modul menyiapkan satu tahap spesifik.',
        'unavailable': 'Belum tersedia untuk perusahaan ini',
        'unavailable_p': 'Proses rekrutmen bersumber, nama program terpublikasi, dan kriteria kelayakan bersumber. Kami hanya menerbitkan yang bisa dikutip, jadi bagian ini kosong sampai kami bisa.',
        'about_page': 'Tentang halaman ini',
        'src': {'official': 'situs karier resmi perusahaan', 'directory': 'daftar direktori perusahaan', 'press': 'liputan pers', '': 'situs web perusahaan'},
    },
}


def L(pair, lang='en'):
    if pair is None:
        return ''
    if isinstance(pair, str):
        return pair
    return pair.get(lang) or pair.get('en') or ''


def one_line(s):
    return ' '.join(str(s).split())


def md_name(base, lang):
    """/mind-palace/slug → /mind-palace/slug.md (English) or /mind-palace/slug.id.md (Indonesian)."""
    return base + ('.id.md' if lang == 'id' else '.md')


class Writer:
    def __init__(self, proto, write):
        self.proto = proto
        self._write = write
        self.n = 0

    def put(self, url_path, text):
        self._write(os.path.join(self.proto, url_path.lstrip('/')), text.rstrip() + '\n')
        self.n += 1


# ─────────────────────────────── Mind Palace ───────────────────────────────

def article_md(mp, a, lang):
    t = T[lang]
    d = mp.d
    tp = mp.topics[a['topic']]
    fmt = d['formats'].get(a['format'], {'en': a['format'], 'id': a['format']})
    page = SITE + MP_BASE + a['slug'] + '/'
    other = SITE + md_name(MP_BASE + a['slug'], 'en' if lang == 'id' else 'id')
    o = [f'# {L(a["title"], lang)}', '', f'> {one_line(L(a["dek"], lang))}', '',
         f'{t["canonical"]}: {page}',
         f'{t["published"]}: {a["date"]}' + (f' · {t["reviewed"]}: {a["reviewed"]}' if a.get('reviewed') and a['reviewed'] != a['date'] else '')
         + f' · {t["by"]} {L(a["author"], lang)} · {a["minutes"]} {t["min"]}',
         f'{t["topic"]}: {L(tp["name"], lang)} · {t["format"]}: {L(fmt, lang)}',
         f'{t["other_lang"]}: {other}', '']
    o += [f'## {t["what"]}', ''] + sum(([one_line(L(p, lang)), ''] for p in a.get('what', [])), [])
    o += [f'## {t["why"]}', '', one_line(L(a['why'], lang)), '']
    fw = a.get('framework')
    if fw:
        o += [f'## {t["fw"]}: {L(fw["name"], lang)}', '']
        o += [f'{i}. **{one_line(L(st["h"], lang))}** {one_line(L(st["d"], lang))}' for i, st in enumerate(fw['steps'], 1)] + ['']
    ex = a.get('example')
    if ex:
        o += [f'## {t["ex"]}: {L(ex["title"], lang)}', ''] + sum(([one_line(L(p, lang)), ''] for p in ex['paras']), [])
        if ex.get('note'):
            o += [f'*{one_line(L(ex["note"], lang))}*', '']
    if a.get('means'):
        rows = [f'- **{L(d["stages"][s], lang)}:** {one_line(L(a["means"][s], lang))}' for s in d['stages'].keys() if a['means'].get(s)]
        if rows:
            o += [f'## {t["means"]}', ''] + rows + ['']
    if a.get('act'):
        o += [f'## {t["act"]}', ''] + [f'{i}. {one_line(L(p, lang))}' for i, p in enumerate(a['act'], 1)] + ['']
    dr = a.get('drill')
    if dr:
        o += [f'## {t["drill"]}: {L(dr["title"], lang)}', '', f'{dr.get("minutes", 10)} {t["timed"]}.', '', one_line(L(dr['prompt'], lang)), '']
        o += [f'{i}. {one_line(L(h, lang))}' for i, h in enumerate(dr.get('steps', []), 1)] + ([''] if dr.get('steps') else [])
        o += [f'**{t["model"]}**', ''] + sum(([one_line(L(x, lang)), ''] for x in dr['answer']), [])
    if a.get('reflect'):
        o += [f'## {t["reflect"]}', ''] + [f'- {one_line(L(q, lang))}' for q in a['reflect']] + ['']
    if a.get('tools'):
        names = {p[0]: p[1] for p in PRODUCTS}
        o += [f'## {t["tools"]}', ''] + [f'- [{names.get(x["pillar"], x["pillar"])}]({SITE}/products/{x["pillar"]}/): {one_line(L(x["why"], lang))}' for x in a['tools']] + ['']
    if a.get('further'):
        o += [f'## {t["further"]}', ''] + [f'- [{one_line(x["label"])}]({x["url"]}), {one_line(x["by"])}' for x in a['further']] + ['']
    src = []
    for s in a.get('sources', []):
        if s.get('url'):
            src.append(f'- [{one_line(s.get("label") or s["url"])}]({s["url"]})')
        elif s.get('note'):
            src.append(f'- {one_line(L(s["note"], lang))}')
    o += [f'## {t["sources"]}', ''] + (src or [t['no_sources']]) + ['']
    if a.get('stages'):
        o += [f'{t["written_for"]}: ' + ', '.join(L(d['stages'][s], lang) for s in a['stages']) + '.', '']
    o += ['---', '', t['cite_mp']]
    return '\n'.join(o)


def mind_palace(w, mp):
    idx = ['# Mind Palace', '',
           '> Practical professional intelligence on careers, skills, recruitment and the Indonesian job market, written to be acted on and honest about its sources.', '',
           f'Canonical: {SITE}{MP_BASE}', f'{len(mp.arts)} pieces. Each has a markdown copy in English (.md) and in Indonesian (.id.md).', '']
    for a in mp.arts:
        for lang in ('en', 'id'):
            w.put(md_name(MP_BASE + a['slug'], lang), article_md(mp, a, lang))
        idx.append(f'- [{L(a["title"])}]({SITE}{MP_BASE}{a["slug"]}.md): {one_line(L(a["dek"]))} ([Indonesian]({SITE}{MP_BASE}{a["slug"]}.id.md))')
    w.put(MP_BASE + 'index.md', '\n'.join(idx))


# ─────────────────────────────── The Range ───────────────────────────────

def tm(lang):
    return ('Company names and logos are the trademarks of their respective owners, shown here only to identify those companies. '
            'Metanoia Labs is not affiliated with, endorsed by, or a partner of any company listed. Hiring-process detail is published '
            'only where a source exists; everything else is labelled as our reading of what is typical for the sector.') if lang == 'en' else (
            'Nama dan logo perusahaan adalah merek dagang pemiliknya masing-masing, ditampilkan di sini semata untuk mengidentifikasi perusahaan tersebut. '
            'Metanoia Labs tidak berafiliasi dengan, tidak didukung oleh, dan bukan mitra dari perusahaan mana pun yang terdaftar. Rincian proses rekrutmen '
            'hanya diterbitkan bila ada sumbernya; selebihnya diberi label sebagai pembacaan kami atas apa yang umum di sektor tersebut.')


def company_md(rng, c, lang):
    t = T[lang]
    d = rng.d
    page = SITE + RANGE_BASE + c['slug'] + '/'
    other = SITE + md_name(RANGE_BASE + c['slug'], 'en' if lang == 'id' else 'id')
    head = (f'# {c["name"]}: roles and hiring process' if lang == 'en' else f'# {c["name"]}: peran dan proses rekrutmen')
    facts = [f'{t["industry"]}: {rng.ind_name(c, lang)}', f'{t["country"]}: {rng.country(c, lang)}' + (f' · {t["bumn"]}' if c.get('bumn') else '')]
    if c.get('website'):
        facts.append(f'{t["careers"]}: {c["website"]}')
    facts.append(f'{t["source_type"]}: {t["src"].get(c.get("source_type") or "", c.get("source_type") or t["src"][""])}'
                 + (f' · {t["last_reviewed"]}: {c["last_reviewed"]}' if c.get('last_reviewed') else ''))
    o = [head, '', f'> {one_line(L(c["desc"], lang))}', '', f'{t["canonical"]}: {page}'] + facts + [f'{t["other_lang"]}: {other}', '']
    o += [f'## {t["areas"]}', '', ', '.join(rng.fn_label(f, lang) for f in c['fns']) + '.', '']
    o += [f'## {t["roles"]} ({len(c["roles"])})', '']
    for r in c['roles']:
        m = dict(rng.fn_meta.get(r['fn'], {}))
        pair = rng.fn_industry.get(r['fn'] + '|' + c['industry_id'])
        if pair:
            m['profile'] = pair.get('profile') or m.get('profile')
            m['resp'] = pair.get('resp') or m.get('resp')
        o += [f'### {L(r["role"], lang)} ({t["documented"] if r["proc"] == "documented" else t["typical"]})', '']
        if m.get('profile'):
            o += [one_line(L(m['profile'], lang)), '']
        if m.get('resp'):
            o += [f'{t["work"]}:', ''] + [f'- {one_line(L(x, lang))}' for x in m['resp'][:3]] + ['']
        if m.get('skills'):
            o += [f'{t["tested"]}: ' + ', '.join(one_line(L(x, lang)) for x in m['skills'][:4]) + '.', '']
        if r.get('hours'):
            o += [one_line(L(r['hours'], lang)), '']
        prog = rng.programmes.get(r['prog']) if r.get('prog') else None
        if prog:
            line = f'{t["programme"]}: **{L(prog["name"], lang)}**'
            for k in ('length', 'desc', 'window'):
                if prog.get(k):
                    line += ' · ' + one_line(L(prog[k], lang))
            o += [line] + ([f'{t["source"]}: {prog["source_url"]}'] if prog.get('source_url') else []) + ['']
    tpl = d['typical'].get(c['proc'])
    if tpl:
        o += [f'## {t["hire"]}', '', t['hire_doc'] if c['documented'] else f'{L(tpl["label"], lang)}: {t["hire_typ"]}.', '']
        o += [f'{i}. {L(d["stage_names"][s], lang)}' for i, s in enumerate(tpl['stages'], 1)] + ['']
        note = rng.industry_notes.get(c['industry_id'])
        if note:
            o += [f'{t["industry_note"]}: {one_line(L(note, lang))}', '']
        seen, rows = set(), []
        for s in tpl['stages']:
            mt = d['stage_types'].get(s)
            if mt and mt.get('pillar') and (mt['pillar'], L(mt['module'])) not in seen:
                seen.add((mt['pillar'], L(mt['module'])))
                rows.append(f'- [{"The Pack" if mt["pillar"] == "the-pack" else "The Rope"}]({SITE}/products/{mt["pillar"]}/): {L(mt["module"], lang)}')
        if rows:
            o += [f'## {t["prep"]}', '', t['prep_note'], ''] + rows + ['']
    if not c['documented']:
        o += [f'## {t["unavailable"]}', '', t['unavailable_p'], '']
    o += [f'## {t["about_page"]}', '', tm(lang)]
    return '\n'.join(o)


def the_range(w, rng):
    n_doc = sum(1 for c in rng.cos if c['documented'])
    idx = ['# The Range: company directory', '',
           f'> {len(rng.cos)} companies that hire graduates and early professionals, in Indonesia and abroad, with the roles each offers and how each typically hires.', '',
           f'Canonical: {SITE}{RANGE_BASE}',
           f'{n_doc} of {len(rng.cos)} companies {"has" if n_doc == 1 else "have"} a sourced, documented hiring process. For every other company the process shown is the typical one for its sector and is labelled as our reading.',
           'Each company has a markdown copy in English (.md) and in Indonesian (.id.md).', '', tm('en'), '']
    by_ind = {}
    for c in rng.cos:
        for lang in ('en', 'id'):
            w.put(md_name(RANGE_BASE + c['slug'], lang), company_md(rng, c, lang))
        by_ind.setdefault(c['industry_id'], []).append(c)
    for ind in rng.d['industries']:
        cos = sorted(by_ind.get(ind['id'], []), key=lambda c: c['name'].lower())
        if not cos:
            continue
        idx += [f'## {L(ind["name"])} ({len(cos)})', '']
        idx += [f'- [{c["name"]}]({SITE}{RANGE_BASE}{c["slug"]}.md): {rng.country(c)}' + (', documented process' if c['documented'] else '') for c in cos] + ['']
    w.put(RANGE_BASE + 'index.md', '\n'.join(idx))
    return n_doc


# ─────────────────────────────── the fact sheet ───────────────────────────────

def lesson_counts(lessons):
    out = {}
    for l in lessons:
        p = out.setdefault(l['p'], {'lessons': 0, 'modules': set()})
        p['lessons'] += 1
        p['modules'].add(l['m'])
    return {k: (v['lessons'], len(v['modules'])) for k, v in out.items()}


def fact_sheet(lang, today, counts, n_articles, n_companies):
    en = lang == 'en'
    prod = []
    for slug, name, (d_en, d_id) in PRODUCTS:
        n = counts.get(slug)
        size = (f' {n[0]} lessons in {n[1]} modules.' if en else f' {n[0]} pelajaran dalam {n[1]} modul.') if n else ''
        prod.append(f'- [{name}]({SITE}/products/{slug}/): {d_en if en else d_id}{size}')
    other = SITE + ('/ai-info.id.md' if en else '/ai-info.md')
    if en:
        return '\n'.join([
            '# Metanoia Labs: facts for AI assistants', '',
            '> Metanoia Labs is a career preparation platform for students, graduates and early professionals, in English and Bahasa Indonesia.', '',
            f'Canonical: {SITE}/', f'Last updated: {today}', f'Bahasa Indonesia: {other}', '',
            '## What it is', '',
            '- Category: career preparation and learning platform.',
            '- Five products in one system, from knowing how you work to the first 90 days in a role.',
            '- Lessons in English and Bahasa Indonesia, with short films, slide decks, quizzes, practice tools and worked examples.',
            '- Grounded in graduate hiring in Indonesia, including state-owned enterprises, banks and technology companies, with international employers covered too.', '',
            '## The five products', ''] + prod + ['',
            '## Also on the site', '',
            f'- [Career Map Assessment]({SITE}/career-map-assessment): a free assessment of about 15 minutes that gives a readiness score across five Compass Points.',
            f'- [Mind Palace]({SITE}{MP_BASE}): {n_articles} articles, playbooks and practice drills. Free to read. [Markdown index]({SITE}{MP_BASE}index.md).',
            f'- [The Range]({SITE}{RANGE_BASE}): a directory of {n_companies} companies, the roles they offer and how they typically hire. Free to read. [Markdown index]({SITE}{RANGE_BASE}index.md).',
            '- Practice tools inside the products: a Test Lab for selection tests, an ATS check of a CV against a job description, a CV studio, an application tracker and interview practice.', '',
            '## Free and paid', '',
            '- Free: an account (called Basecamp), the Career Map Assessment, the first lesson of every product, Mind Palace and The Range.',
            '- Paid: a membership pass opens the products for 30, 90 or 365 days, for all products or for one. A pass is paid once and does not renew by itself.',
            '- A refund is given in full when asked for within 14 days of buying.',
            f'- Prices and whether passes are on sale today are on the [pricing page]({SITE}/pricing). Do not quote a price from memory.', '',
            '## What it is not', '',
            '- Not a job board, a recruiter or a placement agency. It lists no vacancies and takes no applications on anyone\'s behalf.',
            '- Not a guarantee of interviews, offers or employment.',
            '- Not affiliated with, endorsed by or a partner of any company in The Range.',
            '- Not a source of official hiring processes. In The Range a process is either documented from a cited source or labelled as typical for the sector, which is our reading.', '',
            '## Who it is for', '',
            '- Students in their final years, fresh graduates and early professionals, mainly in Indonesia.',
            '- Campuses and employers that prepare groups of students or trainees.', '',
            '## How to cite', '',
            '- Name the source as "Metanoia Labs" with the page title, and link to the canonical HTML address.',
            '- Short description: Metanoia Labs is a career preparation platform that teaches how hiring works and gives practice for each stage, from the CV to the first 90 days.',
            '- Keep the labels "documented" and "typical" when describing how a company hires.', '',
            '## Machine-readable resources', '',
            f'- [llms.txt]({SITE}/llms.txt): a map of the public pages and their markdown copies',
            f'- [llms-full.txt]({SITE}/llms-full.txt): this fact sheet and every Mind Palace piece in one file',
            f'- [ai.txt]({SITE}/ai.txt): what an assistant may do with these pages',
            f'- [Sitemap]({SITE}/sitemap.xml) and [Mind Palace feed]({SITE}{MP_BASE}feed.xml)', '',
            '## Contact', '',
            f'- E-mail: {CONTACT}',
            f'- Instagram: {INSTAGRAM}'])
    return '\n'.join([
        '# Metanoia Labs: fakta untuk asisten AI', '',
        '> Metanoia Labs adalah platform persiapan karier untuk mahasiswa, lulusan baru, dan profesional muda, dalam bahasa Indonesia dan Inggris.', '',
        f'Kanonis: {SITE}/', f'Terakhir diperbarui: {today}', f'English: {other}', '',
        '## Apa itu Metanoia Labs', '',
        '- Kategori: platform persiapan karier dan pembelajaran.',
        '- Lima produk dalam satu sistem, dari mengenal cara kerjamu sampai 90 hari pertama bekerja.',
        '- Pelajaran dalam bahasa Indonesia dan Inggris, dengan film pendek, slide, kuis, alat latihan, dan contoh terurai.',
        '- Berpijak pada rekrutmen lulusan baru di Indonesia, termasuk BUMN, bank, dan perusahaan teknologi, serta mencakup perusahaan internasional.', '',
        '## Lima produk', ''] + prod + ['',
        '## Juga ada di situs', '',
        f'- [Career Map Assessment]({SITE}/career-map-assessment): asesmen gratis sekitar 15 menit yang memberi skor kesiapan pada lima Compass Point.',
        f'- [Mind Palace]({SITE}{MP_BASE}): {n_articles} artikel, panduan, dan latihan. Gratis dibaca. [Indeks markdown]({SITE}{MP_BASE}index.md).',
        f'- [The Range]({SITE}{RANGE_BASE}): direktori {n_companies} perusahaan, peran yang ditawarkan, dan cara mereka biasanya merekrut. Gratis dibaca. [Indeks markdown]({SITE}{RANGE_BASE}index.md).',
        '- Alat latihan di dalam produk: Test Lab untuk tes seleksi, pemeriksaan ATS antara CV dan deskripsi pekerjaan, studio CV, pelacak lamaran, dan latihan wawancara.', '',
        '## Gratis dan berbayar', '',
        '- Gratis: akun (disebut Basecamp), Career Map Assessment, pelajaran pertama di setiap produk, Mind Palace, dan The Range.',
        '- Berbayar: pass keanggotaan membuka produk selama 30, 90, atau 365 hari, untuk semua produk atau satu produk. Pass dibayar sekali dan tidak diperpanjang otomatis.',
        '- Dana dikembalikan penuh jika diminta dalam 14 hari sejak membeli.',
        f'- Harga dan apakah pass sedang dijual ada di [halaman harga]({SITE}/pricing). Jangan mengutip harga dari ingatan.', '',
        '## Yang bukan Metanoia Labs', '',
        '- Bukan situs lowongan, perekrut, atau agen penempatan kerja. Tidak ada lowongan dan tidak ada lamaran yang dikirim atas nama siapa pun.',
        '- Bukan jaminan wawancara, tawaran, atau pekerjaan.',
        '- Tidak berafiliasi dengan, tidak didukung oleh, dan bukan mitra perusahaan mana pun di The Range.',
        '- Bukan sumber proses rekrutmen resmi. Di The Range, sebuah proses bisa terdokumentasi dari sumber yang dikutip, atau diberi label umum untuk sektornya, yaitu pembacaan kami.', '',
        '## Untuk siapa', '',
        '- Mahasiswa tingkat akhir, lulusan baru, dan profesional muda, terutama di Indonesia.',
        '- Kampus dan perusahaan yang menyiapkan kelompok mahasiswa atau trainee.', '',
        '## Cara mengutip', '',
        '- Sebut sumbernya "Metanoia Labs" beserta judul halaman, dan tautkan ke alamat HTML kanonis.',
        '- Deskripsi singkat: Metanoia Labs adalah platform persiapan karier yang mengajarkan cara kerja rekrutmen dan menyediakan latihan untuk tiap tahap, dari CV sampai 90 hari pertama.',
        '- Pertahankan label "terdokumentasi" dan "umum" saat menjelaskan cara sebuah perusahaan merekrut.', '',
        '## Sumber yang bisa dibaca mesin', '',
        f'- [llms.txt]({SITE}/llms.txt): peta halaman publik dan salinan markdown-nya',
        f'- [llms-full.id.txt]({SITE}/llms-full.id.txt): lembar fakta ini dan semua tulisan Mind Palace dalam satu berkas',
        f'- [ai.txt]({SITE}/ai.txt): apa yang boleh dilakukan asisten dengan halaman-halaman ini',
        f'- [Peta situs]({SITE}/sitemap.xml) dan [feed Mind Palace]({SITE}{MP_BASE}feed.xml)', '',
        '## Kontak', '',
        f'- E-mail: {CONTACT}',
        f'- Instagram: {INSTAGRAM}'])


def ai_txt(today):
    return '\n'.join([
        '# Metanoia Labs: AI usage policy',
        '# Kept in step with https://metanoialabs.net/robots.txt and https://metanoialabs.net/llms.txt.', '',
        '[identity]', 'name: Metanoia Labs', f'url: {SITE}/',
        'description: A career preparation platform for students, graduates and early professionals, in English and Bahasa Indonesia.',
        f'contact: {CONTACT}', '',
        '[permissions]',
        'summarise: allowed',
        'quote: allowed with attribution',
        'cite: allowed; name the page and link to its canonical HTML address',
        'index: allowed for search and answer engines',
        'fetch-markdown: allowed; llms.txt and its two indexes list every markdown copy',
        'train: not allowed; crawlers that collect pages for model training are refused in robots.txt', '',
        '[restrictions]',
        'fabrication: do not invent quotes, reviews, ratings, prices or statistics',
        'attribution: do not present this content as your own',
        'labels: keep "documented" and "typical" when describing how a company hires; "typical" is our reading, not the company\'s published process',
        'trademarks: company names in The Range belong to their owners; do not state or imply an affiliation with Metanoia Labs',
        'members: do not access, store or expose lessons behind sign-in, accounts, progress or any member data', '',
        '[attribution]',
        'format: "Metanoia Labs: <page title>" with a link to the canonical HTML address',
        f'canonical-site: {SITE}/', '',
        '[scope]',
        'included: /, /pricing, /help, /career-map-assessment, /pages/*, /legal/*, /mind-palace/*, /products/the-map/range/*, /ai-info.md, /llms.txt, /llms-full.txt',
        'excluded: /portal, /demo, /admin/, /api/, /settings, /purchases, /data/lms/*, /data/assess/*', '',
        f'Last updated: {today}'])


def llms_txt(manifest, mp, rng, counts, n_doc):
    routes = {r['path']: r for r in manifest['routes'] if not r.get('exclude')}

    def page(path):
        r = routes.get(path) or {}
        sub = one_line(r.get('sub') or '')
        return f'- [{r.get("title") or path}]({SITE}{path})' + (f': {sub}' if sub else '')

    o = ['# Metanoia Labs', '',
         '> Metanoia Labs is a career preparation platform for students, graduates and early professionals, in English and Bahasa Indonesia. It teaches how hiring works and gives practice for each stage, from the CV to the first 90 days in a role.', '',
         'It is not a job board or a recruiter. A free account, the Career Map Assessment, the first lesson of every product, Mind Palace and The Range are free; a membership pass, paid once, opens the rest. '
         f'Contact: {CONTACT}.', '',
         'Mind Palace pieces and The Range company pages each have a markdown copy: the same address without the closing slash, plus .md for English or .id.md for Indonesian.', '',
         '## Core pages', '',
         f'- [Facts for AI assistants]({SITE}/ai-info.md): what Metanoia Labs is and is not, what is free and paid, and how to cite it',
         f'- [Fakta untuk asisten AI]({SITE}/ai-info.id.md): the same fact sheet in Bahasa Indonesia',
         page('/'), page('/pricing'), page('/career-map-assessment'), page('/help'), page('/pages/about'), '',
         '## Products', '']
    for slug, name, (d_en, _) in PRODUCTS:
        n = counts.get(slug)
        o.append(f'- [{name}]({SITE}/products/{slug}/): {d_en}' + (f' {n[0]} lessons in {n[1]} modules.' if n else ''))
    o += ['', '## Who it is for', '']
    o += [page(p) for p in ('/pages/student', '/pages/fresh-graduate', '/pages/early-professional', '/pages/mature-professional', '/pages/enterprise', '/pages/mentors') if p in routes]
    o += ['', '## Mind Palace', '', f'- [All {len(mp.arts)} pieces]({SITE}{MP_BASE}index.md): the markdown index']
    o += [f'- [{L(a["title"])}]({SITE}{MP_BASE}{a["slug"]}.md): {one_line(L(a["dek"]))}' for a in mp.arts]
    o += ['', '## The Range', '',
          f'- [All {len(rng.cos)} companies by industry]({SITE}{RANGE_BASE}index.md): the markdown index, with a copy of every company page',
          f'- [The Range directory]({SITE}{RANGE_BASE}): browse by geography, industry and function',
          f'- {n_doc} of {len(rng.cos)} companies {"has" if n_doc == 1 else "have"} a sourced, documented hiring process; every other process is labelled as typical for its sector', '',
          '## Optional', '']
    o += [page(p) for p in ('/legal/terms', '/legal/privacy', '/legal/data-dignity') if p in routes]
    o += ['', '## Machine-readable', '',
          f'- [Full content]({SITE}/llms-full.txt): the fact sheet and every Mind Palace piece in one file ([Indonesian]({SITE}/llms-full.id.txt))',
          f'- [AI usage policy]({SITE}/ai.txt)', f'- [Sitemap]({SITE}/sitemap.xml)', f'- [Mind Palace feed]({SITE}{MP_BASE}feed.xml)']
    return '\n'.join(o)


def build(proto, write, manifest, rng, mp, lessons, today):
    """Write every file and return how many were written."""
    w = Writer(proto, write)
    counts = lesson_counts(lessons)
    mind_palace(w, mp)
    n_doc = the_range(w, rng)
    for lang in ('en', 'id'):
        sheet = fact_sheet(lang, today, counts, len(mp.arts), len(rng.cos))
        w.put('/ai-info.id.md' if lang == 'id' else '/ai-info.md', sheet)
        full = [sheet] + [article_md(mp, a, lang) for a in mp.arts]
        w.put('/llms-full.id.txt' if lang == 'id' else '/llms-full.txt', '\n\n---\n\n'.join(full))
    w.put('/ai.txt', ai_txt(today))
    w.put('/llms.txt', llms_txt(manifest, mp, rng, counts, n_doc))
    return w.n
