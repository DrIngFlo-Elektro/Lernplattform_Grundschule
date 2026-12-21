#!/usr/bin/env bash
# Baut die Android-App (APK) aus lernwelt/ und android/, ohne Android Studio und ohne Gradle.
#
# Einmalig (Ubuntu, Debian oder WSL):
#   sudo apt install aapt apksigner zipalign dalvik-exchange openjdk-21-jdk-headless nodejs curl
#
# Aufruf:  LERNWELT_SCHLUESSEL=/pfad/zum/signatur-ordner android/bauen.sh [ziel.apk]
#   Im Ordner liegen lernwelt.p12 und passwort.txt. Beides gehört NICHT ins Repository.
#   Immer denselben Schlüssel nehmen, sonst lässt sich die neue APK nicht über die alte installieren.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${LERNWELT_SCHLUESSEL:?Ordner mit lernwelt.p12 und passwort.txt angeben}"
ZIEL=$(realpath -m "${1:-dist-android/lernwelt.apk}")
BAU=$(pwd)/dist-android/bau
API=14-robolectric-10818077
SHA=$(cat android/android-all.sha256)
JAR=${XDG_CACHE_HOME:-$HOME/.cache}/lernwelt/android-all-$API.jar
source <(grep -E '^version(Code|Name)=[0-9.]+$' android/version.properties)

# Android-Schnittstellen (Android 14) zum Übersetzen, von Maven Central
if ! echo "$SHA  $JAR" | sha256sum -c --status 2>/dev/null; then
  mkdir -p "$(dirname "$JAR")"
  curl -fsSL -o "$JAR" "https://repo1.maven.org/maven2/org/robolectric/android-all/$API/android-all-$API.jar"
  echo "$SHA  $JAR" | sha256sum -c --quiet
fi

rm -rf "$BAU"
mkdir -p "$BAU/gen" "$BAU/classes" "$BAU/assets" "$(dirname "$ZIEL")"

# Mitgelieferte Kopie der Lernwelt. Der Service Worker kommt immer frisch aus dem Netz.
node tools/build.mjs --out dist-android/bau/assets/web --channel live
rm "$BAU/assets/web/sw.js" "$BAU/assets/web/version.json" "$BAU/assets/web/.nojekyll"
cp android/bruecke.js "$BAU/assets/"

aapt package -f -m -J "$BAU/gen" -M android/AndroidManifest.xml -S android/res -A "$BAU/assets" -I "$JAR" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$versionCode" --version-name "$versionName" \
  -F "$BAU/roh.apk"
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$JAR" -d "$BAU/classes" \
  $(find android/src "$BAU/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$BAU/classes.dex" "$BAU/classes"
(cd "$BAU" && aapt add roh.apk classes.dex >/dev/null)
zipalign -f 4 "$BAU/roh.apk" "$BAU/ausgerichtet.apk"
apksigner sign --ks "$LERNWELT_SCHLUESSEL/lernwelt.p12" --ks-type PKCS12 \
  --ks-pass "file:$LERNWELT_SCHLUESSEL/passwort.txt" --out "$ZIEL" "$BAU/ausgerichtet.apk"
rm -f "$ZIEL.idsig"
echo "Fertig: $ZIEL  (Version $versionName, Code $versionCode)"
