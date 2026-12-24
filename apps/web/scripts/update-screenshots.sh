#!/bin/bash
# Make the carousel screenshots in public/screenshots from demo mode of the
# extension. Run it with "pnpm --filter bookmark-breeze-web screenshots".
# It needs cwebp ("brew install webp").
#
# The carousel shows the bottom 1040x540 part of each screenshot, without the
# header of the extension page. For each screenshot the script saves that
# part as three WebP files:
#   <name>-2560.webp  From the 2x screenshot, for high-density screens.
#   <name>-1280.webp  From the 1x screenshot, for normal screens. Its text is
#                     sharper than a scaled image.
#   <name>-720.webp   The 2x screenshot made smaller, for phones.
# The Chrome Web Store screenshots in apps/extension/screenshots are not used
# here, because they have captions in the image.
#
# The first two are lossless: it keeps the small text sharp, and for these flat
# images it is smaller than lossy WebP. A scaled image has blended pixels, so
# lossy WebP is smaller for the third one.
set -euo pipefail

web="$(cd "$(dirname "$0")/.." && pwd)"
extension="$web/../extension"
out="$web/public/screenshots"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

(
  cd "$extension"
  node scripts/take-screenshots.mjs --raw --out="$tmp/1x"
  node scripts/take-screenshots.mjs --raw --scale=2 --out="$tmp/2x"
)

rm -f "$out"/*.webp
for png in "$tmp"/2x/*.png; do
  name="$(basename "$png" .png)"
  cwebp -quiet -lossless -z 9 -crop 0 271 2560 1329 "$png" \
    -o "$out/$name-2560.webp"
  cwebp -quiet -lossless -z 9 -crop 0 135 1280 665 \
    "$tmp/1x/$name.png" -o "$out/$name-1280.webp"
  cwebp -quiet -q 88 -m 6 -sharp_yuv -crop 0 271 2560 1329 -resize 720 374 \
    "$png" -o "$out/$name-720.webp"
done

echo "Screenshots saved in apps/web/public/screenshots/"
