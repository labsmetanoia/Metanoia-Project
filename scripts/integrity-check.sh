#!/usr/bin/env bash
# Integrity gates from the MVP maturation brief — failing any check blocks merge.
#  1. Zero retired product names (transition notes and the registry excepted)
#  2. Zero asset filenames containing spaces or uppercase characters
#  3. Zero href="#" in production HTML
#  5. Zero retired product names / commercial terms in pages, products, components, i18n
#  6. Commercial copy on every page matches data/commercial.js
#  7. Build outputs exist (the site is built before the gates run)
set -u
cd "$(dirname "$0")/.."
FAIL=0

echo "── 1. retired product names"
# Project codenames (Aladdin/Maverick/Nexus/Horizon) are sanctioned secondary
# identifiers as of the restoration round — only misspellings and retired
# sub-product names remain banned.
RETIRED=(
  'Eksplorasi Puncak Tujuan' 'The Lookout'
  'Project Aladin' 'Aladin Direction Edition'
  'Understanding the Professional World' 'The Application Engine'
  'CV &amp; Resume Studio' 'ATS Screening Mastery' 'Group Discussion Simulation'
  'Psychometric Test Preparation'
  'Case Interview Preparation'
  'Scholarship Preparation' 'The Horizon'
  'Project Compass' 'Personalized Progress Tracker'
)
for name in "${RETIRED[@]}"; do
  # transition notes ("Previously known as …" / "Sebelumnya dikenal sebagai …") are the sole exception
  HITS=$(grep -rn "$name" prototype --include='*.html' 2>/dev/null \
         | grep -v 'Previously known as' | grep -v 'Sebelumnya dikenal sebagai' || true)
  if [ -n "$HITS" ]; then
    echo "RETIRED NAME PRESENT: $name"
    echo "$HITS" | head -5
    FAIL=1
  fi
done
[ $FAIL -eq 0 ] && echo "   clean"

echo "── 2. asset filename hygiene"
BAD=$(find prototype/assets -type f \( -name '* *' -o -name '*[A-Z]*' \) ! -name '*.md' 2>/dev/null || true)
if [ -n "$BAD" ]; then
  echo "NON-HYGIENIC FILENAMES:"; echo "$BAD"; FAIL=1
else
  echo "   clean"
fi

echo '── 3. href="#" in production HTML'
DEAD=$(grep -rn 'href="#"' prototype --include='*.html' 2>/dev/null || true)
if [ -n "$DEAD" ]; then
  echo 'DEAD LINKS:'; echo "$DEAD" | head -10; FAIL=1
else
  echo "   clean"
fi

echo "── 4. legacy project codenames (IP finding F-01/F-06)"
CODE=$(grep -rn "Project Aladdin\|Project Maverick\|Project Nexus\|Project Horizon" prototype \
  --include='*.html' --include='*.js' 2>/dev/null | grep -v "^prototype/pages/products/" || true)
if [ -n "$CODE" ]; then
  echo "RETIRED CODENAMES STILL PRESENT:"; echo "$CODE" | head -10; FAIL=1
else
  echo "   clean"
fi

echo "── 5. retired product names and commercial terms (pages, products, components, i18n)"
# Case-sensitive product-name forms. Lowercase legacy storage keys (maverick_progress …)
# are identifiers that keep members' saved progress readable and are not product names.
BANNED=('Project Aladin' 'Project Aladdin' 'Aladin' 'Aladdin' 'Project Maverick' 'Maverick'
        'Project Nexus' 'Nexus' 'Project Horizon' 'Horizon' 'The Climb' 'The Lookout'
        'Eksplorasi Puncak Tujuan' 'Premium Trail' 'Learning Access' 'Metanoia Premium')
# Allowed: ordinary English uses that are not product names, and transition notes.
ALLOW='Financial Planning Horizon|Previously known as|Sebelumnya dikenal sebagai|time horizon|planning horizon|horizon tahunan|trajectory horizon|annual trajectory'
SCAN=""
for d in prototype/pages prototype/products prototype/components prototype/i18n; do [ -d "$d" ] && SCAN="$SCAN $d"; done
for name in "${BANNED[@]}"; do
  HITS=$(grep -rnw --include='*.html' --include='*.js' --include='*.json' "$name" $SCAN 2>/dev/null \
         | grep -v "^prototype/pages/products/" | grep -v -E "$ALLOW" || true)
  if [ -n "$HITS" ]; then
    echo "BANNED NAME PRESENT: $name"
    echo "$HITS" | head -5
    FAIL=1
  fi
done
[ $FAIL -eq 0 ] && echo "   clean"

echo "── 6. commercial model: every page renders /pricing's copy"
if ! node scripts/check-commercial.js; then FAIL=1; fi

echo "── 7. build outputs present (python3 scripts/build-site.py)"
for f in prototype/sitemap.xml prototype/products/the-map/range/index.html prototype/mind-palace/feed.xml prototype/data/search-index.json prototype/demo.html prototype/404.html; do
  if [ ! -f "$f" ]; then echo "MISSING BUILD OUTPUT: $f"; FAIL=1; fi
done
[ $FAIL -eq 0 ] && echo "   clean"

echo "── 8. metadata on every public route"
if ! python3 scripts/check-metadata.py; then FAIL=1; fi

