#!/usr/bin/env bash
# Build Duskblade for Android without Gradle: aapt2 + javac + d8 + apksigner.
# The finished, signed APK is published to public/downloads/duskblade.apk so the
# web build can offer it as a direct download.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SKIP_WEB="0"
[[ "${1:-}" == "--skip-web" ]] && SKIP_WEB="1"

VERSION_NAME="$(node -p "require('./package.json').version || '1.0.0'")"
MIN_SDK="24"
TARGET_SDK="35"
BUILD_DIR="$ROOT/android/.build"
OUT_DIR="$ROOT/public/downloads"
APK_FILE="duskblade.apk"

log() { printf '\033[1;33m▸\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# ── 0. Locate (or install) the Android toolchain ────────────────────────────
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$SDK" ]]; then
  for candidate in "$HOME/Android/Sdk" /usr/local/lib/android/sdk /opt/android-sdk /opt/android; do
    if [[ -d "$candidate" ]]; then SDK="$candidate"; break; fi
  done
fi
[[ -n "$SDK" && -d "$SDK" ]] || fail "Android SDK not found. Set ANDROID_HOME to an SDK with build-tools + a platform."

find_build_tools() {
  local best="" dir v
  for dir in "$SDK"/build-tools/*; do
    [[ -x "$dir/aapt2" && -x "$dir/d8" && -x "$dir/zipalign" && -x "$dir/apksigner" ]] || continue
    v="$(basename "$dir")"
    if [[ -z "$best" || "$(printf '%s\n%s\n' "$(basename "$best")" "$v" | sort -V | tail -1)" == "$v" ]]; then
      best="$dir"
    fi
  done
  printf '%s' "$best"
}

find_android_jar() {
  local lvl jar
  for lvl in "$TARGET_SDK" 36 35 34 33 37 36.0 37.0; do
    jar="$SDK/platforms/android-$lvl/android.jar"
    if [[ -f "$jar" ]]; then printf '%s' "$jar"; return; fi
  done
  find "$SDK/platforms" -maxdepth 2 -name android.jar 2>/dev/null | sort -V | tail -1
}

BUILD_TOOLS="$(find_build_tools)"
ANDROID_JAR="$(find_android_jar)"

if [[ -z "$BUILD_TOOLS" || -z "$ANDROID_JAR" ]]; then
  SDKMANAGER=""
  for candidate in "$SDK/cmdline-tools/latest/bin/sdkmanager" "$SDK/cmdline-tools/bin/sdkmanager" "$SDK/tools/bin/sdkmanager"; do
    if [[ -x "$candidate" ]]; then SDKMANAGER="$candidate"; break; fi
  done
  if [[ -n "$SDKMANAGER" ]]; then
    log "Installing Android build-tools + platform via sdkmanager…"
    yes | "$SDKMANAGER" --licenses >/dev/null 2>&1 || true
    "$SDKMANAGER" "platforms;android-$TARGET_SDK" "build-tools;35.0.0" >/dev/null || true
    BUILD_TOOLS="$(find_build_tools)"
    ANDROID_JAR="$(find_android_jar)"
  fi
fi
[[ -n "$BUILD_TOOLS" ]] || fail "No usable Android build-tools (aapt2, d8, zipalign, apksigner) found under $SDK/build-tools."
[[ -n "$ANDROID_JAR" ]] || fail "No Android platform android.jar found under $SDK/platforms."
command -v javac >/dev/null || fail "javac (JDK 17+) is required."
command -v keytool >/dev/null || fail "keytool (JDK 17+) is required."
command -v zip >/dev/null || fail "zip is required."
log "SDK: $SDK"
log "Build tools: $(basename "$BUILD_TOOLS") · Platform jar: $(basename "$(dirname "$ANDROID_JAR")")"

# ── 1. Web build ────────────────────────────────────────────────────────────
if [[ "$SKIP_WEB" == "0" ]]; then
  log "Building web bundle…"
  npm run build
fi
[[ -f "$ROOT/dist/index.html" ]] || fail "dist/index.html is missing. Run 'npm run build' first."

# ── 2. Stage bundled web assets (never embed the APK download inside itself) ─
log "Staging web bundle for the WebView…"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/assets/www" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex"
cp -R "$ROOT/dist/." "$BUILD_DIR/assets/www/"
rm -rf "$BUILD_DIR/assets/www/downloads"

# ── 3. Compile resources + link base APK ────────────────────────────────────
log "Compiling Android resources…"
"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/android/res" -o "$BUILD_DIR/res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_DIR/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  -A "$BUILD_DIR/assets" \
  --java "$BUILD_DIR/gen" \
  --auto-add-overlay \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-name "$VERSION_NAME" \
  "$BUILD_DIR/res.zip"

# ── 4. Compile Java → DEX ───────────────────────────────────────────────────
log "Compiling MainActivity…"
find "$ROOT/android/src" "$BUILD_DIR/gen" -name '*.java' > "$BUILD_DIR/sources.txt"
javac --release 17 -encoding UTF-8 -classpath "$ANDROID_JAR" -d "$BUILD_DIR/classes" @"$BUILD_DIR/sources.txt"
find "$BUILD_DIR/classes" -name '*.class' > "$BUILD_DIR/classes.txt"
"$BUILD_TOOLS/d8" --release --min-api "$MIN_SDK" --lib "$ANDROID_JAR" --output "$BUILD_DIR/dex" @"$BUILD_DIR/classes.txt"

cp "$BUILD_DIR/base.apk" "$BUILD_DIR/unaligned.apk"
(cd "$BUILD_DIR/dex" && zip -q -j "$BUILD_DIR/unaligned.apk" classes*.dex)

# ── 5. Align + sign ─────────────────────────────────────────────────────────
log "Aligning and signing APK…"
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/unaligned.apk" "$BUILD_DIR/aligned.apk"

KEYSTORE="${APK_KEYSTORE:-$ROOT/android/keystore/duskblade-release.jks}"
KEY_ALIAS="${APK_KEY_ALIAS:-duskblade}"
KEY_PASS="${APK_KEYSTORE_PASSWORD:-duskblade-vigil}"
if [[ ! -f "$KEYSTORE" ]]; then
  log "Creating release keystore at android/keystore/duskblade-release.jks…"
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEY_PASS" -keypass "$KEY_PASS" \
    -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Duskblade, OU=Games, O=Duskblade, L=Duskhollow, C=US" -noprompt >/dev/null 2>&1
fi
OUT_APK="$BUILD_DIR/Duskblade-HollowVigil.apk"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEY_PASS" --key-pass "pass:$KEY_PASS" \
  --out "$OUT_APK" "$BUILD_DIR/aligned.apk"
"$BUILD_TOOLS/apksigner" verify "$OUT_APK"

# ── 6. Publish the download beside the web build ────────────────────────────
log "Publishing download to public/downloads/$APK_FILE…"
mkdir -p "$OUT_DIR" "$ROOT/dist/downloads"
cp "$OUT_APK" "$OUT_DIR/$APK_FILE"
cp "$OUT_APK" "$ROOT/dist/downloads/$APK_FILE"
node - "$OUT_DIR/$APK_FILE" "$OUT_DIR/apk.json" "$VERSION_NAME" <<'NODE'
const fs = require('fs');
const crypto = require('crypto');
const [apkPath, jsonPath, version] = process.argv.slice(2);
const bytes = fs.readFileSync(apkPath);
const sizeMb = (bytes.length / (1024 * 1024)).toFixed(1);
const info = {
  file: 'downloads/duskblade.apk',
  name: 'Duskblade-HollowVigil.apk',
  version,
  bytes: bytes.length,
  sizeLabel: `${sizeMb} MB`,
  sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
};
fs.writeFileSync(jsonPath, JSON.stringify(info, null, 2) + '\n');
NODE
cp "$OUT_DIR/apk.json" "$ROOT/dist/downloads/apk.json"

log "Done: $(du -h "$OUT_DIR/$APK_FILE" | cut -f1) → public/downloads/$APK_FILE"
