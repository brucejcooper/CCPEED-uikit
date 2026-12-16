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
  echo '<!--'
  echo 'CCPEED-uikit icons. Use: <svg class="icon" aria-hidden="true"><use href="icons.svg#check"/></svg>'
  echo
  echo 'Lucide (lucide-static 1.92.0), https://lucide.dev. The licences of the icons, in full'
  echo '(the glyphs derived from Feather are the MIT ones; icons/LICENSE lists them):'
  echo
  # icons/LICENSE: the ISC text, then (after the Feather list) the MIT text. An XML comment cannot hold two hyphens in a row.
  sed -n '1,/^OR IN CONNECTION/p' icons/LICENSE
  echo
  sed -n '/^The MIT License/,$p' icons/LICENSE
  echo '-->'
  for n in $(printf '%s\n' icons/*.svg | sed 's#^icons/##; s#\.svg$##' | sort); do
    f=icons/$n.svg
    printf '<symbol id="%s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n' "$n"
    sed '1d;$d' "$f"
    echo '</symbol>'
  done
  echo '</svg>'
} > "$out"
