#!/bin/bash
# 사용자가 하듯 dmg를 열어 앱을 꺼낸 뒤, 서명과 지원 칩을 확인하고 실제로 켜 본다.
set -euo pipefail
DMG="$1"; OUT="$2"; WANT="$3"
MNT="$(mktemp -d)"; APPDIR="$(mktemp -d)"
hdiutil attach "$DMG" -nobrowse -readonly -mountpoint "$MNT" >/dev/null
cp -R "$MNT/Grim Pet.app" "$APPDIR/"
hdiutil detach "$MNT" >/dev/null
APP="$APPDIR/Grim Pet.app"
codesign --verify --deep --strict "$APP"
echo "archs: $(lipo -archs "$APP/Contents/MacOS/Grim Pet")  machine: $(uname -m)"
lipo -archs "$APP/Contents/MacOS/Grim Pet" | grep -q "$WANT"
echo "languages kept: $(ls "$APP/Contents/Frameworks/Electron Framework.framework/Resources" | grep -c lproj)"
mkdir -p "$OUT"
set +e
GRIMPET_SMOKE="$OUT" "$APP/Contents/MacOS/Grim Pet" > "$OUT/run.log" 2>&1 &
PID=$!
for i in $(seq 1 60); do kill -0 $PID 2>/dev/null || break; sleep 1; done
if kill -0 $PID 2>/dev/null; then kill $PID; echo "timed out"; tail -20 "$OUT/run.log"; exit 1; fi
wait $PID; CODE=$?
set -e
cat "$OUT/status.json" || { tail -30 "$OUT/run.log"; exit 1; }
exit $CODE
