#!/usr/bin/env bash
# Sestaví APK Táta má právo přímo SDK nástroji (aapt2, javac, d8,
# zipalign, apksigner) — stejná ověřená cesta jako u Sama, Gradle
# plugin ve VM nejde stáhnout. Verzi bere z package.json v kořenu
# repa, versionCode odvozuje jako major*10000+minor*100+patch.
set -euo pipefail

ANDROID_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_DIR="$(cd "$ANDROID_DIR/.." && pwd)"
VIBECODING_DIR="$(cd "$REPO_DIR/.." && pwd)"
KEYSTORE="$VIBECODING_DIR/android-debug.keystore"
VERSION="$(node -p "require('$REPO_DIR/package.json').version")"
VERSION_CODE="$(node -p "const [a,b,c]='$VERSION'.split('.').map(Number); a*10000+b*100+c")"
OUTPUT="${1:-$HOME/workspace/goals/t-ta-m-pr-vo-2-0-website/files/tata-ma-pravo-$VERSION.apk}"
JAVA_HOME="${JAVA_HOME:-$HOME/jdk17}"
ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
BUILD_TOOLS="$ANDROID_HOME/build-tools/35.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
export JAVA_HOME ANDROID_HOME
export PATH="$JAVA_HOME/bin:$PATH"

test -f "$KEYSTORE"
test -x "$BUILD_TOOLS/aapt2"
test -x "$BUILD_TOOLS/d8"
test -x "$BUILD_TOOLS/zipalign"
test -x "$BUILD_TOOLS/apksigner"
test -f "$ANDROID_JAR"
for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  test -f "$ANDROID_DIR/app/src/main/res/mipmap-$density/ic_launcher.png"
  test -f "$ANDROID_DIR/app/src/main/res/mipmap-$density/ic_launcher_round.png"
  test -f "$ANDROID_DIR/app/src/main/res/mipmap-$density/ic_launcher_foreground.png"
done
test -f "$ANDROID_DIR/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT
mkdir -p "$WORK_DIR/classes" "$WORK_DIR/dex" "$(dirname "$OUTPUT")"

# AGP bere package z namespace; aapt2 ho potřebuje přímo v manifestu.
sed 's/<manifest /<manifest package="cz.tatovacesta.tatamapravo" /' \
  "$ANDROID_DIR/app/src/main/AndroidManifest.xml" > "$WORK_DIR/AndroidManifest.xml"

"$BUILD_TOOLS/aapt2" compile \
  --dir "$ANDROID_DIR/app/src/main/res" \
  -o "$WORK_DIR/resources.zip"

"$BUILD_TOOLS/aapt2" link \
  -o "$WORK_DIR/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$WORK_DIR/AndroidManifest.xml" \
  --min-sdk-version 26 \
  --target-sdk-version 35 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION" \
  -A "$ANDROID_DIR/app/src/main/assets" \
  "$WORK_DIR/resources.zip"

"$JAVA_HOME/bin/javac" \
  -encoding UTF-8 \
  -source 17 -target 17 \
  -classpath "$ANDROID_JAR" \
  -d "$WORK_DIR/classes" \
  "$ANDROID_DIR"/app/src/main/java/cz/tatovacesta/tatamapravo/*.java

"$BUILD_TOOLS/d8" \
  --release \
  --min-api 26 \
  --lib "$ANDROID_JAR" \
  --output "$WORK_DIR/dex" \
  "$WORK_DIR"/classes/cz/tatovacesta/tatamapravo/*.class

(cd "$WORK_DIR/dex" && zip -q "$WORK_DIR/unsigned.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$WORK_DIR/unsigned.apk" "$WORK_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias androiddebugkey \
  --ks-pass "pass:${ANDROID_DEBUG_KEYSTORE_PASSWORD:-android}" \
  --key-pass "pass:${ANDROID_DEBUG_KEY_PASSWORD:-android}" \
  --v1-signing-enabled false \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$OUTPUT" \
  "$WORK_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose --print-certs "$OUTPUT"
"$BUILD_TOOLS/aapt2" dump badging "$OUTPUT" > "$WORK_DIR/badging.txt"
sed -n '1,5p' "$WORK_DIR/badging.txt"
ls -l "$OUTPUT"
sha256sum "$OUTPUT"
