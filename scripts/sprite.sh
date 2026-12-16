#!/usr/bin/env bash
# Assemble dist/icons.svg, the kit's icon sprite, from icons/*.svg
# (Lucide, ISC: see icons/README.md). One <symbol id="<name>"> per file,
# in name order, so the build is reproducible.
#   <svg class="icon" aria-hidden="true"><use href="/ui/0.7.3/icons.svg#check"/></svg>
set -euo pipefail
export LC_ALL=C  # the glob below sorts by this: the same file on every machine
cd "$(dirname "$0")/.."
out=${1:-dist/icons.svg}
{
  echo '<svg xmlns="http://www.w3.org/2000/svg">'
  cat <<'NOTE'
<!--
CCPEED-uikit icons. Use: <svg class="icon" aria-hidden="true"><use href="icons.svg#check"/></svg>

Lucide (lucide-static 1.92.0), https://lucide.dev
Copyright (c) 2026 Lucide Icons and Contributors. ISC licence: Permission to use,
copy, modify, and/or distribute this software for any purpose with or without fee
is hereby granted, provided that the above copyright notice and this permission
notice appear in all copies. THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR
DISCLAIMS ALL WARRANTIES.
Glyphs derived from Feather: Copyright (c) 2013-present Cole Bemis, MIT licence.
The full texts are in icons/LICENSE.
-->
NOTE
  for n in $(printf '%s\n' icons/*.svg | sed 's#^icons/##; s#\.svg$##' | sort); do
    f=icons/$n.svg
    printf '<symbol id="%s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n' "$n"
    sed '1d;$d' "$f"
    echo '</symbol>'
  done
  echo '</svg>'
} > "$out"
