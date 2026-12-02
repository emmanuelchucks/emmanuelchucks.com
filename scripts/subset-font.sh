#!/usr/bin/env bash
# Rebuilds src/assets/fonts/bricolage.woff2 and static OG TTFs from @fontsource-variable/bricolage-grotesque.
# Drops kerning tables (~23 KB across both axes) to keep the web font subset under 20 KB.
set -euo pipefail
cd "$(dirname "$0")/.."
src=node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2
out=src/assets/fonts/bricolage.woff2
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
fonttools() { uvx -q --from 'fonttools[woff]' "$@"; }
fonttools fonttools varLib.instancer "$src" wght=400:700 -o "$tmp/range.ttf"
fonttools pyftsubset "$tmp/range.ttf" \
  --unicodes='U+0020-007E,U+00A0,U+00B7,U+00E9,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026' \
  --layout-features='liga,calt' --no-hinting --name-IDs='1,2' --drop-tables+=STAT,MVAR \
  --flavor=woff2 --output-file="$out"
echo "$out: $(stat -c %s "$out") bytes"

# Static TTF instances for build-time Satori OG preview cards (never shipped to browsers).
fonttools fonttools varLib.instancer "$src" wght=400 opsz=24 -o "$tmp/og-400.ttf"
fonttools fonttools varLib.instancer "$src" wght=700 opsz=96 -o "$tmp/og-700.ttf"
for w in 400 700; do
  og_out="src/assets/fonts/bricolage-og-$w.ttf"
  fonttools pyftsubset "$tmp/og-$w.ttf" \
    --unicodes='U+0020-007E,U+00A0,U+00B7,U+00E9,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026' \
    --layout-features='liga,calt,kern' --no-hinting --output-file="$og_out"
  echo "$og_out: $(stat -c %s "$og_out") bytes"
done
