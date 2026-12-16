#!/usr/bin/env bash
# Assemble dist/icons.svg, the kit's icon sprite, from icons/lucide.svg: the
# whole of Lucide's own sprite (lucide-static, see icons/README.md), with its
# symbols given the stroke attributes and the licence texts put in front.
#   <svg class="icon" aria-hidden="true"><use href="/ui/0.7.3/icons.svg#check"/></svg>
# Symbols stay in the source's order, so the build is reproducible.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:-dist/icons.svg}
attrs='fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
{
  echo '<svg xmlns="http://www.w3.org/2000/svg">'
  echo '<!--'
  echo 'CCPEED-uikit icons. Use: <svg class="icon" aria-hidden="true"><use href="icons.svg#check"/></svg>'
  echo
  echo 'Lucide (lucide-static 1.92.0), https://lucide.dev: every icon, under the licences below'
  echo '(the glyphs derived from Feather are the ones listed, under the MIT licence).'
  echo
  # icons/LICENSE as it is, but for its "---" rule: an XML comment cannot hold two hyphens in a row.
  sed 's/^---$/* * */' icons/LICENSE
  echo '-->'
  # The symbols, as they are, with the stroke attributes added to each.
  sed -n '/<symbol /,/<\/symbol>/p' icons/lucide.svg |
    sed "s#^\\( *<symbol id=\"[^\"]*\" viewBox=\"0 0 24 24\"\\)>#\\1 $attrs>#"
  echo '</svg>'
} > "$out"
