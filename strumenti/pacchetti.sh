#!/usr/bin/env bash
# Costruisce l'APK da scaricare. Uso: strumenti/pacchetti.sh [cartella di uscita]
set -euo pipefail
R="$(cd "$(dirname "$0")/.." && pwd)"; O="${1:-$R}"; A="$R/scaffale-android/android"; V=$(sed -n "s/^const VER='\(.*\)';.*/\1/p" "$R/app/app.js")
grep -q "versionName \"$V\"" "$A/app/build.gradle" || { echo "ERRORE: la versione in app.js ($V) è diversa da quella in build.gradle" >&2; exit 1; }
"$R/strumenti/prepara-www.sh"; (cd "$A" && ./gradlew :app:assembleRelease)
K="$A/app/build/outputs/apk/release"; if [ -f "$K/app-release.apk" ]; then cp "$K/app-release.apk" "$O/ECCOLO-$V.apk"; else cp "$K/app-release-unsigned.apk" "$O/ECCOLO-$V-non-firmato.apk"; fi
echo "fatto: versione $V in $O"