echo "── 10. company counts match the database (data/range/stats.js)"
if ! python3 scripts/check-range-counts.py; then FAIL=1; fi

echo "── 9. asset licence manifest"
if python3 scripts/check-asset-licences.py > /tmp/asset-lic.txt 2>&1; then
  sed -n '2,4p' /tmp/asset-lic.txt
else
  cat /tmp/asset-lic.txt; FAIL=1
fi

echo "── 12. Mind Palace registry: complete, linked, attributable (scripts/check-mindpalace.py)"
if ! python3 scripts/check-mindpalace.py; then FAIL=1; fi

echo "── 11. editorial punctuation: no em dashes in user-facing copy (docs/16-editorial-punctuation.md)"
if ! python3 scripts/check-punctuation.py; then FAIL=1; fi

echo "── 13. no unprovable ranking claims (\"top 1%\") in user-facing copy (Tier 1 brief, Part 7)"
CLAIMS=$(grep -rniE "top 1%|top 1 ?percent|1% teratas|1% terbaik|1 ?persen teratas" prototype --include='*.html' --include='*.js' 2>/dev/null | grep -v "^prototype/assets/" || true)
if [ -n "$CLAIMS" ]; then echo "$CLAIMS"; echo "   ✗ ranking claim found"; FAIL=1; else echo "   clean"; fi

echo "── 15. product claims match the product: no AI scoring, AI interviewer, session memory or community feedback (docs/21, N-01)"
# The interview simulator scores on the device with fixed rules and its interviewer is scripted; there is no community feature.
# Lesson content may discuss AI as a topic, so the lesson registries, assessments and Mind Palace are not scanned.
# "AI coach" is allowed: that is the capped feedback service behind /api/coach.
AICLAIMS=$(grep -rnE "AI (feedback|scoring|mock|interviewer|Interview (Specialist|Simulator)|practice)|AI-assisted ·|session[- ]memory|community feedback|umpan balik AI|penilaian AI|[Pp]ewawancara AI|Wawancara AI|umpan balik komunitas|[Bb]erbantuan AI ·" prototype --include='*.html' --include='*.js' 2>/dev/null | grep -v "^prototype/assets/\|^prototype/data/lms/\|^prototype/data/assess/\|^prototype/data/mindpalace.js\|^prototype/mind-palace/\|^prototype/js/vendor/" || true)
if [ -n "$AICLAIMS" ]; then echo "$AICLAIMS" | cut -c1-220 | head -20; echo "   ✗ a product claim that the product does not back"; FAIL=1; else echo "   clean"; fi
echo "── 16. home page: both languages complete, every key the page uses exists (scripts/check-home-i18n.js)"
if ! node scripts/check-home-i18n.js; then FAIL=1; fi

echo "── 17. lesson media still loads after the production build moves it to the media host (scripts/check-media-refs.py)"
if ! python3 scripts/check-media-refs.py; then FAIL=1; fi

echo "── 18. Interview Specialist: path count and the interviewer recording scripts are current (scripts/rope/recording-kit.js --check)"
if node scripts/rope/recording-kit.js --check > /tmp/rope-kit.txt 2>&1; then echo "   current"; else tail -3 /tmp/rope-kit.txt; echo "   ✗ run node scripts/rope/recording-kit.js"; FAIL=1; fi

echo "── 19. Test Lab tracks content: every option explained, sums recomputed (scripts/testlab/check-plus.js)"
if node scripts/testlab/check-plus.js > /tmp/tl-plus.txt 2>&1; then tail -1 /tmp/tl-plus.txt | sed 's/^/   /'; else cat /tmp/tl-plus.txt | tail -8; FAIL=1; fi

echo "── 20. lesson pictures: photographs show their subject, no brand imagery in lessons (scripts/spots/check.js)"
if node scripts/spots/check.js > /tmp/spots.txt 2>&1; then tail -1 /tmp/spots.txt | sed 's/^/   /'; else cat /tmp/spots.txt | tail -12; FAIL=1; fi

echo "── 21. The Map modules 6 and 7 (life skills): the registry, assessments, film rows and product page match their source (scripts/lessons/life-skills)"
if node scripts/lessons/life-skills/apply.js --check > /tmp/life-skills.txt 2>&1 && node scripts/lessons/life-skills/page.js --check >> /tmp/life-skills.txt 2>&1; then sed 's/^/   /' /tmp/life-skills.txt; else tail -8 /tmp/life-skills.txt; echo "   ✗ run node scripts/lessons/life-skills/apply.js and page.js"; FAIL=1; fi

echo "── 22. AI-readable copies: llms.txt, ai.txt, the fact sheet and the markdown copies are complete and resolve (scripts/check-aifiles.py)"
if python3 scripts/check-aifiles.py; then :; else echo "   ✗ run python3 scripts/build-site.py"; FAIL=1; fi

echo "── 14. size budgets: pages and scripts under their limits (scripts/budgets.json)"
if python3 scripts/check-budgets.py; then :; else echo "   ✗ a budget was exceeded"; FAIL=1; fi

if [ $FAIL -ne 0 ]; then
  echo "✗ integrity check FAILED"; exit 1
fi
echo "✓ integrity check passed"
