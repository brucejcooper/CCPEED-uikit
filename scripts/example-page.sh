#!/usr/bin/env bash
# Write one example page with the kit's standard head (a strict CSP in a
# meta tag, the kit's CSS), its body read from stdin. The page's module
# scripts are added by scripts/imports.sh, from what its body uses.
#   scripts/example-page.sh examples/button/variants.html "Button" "Variants" "Description."
# Used to create examples; after that, edit the files themselves.
set -euo pipefail
out=$1 component=$2 title=$3 desc=$4 bodyclass=${5-example}
depth=$(( $(dirname "$out" | tr -cd / | wc -c) + 1 ))
up=$(printf '../%.0s' $(seq 1 "$depth"))
mkdir -p "$(dirname "$out")"
{
cat <<HEAD
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'">
<meta name="color-scheme" content="light dark">
<title>$component: $title · CCPEED-uikit</title>
<meta name="description" content="$desc">
<meta name="ccp-component" content="$component">
<link rel="stylesheet" href="${up}dist/ccpeed.css">
<link rel="stylesheet" href="${up}examples/example.css">
<script type="module" src="${up}examples/example.js"></script>
</head>
<body class="$bodyclass">
HEAD
sed "s#@icons@#${up}dist/icons.svg#g"
echo '</body>'
echo '</html>'
} > "$out"
