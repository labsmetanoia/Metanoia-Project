#!/usr/bin/env python3
"""
Gate for the plain-text copies made by scripts/lib/aifiles.py (run after the build).

  1. The root files exist: llms.txt, llms-full.txt, llms-full.id.txt, ai.txt, ai-info.md, ai-info.id.md.
  2. Every metanoialabs.net address named in llms.txt, ai-info.md and the two indexes is a file in the build.
  3. Every Mind Palace piece and every company in The Range has both copies (.md and .id.md).
  4. No copy carries an em dash, a price or a payment method: those belong to the pages that can change them.
  5. No copy points at a page that needs an account.
  6. robots.txt refuses the training crawlers and no search or answer engine, and ai.txt says the same.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROTO = os.path.join(ROOT, 'prototype')
SITE = 'https://metanoialabs.net'
bad = []


def read(rel):
    with open(os.path.join(PROTO, rel), encoding='utf-8') as f:
        return f.read()


def resolves(path):
    path = path.split('#')[0].split('?')[0]
    p = path.lstrip('/')
    if path.endswith('/'):
        return os.path.isfile(os.path.join(PROTO, p, 'index.html'))
    return os.path.isfile(os.path.join(PROTO, p)) or os.path.isfile(os.path.join(PROTO, p + '.html'))


roots = ['llms.txt', 'llms-full.txt', 'llms-full.id.txt', 'ai.txt', 'ai-info.md', 'ai-info.id.md']
for r in roots:
    if not os.path.isfile(os.path.join(PROTO, r)):
        bad.append(f'missing {r}: run python3 scripts/build-site.py')
if bad:
    print('\n'.join(bad))
    sys.exit(1)

checked = 0
for rel in ['llms.txt', 'ai-info.md', 'ai-info.id.md', 'mind-palace/index.md', 'products/the-map/range/index.md']:
    for url in sorted(set(re.findall(re.escape(SITE) + r'(/[^\s)\]]*)', read(rel)))):
        checked += 1
        if not resolves(url.rstrip('.,')):
            bad.append(f'{rel}: {url} is not a file in the build')

mp = [d for d in os.listdir(os.path.join(PROTO, 'mind-palace')) if os.path.isfile(os.path.join(PROTO, 'mind-palace', d, 'index.html'))]
arts = [d for d in mp if not os.path.isfile(os.path.join(PROTO, 'mind-palace', d + '.md'))]
# category pages have no copy of their own; a piece is a folder whose page is an Article
arts = [d for d in arts if '"@type":"Article"' in read(f'mind-palace/{d}/index.html')]
for d in arts:
    bad.append(f'mind-palace/{d}: no markdown copy')
rng = os.path.join(PROTO, 'products', 'the-map', 'range')
companies = [d for d in os.listdir(rng) if os.path.isfile(os.path.join(rng, d, 'index.html')) and 'roles, hiring process and eligibility' in read(f'products/the-map/range/{d}/index.html')[:3000]]
for d in companies:
    for ext in ('.md', '.id.md'):
        if not os.path.isfile(os.path.join(rng, d + ext)):
            bad.append(f'the range/{d}: no {ext} copy')
n_mp = len([f for f in os.listdir(os.path.join(PROTO, 'mind-palace')) if f.endswith('.id.md')])
for f in os.listdir(os.path.join(PROTO, 'mind-palace')):
    if f.endswith('.md') and not f.endswith('.id.md') and f != 'index.md' and not os.path.isfile(os.path.join(PROTO, 'mind-palace', f[:-3] + '.id.md')):
        bad.append(f'mind-palace/{f}: no Indonesian copy')

copies = roots + [os.path.join('mind-palace', f) for f in os.listdir(os.path.join(PROTO, 'mind-palace')) if f.endswith('.md')] \
    + [os.path.join('products', 'the-map', 'range', f) for f in os.listdir(rng) if f.endswith('.md')]
private = re.compile(r'metanoialabs\.net/(portal|admin|settings|purchases|api/|demo|data/lms|data/assess)')
for rel in copies:
    s = read(rel)
    if '\u2014' in s:
        bad.append(f'{rel}: em dash')
    if rel in ('ai-info.md', 'ai-info.id.md', 'llms.txt', 'ai.txt') and re.search(r'\bRp\s?\d|\bQRIS\b|\bDOKU\b|\bMidtrans\b', s):
        bad.append(f'{rel}: names a price or a payment method')
    if rel != 'ai.txt' and private.search(s):
        bad.append(f'{rel}: points at a page that needs an account')

# robots.txt: training crawlers refused as one group, search and answer engines never in it
robots = read('robots.txt')
m = re.search(r'((?:^User-agent: (?!\*).*\n)+)Disallow: /\n', robots, re.M)
refused = re.findall(r'User-agent: (\S+)', m.group(1)) if m else []
for name in ('GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent', 'Bytespider'):
    if name not in refused:
        bad.append(f'robots.txt: the training crawler {name} is not refused')
for name in ('Googlebot', 'Bingbot', 'Applebot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'):
    if name in refused:
        bad.append(f'robots.txt: {name} is a search or answer engine and must not be refused')
if not re.search(r'^User-agent: \*\n(?:Disallow: .*\n)+Allow: /\n', robots, re.M):
    bad.append('robots.txt: the general group no longer allows the public pages')
if 'train: not allowed' not in read('ai.txt'):
    bad.append('ai.txt: does not say that training is not allowed')

if bad:
    print('\n'.join(bad[:40]))
    print(f'✗ {len(bad)} problem(s) in the AI-readable copies')
    sys.exit(1)
print(f'   {len(copies)} copies; {checked} addresses resolve; {n_mp} Mind Palace pieces and {len(companies)} companies in both languages; {len(refused)} training crawlers refused')
