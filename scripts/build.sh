#!/usr/bin/env bash
# Build everything generated: tokens.css and tokens.json from the DTCG
# tokens, dist/ (CSS bundled by Lightning CSS, the JS modules, the
# manifests), and the docs site in site/. Run in the dev shell:
#   nix develop -c scripts/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# The browsers the kit supports (AD-23): current Chrome, Firefox and
# Safari, iOS 26.4 and later.
targets="chrome >= 135, firefox >= 147, safari >= 26.4, ios_saf >= 26.4"

# The Go tools: installed ones (in Nix builds), else go run.
tool() { if command -v "$1" >/dev/null; then echo "$1"; else echo "go run ./cmd/$1"; fi; }

mkdir -p dist/js
$(tool ccpeed-tokens) -tokens tokens -css css/tokens.css -json dist/tokens.json
lightningcss --bundle --targets "$targets" css/ccpeed.css -o dist/ccpeed.css
lightningcss --bundle --minify --targets "$targets" css/ccpeed.css -o dist/ccpeed.min.css
# Opt-in: syntax highlighting for Chroma's class names.
lightningcss --bundle --targets "$targets" css/chroma.css -o dist/chroma.css
rm -f dist/js/*.js
cp js/*.js dist/js/
bash scripts/sprite.sh dist/icons.svg
cp custom-elements.json dist/custom-elements.json
# The import map (@ccpeed/uikit/<module>.js, with integrity), base left for uikit.ImportMap.
$(tool ccpeed-importmap) -dir dist
[ -n "${CCPEED_NO_DOCS:-}" ] || $(tool ccpeed-docs) -out site -version "${CCPEED_VERSION:-dev}"
