#!/usr/bin/env bash
# Renders every lesson film (scripts/films/lesson/<product>-<m>-<l>.html) whose four outputs are missing or
# older than its page, in English and Bahasa Indonesia, two films at a time. Safe to stop and run again.
#   bash scripts/films/lesson/render-all.sh [pattern]      e.g. pack-12  (default: all)
cd "$(dirname "$0")/../../.."
OUT=prototype/assets/lms/films; PAT="${1:-}"; JOBS="${JOBS:-2}"
todo=()
for page in scripts/films/lesson/*-[0-9]*-[0-9]*.html; do
  [[ -n "$PAT" && "$(basename "$page")" != $PAT* ]] && continue
  id=$(grep -o "lfilm({ id: '[^']*'" "$page" | sed "s/lfilm({ id: '//;s/'//")
  [[ -z "$id" ]] && { echo "no id in $page"; continue; }
  stale=0
  for f in "$OUT/$id-en.mp4" "$OUT/$id-id.mp4" "$OUT/$id-en.vtt" "$OUT/$id-id.vtt"; do
    [[ ! -s "$f" || "$page" -nt "$f" ]] && stale=1
  done
  [[ $stale == 1 ]] && todo+=("$page")
done
echo "${#todo[@]} films to render"
printf '%s\n' "${todo[@]}" | xargs -P "$JOBS" -I{} sh -c 'node scripts/films/module/render.js "{}" --crf 31 --abr 96k 2>&1 | sed "s|^|$(basename {} .html): |"'
echo "render queue finished"
