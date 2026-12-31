#!/usr/bin/env bash
# Firefox 向け ZIP を作成する。
# manifest.firefox.json を ZIP 内では manifest.json として同梱する。
# Chrome 用の packaging.sh とは独立（バージョンは上げない）。
#
# 使い方:
#   ./scripts/package-firefox.sh
#   ./scripts/package-firefox.sh my-extension-firefox.zip

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist-firefox"
OUTPUT=""

while [ $# -gt 0 ]; do
  case "$1" in
    *)
      if [ -n "$OUTPUT" ]; then
        echo "エラー: 出力 ZIP 名は 1 つだけ指定できます。" >&2
        exit 1
      fi
      OUTPUT="$1"
      shift
      ;;
  esac
done

if [ ! -f "$ROOT/manifest.firefox.json" ]; then
  echo "エラー: manifest.firefox.json が見つかりません。" >&2
  exit 1
fi

read_version() {
  python3 -c "import json, sys; print(json.load(open(sys.argv[1]))['version'])" "$ROOT/manifest.firefox.json"
}

VERSION="$(read_version)"

if [ -z "$OUTPUT" ]; then
  OUTPUT="$ROOT/github-translator-firefox-${VERSION}.zip"
elif [[ "$OUTPUT" != /* ]]; then
  OUTPUT="$ROOT/$OUTPUT"
fi

echo "ビルド: $DIST"
rm -rf "$DIST"
mkdir -p "$DIST/icons" "$DIST/src"

cp "$ROOT/manifest.firefox.json" "$DIST/manifest.json"
cp "$ROOT/popup.html" "$ROOT/popup.css" "$ROOT/popup.js" "$DIST/"
cp "$ROOT/icons/"*.png "$DIST/icons/"
cp "$ROOT/src/config.js" \
   "$ROOT/src/locale.js" \
   "$ROOT/src/selectors.js" \
   "$ROOT/src/annotate.js" \
   "$ROOT/src/tooltip.js" \
   "$ROOT/src/content.js" \
   "$ROOT/src/styles.css" \
   "$DIST/src/"
cp -R "$ROOT/src/locales" "$DIST/src/"
cp -R "$ROOT/_locales" "$DIST/"

rm -f "$OUTPUT"
mkdir -p "$(dirname "$OUTPUT")"

(
  cd "$DIST"
  zip -r "$OUTPUT" . \
    -x "*.DS_Store" \
    -x "*/.DS_Store" \
    -x "__MACOSX/*"
)

echo "作成完了: $OUTPUT"
echo "含まれるファイル:"
unzip -l "$OUTPUT" | sed -n '4,$p' | sed '$d' | sed '$d'
