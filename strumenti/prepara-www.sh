#!/usr/bin/env bash
# Copia l'app nel progetto Android, con donazione, licenza e codice presi da app/progetto.js
set -euo pipefail
R="$(cd "$(dirname "$0")/.." && pwd)"; W="$R/scaffale-android/www"
rm -rf "${W:?}"; cp -r "$R/app" "$W"
cd "$R/scaffale-android"
node "$R/strumenti/progetto.cjs" "$W"
npx cap sync android
