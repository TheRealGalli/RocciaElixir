#!/bin/sh
# Costruisce il sito da sorgente/ e aggiorna nella radice (quella che GitHub Pages pubblica) solo
# index.html e assets/. img/, fonts/, modelli/, CNAME e le pagine legali della radice non si toccano.
# Poi: git add -A && git commit && git push
set -e
cd "$(dirname "$0")"
for f in privacy.html termini.html; do
  cmp -s "$f" "sorgente/public/$f" || echo "Attenzione: $f in radice e in sorgente/public/ sono diverse."
done
cd sorgente
[ -d node_modules ] || npm ci
npm run build
cd ..
[ -f sorgente/dist/index.html ] && [ -d sorgente/dist/assets ]
rm -rf assets
cp -R sorgente/dist/assets ./assets
cp sorgente/dist/index.html ./index.html
echo "Sito aggiornato nella radice del repository."
