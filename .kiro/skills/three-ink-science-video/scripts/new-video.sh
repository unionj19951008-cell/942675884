#!/usr/bin/env bash
# Scaffold a new three-ink science video project.
#   bash <skill>/scripts/new-video.sh <project-dir> [--from-chip | --from-cholera]
# Default: the 16 s starter (4 scenes, one per ink). --from-chip: the full chip film (118 s) as the starting point.
# --from-cholera: the cholera-map film (80 s) built on real historical scans: also copies src/maps.js, src/index.html and
#   sources/ (download + crop tools), downloads the scans (~45 MB) and builds assets/ before the smoke test.
# Layout created:
#   <project>/src/      engine + timeline.js, scenes.js, audio.js   (all commands run from <project>)
#   <project>/fonts/    Geist-Variable.woff2, NotoSansSC.ttf
#   <project>/.tools/   ffmpeg (imageio-ffmpeg static build), py/ (numpy for the music report)
#   <project>/deliver/  final files
# Safe to re-run: it never overwrites an existing src/timeline.js, src/scenes.js or src/audio.js.
set -euo pipefail
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIR="${1:?usage: new-video.sh <project-dir> [--from-chip]}"
FROM="$SKILL/assets/starter"; [ "${2:-}" = "--from-chip" ] && FROM="$SKILL/assets/examples/chip"
[ "${2:-}" = "--from-cholera" ] && FROM="$SKILL/assets/examples/cholera/src"
mkdir -p "$DIR"/{src,fonts,deliver,.tools}
DIR="$(cd "$DIR" && pwd)"

echo "== engine"
cp "$SKILL"/assets/engine/* "$DIR/src/"
for f in timeline.js scenes.js audio.js; do
  if [ -e "$DIR/src/$f" ]; then echo "   keep existing src/$f"; else cp "$FROM/$f" "$DIR/src/$f"; echo "   src/$f from $(basename "$FROM")"; fi
done
if [ "${2:-}" = "--from-cholera" ]; then
  cp "$FROM/maps.js" "$FROM/index.html" "$DIR/src/"            # index.html also loads ../assets/data.js and maps.js
  mkdir -p "$DIR/sources" "$DIR/assets"; cp -r "$SKILL/assets/examples/cholera/sources/." "$DIR/sources/"
  echo "   src/maps.js, src/index.html, sources/ from cholera"
fi

cd "$DIR"
echo "== node packages (playwright, geist)"
[ -f package.json ] || npm init -y >/dev/null
npm install --silent playwright@1 geist >/dev/null
npx playwright install chromium >/dev/null 2>&1 || npx playwright install --with-deps chromium

echo "== fonts"
[ -s fonts/Geist-Variable.woff2 ] || cp node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2 fonts/
[ -s fonts/NotoSansSC.ttf ] || curl -fsSL "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf" -o fonts/NotoSansSC.ttf

echo "== ffmpeg and numpy (local, no system install)"
# pip can return non-zero after a successful install (e.g. "pyenv: cannot rehash"), so check the files, not the exit code
pipt(){ python3 -m pip install --quiet --disable-pip-version-check --root-user-action=ignore --target "$1" "$2" >/dev/null 2>&1 \
  || python3 -m pip install --quiet --disable-pip-version-check --target "$1" "$2" >/dev/null 2>&1 || true; }
if [ ! -x .tools/ffmpeg ]; then
  [ -d .tools/imageio_ffmpeg/binaries ] || pipt .tools imageio-ffmpeg
  BIN="$(ls -d "$DIR"/.tools/imageio_ffmpeg/binaries/ffmpeg-* 2>/dev/null | head -1)"
  [ -n "$BIN" ] || { echo "ffmpeg download failed: pip install --target .tools imageio-ffmpeg"; exit 1; }
  ln -sf "$BIN" .tools/ffmpeg
fi
[ -d .tools/py/numpy ] || pipt .tools/py numpy
[ -d .tools/py/numpy ] || { echo "numpy install failed: pip install --target .tools/py numpy"; exit 1; }

if [ "${2:-}" = "--from-cholera" ]; then
  echo "== historical scans (download, crop, build assets/)"
  [ -d .tools/py/PIL ] || pipt .tools/py pillow
  [ -d .tools/py/PIL ] || { echo "pillow install failed: pip install --target .tools/py pillow"; exit 1; }
  bash sources/fetch_sources.sh
  PYTHONPATH=.tools/py python3 sources/make_crops.py >/dev/null
  PYTHONPATH=.tools/py python3 sources/prep_assets.py | tail -1
fi

echo "== smoke test"
node src/check.js --step 15 --workers 2
.tools/ffmpeg -hide_banner -version | head -1
echo "ready: $DIR   (next: node src/render.js  -> src/stills/00-contact-sheet.png)"
