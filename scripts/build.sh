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

mkdir -p dist/js
go run ./cmd/ccpeed-tokens -tokens tokens -css css/tokens.css -json dist/tokens.json
lightningcss --bundle --targets "$targets" css/ccpeed.css -o dist/ccpeed.css
lightningcss --bundle --minify --targets "$targets" css/ccpeed.css -o dist/ccpeed.min.css
rm -f dist/js/*.js
cp js/*.js dist/js/
cp custom-elements.json dist/custom-elements.json
go run ./cmd/ccpeed-docs -out site
