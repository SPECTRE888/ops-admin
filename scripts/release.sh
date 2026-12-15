#!/bin/bash
# Publie une nouvelle version d'Ops HQ : construit l'app, l'archive et crée la « Release » GitHub
# que l'app va chercher (bouton « Mettre à jour »). Usage : npm run release
# Avant : changer "version" dans package.json (ex. 0.2.0) et commiter.
set -euo pipefail
cd "$(dirname "$0")/.."
VER=$(node -p "require('./package.json').version")
ZIP="dist/Ops-HQ-$VER-arm64-mac.zip"
npm run build
rm -f "$ZIP"
ditto -c -k --keepParent "dist/mac-arm64/Ops HQ.app" "$ZIP"
gh release create "v$VER" "$ZIP" --repo SPECTRE888/ops-admin --title "Ops HQ $VER" --target "$(git rev-parse HEAD)" --generate-notes
echo "Version $VER publiée."
